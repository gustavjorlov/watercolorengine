import { WebGLContext } from './core/WebGLContext';
import { QuadRenderer } from './core/QuadRenderer';
import { Simulation } from './core/Simulation';
import { Stroke } from './types/stroke';
import { initRNG } from './utils/random';
import passthroughVert from './shaders/passthrough.vert';
import compositeFrag from './shaders/composite.frag';

console.log('Watercolor Engine - Phase 3: Water Simulation');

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

  console.log('\n=== Phase 3: Water Simulation - Animated Demo ===\n');

  // Initialize RNG
  initRNG(42);

  // Create simulation
  const simulation = new Simulation(webglContext, canvas.width, canvas.height);
  console.log('✓ Simulation created');

  // Create compositor for display
  const compositor = new QuadRenderer(webglContext);
  compositor.setShaders(passthroughVert, compositeFrag);
  console.log('✓ Compositor ready');

  // Create test strokes that will demonstrate water simulation
  const demoStrokes: Stroke[] = [];

  // Stroke 1: Large wet stroke (lots of water = more spreading)
  demoStrokes.push({
    id: 'demo-wet-1',
    timestamp: 0,
    path: [
      { x: 200, y: 300, pressure: 0.8, time: 0 },
    ],
    params: {
      color: { r: 0.9, g: 0.2, b: 0.3 },
      waterAmount: 0.9,  // Very wet!
      pigmentDensity: 0.6,
      brushRadius: 60,
    },
  });

  // Stroke 2: Medium wetness
  demoStrokes.push({
    id: 'demo-wet-2',
    timestamp: 100,
    path: [
      { x: 500, y: 300, pressure: 0.8, time: 0 },
    ],
    params: {
      color: { r: 0.2, g: 0.5, b: 0.9 },
      waterAmount: 0.6,  // Medium wet
      pigmentDensity: 0.7,
      brushRadius: 50,
    },
  });

  // Stroke 3: Line with varying pressure (shows flow along path)
  demoStrokes.push({
    id: 'demo-line',
    timestamp: 200,
    path: [
      { x: 100, y: 550, pressure: 0.6, time: 0 },
      { x: 200, y: 560, pressure: 0.8, time: 40 },
      { x: 300, y: 555, pressure: 1.0, time: 80 },
      { x: 400, y: 560, pressure: 0.7, time: 120 },
      { x: 500, y: 550, pressure: 0.5, time: 160 },
    ],
    params: {
      color: { r: 0.8, g: 0.6, b: 0.2 },
      waterAmount: 0.7,
      pigmentDensity: 0.65,
      brushRadius: 30,
    },
  });

  // Stroke 4: Small dry stroke (minimal spreading, shows edge darkening)
  demoStrokes.push({
    id: 'demo-dry',
    timestamp: 300,
    path: [
      { x: 750, y: 200, pressure: 0.9, time: 0 },
    ],
    params: {
      color: { r: 0.6, g: 0.2, b: 0.8 },
      waterAmount: 0.4,  // Less wet = less spreading
      pigmentDensity: 0.8,
      brushRadius: 35,
    },
  });

  // Deposit all strokes
  console.log('\n=== Depositing Strokes ===');
  for (const stroke of demoStrokes) {
    simulation.depositStroke(stroke);
    console.log(`✓ Deposited stroke: ${stroke.id}`);
  }

  console.log(`\n✓ ${demoStrokes.length} strokes deposited`);
  console.log('\n=== Starting Animation ===');
  console.log('Watch the watercolor spread and dry!');
  console.log('- High water strokes spread more');
  console.log('- Pigment flows with water');
  console.log('- Edges darken as water dries (cauliflower effect)');

  // Animation state
  let simulationStep = 0;
  const maxSteps = 300;  // Run for 300 steps
  let isAnimating = true;

  // Animation loop
  function animate() {
    if (isAnimating && simulationStep < maxSteps) {
      // Run simulation step
      simulation.step();
      simulationStep++;

      // Log progress every 50 steps
      if (simulationStep % 50 === 0) {
        console.log(`Simulation step: ${simulationStep}/${maxSteps}`);
      }
    }

    // Composite to screen
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(1, 1, 1, 1);
    gl.clear(gl.COLOR_BUFFER_BIT);

    const program = compositor.getProgram()!;
    gl.useProgram(program);

    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, simulation.pigmentBuffer.getTexture());
    gl.uniform1i(gl.getUniformLocation(program, 'u_pigment'), 0);
    gl.uniform3fv(gl.getUniformLocation(program, 'u_paperColor'), [1.0, 1.0, 1.0]);

    compositor.render();

    // Check if simulation should stop
    if (simulationStep >= maxSteps) {
      if (isAnimating) {
        console.log('\n=== Animation Complete ===');
        console.log(`✓ Ran ${simulationStep} simulation steps`);
        console.log('✓ Watercolor has dried');
        console.log('\nObserve:');
        console.log('  - Strokes have spread from their original positions');
        console.log('  - High-water strokes spread more than low-water strokes');
        console.log('  - Dark edges around dried areas (cauliflower effect)');
        console.log('  - Pigment concentrated at drying boundaries');
        isAnimating = false;
      }
    }

    // Continue animation loop
    requestAnimationFrame(animate);
  }

  // Start animation
  console.log('Animation started - watch the canvas!');
  console.log('Strokes will spread and dry over ~5 seconds');
  animate();

  // Add UI info
  const infoDiv = document.querySelector('.info') as HTMLDivElement;
  if (infoDiv) {
    infoDiv.innerHTML = `
      <strong>Phase 3: Water Simulation - LIVE DEMO</strong><br>
      <span style="color: #2c5aa0;">Animation running...</span><br>
      <small>Watch: Water spreading → Pigment flowing → Edge darkening → Drying</small>
    `;

    // Update info when done
    setTimeout(() => {
      if (simulationStep >= maxSteps) {
        infoDiv.innerHTML = `
          <strong>Phase 3: Water Simulation - COMPLETE</strong><br>
          <span style="color: #2a9d2a;">✓ Animation finished (${maxSteps} steps)</span><br>
          <small>Features: Diffusion, Advection, Edge Darkening, Drying</small>
        `;
      }
    }, maxSteps * 16.67 + 500); // Approximate time based on 60fps
  }

} catch (error) {
  console.error('Failed to initialize:', error);
  throw error;
}
