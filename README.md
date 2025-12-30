# Watercolor Rendering Engine

A web-based watercolor simulation engine built with WebGL2 and TypeScript.

## Quick Start

```bash
npm install
npm run dev
```

Open your browser to `http://localhost:5173/` and check the console for verification messages.

## Project Status

### Phase 1: Project Foundation ✓ COMPLETE

- **Step 1.1: Project Setup** ✓
  - Vite + TypeScript build system configured
  - GLSL shader file imports enabled via vite-plugin-glsl
  - Project folder structure created (src/core, src/shaders, src/ui, src/types, src/utils)
  - Basic HTML with 1024x768 canvas

- **Step 1.2: WebGL2 Context and Utilities** ✓
  - `WebGLContext` class with WebGL2 initialization
  - `createShader()` with error reporting and line numbers
  - `createProgram()` for shader linking
  - `createTexture()` for RGBA16F float textures
  - `createFramebuffer()` with completeness validation
  - Context loss handling

- **Step 1.3: Fullscreen Quad Rendering** ✓
  - `QuadRenderer` class for fullscreen quad rendering
  - Passthrough vertex shader (procedural vertex generation)
  - Solid color fragment shader
  - UV gradient fragment shader for testing
  - Uniform system for shader parameters

- **Step 1.4: Render-to-Texture Pipeline** ✓
  - `PingPongBuffer` class for iterative GPU operations
  - Double-buffered framebuffers with automatic swapping
  - Texture sampling and invert shaders for testing
  - Pixel readback functionality
  - Full render-to-FBO and FBO-to-screen pipeline working

## Tech Stack

- **Build System:** Vite 6.0
- **Language:** TypeScript 5.6
- **Graphics API:** WebGL2
- **Shader Language:** GLSL ES 3.0
- **Extensions:** EXT_color_buffer_float (for float textures)

## Project Structure

```
src/
  core/               # Rendering engine classes
    WebGLContext.ts   # WebGL2 initialization and utilities
    QuadRenderer.ts   # Fullscreen quad rendering
    PingPongBuffer.ts # Ping-pong framebuffer management
  shaders/            # GLSL shader files
    passthrough.vert  # Standard vertex shader
    solidColor.frag   # Solid color output
    uvGradient.frag   # UV visualization
    textureSample.frag # Texture passthrough
    invert.frag       # Color inversion (for testing)
  types/              # TypeScript type definitions
    glsl.d.ts         # GLSL module declarations
  ui/                 # (Future) UI components
  utils/              # (Future) Utility functions
```

## Verification Tests

The current implementation runs a series of automated tests on startup:

1. WebGL2 context initialization with EXT_color_buffer_float
2. Shader compilation and program linking
3. RGBA16F texture creation
4. Framebuffer creation and completeness check
5. Fullscreen quad rendering to screen
6. Render-to-texture pipeline (FBO rendering)
7. Ping-pong buffer swapping (double inversion test)
8. Pixel readback from framebuffer

All tests are logged to the browser console.

## Visual Verification

The canvas displays a sequence of images:
1. **Solid blue** (1.5s) - Tests direct screen rendering
2. **Red-green gradient** (1.5s) - Tests FBO rendering and display
3. **Restored gradient** - Tests ping-pong double inversion

If you see these three stages, Phase 1 is working correctly!

## Next Steps: Phase 2

Phase 2 will implement basic stroke rendering:
- Stroke data structures (Recipe, Stroke, Point, StrokeParams)
- Seedable random number generator (xorshift128+)
- CPU-based stroke rasterization
- Pigment buffer initialization
- Basic compositing to screen

## Development

```bash
npm run dev      # Start dev server with hot reload
npm run build    # Build for production
npm run preview  # Preview production build
```

## License

See specification document for project details and implementation plan.
