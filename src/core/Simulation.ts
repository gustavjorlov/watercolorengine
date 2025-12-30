import { WebGLContext } from './WebGLContext';
import { PigmentBuffer } from './PigmentBuffer';
import { WetnessBuffer } from './WetnessBuffer';
import { VelocityBuffer } from './VelocityBuffer';
import { Stroke } from '../types/stroke';
import { rasterizeStroke } from '../utils/rasterize';

/**
 * Main simulation orchestrator for watercolor physics
 *
 * Coordinates:
 * - Water deposition and drying
 * - Water diffusion (spreading)
 * - Velocity computation from gradients
 * - Pigment advection along flow
 * - Edge darkening (cauliflower effect)
 */
export class Simulation {
  private glContext: WebGLContext;
  private gl: WebGL2RenderingContext;

  public pigmentBuffer: PigmentBuffer;
  public wetnessBuffer: WetnessBuffer;
  public velocityBuffer: VelocityBuffer;

  // Previous wetness state for edge darkening
  private prevWetnessTexture: WebGLTexture;

  private width: number;
  private height: number;

  // Simulation parameters
  private params = {
    diffusionRate: 0.3,
    dryingRate: 0.01,
    flowStrength: 0.5,
    edgeDarkenFactor: 0.2,
    deltaTime: 1.0,
  };

  constructor(glContext: WebGLContext, width: number, height: number) {
    this.glContext = glContext;
    this.gl = glContext.gl;
    this.width = width;
    this.height = height;

    // Create all simulation buffers
    this.pigmentBuffer = new PigmentBuffer(glContext, width, height);
    this.wetnessBuffer = new WetnessBuffer(glContext, width, height);
    this.velocityBuffer = new VelocityBuffer(glContext, width, height);

    // Create previous wetness texture for edge darkening
    this.prevWetnessTexture = glContext.createTexture(
      width,
      height,
      this.gl.RG16F,
      this.gl.RG,
      this.gl.FLOAT
    );

    console.log('Simulation created');
  }

  /**
   * Deposit a stroke into the simulation
   * Returns whether the stroke was deposited on wet or dry surface
   */
  depositStroke(stroke: Stroke): { isWetOnWet: boolean; wetnessLevel: number } {
    // Rasterize stroke
    const rasterized = rasterizeStroke(stroke, this.width, this.height);

    if (rasterized.width === 0 || rasterized.height === 0) {
      return { isWetOnWet: false, wetnessLevel: 0 };
    }

    // Step 4.1: Detect wet-on-wet by sampling wetness buffer
    const wetnessLevel = this.detectWetOnWet(
      rasterized.offsetX,
      rasterized.offsetY,
      rasterized.width,
      rasterized.height,
      rasterized.data
    );

    const isWetOnWet = wetnessLevel > 0.1; // Threshold for "wet"

    // Deposit pigment with wet-on-wet flag
    this.pigmentBuffer.depositStroke(stroke, isWetOnWet, wetnessLevel);

    // Deposit water - extract water data from rasterized stroke
    // rasterized.data contains RGBA where A is water amount
    const waterData = new Float32Array(rasterized.width * rasterized.height * 2);
    for (let i = 0; i < rasterized.width * rasterized.height; i++) {
      waterData[i * 2] = rasterized.data[i * 4 + 3]; // A channel = water
      waterData[i * 2 + 1] = 0; // Drying timer = 0 (fresh water)
    }

    this.wetnessBuffer.depositWater(
      waterData,
      rasterized.width,
      rasterized.height,
      rasterized.offsetX,
      rasterized.offsetY
    );

    return { isWetOnWet, wetnessLevel };
  }

  /**
   * Detect wet-on-wet by sampling wetness buffer in stroke area
   * Returns average wetness level in the stroke region
   */
  private detectWetOnWet(
    offsetX: number,
    offsetY: number,
    width: number,
    height: number,
    strokeData: Float32Array
  ): number {
    // Read wetness buffer pixels in the stroke region
    const gl = this.gl;
    const fbo = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.framebufferTexture2D(
      gl.FRAMEBUFFER,
      gl.COLOR_ATTACHMENT0,
      gl.TEXTURE_2D,
      this.wetnessBuffer.getTexture(),
      0
    );

    // Read the region
    const pixels = new Float32Array(width * height * 2); // RG format
    gl.readPixels(offsetX, offsetY, width, height, gl.RG, gl.FLOAT, pixels);

    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.deleteFramebuffer(fbo);

    // Calculate average wetness where stroke has pigment
    let totalWetness = 0;
    let sampleCount = 0;

    for (let i = 0; i < width * height; i++) {
      const strokeAlpha = strokeData[i * 4 + 3]; // Stroke presence
      if (strokeAlpha > 0.01) {
        totalWetness += pixels[i * 2]; // R channel = wetness
        sampleCount++;
      }
    }

    return sampleCount > 0 ? totalWetness / sampleCount : 0;
  }

  /**
   * Run one simulation step
   */
  step(): void {
    // Save current wetness for edge darkening
    this.copyWetnessToTexture(this.prevWetnessTexture);

    // 1. Diffuse water (spreading)
    this.wetnessBuffer.applyDiffusion(this.params.diffusionRate);

    // 2. Compute velocity field from wetness gradients
    this.velocityBuffer.computeFromWetness(
      this.wetnessBuffer.getTexture(),
      this.params.flowStrength
    );

    // 3. Advect pigment along velocity field
    this.pigmentBuffer.applyAdvection(
      this.velocityBuffer.getTexture(),
      this.wetnessBuffer.getTexture(),
      this.params.deltaTime
    );

    // 4. Apply drying
    this.wetnessBuffer.applyDrying(this.params.dryingRate, this.params.deltaTime);

    // 5. Apply edge darkening
    this.pigmentBuffer.applyEdgeDarkening(
      this.wetnessBuffer.getTexture(),
      this.prevWetnessTexture,
      this.params.edgeDarkenFactor
    );
  }

  /**
   * Copy current wetness buffer to a texture
   */
  private copyWetnessToTexture(targetTexture: WebGLTexture): void {
    const gl = this.gl;

    // Read pixels from wetness buffer
    const pixels = this.wetnessBuffer.readPixels();

    // Upload to target texture
    gl.bindTexture(gl.TEXTURE_2D, targetTexture);
    gl.texSubImage2D(
      gl.TEXTURE_2D,
      0,
      0,
      0,
      this.width,
      this.height,
      gl.RG,
      gl.FLOAT,
      pixels
    );
    gl.bindTexture(gl.TEXTURE_2D, null);
  }

  /**
   * Run simulation until all water has dried
   */
  runUntilDry(maxSteps: number = 1000): number {
    let steps = 0;

    for (let i = 0; i < maxSteps; i++) {
      this.step();
      steps++;

      // Check if any water remains
      const wetnessData = this.wetnessBuffer.readPixels();
      let hasWater = false;

      for (let j = 0; j < wetnessData.length; j += 2) {
        if (wetnessData[j] > 0.001) {
          hasWater = true;
          break;
        }
      }

      if (!hasWater) {
        break;
      }
    }

    return steps;
  }

  /**
   * Clear all simulation state
   */
  clear(): void {
    this.pigmentBuffer.clear();
    this.wetnessBuffer.clear();
    this.velocityBuffer.clear();
  }

  /**
   * Set simulation parameters
   */
  setParams(params: Partial<typeof this.params>): void {
    this.params = { ...this.params, ...params };
  }

  /**
   * Get current simulation parameters
   */
  getParams() {
    return { ...this.params };
  }

  /**
   * Cleanup resources
   */
  dispose(): void {
    this.pigmentBuffer.dispose();
    this.wetnessBuffer.dispose();
    this.velocityBuffer.dispose();
    this.gl.deleteTexture(this.prevWetnessTexture);
  }
}
