import { WebGLContext } from './WebGLContext';

/**
 * Ping-pong buffer for iterative GPU operations.
 * Maintains two framebuffers that swap roles (read/write) each step.
 * This avoids read-write conflicts when updating textures iteratively.
 */
export class PingPongBuffer {
  private glContext: WebGLContext;
  private gl: WebGL2RenderingContext;

  private frontTexture: WebGLTexture;
  private backTexture: WebGLTexture;
  private frontFBO: WebGLFramebuffer;
  private backFBO: WebGLFramebuffer;

  private width: number;
  private height: number;

  constructor(
    glContext: WebGLContext,
    width: number,
    height: number,
    internalFormat: number = glContext.gl.RGBA16F,
    format: number = glContext.gl.RGBA,
    type: number = glContext.gl.FLOAT
  ) {
    this.glContext = glContext;
    this.gl = glContext.gl;
    this.width = width;
    this.height = height;

    // Create front buffer (read)
    this.frontTexture = glContext.createTexture(width, height, internalFormat, format, type);
    this.frontFBO = glContext.createFramebuffer(this.frontTexture);

    // Create back buffer (write)
    this.backTexture = glContext.createTexture(width, height, internalFormat, format, type);
    this.backFBO = glContext.createFramebuffer(this.backTexture);

    console.log(`PingPongBuffer created: ${width}x${height}`);
  }

  /**
   * Get the current read texture (front buffer)
   */
  getReadTexture(): WebGLTexture {
    return this.frontTexture;
  }

  /**
   * Get the current write framebuffer (back buffer)
   */
  getWriteFramebuffer(): WebGLFramebuffer {
    return this.backFBO;
  }

  /**
   * Get the current read framebuffer (front buffer)
   * Useful for reading back pixel data
   */
  getReadFramebuffer(): WebGLFramebuffer {
    return this.frontFBO;
  }

  /**
   * Get the current write texture (back buffer)
   * Rarely needed but available for advanced use cases
   */
  getWriteTexture(): WebGLTexture {
    return this.backTexture;
  }

  /**
   * Swap front and back buffers
   * Call this after rendering to the write buffer to make it the new read buffer
   */
  swap(): void {
    // Swap textures
    const tempTexture = this.frontTexture;
    this.frontTexture = this.backTexture;
    this.backTexture = tempTexture;

    // Swap framebuffers
    const tempFBO = this.frontFBO;
    this.frontFBO = this.backFBO;
    this.backFBO = tempFBO;
  }

  /**
   * Clear both buffers to a specific color
   */
  clear(r: number = 0, g: number = 0, b: number = 0, a: number = 0): void {
    const gl = this.gl;

    // Clear front buffer
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.frontFBO);
    gl.clearColor(r, g, b, a);
    gl.clear(gl.COLOR_BUFFER_BIT);

    // Clear back buffer
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.backFBO);
    gl.clearColor(r, g, b, a);
    gl.clear(gl.COLOR_BUFFER_BIT);

    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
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
   * Read pixel data from the current front buffer
   */
  readPixels(x: number = 0, y: number = 0, width?: number, height?: number): Float32Array {
    const gl = this.gl;
    const w = width ?? this.width;
    const h = height ?? this.height;
    const pixels = new Float32Array(w * h * 4); // RGBA

    gl.bindFramebuffer(gl.FRAMEBUFFER, this.frontFBO);
    gl.readPixels(x, y, w, h, gl.RGBA, gl.FLOAT, pixels);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);

    return pixels;
  }

  /**
   * Cleanup resources
   */
  dispose(): void {
    const gl = this.gl;

    gl.deleteTexture(this.frontTexture);
    gl.deleteTexture(this.backTexture);
    gl.deleteFramebuffer(this.frontFBO);
    gl.deleteFramebuffer(this.backFBO);
  }
}
