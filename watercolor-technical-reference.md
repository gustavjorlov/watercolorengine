# Watercolor Engine - Technical Reference

## Implementation Progress Tracking

**IMPORTANT:** As each implementation step is completed, check off the verification boxes in `watercolor-engine-specification.md`. This provides a clear visual record of progress through the implementation plan.

Example:
```markdown
- [ ] Verification item  →  - [x] Verification item
```

After completing each phase/step, update the checkboxes to track what has been verified and tested.

---

## Visual Verification with Chrome DevTools MCP

**CRITICAL:** Verify implementation progress as frequently as possible using the Chrome DevTools MCP server. This is a browser-based watercolor rendering engine - visual verification is essential and MUST be done before marking any verification checkboxes complete.

### When to Use Chrome DevTools MCP

1. **After every rendering change** - Check canvas output matches expectations
2. **During shader development** - Verify colors, gradients, and effects are correct
3. **When implementing new features** - Ensure visual appearance is as intended
4. **During debugging** - Inspect WebGL state, textures, and framebuffers
5. **Before marking verification complete** - Confirm all visual tests pass

### Automated Verification Workflow

When Chrome DevTools MCP is available, use this workflow:

```javascript
// 1. Navigate to the dev server
await mcp__chrome-devtools__navigate_page({ url: "http://localhost:5173/" });

// 2. Take screenshot to verify visual output
await mcp__chrome-devtools__take_screenshot();

// 3. Check console for verification messages
await mcp__chrome-devtools__list_console_messages();

// 4. Get specific console message details if needed
await mcp__chrome-devtools__get_console_message({ id: "message-id" });

// 5. Evaluate JavaScript to inspect state
await mcp__chrome-devtools__evaluate_script({
  script: "console.log('Canvas:', document.getElementById('canvas'))"
});
```

### Manual Verification (when MCP unavailable)

If Chrome DevTools MCP is not available:
1. Manually open http://localhost:5173/ in Chrome
2. Open DevTools (F12 or Cmd+Option+I)
3. Check Console tab for verification logs
4. Visually inspect canvas output
5. Take manual screenshots if needed
6. Document results in verification notes

### Standard Verification Checklist

For each implementation step:
- [ ] Browser loads without errors
- [ ] Canvas displays expected visual output
- [ ] Console shows verification messages with ✓ marks
- [ ] No WebGL errors in console
- [ ] Visual output matches specification description
- [ ] Screenshot taken (if visual feature)
- [ ] Checkpoint checkbox marked in specification

**DO NOT** mark verification checkboxes without actually viewing the output in the browser. Visual confirmation is mandatory for this graphics-heavy project.

---

## System Architecture

### High-Level Overview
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

### Technology Stack
- **Build System:** Vite (Fast HMR, native ES modules, easy GLSL import)
- **Language:** TypeScript (Type safety for complex data structures)
- **Graphics API:** WebGL2 (raw) (Full control, float textures)
- **Shader Language:** GLSL ES 3.0
- **PRNG:** xorshift128+ (Fast, seedable, good distribution)

---

## Core Data Structures

### Recipe Format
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

### Stroke Structure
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

### Reproducibility Mechanism
- **Master seed:** Recipe's seed initializes PRNG before replay
- **Stroke ordering:** Timestamps ensure same application order
- **Deterministic physics:** All simulation randomness uses seeded PRNG
- **Natural variation:** Different seeds produce different results with same strokes

---

## WebGL Buffer Architecture

### Pigment Buffer (RGBA16F)
| Channel | Content |
|---------|---------|
| R, G, B | Pigment color at each pixel |
| A | Pigment concentration (density) |

**Purpose:** Stores where paint particles have settled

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

### Ping-Pong Rendering Pattern
1. Two FBOs allocated: "front" and "back"
2. Each simulation step reads from front, writes to back
3. After step, front and back swap roles
4. Avoids read-write conflicts on same texture

### Texture Format
- **RGBA16F** (16-bit floating point) used because:
  - Values can exceed 0-1 range temporarily
  - Gradients require precision to avoid banding
  - WebGL2 guarantees support via EXT_color_buffer_float

---

## Shader Programs

| Shader | Purpose |
|--------|---------|
| deposit.frag | Blends stroke deposits into pigment and wetness buffers |
| diffusion.frag | Spreads water using Gaussian blur; rate proportional to wetness |
| velocity.frag | Computes velocity field from wetness gradient using Sobel operator |
| advection.frag | Moves pigment along velocity field using semi-Lagrangian method |
| drying.frag | Reduces wetness over time; concentrates pigment at drying edges |
| composite.frag | Blends pigment buffer over paper color for final display |

---

## Physics Simulation

### Simulation Loop Sequence
1. **Deposit:** Rasterize new stroke and blend into pigment/wetness buffers
2. **Diffuse:** Spread water outward using Gaussian blur passes
3. **Compute velocity:** Calculate flow direction from wetness gradients
4. **Advect:** Move pigment particles along velocity field
5. **Dry:** Reduce wetness; concentrate pigment at receding boundaries
6. **Composite:** Render final image to screen

### Water Diffusion
Water spreads using weighted Gaussian blur where diffusion rate depends on local wetness:

```glsl
newWetness = mix(centerWetness, blurredWetness, diffusionRate * centerWetness)
```

Blur is separable (horizontal pass, then vertical pass) for efficiency.

### Velocity Field Computation
Derived from wetness gradient using Sobel operator:

```glsl
// Sample wetness in 3x3 neighborhood
// Apply Sobel kernels for X and Y gradients
gradX = (topRight + 2*right + bottomRight) - (topLeft + 2*left + bottomLeft)
gradY = (bottomLeft + 2*bottom + bottomRight) - (topLeft + 2*top + topRight)
velocity = -normalize(vec2(gradX, gradY)) * magnitude
```

Water flows "downhill" from high wetness to low wetness. Small random perturbations add organic variation.

### Pigment Advection
Semi-Lagrangian advection traces backward along velocity field:

```glsl
// For each pixel, find where pigment came from
sourcePos = currentPos - velocity * deltaTime
newPigment = texture(pigmentBuffer, sourcePos)
```

Advection only occurs where water is present; dry pigment is fixed.

### Edge Darkening (Cauliflower Effect)
Characteristic dark edges created by pigment accumulation at drying boundaries:

1. Detect drying boundary: pixels where wetness decreasing and neighbors are drier
2. At boundaries, pigment concentration increases instead of spreading
3. Over many steps, accumulates visible dark edges

```glsl
// In drying shader
if (isDryingBoundary) {
  pigmentConcentration *= 1.0 + edgeDarkeningFactor;
}
```

### Wet-on-Wet Blending
When stroke applied over existing wet area:

1. Sample wetness buffer along stroke path before deposit
2. Where wetness > threshold, mark as wet-on-wet region
3. In wet-on-wet regions: increase diffusion rate, enable color mixing
4. Existing pigment mobilizes and blends with new pigment

---

## Stroke Rasterization

### Path Interpolation
Raw input points resampled to uniform spacing:
- Walk along path segments
- Emit sample point every N pixels (e.g., brushRadius / 4)
- Linearly interpolate pressure between original points

### Splat Generation
At each interpolated point, deposit circular "splat":

```javascript
for each pixel in bounding box of splat:
  dist = distance(pixel, splatCenter)
  falloff = smoothstep(brushRadius, 0, dist)
  pigmentDeposit = color * pigmentDensity * pressure * falloff
  waterDeposit = waterAmount * pressure * falloff
```

---

## Random Number Generation

### xorshift128+ Implementation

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

### Usage Guidelines
- Create single global RNG instance
- Reset with recipe seed before replay
- All simulation randomness must use this RNG (no Math.random())
- For GPU noise: upload RNG-generated texture or use deterministic shader noise

---

## Shader Pseudocode Reference

### Diffusion Shader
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

### Advection Shader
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

### Edge Darkening Shader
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

## Example Recipe JSON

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
    }
  ]
}
```

---

## Key Implementation Notes

### WebGL Context Setup
- Must use WebGL2 (not WebGL1) for float texture support
- Enable `EXT_color_buffer_float` extension
- Check for `FRAMEBUFFER_COMPLETE` status after FBO creation

### Simulation Timing
- Use fixed time steps for deterministic physics
- Balance step rate: enough to see spreading, not instant
- Skip simulation when canvas is fully dry (optimization)

### Stroke Ordering
- Strokes must be applied in timestamp order
- Wet-on-wet behavior depends on timing
- Undo requires full recipe replay from start

### Performance Considerations
- Separable Gaussian blur (horizontal + vertical passes)
- Ping-pong buffers avoid texture copy overhead
- Can use lower resolution for simulation, upscale for display
- Skip inactive (dry) regions in simulation
