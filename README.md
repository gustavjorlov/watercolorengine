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
### Phase 2: Basic Stroke Rendering ✓ COMPLETE

**Current Status:** Phase 2 complete - Strokes can be created, rasterized, and displayed on screen!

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

### Phase 2: Current Display

The canvas now displays **7 watercolor test patterns** demonstrating various features:

1. **Red curved stroke** (top-left) - Pressure variation
2. **Blue diagonal stroke** (left-center) - Multi-point interpolation
3. **Yellow/orange overlapping circles** (top-center) - Accumulation
4. **Purple thin stroke** (upper-center) - Small brush & transparency
5. **Green horizontal stroke** (bottom) - Pressure variance
6. **Teal large splatter** (right-center) - Large radius
7. **Dark red detail** (top-right) - Fine detail & high density

### How to Verify

1. Open http://localhost:5173/ in Chrome
2. Open DevTools Console (F12) for verification logs
3. See **VISUAL_TESTS.md** for detailed test descriptions
4. See **VISUAL_VERIFICATION.md** for inspection checklist

**Quick Check:** You should see all 7 strokes with smooth gradients, no hard edges, and visible pressure variation on strokes #1 and #5.

### Phase 2: Basic Stroke Rendering ✓ COMPLETE

- **Step 2.1: Stroke Data Structures** ✓
  - TypeScript interfaces: Recipe, Stroke, Point, StrokeParams, Color, CanvasConfig
  - PaintingModel class with serialize/deserialize
  - Full JSON round-trip support for reproducibility

- **Step 2.2: Seedable Random Number Generator** ✓
  - xorshift128+ PRNG implementation
  - Deterministic sequences from seed
  - random(), randomRange(), randomGaussian() methods
  - Global RNG instance management

- **Step 2.3: CPU Stroke Rasterization** ✓
  - Path interpolation with uniform spacing
  - Circular splat generation with smoothstep falloff
  - Bounding box optimization
  - Float32Array output (RGBA: pigment + water)

- **Step 2.4: Pigment Buffer** ✓
  - RGBA16F ping-pong buffer for pigment storage
  - depositStroke() with GPU blending
  - Deposit shader for additive accumulation
  - clear() method

- **Step 2.5: Basic Compositing** ✓
  - Composite shader: pigment over paper
  - Concentration-to-opacity mapping
  - Alpha blending over white background
  - Visible strokes on screen

## Next Steps: Phase 3

Phase 3 will implement water simulation:
- Wetness buffer tracking
- Water diffusion (Gaussian blur)
- Velocity field computation (Sobel gradients)
- Pigment advection (semi-Lagrangian)
- Edge darkening (cauliflower effect)

## Development

```bash
npm run dev      # Start dev server with hot reload
npm run build    # Build for production
npm run preview  # Preview production build
```

## License

See specification document for project details and implementation plan.
