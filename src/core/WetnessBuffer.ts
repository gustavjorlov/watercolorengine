import { WebGLContext } from './WebGLContext';
import { QuadRenderer } from './QuadRenderer';
import { PingPongBuffer } from './PingPongBuffer';
import passthroughVert from '../shaders/passthrough.vert';
import diffusionFrag from '../shaders/diffusion.frag';

/**
 * Manages the wetness buffer that tracks water presence and drying
 *
 * The wetness buffer uses RG16F format where:
 * - R: Water amount (0 = dry, 1 = saturated)
 * - G: Drying timer (time since last wetted, in simulation steps)
 */
export class WetnessBuffer {
  private glContext: WebGLContext;
  private gl: WebGL2RenderingContext;
  private buffer: PingPongBuffer;
  private quadRenderer: QuadRenderer;
  private width: number;
  private height: number;

  // Drying shader
  private dryingShaderSource: string;

  constructor(glContext: WebGLContext, width: number, height: number) {
    this.glContext = glContext;
    this.gl = glContext.gl;
    this.width = width;
    this.height = height;

    // Create ping-pong buffer with RG16F format
    this.buffer = new PingPongBuffer(
      glContext,
      width,
      height,
      this.gl.RG16F,
      this.gl.RG,
      this.gl.FLOAT
    );

    // Create quad renderer for drying
    this.quadRenderer = new QuadRenderer(glContext);

    // Define inline drying shader (will be set when needed)
    this.dryingShaderSource = `#version 300 es
precision highp float;

in vec2 v_uv;
out vec2 fragColor;

uniform sampler2D u_wetness;
uniform float u_dryingRate;  // How fast water evaporates per step
uniform float u_deltaTime;   // Time step

void main() {
  vec2 wetness = texture(u_wetness, v_uv).rg;
  float waterAmount = wetness.r;
  float dryingTimer = wetness.g;

  // Increment drying timer
  dryingTimer += u_deltaTime;

  // Reduce water based on drying rate and timer
  waterAmount = max(0.0, waterAmount - u_dryingRate * u_deltaTime);

  // Reset timer if water is gone
  if (waterAmount <= 0.0) {
    dryingTimer = 0.0;
  }

  fragColor = vec2(waterAmount, dryingTimer);
}`;

    // Initialize to dry (no water)
    this.clear();

    console.log(`WetnessBuffer created: ${width}x${height}`);
  }

  /**
   * Clear the wetness buffer (everything dry)
   */
  clear(): void {
    this.buffer.clear(0, 0, 0, 0);
  }

  /**
   * Deposit water at a location (called by stroke deposit)
   * This is done by uploading a water deposit texture and blending it
   */
  depositWater(
    waterData: Float32Array,
    depositWidth: number,
    depositHeight: number,
    offsetX: number,
    offsetY: number
  ): void {
    const gl = this.gl;

    // Create temporary texture for water deposit
    const depositTexture = this.glContext.createTexture(
      depositWidth,
      depositHeight,
      gl.RG16F,
      gl.RG,
      gl.FLOAT
    );

    // Upload water data
    gl.bindTexture(gl.TEXTURE_2D, depositTexture);
    gl.texSubImage2D(
      gl.TEXTURE_2D,
      0,
      0,
      0,
      depositWidth,
      depositHeight,
      gl.RG,
      gl.FLOAT,
      waterData
    );
    gl.bindTexture(gl.TEXTURE_2D, null);

    // Blend deposit into wetness buffer using a simple additive shader
    const depositShaderSource = `#version 300 es
precision highp float;

in vec2 v_uv;
out vec2 fragColor;

uniform sampler2D u_existingWetness;
uniform sampler2D u_newDeposit;
uniform vec2 u_depositOffset;
uniform vec2 u_depositSize;
uniform vec2 u_canvasSize;

void main() {
  vec2 existing = texture(u_existingWetness, v_uv).rg;

  // Calculate UV in deposit texture
  vec2 canvasPos = v_uv * u_canvasSize;
  vec2 depositPos = canvasPos - u_depositOffset;
  vec2 depositUV = depositPos / u_depositSize;

  // Sample new deposit (0 if outside bounds)
  vec2 deposit = vec2(0.0);
  if (depositUV.x >= 0.0 && depositUV.x <= 1.0 &&
      depositUV.y >= 0.0 && depositUV.y <= 1.0) {
    deposit = texture(u_newDeposit, depositUV).rg;
  }

  // Add water (R channel)
  float newWater = min(1.0, existing.r + deposit.r);

  // Reset drying timer if new water added (G channel)
  float dryingTimer = (deposit.r > 0.0) ? 0.0 : existing.g;

  fragColor = vec2(newWater, dryingTimer);
}`;

    // Set up shader
    this.quadRenderer.setShaders(passthroughVert, depositShaderSource);

    // Render
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.buffer.getWriteFramebuffer());
    gl.viewport(0, 0, this.width, this.height);

    const program = this.quadRenderer.getProgram()!;
    gl.useProgram(program);

    // Bind textures
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.buffer.getReadTexture());
    gl.uniform1i(gl.getUniformLocation(program, 'u_existingWetness'), 0);

    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, depositTexture);
    gl.uniform1i(gl.getUniformLocation(program, 'u_newDeposit'), 1);

    gl.uniform2fv(gl.getUniformLocation(program, 'u_depositOffset'), [offsetX, offsetY]);
    gl.uniform2fv(gl.getUniformLocation(program, 'u_depositSize'), [depositWidth, depositHeight]);
    gl.uniform2fv(gl.getUniformLocation(program, 'u_canvasSize'), [this.width, this.height]);

    this.quadRenderer.render();

    // Swap buffers
    this.buffer.swap();

    gl.bindFramebuffer(gl.FRAMEBUFFER, null);

    // Cleanup temporary texture
    gl.deleteTexture(depositTexture);
  }

  /**
   * Apply drying step (reduce water amount over time)
   */
  applyDrying(dryingRate: number = 0.01, deltaTime: number = 1.0): void {
    const gl = this.gl;

    // Set up drying shader
    this.quadRenderer.setShaders(passthroughVert, this.dryingShaderSource);

    // Render
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.buffer.getWriteFramebuffer());
    gl.viewport(0, 0, this.width, this.height);

    const program = this.quadRenderer.getProgram()!;
    gl.useProgram(program);

    // Bind texture
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.buffer.getReadTexture());
    gl.uniform1i(gl.getUniformLocation(program, 'u_wetness'), 0);

    gl.uniform1f(gl.getUniformLocation(program, 'u_dryingRate'), dryingRate);
    gl.uniform1f(gl.getUniformLocation(program, 'u_deltaTime'), deltaTime);

    this.quadRenderer.render();

    // Swap buffers
    this.buffer.swap();

    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }

  /**
   * Apply water diffusion (spreading via Gaussian blur)
   * Uses separable blur: horizontal pass then vertical pass
   */
  applyDiffusion(diffusionRate: number = 0.3): void {
    const gl = this.gl;

    // Set up diffusion shader
    this.quadRenderer.setShaders(passthroughVert, diffusionFrag);

    const program = this.quadRenderer.getProgram()!;
    gl.useProgram(program);

    // Horizontal pass
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.buffer.getWriteFramebuffer());
    gl.viewport(0, 0, this.width, this.height);

    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.buffer.getReadTexture());
    gl.uniform1i(gl.getUniformLocation(program, 'u_wetness'), 0);

    gl.uniform2fv(gl.getUniformLocation(program, 'u_texelSize'), [1.0 / this.width, 1.0 / this.height]);
    gl.uniform1f(gl.getUniformLocation(program, 'u_diffusionRate'), diffusionRate);
    gl.uniform1i(gl.getUniformLocation(program, 'u_direction'), 0); // Horizontal

    this.quadRenderer.render();
    this.buffer.swap();

    // Vertical pass
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.buffer.getWriteFramebuffer());
    gl.viewport(0, 0, this.width, this.height);

    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.buffer.getReadTexture());
    gl.uniform1i(gl.getUniformLocation(program, 'u_wetness'), 0);

    gl.uniform1i(gl.getUniformLocation(program, 'u_direction'), 1); // Vertical

    this.quadRenderer.render();
    this.buffer.swap();

    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }

  /**
   * Get the current wetness texture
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
   * Read pixel data from wetness buffer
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
  }
}
