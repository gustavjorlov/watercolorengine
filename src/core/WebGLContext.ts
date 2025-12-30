/**
 * WebGL2 Context wrapper with utility functions for shader compilation,
 * program linking, texture creation, and framebuffer management.
 */
export class WebGLContext {
  public gl: WebGL2RenderingContext;
  private canvas: HTMLCanvasElement;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;

    // Get WebGL2 context
    const gl = canvas.getContext('webgl2', {
      alpha: false,
      depth: false,
      stencil: false,
      antialias: false,
      premultipliedAlpha: true,
    });

    if (!gl) {
      throw new Error('WebGL2 is not supported in this browser');
    }

    this.gl = gl;

    // Enable float texture support
    const ext = gl.getExtension('EXT_color_buffer_float');
    if (!ext) {
      throw new Error('EXT_color_buffer_float extension is not supported');
    }

    // Handle context loss
    canvas.addEventListener('webglcontextlost', this.handleContextLost, false);
    canvas.addEventListener('webglcontextrestored', this.handleContextRestored, false);

    console.log('WebGL2 context initialized successfully');
    console.log('- Renderer:', gl.getParameter(gl.RENDERER));
    console.log('- Vendor:', gl.getParameter(gl.VENDOR));
    console.log('- WebGL Version:', gl.getParameter(gl.VERSION));
    console.log('- GLSL Version:', gl.getParameter(gl.SHADING_LANGUAGE_VERSION));
  }

  private handleContextLost = (event: Event) => {
    event.preventDefault();
    console.warn('WebGL context lost');
  };

  private handleContextRestored = () => {
    console.log('WebGL context restored');
  };

  /**
   * Compiles a shader from source code
   * @throws Error with line numbers if compilation fails
   */
  createShader(type: number, source: string): WebGLShader {
    const gl = this.gl;
    const shader = gl.createShader(type);

    if (!shader) {
      throw new Error('Failed to create shader');
    }

    gl.shaderSource(shader, source);
    gl.compileShader(shader);

    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      const info = gl.getShaderInfoLog(shader);
      const shaderType = type === gl.VERTEX_SHADER ? 'vertex' : 'fragment';

      // Format error message with line numbers
      const lines = source.split('\n');
      const numberedSource = lines
        .map((line, i) => `${String(i + 1).padStart(4, ' ')}: ${line}`)
        .join('\n');

      gl.deleteShader(shader);
      throw new Error(
        `Failed to compile ${shaderType} shader:\n${info}\n\nSource:\n${numberedSource}`
      );
    }

    return shader;
  }

  /**
   * Links a shader program from vertex and fragment shaders
   * @throws Error if linking fails
   */
  createProgram(vertexShader: WebGLShader, fragmentShader: WebGLShader): WebGLProgram {
    const gl = this.gl;
    const program = gl.createProgram();

    if (!program) {
      throw new Error('Failed to create program');
    }

    gl.attachShader(program, vertexShader);
    gl.attachShader(program, fragmentShader);
    gl.linkProgram(program);

    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      const info = gl.getProgramInfoLog(program);
      gl.deleteProgram(program);
      throw new Error(`Failed to link program:\n${info}`);
    }

    return program;
  }

  /**
   * Creates a texture with specified dimensions and format
   */
  createTexture(
    width: number,
    height: number,
    internalFormat: number = this.gl.RGBA16F,
    format: number = this.gl.RGBA,
    type: number = this.gl.FLOAT
  ): WebGLTexture {
    const gl = this.gl;
    const texture = gl.createTexture();

    if (!texture) {
      throw new Error('Failed to create texture');
    }

    gl.bindTexture(gl.TEXTURE_2D, texture);

    // Set texture parameters
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

    // Allocate storage
    gl.texImage2D(
      gl.TEXTURE_2D,
      0,
      internalFormat,
      width,
      height,
      0,
      format,
      type,
      null
    );

    gl.bindTexture(gl.TEXTURE_2D, null);

    return texture;
  }

  /**
   * Creates a framebuffer with attached texture
   * @throws Error if framebuffer is not complete
   */
  createFramebuffer(texture: WebGLTexture): WebGLFramebuffer {
    const gl = this.gl;
    const framebuffer = gl.createFramebuffer();

    if (!framebuffer) {
      throw new Error('Failed to create framebuffer');
    }

    gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
    gl.framebufferTexture2D(
      gl.FRAMEBUFFER,
      gl.COLOR_ATTACHMENT0,
      gl.TEXTURE_2D,
      texture,
      0
    );

    const status = gl.checkFramebufferStatus(gl.FRAMEBUFFER);
    if (status !== gl.FRAMEBUFFER_COMPLETE) {
      const statusString = this.getFramebufferStatusString(status);
      gl.deleteFramebuffer(framebuffer);
      throw new Error(`Framebuffer is not complete: ${statusString}`);
    }

    gl.bindFramebuffer(gl.FRAMEBUFFER, null);

    return framebuffer;
  }

  /**
   * Converts framebuffer status code to human-readable string
   */
  private getFramebufferStatusString(status: number): string {
    const gl = this.gl;
    switch (status) {
      case gl.FRAMEBUFFER_INCOMPLETE_ATTACHMENT:
        return 'FRAMEBUFFER_INCOMPLETE_ATTACHMENT';
      case gl.FRAMEBUFFER_INCOMPLETE_MISSING_ATTACHMENT:
        return 'FRAMEBUFFER_INCOMPLETE_MISSING_ATTACHMENT';
      case gl.FRAMEBUFFER_INCOMPLETE_DIMENSIONS:
        return 'FRAMEBUFFER_INCOMPLETE_DIMENSIONS';
      case gl.FRAMEBUFFER_UNSUPPORTED:
        return 'FRAMEBUFFER_UNSUPPORTED';
      case gl.FRAMEBUFFER_INCOMPLETE_MULTISAMPLE:
        return 'FRAMEBUFFER_INCOMPLETE_MULTISAMPLE';
      default:
        return `UNKNOWN_STATUS (${status})`;
    }
  }

  /**
   * Cleanup resources
   */
  dispose() {
    this.canvas.removeEventListener('webglcontextlost', this.handleContextLost);
    this.canvas.removeEventListener('webglcontextrestored', this.handleContextRestored);
  }
}
