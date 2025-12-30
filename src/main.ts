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

  // Create and deposit multiple test strokes
  const strokes = [
    createTestStroke(200, 200, 40, { r: 0.8, g: 0.2, b: 0.2 }), // Red
    createTestStroke(400, 300, 50, { r: 0.2, g: 0.4, b: 0.8 }), // Blue
    createTestStroke(600, 250, 35, { r: 0.9, g: 0.7, b: 0.1 }), // Yellow
  ];

  for (const stroke of strokes) {
    pigmentBuffer.depositStroke(stroke);
  }
  console.log(`✓ Deposited ${strokes.length} test strokes into pigment buffer`);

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
  console.log('\n✓ You should see 3 colored circles on white background!');
  console.log('  - Red circle (top-left)');
  console.log('  - Blue circle (middle)');
  console.log('  - Yellow circle (top-right)');

} catch (error) {
  console.error('Failed to initialize:', error);
  throw error;
}
