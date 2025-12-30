# Watercolor Rendering Engine

## Technical Specification & Implementation Plan

---

# 1. Executive Summary

This document describes the architecture, technical details, and step-by-step implementation plan for a web-based watercolor rendering engine. The engine simulates watercolor physics including pigment diffusion, water flow, wet-on-wet blending, and characteristic edge darkening effects.

## 1.1 Project Goals

- Create a convincing watercolor simulation running in the browser
- Support both interactive painting and programmatic generation
- Implement a recipe-based data structure for reproducible paintings
- Enable generative art through reference image analysis
- Build a custom WebGL rendering engine for educational value and control

## 1.2 Key Characteristics

- **Visual fidelity:** Convincing watercolor appearance rather than physically accurate fluid dynamics
- **Reproducibility:** Recipe-based system with seeded randomness for reproducibility with natural variation
- **Interactivity:** Strokes interact through wet-on-wet blending when applied over undried areas
- **Platform:** Browser-based with WebGL2, primarily targeting desktop

---

# 2. System Architecture

## 2.1 High-Level Architecture

The system consists of four main layers that communicate through well-defined interfaces:

```
┌─────────────────────────────────────────────────────────┐
│                    Browser Client                       │
├─────────────────────────────────────────────────────────┤
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────────┐  │
│  │   UI Layer  │  │  Painting   │  │    Renderer     │  │
│  │  (vanilla   │◄─►│   Model     │◄─►│    (WebGL)      │  │
│  │  JS or lib) │  │  (strokes)  │  │                 │  │
│  └─────────────┘  └─────────────┘  └─────────────────┘  │
│                          ▲                              │
│                          │ serialize/deserialize        │
│                          ▼                              │
│                   ┌─────────────┐                       │
│                   │   Recipe    │                       │
│                   │    JSON     │                       │
│                   └─────────────┘                       │
└─────────────────────────────────────────────────────────┘
```

- **UI Layer:** Handles user input (pointer events), brush controls, and file import/export
- **Painting Model:** Maintains the current state as a collection of strokes with parameters
- **Renderer:** WebGL-based simulation engine that processes strokes and runs physics
- **Recipe Storage:** JSON serialization layer for save/load and reproducibility

## 2.2 Project Structure

```
src/
  core/                 # Rendering engine classes
    WebGLContext.ts     # WebGL2 initialization and utilities
    Simulation.ts       # Main simulation orchestrator
    PigmentBuffer.ts    # Pigment storage and operations
    WetnessBuffer.ts    # Water tracking
    VelocityBuffer.ts   # Flow field computation
  shaders/              # GLSL shader files
    passthrough.vert    # Standard vertex shader
    diffusion.frag      # Water spreading
    advection.frag      # Pigment transport
    velocity.frag       # Flow field from gradients
    drying.frag         # Evaporation and edge darkening
    composite.frag      # Final display compositing
  ui/                   # Interface components
  types/                # TypeScript interfaces
  utils/                # Helpers (PRNG, math)
```

## 2.3 Technology Stack

| Component | Technology | Rationale |
|-----------|------------|-----------|
| Build System | Vite | Fast HMR, native ES modules, easy GLSL import |
| Language | TypeScript | Type safety for complex data structures |
| Graphics API | WebGL2 (raw) | Full control, educational, float textures |
| Shader Language | GLSL ES 3.0 | WebGL2 standard, good tooling |
| PRNG | xorshift128+ | Fast, seedable, good distribution |
| UI | Vanilla JS/TS | Minimal dependencies, simple UI needs |

---

# 3. Data Structures

## 3.1 Recipe Format

The recipe is the central data structure that enables reproducibility. It captures everything needed to recreate a painting:

```typescript
interface Recipe {
  version: string;              // Schema version for compatibility
  canvas: {
    width: number;
    height: number;
    paperType?: string;         // Future: texture identifier
  };
  seed: number;                 // Master seed for all randomness
  strokes: Stroke[];            // Ordered array of strokes
}
```

## 3.2 Stroke Structure

Each stroke captures the path and parameters needed to reproduce it:

```typescript
interface Stroke {
  id: string;                   // Unique identifier
  timestamp: number;            // Relative time for ordering
  path: Point[];                // Sequence of positions
  params: StrokeParams;
}

interface Point {
  x: number;                    // Canvas coordinates (0 to width)
  y: number;                    // Canvas coordinates (0 to height)
  pressure: number;             // 0-1, affects deposit amount
  time: number;                 // Relative time within stroke
}

interface StrokeParams {
  color: { r: number; g: number; b: number };  // RGB, each 0-1
  waterAmount: number;          // 0-1, affects spread distance
  pigmentDensity: number;       // 0-1, affects opacity
  brushRadius: number;          // Pixels
}
```

## 3.3 Reproducibility Mechanism

Reproducibility is achieved through the combination of deterministic stroke order and seeded randomness:

- **Master seed:** The recipe's seed initializes the PRNG before replay begins
- **Stroke ordering:** Timestamps ensure strokes are applied in the same order
- **Deterministic physics:** All simulation randomness (flow perturbations, granulation) draws from the seeded PRNG
- **Natural variation:** Different seeds produce different results while maintaining the same stroke structure

---

# 4. WebGL Rendering Engine

## 4.1 Buffer Architecture

The simulation uses multiple GPU buffers (framebuffer objects with attached textures) to track different aspects of the watercolor state:

### Pigment Buffer (RGBA16F)

| Channel | Content |
|---------|---------|
| R, G, B | Pigment color at each pixel |
| A | Pigment concentration (density) |

**Purpose:** Stores where paint particles have settled on the paper

### Wetness Buffer (RG16F)

| Channel | Content |
|---------|---------|
| R | Water amount (0 = dry, 1 = saturated) |
| G | Drying timer (time since last wetted) |

**Purpose:** Tracks water presence for diffusion and wet-on-wet detection

### Velocity Buffer (RG16F)

| Channel | Content |
|---------|---------|
| R | X component of flow velocity |
| G | Y component of flow velocity |

**Purpose:** Computed from wetness gradients to drive pigment advection

## 4.2 Ping-Pong Rendering

Each buffer that requires iterative updates uses a ping-pong (double-buffer) pattern:

1. Two FBOs are allocated: "front" and "back"
2. Each simulation step reads from front, writes to back
3. After the step, front and back swap roles
4. This avoids read-write conflicts on the same texture

## 4.3 Texture Format Selection

RGBA16F (16-bit floating point) is used for simulation buffers because:

- Values can exceed 0-1 range temporarily during simulation
- Gradients require precision to avoid banding artifacts
- WebGL2 guarantees support via EXT_color_buffer_float

## 4.4 Shader Programs

| Shader | Purpose |
|--------|---------|
| deposit.frag | Blends stroke deposits into pigment and wetness buffers |
| diffusion.frag | Spreads water using Gaussian blur; rate proportional to wetness |
| velocity.frag | Computes velocity field from wetness gradient using Sobel operator |
| advection.frag | Moves pigment along velocity field using semi-Lagrangian method |
| drying.frag | Reduces wetness over time; concentrates pigment at drying edges |
| composite.frag | Blends pigment buffer over paper color for final display |

---

# 5. Physics Simulation

## 5.1 Simulation Loop

Each simulation step executes the following sequence:

1. **Deposit:** If new stroke input exists, rasterize and blend into pigment/wetness buffers
2. **Diffuse:** Spread water outward using Gaussian blur passes
3. **Compute velocity:** Calculate flow direction from wetness gradients
4. **Advect:** Move pigment particles along velocity field
5. **Dry:** Reduce wetness; concentrate pigment at receding water boundaries
6. **Composite:** Render final image to screen

## 5.2 Water Diffusion

Water spreads using a weighted Gaussian blur where the diffusion rate depends on local wetness:

```glsl
newWetness = mix(centerWetness, blurredWetness, diffusionRate * centerWetness)
```

This ensures wet areas spread while dry areas remain stable. The blur is separable (horizontal pass, then vertical pass) for efficiency.

## 5.3 Velocity Field Computation

The velocity field is derived from the wetness gradient using a Sobel operator:

```glsl
// Sample wetness in 3x3 neighborhood
// Apply Sobel kernels for X and Y gradients
gradX = (topRight + 2*right + bottomRight) - (topLeft + 2*left + bottomLeft)
gradY = (bottomLeft + 2*bottom + bottomRight) - (topLeft + 2*top + topRight)
velocity = -normalize(vec2(gradX, gradY)) * magnitude
```

Water flows "downhill" from high wetness to low wetness. Small random perturbations (seeded) add organic variation.

## 5.4 Pigment Advection

Pigment movement uses semi-Lagrangian advection, which traces backward along the velocity field:

```glsl
// For each pixel, find where the pigment came from
sourcePos = currentPos - velocity * deltaTime
newPigment = texture(pigmentBuffer, sourcePos)
```

Advection only occurs where water is present; dry pigment is fixed in place.

## 5.5 Edge Darkening (Cauliflower Effect)

The characteristic dark edges of watercolor are created by pigment accumulation at drying boundaries:

1. Detect drying boundary: pixels where wetness is decreasing and neighbors are drier
2. At boundaries, pigment concentration increases slightly instead of spreading
3. Over many steps, this accumulates visible dark edges

```glsl
// In drying shader
if (isDryingBoundary) {
  pigmentConcentration *= 1.0 + edgeDarkeningFactor;
}
```

## 5.6 Wet-on-Wet Blending

When a stroke is applied over an existing wet area:

1. Sample wetness buffer along stroke path before deposit
2. Where wetness > threshold, mark as wet-on-wet region
3. In wet-on-wet regions: increase diffusion rate, enable color mixing
4. Existing pigment also mobilizes and blends with new pigment

---

# 6. Stroke Rasterization

## 6.1 Path Interpolation

Raw input points are often spaced irregularly. Before rasterization, the path is resampled to uniform spacing:

- Walk along path segments
- Emit a sample point every N pixels (e.g., brushRadius / 4)
- Linearly interpolate pressure between original points

## 6.2 Splat Generation

At each interpolated point, a circular "splat" is deposited:

```javascript
for each pixel in bounding box of splat:
  dist = distance(pixel, splatCenter)
  falloff = smoothstep(brushRadius, 0, dist)
  pigmentDeposit = color * pigmentDensity * pressure * falloff
  waterDeposit = waterAmount * pressure * falloff
```

## 6.3 CPU vs GPU Rasterization

Stroke rasterization can be done on CPU or GPU:

- **CPU approach:** Generate Float32Array, upload as texture, blend via shader. Simpler, good for initial implementation.
- **GPU approach:** Render splats as instanced quads or point sprites. Faster for many splats, more complex setup.

The implementation plan starts with CPU rasterization for clarity.

---

# 7. Generative Features

## 7.1 Reference Image Analysis

When a reference image is provided, it can guide stroke generation:

- **Color sampling:** Sample average color in a region to determine stroke color
- **Dominant colors:** Extract palette using k-means or histogram analysis
- **Edge detection:** Sobel/Canny edges suggest stroke paths along contours

## 7.2 Stroke Generation Algorithm

Basic generation follows this pattern:

1. **Select starting point:** Random, weighted by edge strength or uncovered area
2. **Sample color:** From reference image at starting point
3. **Generate path:** Follow edge direction, random walk, or curved trajectory
4. **Set parameters:** Water/pigment based on region lightness or user settings

## 7.3 Coverage Tracking

To avoid over-painting and ensure complete coverage:

- Maintain a coverage map (binary or grayscale)
- Weight starting point selection toward uncovered areas
- Stop generation when coverage exceeds threshold (e.g., 95%)

---

# 8. Random Number Generation

## 8.1 xorshift128+ Implementation

A seedable PRNG is essential for reproducibility. xorshift128+ offers good quality and speed:

```typescript
class XorShift128Plus {
  private state: [bigint, bigint];

  constructor(seed: number) {
    // Initialize state from seed using splitmix64
    this.state = this.initializeState(seed);
  }

  next(): number {
    let [s0, s1] = this.state;
    const result = s0 + s1;
    s1 ^= s0;
    this.state = [
      ((s0 << 24n) | (s0 >> 40n)) ^ s1 ^ (s1 << 16n),
      (s1 << 37n) | (s1 >> 27n)
    ];
    return Number(result & 0x1fffffffffffffn) / 0x20000000000000;
  }

  random(): number { return this.next(); }
  
  randomRange(min: number, max: number): number {
    return min + this.next() * (max - min);
  }
  
  randomGaussian(): number {
    // Box-Muller transform
    const u1 = this.next();
    const u2 = this.next();
    return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
  }
}
```

## 8.2 Usage Guidelines

- Create a single global RNG instance
- Reset with recipe seed before replay
- All simulation randomness must use this RNG (no Math.random())
- For GPU noise, either upload RNG-generated texture or use deterministic shader noise

---

# 9. Step-by-Step Implementation Plan

The following sections provide a detailed implementation plan with verifiable checkpoints for each step.

---

## Phase 1: Project Foundation

### Step 1.1: Project Setup

**Tasks:**
- Initialize project with Vite and TypeScript
- Set up folder structure: src/core, src/shaders, src/ui, src/types, src/utils
- Configure Vite to import GLSL files as strings
- Create basic HTML with a canvas element

**Verification:**
- [ ] `npm run dev` starts dev server without errors
- [ ] Canvas element visible in browser at specified dimensions
- [ ] Can import a `.glsl` file and log its contents to console

---

### Step 1.2: WebGL2 Context and Utilities

**Tasks:**
- Create `WebGLContext` class that initializes WebGL2 from canvas
- Write utility functions:
  - `createShader(gl, type, source)` → compiles shader, throws on error with line numbers
  - `createProgram(gl, vertexShader, fragmentShader)` → links program
  - `createTexture(gl, width, height, format)` → creates empty texture
  - `createFramebuffer(gl, texture)` → creates FBO attached to texture
- Handle context loss gracefully (log warning for now)

**Verification:**
- [ ] WebGL2 context obtained (check `gl instanceof WebGL2RenderingContext`)
- [ ] Test shader compiles successfully (simple passthrough)
- [ ] Intentionally broken shader throws error with readable message
- [ ] Can create a 512x512 RGBA texture without errors
- [ ] FBO status is `FRAMEBUFFER_COMPLETE`

---

### Step 1.3: Fullscreen Quad Rendering

**Tasks:**
- Create vertex buffer for fullscreen quad (two triangles, clip space coordinates)
- Write passthrough vertex shader (just passes through position and UVs)
- Write simple fragment shader that outputs a solid color
- Create render function that draws quad to screen

**Verification:**
- [ ] Canvas fills with the solid color specified in fragment shader
- [ ] Changing color in shader and refreshing shows new color
- [ ] Fragment shader can use UV coordinates (verify with gradient: `gl_FragColor = vec4(uv, 0.0, 1.0)` shows red-green gradient)

---

### Step 1.4: Render-to-Texture Pipeline

**Tasks:**
- Create a ping-pong buffer class (two FBOs that swap roles for iterative processing)
- Write shader that reads from a texture and writes to another
- Implement `renderToTexture(fbo, shader)` function
- Implement `renderToScreen(texture, shader)` function

**Verification:**
- [ ] Can render solid color to FBO, then display that FBO's texture on screen (should see same color)
- [ ] Can modify texture contents via shader (e.g., invert colors) and see result
- [ ] Ping-pong swap works: render A→B, then B→A, verify no errors and content persists

---

## Phase 2: Basic Stroke Rendering

### Step 2.1: Stroke Data Structure

**Tasks:**
- Define TypeScript interfaces: `Recipe`, `Stroke`, `Point`, `StrokeParams`
- Create `PaintingModel` class that holds current recipe state
- Implement `addStroke(stroke)`, `getStrokes()`, `clear()`
- Implement `serialize()` → JSON string and `deserialize(json)` → Recipe

**Verification:**
- [ ] Can create a stroke programmatically and add to model
- [ ] `serialize()` output is valid JSON containing all stroke data
- [ ] `deserialize(serialize(model))` produces equivalent model (round-trip test)
- [ ] Strokes maintain insertion order

---

### Step 2.2: Seedable Random Number Generator

**Tasks:**
- Implement xorshift128+ PRNG with seed initialization
- Methods: `random()` → 0-1 float, `randomRange(min, max)`, `randomGaussian()`
- Create global `RNG` instance that resets with recipe seed

**Verification:**
- [ ] Same seed produces identical sequence of 1000 numbers
- [ ] Different seeds produce different sequences
- [ ] `randomRange(5, 10)` always returns values in [5, 10]
- [ ] `randomGaussian()` distribution looks roughly normal (generate 10000, check mean ≈ 0, stddev ≈ 1)

---

### Step 2.3: Stroke Rasterization on CPU

**Tasks:**
- Write function `rasterizeStroke(stroke, width, height)` → Float32Array of deposits
- Interpolate between path points based on distance (not time)
- At each interpolated point, deposit a circular "splat" with:
  - Radius from `brushRadius`
  - Intensity from `pressure * pigmentDensity`
- Output array has 4 channels: R, G, B (pigment color), A (water amount)

**Verification:**
- [ ] Single-point stroke produces circular deposit centered at that point
- [ ] Two-point stroke produces connected line of deposits
- [ ] Higher pressure = brighter/more opaque deposit
- [ ] Deposit values are in expected range (0-1)
- [ ] Visual test: upload array to texture, display on screen, see brush stroke shape

---

### Step 2.4: Pigment Buffer Initialization

**Tasks:**
- Create `PigmentBuffer` class managing an FBO with RGBA16F texture
- Method `depositStroke(stroke)`: rasterize stroke, upload to GPU, blend into buffer
- Write shader for blending: new deposit adds to existing (with clamping)
- Method `clear()`: reset buffer to transparent

**Verification:**
- [ ] After depositing one stroke, buffer contains non-zero values at stroke location
- [ ] After `clear()`, buffer is all zeros
- [ ] Multiple strokes accumulate (second stroke adds to first, not replaces)
- [ ] Visual: render buffer to screen, see colored strokes on transparent background

---

### Step 2.5: Basic Compositing to Screen

**Tasks:**
- Write compositing shader: blend pigment buffer over paper color (white)
- Use premultiplied alpha or appropriate blend equation
- Handle pigment concentration → opacity mapping (denser = more opaque)

**Verification:**
- [ ] Single stroke appears as colored mark on white background
- [ ] Low pigment density appears more transparent
- [ ] Overlapping strokes show color mixing/darkening
- [ ] Screenshot matches expected appearance for test strokes

---

## Phase 3: Water Simulation

### Step 3.1: Wetness Buffer

**Tasks:**
- Create `WetnessBuffer` class (RGBA16F texture)
  - R = water amount
  - G = drying timer (time since deposited)
  - B, A = reserved for future use
- Modify stroke deposit to also deposit water based on `waterAmount` param
- Write drying shader: each frame, reduce water amount based on drying timer

**Verification:**
- [ ] Fresh stroke has high water value at stroke location
- [ ] Water value decreases over successive simulation steps
- [ ] After N steps (configurable), water reaches zero (fully dry)
- [ ] Dry areas don't spontaneously become wet

---

### Step 3.2: Water Diffusion

**Tasks:**
- Write diffusion shader using Gaussian blur (separable: horizontal + vertical passes)
- Water spreads from wet areas to adjacent dry areas
- Diffusion rate proportional to water amount (more water = spreads faster)
- Boundary condition: no wrap-around, edges act as barriers

**Verification:**
- [ ] Point deposit of water spreads outward over simulation steps
- [ ] Spread is roughly circular (isotropic)
- [ ] Higher initial water amount spreads further before drying
- [ ] Water doesn't leak past canvas edges

---

### Step 3.3: Velocity Field Computation

**Tasks:**
- Create `VelocityBuffer` (RG16F texture, R = x velocity, G = y velocity)
- Write shader to compute velocity from wetness gradient:
  - Sample wetness in 4 directions
  - Velocity points from high wetness toward low wetness (flow downhill)
  - Magnitude proportional to gradient steepness
- Add small random perturbation (using noise or RNG-seeded texture) for organic look

**Verification:**
- [ ] Circular water deposit produces outward-pointing velocity field
- [ ] Velocity magnitude is highest at edges of wet area
- [ ] Velocity is ~zero in uniformly wet areas and dry areas
- [ ] Visual: render velocity as color (R = x, G = y), see expected pattern

---

### Step 3.4: Pigment Advection

**Tasks:**
- Write advection shader: move pigment in direction of velocity field
- Use semi-Lagrangian advection (trace backward, sample source)
- Pigment only moves where there's water (dry pigment stays put)
- Advection strength proportional to water amount

**Verification:**
- [ ] Pigment deposited in center of wet area moves outward over time
- [ ] Pigment in dry area doesn't move even with nearby velocity
- [ ] After water dries, pigment stops moving and stays fixed
- [ ] No pigment lost or gained (conservation, within floating point tolerance)

---

### Step 3.5: Edge Darkening (Cauliflower Effect)

**Tasks:**
- Track wetness boundary: where water is evaporating (was wet, becoming dry)
- At boundary, pigment accumulates (concentrate instead of diffusing outward)
- Implement as: when drying, push pigment toward center of wet area slightly, causing buildup at edges
- Alternative: multiply pigment by factor > 1 at drying boundary

**Verification:**
- [ ] Dried circular wash has darker edges than center
- [ ] Effect is more pronounced with higher water amount
- [ ] Edge darkness forms organically as water recedes (not artificially sharp)
- [ ] Compare with reference watercolor images for plausibility

---

## Phase 4: Stroke Interaction

### Step 4.1: Wet-on-Wet Detection

**Tasks:**
- Before depositing new stroke, sample wetness buffer along stroke path
- Classify stroke regions as: wet-on-dry (existing area is dry) or wet-on-wet (existing area is wet)
- Pass this classification to simulation

**Verification:**
- [ ] Stroke on blank canvas detected as 100% wet-on-dry
- [ ] Stroke over fresh (undried) stroke detected as wet-on-wet
- [ ] Stroke over dried area detected as wet-on-dry
- [ ] Partially overlapping strokes correctly identify both regions

---

### Step 4.2: Wet-on-Wet Blending

**Tasks:**
- In wet-on-wet regions:
  - New pigment diffuses faster and further into existing wet area
  - Existing pigment also mobilizes and blends with new pigment
  - Colors mix (simulate via pigment averaging or more sophisticated model)
- Increase diffusion rate temporarily in affected area

**Verification:**
- [ ] Blue stroke over wet yellow stroke produces green blending at overlap
- [ ] Blending is soft and organic, not hard-edged
- [ ] Blue stroke over dry yellow stroke does not blend (layers instead)
- [ ] Amount of blending correlates with wetness level

---

### Step 4.3: Simulation Timing and Stepping

**Tasks:**
- Create `Simulation` class that orchestrates buffers and shaders
- Method `step(deltaTime)`: advance simulation by time increment
- Method `addStroke(stroke)`: deposit stroke, mark affected area for active simulation
- Method `runUntilDry()`: step until all water is evaporated (for batch/recipe replay)
- Track which regions are active (have water) to potentially optimize

**Verification:**
- [ ] `step()` advances drying and diffusion correctly
- [ ] `runUntilDry()` terminates (doesn't infinite loop)
- [ ] After `runUntilDry()`, wetness buffer is all zeros
- [ ] Adding stroke during simulation works correctly (doesn't corrupt state)

---

## Phase 5: Recipe System and Replay

### Step 5.1: Complete Recipe Serialization

**Tasks:**
- Finalize `Recipe` JSON schema with version field
- Include canvas dimensions, seed, and all strokes with full parameters
- Write JSON schema validation (optional but helpful)
- Implement export: current painting state → Recipe JSON

**Verification:**
- [ ] Exported JSON is valid and human-readable
- [ ] All stroke parameters present in output
- [ ] Large recipe (100+ strokes) exports without error
- [ ] JSON size is reasonable (not bloated)

---

### Step 5.2: Recipe Replay

**Tasks:**
- Implement `replayRecipe(recipe)`:
  - Reset RNG with recipe seed
  - Clear all buffers
  - For each stroke in order: deposit stroke, run simulation until next stroke timestamp (or until dry if last)
- Handle stroke timing: strokes have relative timestamps indicating when they were made

**Verification:**
- [ ] Replaying same recipe twice produces identical final image (pixel-compare)
- [ ] Replaying with different seed produces different result (natural variation)
- [ ] Strokes applied in correct order
- [ ] Wet-on-wet interactions reproduced correctly (timing-dependent)

---

### Step 5.3: Recipe Import/Export UI

**Tasks:**
- Add "Export Recipe" button → downloads JSON file
- Add "Import Recipe" button → file picker, loads and replays
- Add "Export PNG" button → renders current state to PNG download
- Show recipe metadata (stroke count, canvas size) in UI

**Verification:**
- [ ] Export produces downloadable .json file
- [ ] Import of exported file reproduces painting
- [ ] Invalid JSON shows user-friendly error
- [ ] PNG export matches canvas appearance

---

## Phase 6: Interactive Painting

### Step 6.1: Mouse/Pointer Input Capture

**Tasks:**
- Capture pointer events on canvas: down, move, up
- Convert screen coordinates to canvas coordinates (handle DPI, canvas scaling)
- Collect points with timestamps during drag
- Calculate pressure (use PointerEvent.pressure if available, else simulate from speed)

**Verification:**
- [ ] Console logs correct canvas coordinates when clicking corners
- [ ] Coordinates are consistent regardless of browser zoom
- [ ] Points collected at reasonable density during fast drag
- [ ] Pressure values vary (if using speed simulation: fast = low pressure, slow = high)

---

### Step 6.2: Live Stroke Creation

**Tasks:**
- While dragging: accumulate points into current stroke
- On pointer up: finalize stroke, add to model, deposit into simulation
- Expose current brush settings in UI (color picker, water amount slider, brush size slider)
- Show brush cursor preview

**Verification:**
- [ ] Drawing on canvas produces visible stroke
- [ ] Stroke appears with selected color and size
- [ ] Multiple strokes can be drawn and all appear
- [ ] Stroke is added to recipe (check serialization includes it)

---

### Step 6.3: Real-time Simulation Display

**Tasks:**
- Run simulation steps each frame while there's active water
- Render current state to screen after each step
- Balance step rate: enough to see spreading, not so fast it's instant
- Add "pause simulation" toggle for debugging

**Verification:**
- [ ] Can watch paint spread after making stroke
- [ ] Edges darken visibly as paint dries
- [ ] Wet-on-wet blending visible when painting over wet area
- [ ] Pause stops simulation, resume continues

---

### Step 6.4: Undo/Redo

**Tasks:**
- Maintain stroke history stack
- Undo: remove last stroke from model, re-replay entire recipe from start
- Redo: re-add stroke, continue simulation
- Keyboard shortcuts: Ctrl+Z / Ctrl+Shift+Z

**Verification:**
- [ ] Undo removes last stroke visually
- [ ] Multiple undos work (back to blank canvas)
- [ ] Redo restores strokes
- [ ] Undo/redo after wet-on-wet stroke correctly recalculates blending

---

## Phase 7: Generative Features

### Step 7.1: Reference Image Loading

**Tasks:**
- Add UI to upload reference image
- Display reference image alongside or behind canvas (adjustable opacity)
- Resize/position reference to fit canvas
- Store reference as pixel data for analysis

**Verification:**
- [ ] Can upload JPG/PNG reference image
- [ ] Reference displays correctly scaled
- [ ] Opacity slider works
- [ ] Reference pixel data accessible (can log color at specific coordinate)

---

### Step 7.2: Color Sampling from Reference

**Tasks:**
- Implement `sampleRegionColor(x, y, radius)` → average color in region of reference
- Implement `sampleDominantColors(n)` → extract n most common colors from reference
- Use for suggesting palette or auto-picking stroke colors

**Verification:**
- [ ] Sampling red region returns approximately red
- [ ] Dominant color extraction on simple image (e.g., French flag) returns blue, white, red
- [ ] Handles edge cases (sampling outside image returns transparent/default)

---

### Step 7.3: Edge Detection for Stroke Guidance

**Tasks:**
- Implement basic edge detection (Sobel or Canny) on reference image
- Output edge map as texture or array
- Edges suggest where strokes might go (contours)

**Verification:**
- [ ] Simple shapes (circle, square) produce edges at boundaries
- [ ] Photo produces edges at major contours
- [ ] Edge strength varies (strong edges at high contrast areas)

---

### Step 7.4: Stroke Generation Algorithm

**Tasks:**
- Implement basic stroke generator:
  1. Pick random starting point (weighted by edge strength or uncovered areas)
  2. Sample color from reference at that point
  3. Generate path: follow edge direction or random walk, length based on parameters
  4. Set water/pigment parameters (could vary by region lightness)
- Add "Generate N strokes" function

**Verification:**
- [ ] Generated strokes roughly follow reference image features
- [ ] Colors approximate reference colors
- [ ] Multiple runs with same seed produce same strokes
- [ ] Adjusting generation parameters changes output meaningfully

---

### Step 7.5: Iterative Generation with Feedback

**Tasks:**
- Implement coverage map: track which canvas areas have paint
- Generation prioritizes uncovered areas
- Add "Generate until covered" mode (stops when coverage > threshold)
- Allow user to generate, then manually add strokes, then generate more

**Verification:**
- [ ] Coverage map correctly identifies painted vs unpainted areas
- [ ] Generation fills gaps over iterations
- [ ] "Generate until covered" terminates
- [ ] Manual strokes affect subsequent generation (aren't painted over excessively)

---

## Phase 8: Polish and Extras

### Step 8.1: Paper Texture (Optional Enhancement)

**Tasks:**
- Create or load paper texture (grayscale, tileable)
- Modify diffusion to be influenced by texture (paint settles in texture valleys)
- Modify final composite to show texture in unpainted areas

**Verification:**
- [ ] Texture visible in white areas of painting
- [ ] Paint shows subtle texture variation
- [ ] Different texture images produce different effects

---

### Step 8.2: Performance Optimization

**Tasks:**
- Profile simulation step time
- Skip simulation steps for fully dry canvas
- Use lower resolution for simulation buffers if needed, upscale for display
- Batch shader uniform updates

**Verification:**
- [ ] Stable 30+ FPS during active simulation at 1024x1024
- [ ] Idle (dry) canvas uses minimal CPU/GPU
- [ ] Large stroke count (500+) doesn't cause significant slowdown

---

### Step 8.3: UI Polish

**Tasks:**
- Clean, minimal interface for brush controls
- Visual feedback for current tool state
- Loading indicator during recipe replay
- Error handling with user-friendly messages

**Verification:**
- [ ] All controls are labeled and usable
- [ ] No console errors during normal use
- [ ] Errors (e.g., invalid file) show helpful message, don't crash

---

### Step 8.4: Documentation and Examples

**Tasks:**
- Write README with setup instructions
- Document recipe JSON format
- Include 3-5 example recipe files
- Code comments for complex algorithms (diffusion, advection, edge darkening)

**Verification:**
- [ ] Fresh clone + `npm install` + `npm run dev` works
- [ ] Example recipes load and replay correctly
- [ ] Recipe format documented accurately

---

# 10. Implementation Summary

| Phase | Steps | Key Milestone |
|-------|-------|---------------|
| 1 | 1.1–1.4 | Render textured quad via FBO pipeline |
| 2 | 2.1–2.5 | Static strokes visible on canvas |
| 3 | 3.1–3.5 | Paint spreads and dries with edge darkening |
| 4 | 4.1–4.3 | Wet-on-wet blending works |
| 5 | 5.1–5.3 | Recipe export/import with deterministic replay |
| 6 | 6.1–6.4 | Interactive painting with undo/redo |
| 7 | 7.1–7.5 | Generate strokes from reference image |
| 8 | 8.1–8.4 | Polished, documented, performant application |

---

# Appendix A: Shader Pseudocode

## A.1 Diffusion Shader

```glsl
// diffusion.frag
uniform sampler2D u_wetness;
uniform vec2 u_texelSize;
uniform float u_diffusionRate;

void main() {
  vec2 uv = gl_FragCoord.xy * u_texelSize;
  float center = texture(u_wetness, uv).r;
  
  // Sample neighbors (3x3 Gaussian weights)
  float sum = center * 0.25;
  sum += texture(u_wetness, uv + vec2(-1, 0) * u_texelSize).r * 0.125;
  sum += texture(u_wetness, uv + vec2( 1, 0) * u_texelSize).r * 0.125;
  sum += texture(u_wetness, uv + vec2( 0,-1) * u_texelSize).r * 0.125;
  sum += texture(u_wetness, uv + vec2( 0, 1) * u_texelSize).r * 0.125;
  // ... corners with weight 0.0625
  
  // Mix based on wetness (wet areas diffuse more)
  float newWetness = mix(center, sum, u_diffusionRate * center);
  gl_FragColor = vec4(newWetness, 0.0, 0.0, 1.0);
}
```

## A.2 Advection Shader

```glsl
// advection.frag
uniform sampler2D u_pigment;
uniform sampler2D u_velocity;
uniform sampler2D u_wetness;
uniform vec2 u_texelSize;
uniform float u_deltaTime;

void main() {
  vec2 uv = gl_FragCoord.xy * u_texelSize;
  vec2 vel = texture(u_velocity, uv).rg;
  float wet = texture(u_wetness, uv).r;
  
  // Semi-Lagrangian: trace backward
  vec2 sourceUV = uv - vel * u_deltaTime * wet;
  
  // Sample pigment from source location
  vec4 pigment = texture(u_pigment, sourceUV);
  
  gl_FragColor = pigment;
}
```

## A.3 Edge Darkening Shader

```glsl
// drying.frag (edge darkening portion)
uniform sampler2D u_pigment;
uniform sampler2D u_wetness;
uniform sampler2D u_prevWetness;
uniform vec2 u_texelSize;
uniform float u_edgeDarkenFactor;

void main() {
  vec2 uv = gl_FragCoord.xy * u_texelSize;
  float currentWet = texture(u_wetness, uv).r;
  float prevWet = texture(u_prevWetness, uv).r;
  vec4 pigment = texture(u_pigment, uv);
  
  // Detect drying boundary
  float dryingRate = max(0.0, prevWet - currentWet);
  float neighborAvg = /* avg of 4 neighbors wetness */;
  float isBoundary = step(neighborAvg, currentWet) * dryingRate;
  
  // Concentrate pigment at boundary
  pigment.a *= 1.0 + isBoundary * u_edgeDarkenFactor;
  
  gl_FragColor = pigment;
}
```

---

# Appendix B: Example Recipe JSON

```json
{
  "version": "1.0.0",
  "canvas": {
    "width": 1024,
    "height": 768
  },
  "seed": 42,
  "strokes": [
    {
      "id": "stroke-001",
      "timestamp": 0,
      "path": [
        { "x": 100, "y": 200, "pressure": 0.8, "time": 0 },
        { "x": 150, "y": 220, "pressure": 0.9, "time": 50 },
        { "x": 200, "y": 210, "pressure": 0.7, "time": 100 }
      ],
      "params": {
        "color": { "r": 0.2, "g": 0.4, "b": 0.8 },
        "waterAmount": 0.7,
        "pigmentDensity": 0.5,
        "brushRadius": 20
      }
    },
    {
      "id": "stroke-002",
      "timestamp": 500,
      "path": [
        { "x": 300, "y": 150, "pressure": 0.6, "time": 0 },
        { "x": 350, "y": 180, "pressure": 0.8, "time": 80 },
        { "x": 400, "y": 160, "pressure": 0.5, "time": 150 }
      ],
      "params": {
        "color": { "r": 0.9, "g": 0.7, "b": 0.1 },
        "waterAmount": 0.5,
        "pigmentDensity": 0.6,
        "brushRadius": 15
      }
    }
  ]
}
```

---

# Appendix C: References and Resources

## C.1 Academic Papers

- Curtis, C. J., et al. "Computer-Generated Watercolor." SIGGRAPH 1997
- Chu, N. S., and Tai, C. L. "Real-Time Painting with an Expressive Virtual Chinese Brush." IEEE CG&A 2004
- Van Laerhoven, T., and Van Reeth, F. "Real-time simulation of watery paint." Computer Animation and Virtual Worlds 2005

## C.2 Technical Resources

- WebGL2 Fundamentals: https://webgl2fundamentals.org
- GPU Gems Chapter on Fluid Simulation
- Vite Documentation: https://vitejs.dev

## C.3 Inspiration Projects

- Corel Painter watercolor brushes
- Rebelle by Escape Motions
- Procreate wet paint simulation
