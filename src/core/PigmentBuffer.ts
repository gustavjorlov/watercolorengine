import { WebGLContext } from './WebGLContext';
import { QuadRenderer } from './QuadRenderer';
import { PingPongBuffer } from './PingPongBuffer';
import { Stroke } from '../types/stroke';
import { rasterizeStroke } from '../utils/rasterize';
import passthroughVert from '../shaders/passthrough.vert';
import depositFrag from '../shaders/deposit.frag';
import wetOnWetDepositFrag from '../shaders/wetOnWetDeposit.frag';
import advectionFrag from '../shaders/advection.frag';
import edgeDarkeningFrag from '../shaders/edgeDarkening.frag';

/**
 * Manages the pigment buffer that stores deposited paint
 *
 * The pigment buffer uses RGBA16F format where:
 * - R, G, B: Pigment color at each pixel
 * - A: Pigment concentration/density
 */
export class PigmentBuffer {
  private glContext: WebGLContext;
  private gl: WebGL2RenderingContext;
  private buffer: PingPongBuffer;
  private quadRenderer: QuadRenderer;
  private width: number;
  private height: number;

  // Temporary texture for deposit uploads
  private depositTexture: WebGLTexture | null = null;
  private depositWidth: number = 0;
  private depositHeight: number = 0;

  constructor(glContext: WebGLContext, width: number, height: number) {
    this.glContext = glContext;
    this.gl = glContext.gl;
    this.width = width;
    this.height = height;

    // Create ping-pong buffer for pigment storage
    this.buffer = new PingPongBuffer(glContext, width, height);

    // Create quad renderer for deposit blending
    this.quadRenderer = new QuadRenderer(glContext);
    this.quadRenderer.setShaders(passthroughVert, depositFrag);

    // Initialize to transparent (no pigment)
    this.clear();

    console.log(`PigmentBuffer created: ${width}x${height}`);
  }

  /**
   * Clear the pigment buffer to transparent
   */
  clear(): void {
    this.buffer.clear(0, 0, 0, 0);
  }

  /**
   * Deposit a stroke into the pigment buffer
   * Phase 4: Now supports wet-on-wet blending
   */
  depositStroke(
    stroke: Stroke,
    isWetOnWet: boolean = false,
    wetnessLevel: number = 0
  ): void {
    const gl = this.gl;

    // Rasterize stroke on CPU
    const rasterized = rasterizeStroke(stroke, this.width, this.height);

    if (rasterized.width === 0 || rasterized.height === 0) {
      console.warn('Stroke rasterized to empty region, skipping');
      return;
    }

    // Create or resize deposit texture if needed
    if (
      !this.depositTexture ||
      this.depositWidth !== rasterized.width ||
      this.depositHeight !== rasterized.height
    ) {
      if (this.depositTexture) {
        gl.deleteTexture(this.depositTexture);
      }

      this.depositTexture = this.glContext.createTexture(
        rasterized.width,
        rasterized.height
      );
      this.depositWidth = rasterized.width;
      this.depositHeight = rasterized.height;
    }

    // Upload rasterized data to texture
    gl.bindTexture(gl.TEXTURE_2D, this.depositTexture);
    gl.texSubImage2D(
      gl.TEXTURE_2D,
      0,
      0,
      0,
      rasterized.width,
      rasterized.height,
      gl.RGBA,
      gl.FLOAT,
      rasterized.data
    );
    gl.bindTexture(gl.TEXTURE_2D, null);

    // Choose shader based on wet-on-wet detection
    if (isWetOnWet) {
      this.quadRenderer.setShaders(passthroughVert, wetOnWetDepositFrag);
    } else {
      this.quadRenderer.setShaders(passthroughVert, depositFrag);
    }

    // Blend deposit into pigment buffer using shader
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.buffer.getWriteFramebuffer());
    gl.viewport(0, 0, this.width, this.height);

    const program = this.quadRenderer.getProgram();
    if (!program) {
      throw new Error('Deposit shader not compiled');
    }

    gl.useProgram(program);

    // Set uniforms
    const uniforms = {
      u_existingPigment: this.buffer.getReadTexture(),
      u_newDeposit: this.depositTexture,
      u_depositOffset: [rasterized.offsetX, rasterized.offsetY],
      u_depositSize: [rasterized.width, rasterized.height],
      u_canvasSize: [this.width, this.height],
    };

    // Bind textures manually for multiple texture units
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, uniforms.u_existingPigment);
    gl.uniform1i(gl.getUniformLocation(program, 'u_existingPigment'), 0);

    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, uniforms.u_newDeposit);
    gl.uniform1i(gl.getUniformLocation(program, 'u_newDeposit'), 1);

    gl.uniform2fv(
      gl.getUniformLocation(program, 'u_depositOffset'),
      uniforms.u_depositOffset
    );
    gl.uniform2fv(
      gl.getUniformLocation(program, 'u_depositSize'),
      uniforms.u_depositSize
    );
    gl.uniform2fv(
      gl.getUniformLocation(program, 'u_canvasSize'),
      uniforms.u_canvasSize
    );

    // Wet-on-wet specific uniforms
    if (isWetOnWet) {
      gl.uniform1f(gl.getUniformLocation(program, 'u_wetnessLevel'), wetnessLevel);
      gl.uniform1i(gl.getUniformLocation(program, 'u_isWetOnWet'), 1);
    }

    // Render
    this.quadRenderer.render();

    // Swap buffers
    this.buffer.swap();

    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }

  /**
   * Apply pigment advection along velocity field
   */
  applyAdvection(
    velocityTexture: WebGLTexture,
    wetnessTexture: WebGLTexture,
    deltaTime: number = 1.0
  ): void {
    const gl = this.gl;

    // Set up advection shader
    this.quadRenderer.setShaders(passthroughVert, advectionFrag);

    // Render
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.buffer.getWriteFramebuffer());
    gl.viewport(0, 0, this.width, this.height);

    const program = this.quadRenderer.getProgram()!;
    gl.useProgram(program);

    // Bind textures
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.buffer.getReadTexture());
    gl.uniform1i(gl.getUniformLocation(program, 'u_pigment'), 0);

    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, velocityTexture);
    gl.uniform1i(gl.getUniformLocation(program, 'u_velocity'), 1);

    gl.activeTexture(gl.TEXTURE2);
    gl.bindTexture(gl.TEXTURE_2D, wetnessTexture);
    gl.uniform1i(gl.getUniformLocation(program, 'u_wetness'), 2);

    gl.uniform2fv(
      gl.getUniformLocation(program, 'u_texelSize'),
      [1.0 / this.width, 1.0 / this.height]
    );
    gl.uniform1f(gl.getUniformLocation(program, 'u_deltaTime'), deltaTime);

    this.quadRenderer.render();

    // Swap buffers
    this.buffer.swap();

    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }

  /**
   * Apply edge darkening effect (cauliflower)
   */
  applyEdgeDarkening(
    wetnessTexture: WebGLTexture,
    prevWetnessTexture: WebGLTexture,
    edgeDarkenFactor: number = 0.2
  ): void {
    const gl = this.gl;

    // Set up edge darkening shader
    this.quadRenderer.setShaders(passthroughVert, edgeDarkeningFrag);

    // Render
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.buffer.getWriteFramebuffer());
    gl.viewport(0, 0, this.width, this.height);

    const program = this.quadRenderer.getProgram()!;
    gl.useProgram(program);

    // Bind textures
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.buffer.getReadTexture());
    gl.uniform1i(gl.getUniformLocation(program, 'u_pigment'), 0);

    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, wetnessTexture);
    gl.uniform1i(gl.getUniformLocation(program, 'u_wetness'), 1);

    gl.activeTexture(gl.TEXTURE2);
    gl.bindTexture(gl.TEXTURE_2D, prevWetnessTexture);
    gl.uniform1i(gl.getUniformLocation(program, 'u_prevWetness'), 2);

    gl.uniform2fv(
      gl.getUniformLocation(program, 'u_texelSize'),
      [1.0 / this.width, 1.0 / this.height]
    );
    gl.uniform1f(gl.getUniformLocation(program, 'u_edgeDarkenFactor'), edgeDarkenFactor);

    this.quadRenderer.render();

    // Swap buffers
    this.buffer.swap();

    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }

  /**
   * Get the current pigment texture (for display/compositing)
   */
  getTexture(): WebGLTexture {
    return this.buffer.getReadTexture();
  }

  /**
   * Get buffer dimensions
   */
  getWidth(): number {
    return this.width;
  }

  getHeight(): number {
    return this.height;
  }

  /**
   * Read pixel data from pigment buffer
   */
  readPixels(): Float32Array {
    return this.buffer.readPixels();
  }

  /**
   * Cleanup resources
   */
  dispose(): void {
    this.buffer.dispose();
    this.quadRenderer.dispose();

    if (this.depositTexture) {
      this.gl.deleteTexture(this.depositTexture);
    }
  }
}
