import { WebGLContext } from './WebGLContext';

/**
 * Renders a fullscreen quad using a vertex array object (VAO).
 * The vertex shader generates vertices procedurally, so no vertex buffer is needed.
 */
export class QuadRenderer {
  private glContext: WebGLContext;
  private gl: WebGL2RenderingContext;
  private vao: WebGLVertexArrayObject;
  private program: WebGLProgram | null = null;
  private vertexShader: WebGLShader | null = null;
  private fragmentShader: WebGLShader | null = null;

  constructor(glContext: WebGLContext) {
    this.glContext = glContext;
    this.gl = glContext.gl;

    // Create VAO (no vertex buffer needed - vertices generated in shader)
    const vao = this.gl.createVertexArray();
    if (!vao) {
      throw new Error('Failed to create vertex array object');
    }
    this.vao = vao;
  }

  /**
   * Compiles and links a shader program for rendering
   */
  setShaders(vertexSource: string, fragmentSource: string): void {
    const gl = this.gl;

    // Cleanup previous program if it exists
    if (this.program) {
      gl.deleteProgram(this.program);
    }
    if (this.vertexShader) {
      gl.deleteShader(this.vertexShader);
    }
    if (this.fragmentShader) {
      gl.deleteShader(this.fragmentShader);
    }

    // Compile shaders
    this.vertexShader = this.glContext.createShader(gl.VERTEX_SHADER, vertexSource);
    this.fragmentShader = this.glContext.createShader(gl.FRAGMENT_SHADER, fragmentSource);

    // Link program
    this.program = this.glContext.createProgram(this.vertexShader, this.fragmentShader);
  }

  /**
   * Renders the fullscreen quad to the currently bound framebuffer
   */
  render(uniforms?: Record<string, any>): void {
    if (!this.program) {
      throw new Error('No shader program set. Call setShaders() first.');
    }

    const gl = this.gl;

    gl.useProgram(this.program);
    gl.bindVertexArray(this.vao);

    // Set uniforms if provided
    if (uniforms) {
      for (const [name, value] of Object.entries(uniforms)) {
        this.setUniform(name, value);
      }
    }

    // Draw fullscreen quad (3 vertices for oversized triangle)
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    gl.bindVertexArray(null);
  }

  /**
   * Renders to a specific framebuffer
   */
  renderToFramebuffer(framebuffer: WebGLFramebuffer | null, uniforms?: Record<string, any>): void {
    const gl = this.gl;
    gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
    this.render(uniforms);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }

  /**
   * Renders to screen (default framebuffer)
   */
  renderToScreen(uniforms?: Record<string, any>): void {
    this.renderToFramebuffer(null, uniforms);
  }

  /**
   * Sets a uniform value
   */
  private setUniform(name: string, value: any): void {
    if (!this.program) return;

    const gl = this.gl;
    const location = gl.getUniformLocation(this.program, name);

    if (location === null) {
      console.warn(`Uniform "${name}" not found in shader program`);
      return;
    }

    // Determine type and set appropriate uniform
    if (typeof value === 'number') {
      gl.uniform1f(location, value);
    } else if (value instanceof WebGLTexture) {
      // Texture uniforms need to be bound to texture units
      // For now, just use unit 0
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, value);
      gl.uniform1i(location, 0);
    } else if (Array.isArray(value)) {
      switch (value.length) {
        case 2:
          gl.uniform2fv(location, value);
          break;
        case 3:
          gl.uniform3fv(location, value);
          break;
        case 4:
          gl.uniform4fv(location, value);
          break;
        default:
          console.warn(`Unsupported uniform array length: ${value.length}`);
      }
    } else {
      console.warn(`Unsupported uniform type for "${name}"`);
    }
  }

  /**
   * Get the current shader program (for advanced uniform setting)
   */
  getProgram(): WebGLProgram | null {
    return this.program;
  }

  /**
   * Cleanup resources
   */
  dispose(): void {
    const gl = this.gl;

    if (this.program) {
      gl.deleteProgram(this.program);
    }
    if (this.vertexShader) {
      gl.deleteShader(this.vertexShader);
    }
    if (this.fragmentShader) {
      gl.deleteShader(this.fragmentShader);
    }
    if (this.vao) {
      gl.deleteVertexArray(this.vao);
    }
  }
}
