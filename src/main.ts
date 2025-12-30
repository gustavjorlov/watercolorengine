import { WebGLContext } from './core/WebGLContext';
import { QuadRenderer } from './core/QuadRenderer';
import { Simulation } from './core/Simulation';
import { Stroke } from './types/stroke';
import { initRNG } from './utils/random';
import passthroughVert from './shaders/passthrough.vert';
import compositeFrag from './shaders/composite.frag';

console.log('Watercolor Engine - Phase 4: Stroke Interaction');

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

  console.log('\n=== Phase 4: Stroke Interaction - Wet-on-Wet Demo ===\n');

  // Initialize RNG
  initRNG(42);

  // Create simulation
  const simulation = new Simulation(webglContext, canvas.width, canvas.height);
  console.log('✓ Simulation created');

  // Create compositor for display
  const compositor = new QuadRenderer(webglContext);
  compositor.setShaders(passthroughVert, compositeFrag);
  console.log('✓ Compositor ready');

  // Phase 4 Demo: Show wet-on-wet vs wet-on-dry behavior
  const demoStrokes: Stroke[] = [];

  console.log('\n=== Creating Demo Strokes ===');

  // Test 1: Wet-on-Dry (baseline) - Yellow circle on blank canvas
  console.log('\n1. WET-ON-DRY (Baseline): Yellow stroke on blank canvas');
  demoStrokes.push({
    id: 'baseline-yellow',
    timestamp: 0,
    path: [{ x: 150, y: 200, pressure: 0.8, time: 0 }],
    params: {
      color: { r: 0.9, g: 0.8, b: 0.2 },
      waterAmount: 0.7,
      pigmentDensity: 0.6,
      brushRadius: 50,
    },
  });

  // Test 2: Wet-on-Wet Blending - Blue stroke over wet yellow
  console.log('2. WET-ON-WET (Fresh): Blue stroke over wet yellow → expect green blend');
  demoStrokes.push({
    id: 'wet-on-wet-blue',
    timestamp: 50, // Applied while yellow is still wet
    path: [{ x: 180, y: 200, pressure: 0.8, time: 0 }],
    params: {
      color: { r: 0.2, g: 0.4, b: 0.9 },
      waterAmount: 0.6,
      pigmentDensity: 0.6,
      brushRadius: 45,
    },
  });

  // Test 3: Wet-on-Dry Layering - Red circle on blank canvas (will dry)
  console.log('3. WET-ON-DRY (Base): Red stroke that will dry completely');
  demoStrokes.push({
    id: 'base-red',
    timestamp: 1000, // Applied much later (after previous strokes dry)
    path: [{ x: 450, y: 200, pressure: 0.8, time: 0 }],
    params: {
      color: { r: 0.9, g: 0.2, b: 0.3 },
      waterAmount: 0.7,
      pigmentDensity: 0.6,
      brushRadius: 50,
    },
  });

  // Test 4: Wet-on-Dry Layering - Green stroke over dried red
  console.log('4. WET-ON-DRY (Layer): Green stroke over dried red → expect layering, no blend');
  demoStrokes.push({
    id: 'layer-green',
    timestamp: 2000, // Applied after red is dry
    path: [{ x: 480, y: 200, pressure: 0.8, time: 0 }],
    params: {
      color: { r: 0.3, g: 0.8, b: 0.4 },
      waterAmount: 0.6,
      pigmentDensity: 0.6,
      brushRadius: 45,
    },
  });

  // Test 5: Wet-on-Wet with high wetness - Purple and orange
  console.log('5. WET-ON-WET (High wetness): Orange + Purple → extensive blending');
  demoStrokes.push({
    id: 'high-wet-orange',
    timestamp: 3000,
    path: [{ x: 700, y: 250, pressure: 0.8, time: 0 }],
    params: {
      color: { r: 0.95, g: 0.5, b: 0.1 },
      waterAmount: 0.85, // Very wet
      pigmentDensity: 0.5,
      brushRadius: 55,
    },
  });

  demoStrokes.push({
    id: 'high-wet-purple',
    timestamp: 3100, // Very soon after orange
    path: [{ x: 720, y: 280, pressure: 0.8, time: 0 }],
    params: {
      color: { r: 0.7, g: 0.2, b: 0.8 },
      waterAmount: 0.8,
      pigmentDensity: 0.5,
      brushRadius: 50,
    },
  });

  // Test 6: Line stroke interactions
  console.log('6. LINE INTERACTIONS: Two crossing lines, one wet-on-wet');
  demoStrokes.push({
    id: 'line-1',
    timestamp: 4000,
    path: [
      { x: 100, y: 450, pressure: 0.7, time: 0 },
      { x: 300, y: 500, pressure: 0.8, time: 80 },
      { x: 500, y: 450, pressure: 0.7, time: 160 },
    ],
    params: {
      color: { r: 0.2, g: 0.6, b: 0.9 },
      waterAmount: 0.75,
      pigmentDensity: 0.65,
      brushRadius: 25,
    },
  });

  demoStrokes.push({
    id: 'line-2',
    timestamp: 4150, // Crosses while line-1 is wet
    path: [
      { x: 150, y: 550, pressure: 0.7, time: 0 },
      { x: 300, y: 450, pressure: 0.8, time: 80 },
      { x: 450, y: 550, pressure: 0.7, time: 160 },
    ],
    params: {
      color: { r: 0.9, g: 0.7, b: 0.2 },
      waterAmount: 0.7,
      pigmentDensity: 0.65,
      brushRadius: 25,
    },
  });

  console.log(`\n✓ Created ${demoStrokes.length} test strokes`);

  // Animation state
  let currentStrokeIndex = 0;
  let simulationStep = 0;
  let maxStepsBeforeNextStroke = 100; // Simulate for this many steps before next stroke
  let isAnimating = true;
  let totalSimulationSteps = 0;

  // Track wet-on-wet detection results
  const detectionResults: Array<{
    strokeId: string;
    isWetOnWet: boolean;
    wetnessLevel: number;
  }> = [];

  console.log('\n=== Starting Animation ===');
  console.log('Watch for wet-on-wet blending vs wet-on-dry layering!\n');

  // Animation loop
  function animate() {
    // Deposit next stroke if it's time
    if (currentStrokeIndex < demoStrokes.length) {
      const nextStroke = demoStrokes[currentStrokeIndex];

      // Check if we've simulated enough OR if this is the first stroke
      if (simulationStep >= maxStepsBeforeNextStroke || currentStrokeIndex === 0) {
        console.log(`\n--- Depositing stroke ${currentStrokeIndex + 1}/${demoStrokes.length}: ${nextStroke.id} ---`);

        const result = simulation.depositStroke(nextStroke);

        // Log detection result
        console.log(
          `  Type: ${result.isWetOnWet ? '🌊 WET-ON-WET' : '🎨 WET-ON-DRY'} (wetness: ${result.wetnessLevel.toFixed(3)})`
        );

        detectionResults.push({
          strokeId: nextStroke.id,
          isWetOnWet: result.isWetOnWet,
          wetnessLevel: result.wetnessLevel,
        });

        currentStrokeIndex++;
        simulationStep = 0;

        // Determine how many steps to run before next stroke
        if (currentStrokeIndex < demoStrokes.length) {
          const timeDiff = demoStrokes[currentStrokeIndex].timestamp - nextStroke.timestamp;
          maxStepsBeforeNextStroke = Math.max(10, Math.min(timeDiff / 10, 500));
        } else {
          maxStepsBeforeNextStroke = 400; // Final drying phase
        }
      }
    }

    // Run simulation step
    if (isAnimating) {
      simulation.step();
      simulationStep++;
      totalSimulationSteps++;

      // Log progress every 100 steps
      if (totalSimulationSteps % 100 === 0) {
        console.log(`  Simulation step: ${totalSimulationSteps}`);
      }

      // Stop after all strokes deposited and dried
      if (currentStrokeIndex >= demoStrokes.length && simulationStep >= maxStepsBeforeNextStroke) {
        if (isAnimating) {
          console.log('\n=== Animation Complete ===');
          console.log(`✓ Total simulation steps: ${totalSimulationSteps}`);
          console.log('\n=== Wet-on-Wet Detection Summary ===');

          detectionResults.forEach((result) => {
            console.log(
              `  ${result.strokeId}: ${result.isWetOnWet ? 'WET-ON-WET 🌊' : 'WET-ON-DRY 🎨'} (wetness: ${result.wetnessLevel.toFixed(3)})`
            );
          });

          console.log('\n✓ Observe the differences:');
          console.log('  - Wet-on-wet: Colors blend and mix (yellow + blue = green)');
          console.log('  - Wet-on-dry: Colors layer (no mixing, distinct edges)');
          console.log('  - Higher wetness = more blending');

          isAnimating = false;
        }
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

    // Continue animation loop
    requestAnimationFrame(animate);
  }

  // Start animation
  console.log('Animation started - watch the canvas!');
  console.log('Strokes will be deposited with timing to show wet-on-wet vs wet-on-dry\n');
  animate();

  // Add UI info
  const infoDiv = document.querySelector('.info') as HTMLDivElement;
  if (infoDiv) {
    infoDiv.innerHTML = `
      <strong>Phase 4: Stroke Interaction - LIVE DEMO</strong><br>
      <span style="color: #2c5aa0;">Animation running...</span><br>
      <small>🌊 Wet-on-wet: Blending | 🎨 Wet-on-dry: Layering</small>
    `;

    // Update info when done
    setTimeout(() => {
      if (!isAnimating) {
        const wetOnWetCount = detectionResults.filter((r) => r.isWetOnWet).length;
        const wetOnDryCount = detectionResults.filter((r) => !r.isWetOnWet).length;

        infoDiv.innerHTML = `
          <strong>Phase 4: Stroke Interaction - COMPLETE</strong><br>
          <span style="color: #2a9d2a;">✓ Animation finished</span><br>
          <small>🌊 Wet-on-wet: ${wetOnWetCount} strokes | 🎨 Wet-on-dry: ${wetOnDryCount} strokes</small>
        `;
      }
    }, 20000); // Check after 20 seconds
  }
} catch (error) {
  console.error('Failed to initialize:', error);
  throw error;
}
