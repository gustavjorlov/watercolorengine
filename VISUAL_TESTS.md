# Visual Test Suite - Phase 2

## Quick Visual Verification

Open http://localhost:5173/ in Chrome to see the test patterns.

## 7 Test Patterns Created

### Test Coverage

| # | Pattern | Tests | Location |
|---|---------|-------|----------|
| 1 | **Red Curved Stroke** | Pressure variation, smooth curves | Top-left |
| 2 | **Blue Diagonal** | Multi-point interpolation, line | Left-center |
| 3 | **Yellow/Orange Overlap** | Accumulation, color blending | Top-center |
| 4 | **Purple Thin** | Small brush size, transparency | Upper-center |
| 5 | **Green Horizontal** | Pressure variance, thick-to-thin | Bottom |
| 6 | **Teal Splatter** | Large radius, perfect circle | Right-center |
| 7 | **Dark Red Detail** | High density, fine detail | Top-right |

## What Each Test Demonstrates

### Stroke #1: Red Curved (Pressure Variation)
```typescript
path: [
  { x: 100, y: 100, pressure: 0.3 },  // Thin start
  { x: 150, y: 120, pressure: 0.6 },  // Getting thicker
  { x: 200, y: 150, pressure: 0.9 },  // Thickest point
  { x: 250, y: 140, pressure: 0.7 },  // Thinning
  { x: 300, y: 120, pressure: 0.4 },  // Thin end
]
```
**Verifies:**
- Pressure affects thickness ✓
- Smooth thickness transitions ✓
- Multi-point path interpolation ✓

### Stroke #2: Blue Diagonal (Smooth Lines)
```typescript
path: [
  { x: 150, y: 250, pressure: 0.8 },
  { x: 250, y: 350, pressure: 0.8 },
  { x: 350, y: 450, pressure: 0.8 },
]
```
**Verifies:**
- Straight line interpolation ✓
- Consistent thickness ✓
- No gaps between splats ✓

### Strokes #3: Overlapping Circles (Accumulation)
```typescript
Circle 1: (500, 200, radius: 50, yellow)
Circle 2: (530, 220, radius: 45, orange)
```
**Verifies:**
- Additive blending ✓
- Overlap darker than individual strokes ✓
- Pigment accumulation working ✓

### Stroke #4: Purple Thin (Transparency)
```typescript
brushRadius: 15  // Smaller than others
pigmentDensity: 0.5  // Lower density
```
**Verifies:**
- Small brush sizes work ✓
- Low density = more transparent ✓
- Delicate strokes possible ✓

### Stroke #5: Green Horizontal (Variable Pressure)
```typescript
path: [
  { pressure: 0.4 },  // Thin
  { pressure: 0.8 },  // Medium
  { pressure: 1.0 },  // Thickest
  { pressure: 0.6 },  // Medium
  { pressure: 0.3 },  // Thin
]
```
**Verifies:**
- Full pressure range (0.3 to 1.0) ✓
- Visible thickness variation ✓
- Smooth pressure transitions ✓

### Stroke #6: Teal Splatter (Large Radius)
```typescript
brushRadius: 60  // Largest brush
Single point → perfect circle
```
**Verifies:**
- Large brush sizes work ✓
- Circular splat shape ✓
- Smooth radial falloff ✓

### Stroke #7: Dark Red Detail (High Density)
```typescript
brushRadius: 12  // Small
pigmentDensity: 0.8  // High
```
**Verifies:**
- Fine detail capability ✓
- High density = more opaque ✓
- Small controlled strokes ✓

## Visual Inspection Checklist

Open http://localhost:5173/ and verify:

### Overall Appearance
- [ ] All 7 strokes visible
- [ ] White background
- [ ] No rendering errors
- [ ] Smooth gradients (no banding)

### Specific Features
- [ ] Red stroke varies in thickness (pressure working)
- [ ] Blue stroke is smooth diagonal line (interpolation working)
- [ ] Yellow/orange overlap is darker (accumulation working)
- [ ] Purple stroke appears lighter/thinner (density/radius working)
- [ ] Green stroke shows clear pressure changes (variable thickness)
- [ ] Teal splatter is large perfect circle (large radius working)
- [ ] Dark red stroke is small and opaque (fine detail working)

### Technical Quality
- [ ] No hard edges (except canvas boundary)
- [ ] Smooth circular falloff on all strokes
- [ ] Colors match specification
- [ ] No gaps in multi-point strokes
- [ ] No pixelation or artifacts

## Console Output

Expected console logs (all should show ✓):

```
=== Step 2.4: Pigment Buffer ===
✓ PigmentBuffer created
✓ Deposited 7 test strokes with various patterns

=== Step 2.5: Compositing to Screen ===
✓ Composite shader compiled and linked
✓ Composited pigment buffer to screen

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

## Feature Coverage Matrix

| Feature | Test(s) | Pass/Fail |
|---------|---------|-----------|
| Multi-point paths | #1, #2, #4, #5, #7 | ⬜ |
| Pressure variation | #1, #5 | ⬜ |
| Path interpolation | All | ⬜ |
| Circular splats | All | ⬜ |
| Smooth falloff | All | ⬜ |
| Small brushes | #4, #7 | ⬜ |
| Large brushes | #2, #6 | ⬜ |
| Transparency | #4 | ⬜ |
| Opacity | #7 | ⬜ |
| Accumulation | #3 | ⬜ |
| Multiple colors | All | ⬜ |
| Straight lines | #2 | ⬜ |
| Curves | #1, #4, #5, #7 | ⬜ |

## Next Steps After Verification

1. **If all tests pass:**
   - ✓ Mark feature coverage matrix
   - ✓ Take screenshots for documentation
   - ✓ Ready for Phase 3: Water Simulation

2. **If issues found:**
   - Document specific issues in VISUAL_VERIFICATION.md
   - Check console for WebGL errors
   - Review shader code for the failing feature
   - Fix and re-verify

## Files for Reference

- **This file:** VISUAL_TESTS.md (test descriptions)
- **Detailed guide:** VISUAL_VERIFICATION.md (inspection checklist)
- **Test code:** src/main.ts (lines 93-197)
- **Rasterization:** src/utils/rasterize.ts
- **Rendering:** src/core/PigmentBuffer.ts

---

**Status:** Tests created, ready for visual verification
**Browser:** http://localhost:5173/
**Console:** Open DevTools (F12) for logs
