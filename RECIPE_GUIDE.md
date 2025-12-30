# Watercolor Recipe Guide

**A comprehensive guide to creating watercolor paintings using JSON recipes**

---

## Table of Contents

1. [Introduction](#introduction)
2. [Recipe File Format](#recipe-file-format)
3. [Stroke Parameters Explained](#stroke-parameters-explained)
4. [Watercolor Techniques](#watercolor-techniques)
5. [Creating Different Effects](#creating-different-effects)
6. [Example Recipes](#example-recipes)
7. [Tips and Best Practices](#tips-and-best-practices)
8. [Troubleshooting](#troubleshooting)

---

## Introduction

A watercolor recipe is a JSON file that describes a complete painting as a sequence of strokes. Each stroke has properties that control its appearance and behavior in the watercolor simulation. By understanding these parameters, you can create realistic watercolor effects programmatically.

**Key Concepts:**
- **Deterministic**: Same recipe + same seed = identical result every time
- **Wet-on-Wet**: Strokes applied over wet areas blend naturally
- **Wet-on-Dry**: Strokes applied over dry areas layer without blending
- **Physics Simulation**: Water spreads, pigment flows, edges darken as they dry

---

## Recipe File Format

### Basic Structure

```json
{
  "version": "1.0.0",
  "canvas": {
    "width": 800,
    "height": 600
  },
  "seed": 12345,
  "strokes": [
    {
      "id": "stroke-1",
      "timestamp": 0,
      "path": [
        {
          "x": 400,
          "y": 300,
          "pressure": 0.8,
          "time": 0
        }
      ],
      "params": {
        "color": { "r": 0.9, "g": 0.2, "b": 0.3 },
        "waterAmount": 0.7,
        "pigmentDensity": 0.6,
        "brushRadius": 50
      }
    }
  ]
}
```

### Field Descriptions

**Recipe Level:**
- `version` (string): Schema version, currently "1.0.0"
- `canvas.width` (number): Canvas width in pixels (recommended: 800-2048)
- `canvas.height` (number): Canvas height in pixels (recommended: 600-1536)
- `seed` (number): Random number generator seed for reproducibility

**Stroke Level:**
- `id` (string): Unique identifier for the stroke (for debugging)
- `timestamp` (number): When the stroke was applied (milliseconds from start)
- `path` (array): One or more points defining the stroke path
- `params` (object): Visual and physical properties of the stroke

---

## Stroke Parameters Explained

### 1. Color (RGB values, 0.0-1.0)

```json
"color": { "r": 0.9, "g": 0.2, "b": 0.3 }
```

**Range:** 0.0 (black) to 1.0 (full intensity)

**Common Colors:**
```json
// Primaries
{ "r": 1.0, "g": 0.0, "b": 0.0 }  // Red
{ "r": 1.0, "g": 0.8, "b": 0.0 }  // Yellow
{ "r": 0.0, "g": 0.4, "b": 1.0 }  // Blue

// Secondaries
{ "r": 0.8, "g": 0.0, "b": 0.8 }  // Purple
{ "r": 0.0, "g": 0.8, "b": 0.4 }  // Green
{ "r": 1.0, "g": 0.5, "b": 0.0 }  // Orange

// Earth Tones
{ "r": 0.6, "g": 0.4, "b": 0.2 }  // Brown
{ "r": 0.7, "g": 0.6, "b": 0.4 }  // Tan
{ "r": 0.3, "g": 0.5, "b": 0.3 }  // Olive

// Grays
{ "r": 0.5, "g": 0.5, "b": 0.5 }  // Medium Gray
{ "r": 0.2, "g": 0.2, "b": 0.2 }  // Dark Gray
```

**Tip:** Colors blend when wet! Yellow + Blue = Green

### 2. Water Amount (0.0-1.0)

```json
"waterAmount": 0.7
```

**Controls how much the stroke spreads and how long it stays wet.**

- **0.3-0.4** (Dry brush): Minimal spreading, sharp edges, quick drying
- **0.5-0.6** (Normal): Moderate spreading, good for details
- **0.7-0.8** (Wet): Significant spreading, soft edges, blends easily
- **0.85-1.0** (Very wet): Maximum spreading, creates blooms

**Effects:**
- Higher water = more spreading and longer wet time
- Wet strokes blend with other wet strokes (wet-on-wet)
- Dry strokes layer without blending (wet-on-dry)

**Example:**
```json
// Dry brush technique
"waterAmount": 0.35

// Normal watercolor wash
"waterAmount": 0.65

// Wet-on-wet blending
"waterAmount": 0.85
```

### 3. Pigment Density (0.0-1.0)

```json
"pigmentDensity": 0.6
```

**Controls the concentration of pigment (color intensity).**

- **0.3-0.4** (Transparent wash): Light, translucent layers
- **0.5-0.6** (Normal): Balanced opacity
- **0.7-0.8** (Rich): Strong, vibrant colors
- **0.85-1.0** (Heavy): Very opaque, intense pigment

**Effects:**
- Higher density = more intense color
- Lower density = more transparent, good for glazing
- Pigment accumulates at drying edges (cauliflower effect)

**Example:**
```json
// Light wash for sky
"pigmentDensity": 0.35

// Medium for general painting
"pigmentDensity": 0.6

// Rich color for focal points
"pigmentDensity": 0.85
```

### 4. Brush Radius (pixels)

```json
"brushRadius": 50
```

**Controls the size of the brush.**

**Range:** 5-100 pixels (typical)

- **5-15px**: Fine details, lines, small accents
- **20-40px**: Medium strokes, general painting
- **50-80px**: Large washes, backgrounds
- **80-100px**: Very large washes, skies

**Tip:** Combine varying brush sizes for depth and detail.

### 5. Pressure (0.0-1.0)

```json
"pressure": 0.8
```

**Controls the strength of the brush stroke.**

**Applied per point in multi-point strokes:**

- **0.3-0.5** (Light): Subtle, thin strokes
- **0.6-0.8** (Medium): Normal pressure
- **0.85-1.0** (Heavy): Strong, bold strokes

**Effects:**
- Higher pressure = more pigment deposited
- Varies along the path for natural-looking strokes
- Simulates pen/tablet pressure

### 6. Path (array of points)

```json
"path": [
  { "x": 100, "y": 200, "pressure": 0.6, "time": 0 },
  { "x": 200, "y": 250, "pressure": 0.8, "time": 50 },
  { "x": 300, "y": 200, "pressure": 0.6, "time": 100 }
]
```

**Defines the stroke trajectory.**

- **Single point**: Creates a circular brush mark (splat)
- **Multiple points**: Creates a flowing line with interpolation
- **time**: Milliseconds along the path (for animation)

**Coordinates:**
- `x`: Horizontal position (0 = left edge)
- `y`: Vertical position (0 = **bottom edge**, increases upward)

### 7. Timestamp (milliseconds)

```json
"timestamp": 500
```

**When the stroke is applied relative to the painting start.**

**Critical for wet-on-wet effects:**
- Strokes applied soon after each other (< 200ms) blend
- Strokes applied later (> 1000ms) layer over dry areas

**Example Timing:**
```json
// Immediate sequence (blends)
{ "timestamp": 0 }    // First stroke
{ "timestamp": 50 }   // Blends with first
{ "timestamp": 100 }  // Blends with previous

// Delayed (layers)
{ "timestamp": 0 }    // First stroke
{ "timestamp": 2000 } // Waits for drying, then layers
```

---

## Watercolor Techniques

### 1. Wet-on-Wet Blending

**Technique:** Apply strokes in quick succession (< 200ms apart)

**Effect:** Colors mix and blend naturally

**Example:**
```json
{
  "strokes": [
    {
      "id": "yellow-base",
      "timestamp": 0,
      "path": [{ "x": 300, "y": 300, "pressure": 0.8, "time": 0 }],
      "params": {
        "color": { "r": 1.0, "g": 0.9, "b": 0.1 },
        "waterAmount": 0.8,
        "pigmentDensity": 0.6,
        "brushRadius": 60
      }
    },
    {
      "id": "blue-blend",
      "timestamp": 50,
      "path": [{ "x": 330, "y": 300, "pressure": 0.8, "time": 0 }],
      "params": {
        "color": { "r": 0.1, "g": 0.4, "b": 1.0 },
        "waterAmount": 0.75,
        "pigmentDensity": 0.6,
        "brushRadius": 55
      }
    }
  ]
}
```

**Result:** Yellow and blue blend to create green where they overlap

### 2. Wet-on-Dry Layering

**Technique:** Wait for strokes to dry (> 1000ms apart)

**Effect:** Colors layer without mixing, creating depth

**Example:**
```json
{
  "strokes": [
    {
      "id": "base-wash",
      "timestamp": 0,
      "params": {
        "color": { "r": 0.9, "g": 0.8, "b": 0.7 },
        "waterAmount": 0.6,
        "pigmentDensity": 0.4,
        "brushRadius": 80
      }
    },
    {
      "id": "detail-layer",
      "timestamp": 2000,
      "params": {
        "color": { "r": 0.6, "g": 0.3, "b": 0.2 },
        "waterAmount": 0.5,
        "pigmentDensity": 0.7,
        "brushRadius": 30
      }
    }
  ]
}
```

**Result:** Sharp, defined edges with no color mixing

### 3. Dry Brush Technique

**Technique:** Low water amount with medium-high pigment

**Effect:** Textured, broken edges, sharp details

**Example:**
```json
{
  "params": {
    "color": { "r": 0.3, "g": 0.5, "b": 0.3 },
    "waterAmount": 0.35,
    "pigmentDensity": 0.75,
    "brushRadius": 25
  }
}
```

**Use Cases:**
- Tree bark texture
- Rough surfaces
- Foreground details
- Dry grass

### 4. Glazing (Transparent Layers)

**Technique:** Multiple thin washes with low pigment density

**Effect:** Builds color gradually with transparency

**Example:**
```json
{
  "strokes": [
    {
      "id": "glaze-1",
      "timestamp": 0,
      "params": {
        "color": { "r": 0.9, "g": 0.3, "b": 0.2 },
        "waterAmount": 0.6,
        "pigmentDensity": 0.3,
        "brushRadius": 70
      }
    },
    {
      "id": "glaze-2",
      "timestamp": 1500,
      "params": {
        "color": { "r": 0.9, "g": 0.3, "b": 0.2 },
        "waterAmount": 0.6,
        "pigmentDensity": 0.3,
        "brushRadius": 70
      }
    }
  ]
}
```

**Result:** Rich, luminous color with depth

### 5. Blooms and Cauliflower Effects

**Technique:** Very high water amount with varied timing

**Effect:** Organic, flowing patterns with dark edges

**Example:**
```json
{
  "params": {
    "color": { "r": 0.2, "g": 0.5, "b": 0.8 },
    "waterAmount": 0.9,
    "pigmentDensity": 0.5,
    "brushRadius": 75
  }
}
```

**Result:** Natural-looking watercolor blooms with concentrated pigment at edges

### 6. Gradient Washes

**Technique:** Overlapping strokes with varying intensity

**Example:**
```json
{
  "strokes": [
    {
      "id": "wash-1",
      "timestamp": 0,
      "path": [{ "x": 400, "y": 100, "pressure": 0.9, "time": 0 }],
      "params": {
        "color": { "r": 0.3, "g": 0.6, "b": 0.9 },
        "waterAmount": 0.75,
        "pigmentDensity": 0.7,
        "brushRadius": 100
      }
    },
    {
      "id": "wash-2",
      "timestamp": 100,
      "path": [{ "x": 400, "y": 250, "pressure": 0.7, "time": 0 }],
      "params": {
        "color": { "r": 0.3, "g": 0.6, "b": 0.9 },
        "waterAmount": 0.7,
        "pigmentDensity": 0.5,
        "brushRadius": 100
      }
    },
    {
      "id": "wash-3",
      "timestamp": 200,
      "path": [{ "x": 400, "y": 400, "pressure": 0.5, "time": 0 }],
      "params": {
        "color": { "r": 0.3, "g": 0.6, "b": 0.9 },
        "waterAmount": 0.65,
        "pigmentDensity": 0.3,
        "brushRadius": 100
      }
    }
  ]
}
```

**Result:** Smooth gradient from dark to light

---

## Creating Different Effects

### Sky

```json
{
  "id": "sky-gradient",
  "timestamp": 0,
  "path": [
    { "x": 100, "y": 50, "pressure": 0.8, "time": 0 },
    { "x": 700, "y": 50, "pressure": 0.8, "time": 50 }
  ],
  "params": {
    "color": { "r": 0.4, "g": 0.6, "b": 0.9 },
    "waterAmount": 0.8,
    "pigmentDensity": 0.4,
    "brushRadius": 80
  }
}
```

**Tips:**
- High water for soft clouds
- Low pigment density for airiness
- Horizontal strokes for sky
- Let wet strokes blend for cloud formations

### Trees and Foliage

```json
{
  "id": "tree-foliage",
  "timestamp": 0,
  "path": [
    { "x": 300, "y": 200, "pressure": 0.7, "time": 0 },
    { "x": 310, "y": 220, "pressure": 0.8, "time": 30 },
    { "x": 305, "y": 240, "pressure": 0.6, "time": 60 }
  ],
  "params": {
    "color": { "r": 0.3, "g": 0.6, "b": 0.3 },
    "waterAmount": 0.55,
    "pigmentDensity": 0.7,
    "brushRadius": 35
  }
}
```

**Tips:**
- Medium water for controlled spreading
- Multiple overlapping strokes for depth
- Vary green tones (add yellows, browns)
- Use dry brush for texture

### Water Reflections

```json
{
  "id": "water-reflection",
  "timestamp": 0,
  "path": [
    { "x": 100, "y": 400, "pressure": 0.6, "time": 0 },
    { "x": 700, "y": 400, "pressure": 0.6, "time": 100 }
  ],
  "params": {
    "color": { "r": 0.3, "g": 0.5, "b": 0.7 },
    "waterAmount": 0.85,
    "pigmentDensity": 0.35,
    "brushRadius": 60
  }
}
```

**Tips:**
- Very high water for smoothness
- Low pigment for transparency
- Horizontal strokes
- Mirror colors from above

### Mountains/Distant Objects

```json
{
  "id": "distant-mountain",
  "timestamp": 0,
  "path": [
    { "x": 200, "y": 180, "pressure": 0.5, "time": 0 },
    { "x": 350, "y": 150, "pressure": 0.7, "time": 50 },
    { "x": 500, "y": 180, "pressure": 0.5, "time": 100 }
  ],
  "params": {
    "color": { "r": 0.5, "g": 0.5, "b": 0.6 },
    "waterAmount": 0.65,
    "pigmentDensity": 0.4,
    "brushRadius": 45
  }
}
```

**Tips:**
- Cooler colors (blues, purples)
- Low pigment density for atmospheric perspective
- Soft edges (moderate water)
- Simple shapes

### Flowers

```json
{
  "strokes": [
    {
      "id": "petal-1",
      "timestamp": 0,
      "path": [{ "x": 400, "y": 300, "pressure": 0.8, "time": 0 }],
      "params": {
        "color": { "r": 0.95, "g": 0.4, "b": 0.5 },
        "waterAmount": 0.7,
        "pigmentDensity": 0.6,
        "brushRadius": 30
      }
    },
    {
      "id": "petal-center",
      "timestamp": 100,
      "path": [{ "x": 400, "y": 300, "pressure": 0.9, "time": 0 }],
      "params": {
        "color": { "r": 0.9, "g": 0.7, "b": 0.2 },
        "waterAmount": 0.5,
        "pigmentDensity": 0.8,
        "brushRadius": 15
      }
    }
  ]
}
```

**Tips:**
- Bright colors with good pigment density
- Wet-on-wet for soft petals
- Small dry strokes for centers
- Layer petals for depth

---

## Example Recipes

### Complete Landscape Scene

```json
{
  "version": "1.0.0",
  "canvas": { "width": 800, "height": 600 },
  "seed": 54321,
  "strokes": [
    {
      "id": "sky",
      "timestamp": 0,
      "path": [
        { "x": 0, "y": 0, "pressure": 0.8, "time": 0 },
        { "x": 800, "y": 0, "pressure": 0.8, "time": 50 },
        { "x": 800, "y": 200, "pressure": 0.6, "time": 100 },
        { "x": 0, "y": 200, "pressure": 0.6, "time": 150 }
      ],
      "params": {
        "color": { "r": 0.4, "g": 0.6, "b": 0.9 },
        "waterAmount": 0.8,
        "pigmentDensity": 0.35,
        "brushRadius": 90
      }
    },
    {
      "id": "distant-mountain",
      "timestamp": 500,
      "path": [
        { "x": 100, "y": 220, "pressure": 0.5, "time": 0 },
        { "x": 400, "y": 180, "pressure": 0.7, "time": 50 },
        { "x": 700, "y": 220, "pressure": 0.5, "time": 100 }
      ],
      "params": {
        "color": { "r": 0.45, "g": 0.45, "b": 0.55 },
        "waterAmount": 0.65,
        "pigmentDensity": 0.4,
        "brushRadius": 50
      }
    },
    {
      "id": "tree-left",
      "timestamp": 1500,
      "path": [
        { "x": 150, "y": 300, "pressure": 0.7, "time": 0 },
        { "x": 160, "y": 350, "pressure": 0.8, "time": 40 }
      ],
      "params": {
        "color": { "r": 0.3, "g": 0.5, "b": 0.3 },
        "waterAmount": 0.6,
        "pigmentDensity": 0.7,
        "brushRadius": 40
      }
    },
    {
      "id": "ground",
      "timestamp": 2000,
      "path": [
        { "x": 0, "y": 450, "pressure": 0.7, "time": 0 },
        { "x": 800, "y": 450, "pressure": 0.7, "time": 100 }
      ],
      "params": {
        "color": { "r": 0.6, "g": 0.5, "b": 0.3 },
        "waterAmount": 0.65,
        "pigmentDensity": 0.5,
        "brushRadius": 70
      }
    }
  ]
}
```

### Abstract Wet-on-Wet Bloom

```json
{
  "version": "1.0.0",
  "canvas": { "width": 800, "height": 600 },
  "seed": 99999,
  "strokes": [
    {
      "id": "center-bloom",
      "timestamp": 0,
      "path": [{ "x": 400, "y": 300, "pressure": 0.9, "time": 0 }],
      "params": {
        "color": { "r": 0.9, "g": 0.3, "b": 0.4 },
        "waterAmount": 0.95,
        "pigmentDensity": 0.5,
        "brushRadius": 80
      }
    },
    {
      "id": "blue-accent",
      "timestamp": 50,
      "path": [{ "x": 420, "y": 280, "pressure": 0.8, "time": 0 }],
      "params": {
        "color": { "r": 0.2, "g": 0.4, "b": 0.9 },
        "waterAmount": 0.9,
        "pigmentDensity": 0.5,
        "brushRadius": 60
      }
    },
    {
      "id": "yellow-highlight",
      "timestamp": 100,
      "path": [{ "x": 380, "y": 320, "pressure": 0.7, "time": 0 }],
      "params": {
        "color": { "r": 1.0, "g": 0.9, "b": 0.2 },
        "waterAmount": 0.85,
        "pigmentDensity": 0.4,
        "brushRadius": 50
      }
    }
  ]
}
```

---

## Tips and Best Practices

### Color Mixing

**Primary Colors Blend:**
- Red + Yellow = Orange
- Yellow + Blue = Green
- Blue + Red = Purple

**Tip:** Use wet-on-wet (timestamp < 200ms) for natural color mixing

### Layering Strategy

**Build from Light to Dark:**
1. Light washes first (low pigmentDensity)
2. Medium tones next
3. Dark accents last (high pigmentDensity)

**Example Timing:**
```
Light background:   timestamp = 0
Medium details:     timestamp = 2000
Dark shadows:       timestamp = 4000
```

### Water Control

**Wet-on-Wet Window:**
- 0-100ms: Strong blending
- 100-500ms: Moderate blending
- 500-1000ms: Minimal blending
- 1000ms+: Wet-on-dry (layering)

**Drying Time Factors:**
- waterAmount: Higher = longer to dry
- brushRadius: Larger = longer to dry
- Overlapping strokes: Compound wetness

### Brush Size Hierarchy

**Create Depth with Varied Sizes:**
```
Background:     80-100px (large, soft)
Midground:      40-60px (medium)
Foreground:     20-40px (detailed)
Fine details:   10-20px (crisp)
```

### Seed Selection

**Different Seeds = Different Variations:**
- Same recipe, different seed = slight natural variation
- Use specific seeds for reproducible results
- Try seeds: 12345, 54321, 99999, 11111

### Performance Considerations

**Large Recipes:**
- Limit to 50-100 strokes for good performance
- Use larger brushes for backgrounds
- Combine strokes when possible

---

## Troubleshooting

### Colors Look Muddy

**Problem:** Too many wet-on-wet strokes blending

**Solutions:**
- Increase timestamp gaps between strokes
- Reduce waterAmount for sharper edges
- Use fewer overlapping strokes
- Increase pigmentDensity for richer colors

### Edges Too Sharp

**Problem:** Not enough blending or spreading

**Solutions:**
- Increase waterAmount (0.7-0.9)
- Apply strokes closer in time (< 200ms)
- Use larger brushRadius
- Reduce pigmentDensity slightly

### Strokes Not Blending

**Problem:** Strokes too far apart in time

**Solutions:**
- Reduce timestamp difference (< 200ms for blending)
- Increase waterAmount on both strokes
- Ensure strokes overlap spatially

### Too Transparent

**Problem:** Low pigment density

**Solutions:**
- Increase pigmentDensity (0.6-0.8)
- Layer multiple strokes (wet-on-dry)
- Use darker colors (lower RGB values)

### Too Opaque

**Problem:** High pigment density blocking transparency

**Solutions:**
- Reduce pigmentDensity (0.3-0.5)
- Use lighter colors (higher RGB values)
- Apply thinner layers

### Unnatural Spreading

**Problem:** Water amount too high

**Solutions:**
- Reduce waterAmount (0.5-0.7 range)
- Use smaller brushRadius
- Adjust timing to allow drying

---

## Advanced Techniques

### Creating Texture

**Layered Dry Brush:**
```json
{
  "strokes": [
    {
      "timestamp": 0,
      "params": {
        "waterAmount": 0.35,
        "pigmentDensity": 0.6,
        "brushRadius": 20
      }
    },
    {
      "timestamp": 500,
      "params": {
        "waterAmount": 0.3,
        "pigmentDensity": 0.7,
        "brushRadius": 18
      }
    }
  ]
}
```

### Atmospheric Depth

**Use Color Temperature:**
- Foreground: Warm colors (reds, yellows, oranges)
- Background: Cool colors (blues, purples, grays)

**Use Pigment Density:**
- Foreground: High density (0.7-0.8)
- Midground: Medium density (0.5-0.6)
- Background: Low density (0.3-0.4)

### Dynamic Lines

**Pressure Variation:**
```json
{
  "path": [
    { "x": 100, "y": 300, "pressure": 0.4, "time": 0 },
    { "x": 200, "y": 300, "pressure": 0.8, "time": 50 },
    { "x": 300, "y": 300, "pressure": 0.9, "time": 100 },
    { "x": 400, "y": 300, "pressure": 0.6, "time": 150 },
    { "x": 500, "y": 300, "pressure": 0.3, "time": 200 }
  ]
}
```

**Creates:** Calligraphic, expressive strokes

---

## Conclusion

The recipe system gives you complete control over every aspect of watercolor simulation. By understanding how parameters interact, you can create any watercolor effect from subtle washes to bold, expressive paintings.

**Key Takeaways:**
- waterAmount controls spreading and blending
- pigmentDensity controls color intensity
- timestamp determines wet-on-wet vs wet-on-dry
- Experiment with different combinations
- Save successful recipes for reuse

**Happy Painting!**

---

**Additional Resources:**
- See `PHASE5_COMPLETE.md` for technical implementation details
- See `PROJECT_STATUS.md` for current features and roadmap
- Check the demo recipes in `src/main.ts` for working examples
