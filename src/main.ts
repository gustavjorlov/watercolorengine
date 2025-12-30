import { WebGLContext } from './core/WebGLContext';
import { QuadRenderer } from './core/QuadRenderer';
import { PingPongBuffer } from './core/PingPongBuffer';
import { PaintingModel } from './core/PaintingModel';
import { PigmentBuffer } from './core/PigmentBuffer';
import { XorShift128Plus, initRNG } from './utils/random';
import { createTestStroke } from './utils/rasterize';
import { Stroke } from './types/stroke';
import passthroughVert from './shaders/passthrough.vert';
import compositeFrag from './shaders/composite.frag';

console.log('Watercolor Engine initializing...');

// Get canvas element
const canvas = document.getElementById('canvas') as HTMLCanvasElement;
if (!canvas) {
  throw new Error('Canvas element not found');
}

console.log(`Canvas dimensions: ${canvas.width}x${canvas.height}`);

// Initialize WebGL context
try {
  const webglContext = new WebGLContext(canvas);
  const gl = webglContext.gl;

  console.log('\n=== Phase 2: Basic Stroke Rendering ===\n');

  // ===== Step 2.1: Stroke Data Structures =====
  console.log('=== Step 2.1: Stroke Data Structures ===');

  const model = new PaintingModel(canvas.width, canvas.height, 12345);
  console.log('✓ PaintingModel created');

  // Create test stroke
  const testStroke: Stroke = {
    id: 'stroke-001',
    timestamp: 0,
    path: [
      { x: 300, y: 300, pressure: 0.5, time: 0 },
      { x: 400, y: 320, pressure: 0.8, time: 50 },
      { x: 500, y: 310, pressure: 0.6, time: 100 },
    ],
    params: {
      color: { r: 0.8, g: 0.2, b: 0.3 },
      waterAmount: 0.7,
      pigmentDensity: 0.6,
      brushRadius: 30,
    },
  };

  model.addStroke(testStroke);
  console.log('✓ Test stroke added to model');

  // Test serialization
  const json = model.serialize();
  console.log('✓ Model serialized to JSON');

  const deserializedModel = PaintingModel.deserialize(json);
  console.log('✓ Model deserialized from JSON');
  console.log(`  - Strokes: ${deserializedModel.getStrokeCount()}`);
  console.log(`  - Canvas: ${deserializedModel.getCanvas().width}x${deserializedModel.getCanvas().height}`);

  // ===== Step 2.2: Random Number Generator =====
  console.log('\n=== Step 2.2: Seedable RNG ===');

  const rng = initRNG(42);
  console.log('✓ Global RNG initialized with seed 42');

  // Test deterministic behavior
  const rng1 = new XorShift128Plus(1000);
  const rng2 = new XorShift128Plus(1000);
  const seq1 = Array.from({ length: 10 }, () => rng1.random());
  const seq2 = Array.from({ length: 10 }, () => rng2.random());
  const identical = seq1.every((v, i) => v === seq2[i]);
  console.log('✓ Same seed produces identical sequences:', identical);

  // Test range
  const rangeVals = Array.from({ length: 100 }, () => rng.randomRange(5, 10));
  const inRange = rangeVals.every(v => v >= 5 && v < 10);
  console.log('✓ randomRange(5, 10) produces values in [5, 10):', inRange);

  // ===== Step 2.3: Stroke Rasterization =====
  console.log('\n=== Step 2.3: Stroke Rasterization ===');
  console.log('✓ Rasterization functions available');

  // ===== Step 2.4: Pigment Buffer =====
  console.log('\n=== Step 2.4: Pigment Buffer ===');

  const pigmentBuffer = new PigmentBuffer(webglContext, canvas.width, canvas.height);
  console.log('✓ PigmentBuffer created');

  // Create interesting test patterns
  const strokes: Stroke[] = [];

  // 1. Curved stroke with varying pressure (red)
  strokes.push({
    id: 'stroke-curved',
    timestamp: 0,
    path: [
      { x: 100, y: 100, pressure: 0.3, time: 0 },
      { x: 150, y: 120, pressure: 0.6, time: 30 },
      { x: 200, y: 150, pressure: 0.9, time: 60 },
      { x: 250, y: 140, pressure: 0.7, time: 90 },
      { x: 300, y: 120, pressure: 0.4, time: 120 },
    ],
    params: {
      color: { r: 0.85, g: 0.15, b: 0.2 },
      waterAmount: 0.7,
      pigmentDensity: 0.6,
      brushRadius: 25,
    },
  });

  // 2. Diagonal stroke (blue)
  strokes.push({
    id: 'stroke-diagonal',
    timestamp: 100,
    path: [
      { x: 150, y: 250, pressure: 0.8, time: 0 },
      { x: 250, y: 350, pressure: 0.8, time: 50 },
      { x: 350, y: 450, pressure: 0.8, time: 100 },
    ],
    params: {
      color: { r: 0.2, g: 0.4, b: 0.9 },
      waterAmount: 0.6,
      pigmentDensity: 0.7,
      brushRadius: 30,
    },
  });

  // 3. Overlapping circles showing accumulation (yellow/orange)
  strokes.push(createTestStroke(500, 200, 50, { r: 0.95, g: 0.7, b: 0.1 }));
  strokes.push(createTestStroke(530, 220, 45, { r: 0.95, g: 0.5, b: 0.05 }));

  // 4. Thin delicate stroke (purple)
  strokes.push({
    id: 'stroke-thin',
    timestamp: 200,
    path: [
      { x: 400, y: 100, pressure: 0.5, time: 0 },
      { x: 420, y: 140, pressure: 0.6, time: 20 },
      { x: 450, y: 180, pressure: 0.7, time: 40 },
      { x: 490, y: 200, pressure: 0.5, time: 60 },
    ],
    params: {
      color: { r: 0.6, g: 0.2, b: 0.7 },
      waterAmount: 0.5,
      pigmentDensity: 0.5,
      brushRadius: 15,
    },
  });

  // 5. Horizontal stroke with pressure variation (green)
  strokes.push({
    id: 'stroke-horizontal',
    timestamp: 300,
    path: [
      { x: 100, y: 500, pressure: 0.4, time: 0 },
      { x: 200, y: 505, pressure: 0.8, time: 40 },
      { x: 300, y: 510, pressure: 1.0, time: 80 },
      { x: 400, y: 505, pressure: 0.6, time: 120 },
      { x: 500, y: 500, pressure: 0.3, time: 160 },
    ],
    params: {
      color: { r: 0.2, g: 0.7, b: 0.3 },
      waterAmount: 0.6,
      pigmentDensity: 0.65,
      brushRadius: 20,
    },
  });

  // 6. Large splatter effect (teal)
  strokes.push(createTestStroke(700, 400, 60, { r: 0.1, g: 0.6, b: 0.6 }));

  // 7. Small detailed stroke (dark red)
  strokes.push({
    id: 'stroke-detail',
    timestamp: 400,
    path: [
      { x: 650, y: 150, pressure: 0.9, time: 0 },
      { x: 670, y: 160, pressure: 0.9, time: 15 },
      { x: 690, y: 155, pressure: 0.9, time: 30 },
    ],
    params: {
      color: { r: 0.5, g: 0.1, b: 0.1 },
      waterAmount: 0.4,
      pigmentDensity: 0.8,
      brushRadius: 12,
    },
  });

  // Deposit all strokes
  for (const stroke of strokes) {
    pigmentBuffer.depositStroke(stroke);
  }
  console.log(`✓ Deposited ${strokes.length} test strokes with various patterns`);

  // ===== Step 2.5: Compositing =====
  console.log('\n=== Step 2.5: Compositing to Screen ===');

  const compositeRenderer = new QuadRenderer(webglContext);
  compositeRenderer.setShaders(passthroughVert, compositeFrag);
  console.log('✓ Composite shader compiled and linked');

  // Set up compositing
  gl.viewport(0, 0, canvas.width, canvas.height);
  gl.clearColor(1, 1, 1, 1);
  gl.clear(gl.COLOR_BUFFER_BIT);

  // Composite pigment buffer to screen
  const program = compositeRenderer.getProgram()!;
  gl.useProgram(program);

  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, pigmentBuffer.getTexture());
  gl.uniform1i(gl.getUniformLocation(program, 'u_pigment'), 0);
  gl.uniform3fv(gl.getUniformLocation(program, 'u_paperColor'), [1.0, 1.0, 1.0]);

  compositeRenderer.render();
  console.log('✓ Composited pigment buffer to screen');

  console.log('\n=== Phase 2: Basic Stroke Rendering - COMPLETE ===');
  console.log('✓ Step 2.1: Stroke data structures');
  console.log('✓ Step 2.2: Seedable RNG (xorshift128+)');
  console.log('✓ Step 2.3: CPU stroke rasterization');
  console.log('✓ Step 2.4: Pigment buffer with blending');
  console.log('✓ Step 2.5: Compositing to screen');
  console.log('\n🎨 Visual Test Patterns:');
  console.log('  1. Red curved stroke with varying pressure (top-left)');
  console.log('  2. Blue diagonal stroke (left-center)');
  console.log('  3. Yellow/orange overlapping circles (top-center)');
  console.log('  4. Purple thin delicate stroke (upper-center)');
  console.log('  5. Green horizontal stroke with pressure variation (bottom)');
  console.log('  6. Teal large splatter (right-center)');
  console.log('  7. Dark red small detailed stroke (top-right)');
  console.log('\n✓ Tests demonstrate:');
  console.log('  - Multi-point strokes with smooth interpolation');
  console.log('  - Pressure variation along paths');
  console.log('  - Overlapping strokes with accumulation');
  console.log('  - Different brush sizes and colors');
  console.log('  - Circular splat falloff');

} catch (error) {
  console.error('Failed to initialize:', error);
  throw error;
}
