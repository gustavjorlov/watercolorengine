import { WebGLContext } from './WebGLContext';
import { QuadRenderer } from './QuadRenderer';
import { PingPongBuffer } from './PingPongBuffer';
import passthroughVert from '../shaders/passthrough.vert';

/**
 * Manages the velocity buffer that computes flow from wetness gradients
 *
 * The velocity buffer uses RG16F format where:
 * - R: X component of velocity
 * - G: Y component of velocity
 */
export class VelocityBuffer {
  private glContext: WebGLContext;
  private gl: WebGL2RenderingContext;
  private buffer: PingPongBuffer;
  private quadRenderer: QuadRenderer;
  private width: number;
  private height: number;

  // Velocity computation shader
  private velocityShaderSource: string;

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

    // Create quad renderer
    this.quadRenderer = new QuadRenderer(glContext);

    // Velocity computation shader using Sobel operator
    this.velocityShaderSource = `#version 300 es
precision highp float;

in vec2 v_uv;
out vec2 fragColor;

uniform sampler2D u_wetness;
uniform vec2 u_texelSize;
uniform float u_flowStrength;

void main() {
  // Sample wetness in 3x3 neighborhood using Sobel operator
  vec2 ts = u_texelSize;

  // Top row
  float tl = texture(u_wetness, v_uv + vec2(-ts.x, -ts.y)).r;
  float tc = texture(u_wetness, v_uv + vec2( 0.0,  -ts.y)).r;
  float tr = texture(u_wetness, v_uv + vec2( ts.x, -ts.y)).r;

  // Middle row
  float ml = texture(u_wetness, v_uv + vec2(-ts.x,  0.0)).r;
  float mr = texture(u_wetness, v_uv + vec2( ts.x,  0.0)).r;

  // Bottom row
  float bl = texture(u_wetness, v_uv + vec2(-ts.x,  ts.y)).r;
  float bc = texture(u_wetness, v_uv + vec2( 0.0,   ts.y)).r;
  float br = texture(u_wetness, v_uv + vec2( ts.x,  ts.y)).r;

  // Sobel operator for gradients
  // X gradient: right - left
  float gradX = (tr + 2.0 * mr + br) - (tl + 2.0 * ml + bl);

  // Y gradient: bottom - top
  float gradY = (bl + 2.0 * bc + br) - (tl + 2.0 * tc + tr);

  // Velocity flows from high wetness to low wetness (downhill)
  // Negative gradient direction
  vec2 velocity = -vec2(gradX, gradY) * u_flowStrength;

  // Only generate velocity where there's water
  float centerWetness = texture(u_wetness, v_uv).r;
  velocity *= centerWetness;

  fragColor = velocity;
}`;

    // Initialize to zero velocity
    this.clear();

    console.log(`VelocityBuffer created: ${width}x${height}`);
  }

  /**
   * Clear the velocity buffer (no flow)
   */
  clear(): void {
    this.buffer.clear(0, 0, 0, 0);
  }

  /**
   * Compute velocity field from wetness gradients
   */
  computeFromWetness(wetnessTexture: WebGLTexture, flowStrength: number = 0.5): void {
    const gl = this.gl;

    // Set up velocity shader
    this.quadRenderer.setShaders(passthroughVert, this.velocityShaderSource);

    // Render
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.buffer.getWriteFramebuffer());
    gl.viewport(0, 0, this.width, this.height);

    const program = this.quadRenderer.getProgram()!;
    gl.useProgram(program);

    // Bind wetness texture
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, wetnessTexture);
    gl.uniform1i(gl.getUniformLocation(program, 'u_wetness'), 0);

    gl.uniform2fv(
      gl.getUniformLocation(program, 'u_texelSize'),
      [1.0 / this.width, 1.0 / this.height]
    );
    gl.uniform1f(gl.getUniformLocation(program, 'u_flowStrength'), flowStrength);

    this.quadRenderer.render();

    // Swap buffers
    this.buffer.swap();

    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }

  /**
   * Get the current velocity texture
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
   * Read pixel data from velocity buffer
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
