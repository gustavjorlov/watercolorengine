# Visual Verification Guide - Phase 2

## How to Verify

1. **Ensure dev server is running:**
   ```bash
   npm run dev
   ```

2. **Open in Chrome:**
   - Navigate to http://localhost:5173/
   - Open DevTools (F12 or Cmd+Option+I)
   - Check Console tab for verification logs

## Expected Visual Output

### Canvas Display

You should see **7 distinct watercolor strokes** on a white background:

#### 1. Red Curved Stroke (Top-Left)
- **Location:** ~100-300px horizontally, ~100-150px vertically
- **Color:** Red/crimson (rgb: 0.85, 0.15, 0.2)
- **Shape:** Smooth curve that gets thicker in the middle
- **Characteristics:**
  - Starts thin (pressure 0.3)
  - Gets thicker in middle (pressure 0.9)
  - Ends thin again (pressure 0.4)
  - Should show smooth pressure variation
  - Brush radius: 25px

#### 2. Blue Diagonal Stroke (Left-Center)
- **Location:** Diagonal from ~150,250 to ~350,450
- **Color:** Blue (rgb: 0.2, 0.4, 0.9)
- **Shape:** Diagonal line going down-right
- **Characteristics:**
  - Consistent thickness (pressure 0.8)
  - Smooth connection between points
  - Brush radius: 30px
  - Should show smooth interpolation

#### 3. Yellow/Orange Overlapping Circles (Top-Center)
- **Location:** ~500-530px horizontally, ~200-220px vertically
- **Colors:** Yellow and orange overlapping
- **Shape:** Two circular splats overlapping
- **Characteristics:**
  - First circle: bright yellow (rgb: 0.95, 0.7, 0.1), radius 50px
  - Second circle: orange (rgb: 0.95, 0.5, 0.05), radius 45px
  - **IMPORTANT:** Overlap area should be DARKER
  - This demonstrates pigment accumulation
  - Should see clear circular gradient falloff

#### 4. Purple Thin Stroke (Upper-Center)
- **Location:** ~400-490px horizontally, ~100-200px vertically
- **Color:** Purple (rgb: 0.6, 0.2, 0.7)
- **Shape:** Delicate curved line
- **Characteristics:**
  - Thinner than other strokes (radius 15px)
  - Lighter opacity (pigmentDensity 0.5)
  - Should appear more transparent
  - Pressure varies: 0.5 → 0.6 → 0.7 → 0.5

#### 5. Green Horizontal Stroke (Bottom)
- **Location:** ~100-500px horizontally, ~500-510px vertically
- **Color:** Green (rgb: 0.2, 0.7, 0.3)
- **Shape:** Nearly horizontal with slight curve
- **Characteristics:**
  - **Pressure variation visible:**
    - Starts thin (0.4)
    - Gets thicker (0.8, 1.0 at peak)
    - Ends thin (0.3)
  - Should show clear thickness changes
  - Brush radius: 20px

#### 6. Teal Large Splatter (Right-Center)
- **Location:** ~700px horizontally, ~400px vertically
- **Color:** Teal/cyan (rgb: 0.1, 0.6, 0.6)
- **Shape:** Large circular splat
- **Characteristics:**
  - Largest stroke (radius 60px)
  - Single point (perfect circle)
  - Should show smooth radial gradient
  - Fades to white at edges

#### 7. Dark Red Small Stroke (Top-Right)
- **Location:** ~650-690px horizontally, ~150-160px vertically
- **Color:** Dark red/maroon (rgb: 0.5, 0.1, 0.1)
- **Shape:** Short curved stroke
- **Characteristics:**
  - Small detailed stroke (radius 12px)
  - High density (0.8) - appears more opaque
  - Consistent pressure (0.9)
  - Demonstrates fine detail capability

## What to Check

### ✓ Stroke Quality
- [ ] All strokes visible and distinct
- [ ] Smooth circular gradients (no hard edges except at canvas bounds)
- [ ] Colors match descriptions
- [ ] No pixelation or banding artifacts

### ✓ Pressure Variation
- [ ] Curved red stroke (#1) shows clear thickness variation
- [ ] Green stroke (#5) shows pressure changes along path
- [ ] Thin strokes are visibly thinner than thick strokes

### ✓ Path Interpolation
- [ ] Multi-point strokes show smooth connections (no gaps)
- [ ] Diagonal blue stroke (#2) is continuous
- [ ] Curved strokes are smooth (no jagged corners)

### ✓ Accumulation/Blending
- [ ] Overlapping yellow/orange circles (#3) are darker in overlap
- [ ] No "popping" or discontinuities where strokes overlap
- [ ] Pigment appears to accumulate (additive blending)

### ✓ Circular Splat Falloff
- [ ] All strokes fade smoothly from center to edge
- [ ] Large teal splatter (#6) shows perfect radial gradient
- [ ] No hard cutoffs (except at canvas edge)

### ✓ Transparency/Opacity
- [ ] Purple stroke (#4) appears more transparent
- [ ] Dark red stroke (#7) appears more opaque
- [ ] White background visible through lighter areas

## Console Verification

Check the browser console for these messages:

```
=== Phase 2: Basic Stroke Rendering ===

=== Step 2.1: Stroke Data Structures ===
✓ PaintingModel created
✓ Test stroke added to model
✓ Model serialized to JSON
✓ Model deserialized from JSON

=== Step 2.2: Seedable RNG ===
✓ Global RNG initialized with seed 42
✓ Same seed produces identical sequences: true
✓ randomRange(5, 10) produces values in [5, 10): true

=== Step 2.3: Stroke Rasterization ===
✓ Rasterization functions available

=== Step 2.4: Pigment Buffer ===
✓ PigmentBuffer created
✓ Deposited 7 test strokes with various patterns

=== Step 2.5: Compositing to Screen ===
✓ Composite shader compiled and linked
✓ Composited pigment buffer to screen

=== Phase 2: Basic Stroke Rendering - COMPLETE ===
```

### Expected Pattern Descriptions:
```
🎨 Visual Test Patterns:
  1. Red curved stroke with varying pressure (top-left)
  2. Blue diagonal stroke (left-center)
  3. Yellow/orange overlapping circles (top-center)
  4. Purple thin delicate stroke (upper-center)
  5. Green horizontal stroke with pressure variation (bottom)
  6. Teal large splatter (right-center)
  7. Dark red small detailed stroke (top-right)

✓ Tests demonstrate:
  - Multi-point strokes with smooth interpolation
  - Pressure variation along paths
  - Overlapping strokes with accumulation
  - Different brush sizes and colors
  - Circular splat falloff
```

## Troubleshooting

### If nothing appears:
1. Check browser console for errors
2. Verify WebGL2 is supported (check `gl instanceof WebGL2RenderingContext`)
3. Check that dev server is running on port 5173

### If strokes look wrong:
1. Check for WebGL errors in console
2. Verify shader compilation succeeded (console should show ✓)
3. Check that all verification logs show ✓

### If colors are wrong:
1. Verify compositing shader is active
2. Check paper color is white (1.0, 1.0, 1.0)
3. Inspect pigment buffer contents (should be non-zero in stroke areas)

## Screenshot Checklist

Take screenshots to document:
- [ ] Full canvas view showing all 7 strokes
- [ ] Close-up of overlapping yellow/orange circles (shows accumulation)
- [ ] Close-up of pressure-varying strokes (red curved or green horizontal)
- [ ] Console output showing all ✓ verification messages

## Next Steps

After verifying visually:
1. Document any issues or unexpected behavior
2. Compare actual output to this specification
3. If everything matches → Phase 2 is verified ✓
4. Ready to proceed to Phase 3: Water Simulation

---

**Verification Date:** _____________
**Verified By:** _____________
**Issues Found:** _____________
