import { WebGLContext } from './core/WebGLContext';
import { QuadRenderer } from './core/QuadRenderer';
import { Simulation } from './core/Simulation';
import { PaintingModel } from './core/PaintingModel';
import { Stroke, Recipe } from './types/stroke';
import { initRNG } from './utils/random';
import passthroughVert from './shaders/passthrough.vert';
import compositeFrag from './shaders/composite.frag';

console.log('Watercolor Engine - Phase 5: Recipe System and Replay');

// Get canvas element
const canvas = document.getElementById('canvas') as HTMLCanvasElement;
if (!canvas) {
  throw new Error('Canvas element not found');
}

console.log(`Canvas dimensions: ${canvas.width}x${canvas.height}`);

// Get UI elements
const exportRecipeBtn = document.getElementById('exportRecipe') as HTMLButtonElement;
const importRecipeBtn = document.getElementById('importRecipe') as HTMLButtonElement;
const exportPNGBtn = document.getElementById('exportPNG') as HTMLButtonElement;
const replayDemoBtn = document.getElementById('replayDemo') as HTMLButtonElement;
const fileInput = document.getElementById('fileInput') as HTMLInputElement;
const recipeInfo = document.getElementById('recipeInfo') as HTMLSpanElement;
const statusText = document.getElementById('statusText') as HTMLSpanElement;
const progressBar = document.getElementById('progressBar') as HTMLDivElement;
const progressText = document.getElementById('progressText') as HTMLDivElement;

// Initialize WebGL context
let webglContext: WebGLContext;
let gl: WebGL2RenderingContext;
let simulation: Simulation;
let compositor: QuadRenderer;
let paintingModel: PaintingModel;
let currentRecipe: Recipe | null = null;

try {
  webglContext = new WebGLContext(canvas);
  gl = webglContext.gl;

  console.log('\n=== Phase 5: Recipe System and Replay ===\n');

  // Initialize simulation
  simulation = new Simulation(webglContext, canvas.width, canvas.height);
  console.log('✓ Simulation created');

  // Create compositor for display
  compositor = new QuadRenderer(webglContext);
  compositor.setShaders(passthroughVert, compositeFrag);
  console.log('✓ Compositor ready');

  // Create painting model
  const seed = 12345; // Fixed seed for reproducibility
  paintingModel = new PaintingModel(canvas.width, canvas.height, seed);
  console.log(`✓ Painting model created (seed: ${seed})`);

  // Initialize RNG
  initRNG(seed);

  // Create demo recipe
  function createDemoRecipe(): Recipe {
    const demoStrokes: Stroke[] = [];

    // Stroke 1: Red circle
    demoStrokes.push({
      id: 'demo-red-1',
      timestamp: 0,
      path: [{ x: 200, y: 200, pressure: 0.8, time: 0 }],
      params: {
        color: { r: 0.9, g: 0.2, b: 0.3 },
        waterAmount: 0.7,
        pigmentDensity: 0.6,
        brushRadius: 50,
      },
    });

    // Stroke 2: Blue over wet red (wet-on-wet)
    demoStrokes.push({
      id: 'demo-blue-2',
      timestamp: 50,
      path: [{ x: 230, y: 200, pressure: 0.8, time: 0 }],
      params: {
        color: { r: 0.2, g: 0.4, b: 0.9 },
        waterAmount: 0.65,
        pigmentDensity: 0.6,
        brushRadius: 45,
      },
    });

    // Stroke 3: Yellow circle (isolated)
    demoStrokes.push({
      id: 'demo-yellow-3',
      timestamp: 1000,
      path: [{ x: 500, y: 250, pressure: 0.8, time: 0 }],
      params: {
        color: { r: 0.9, g: 0.8, b: 0.2 },
        waterAmount: 0.75,
        pigmentDensity: 0.6,
        brushRadius: 55,
      },
    });

    // Stroke 4: Green line
    demoStrokes.push({
      id: 'demo-green-line-4',
      timestamp: 1500,
      path: [
        { x: 100, y: 450, pressure: 0.6, time: 0 },
        { x: 250, y: 480, pressure: 0.8, time: 60 },
        { x: 400, y: 450, pressure: 0.7, time: 120 },
        { x: 550, y: 470, pressure: 0.6, time: 180 },
      ],
      params: {
        color: { r: 0.3, g: 0.8, b: 0.4 },
        waterAmount: 0.7,
        pigmentDensity: 0.65,
        brushRadius: 30,
      },
    });

    // Stroke 5: Purple accent
    demoStrokes.push({
      id: 'demo-purple-5',
      timestamp: 2500,
      path: [{ x: 650, y: 350, pressure: 0.85, time: 0 }],
      params: {
        color: { r: 0.7, g: 0.2, b: 0.8 },
        waterAmount: 0.8,
        pigmentDensity: 0.55,
        brushRadius: 48,
      },
    });

    return {
      version: '1.0.0',
      canvas: {
        width: canvas.width,
        height: canvas.height,
      },
      seed: paintingModel.getSeed(),
      strokes: demoStrokes,
    };
  }

  // Render the current state
  function render() {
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
  }

  // Update recipe info display
  function updateRecipeInfo(recipe: Recipe) {
    recipeInfo.textContent = `${recipe.strokes.length} strokes, seed: ${recipe.seed}, ${recipe.canvas.width}x${recipe.canvas.height}`;
  }

  // Update progress bar
  function updateProgress(current: number, total: number) {
    const percentage = total > 0 ? Math.round((current / total) * 100) : 0;
    progressBar.style.width = `${percentage}%`;
    progressText.textContent = `${percentage}%`;
  }

  // Export recipe as JSON
  exportRecipeBtn.addEventListener('click', () => {
    if (!currentRecipe) {
      alert('No recipe to export. Run the demo first!');
      return;
    }

    const json = JSON.stringify(currentRecipe, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `watercolor-recipe-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);

    console.log('✓ Recipe exported');
    statusText.textContent = 'Recipe exported successfully!';
    statusText.style.color = '#2a9d2a';
  });

  // Import recipe from file
  importRecipeBtn.addEventListener('click', () => {
    fileInput.click();
  });

  fileInput.addEventListener('change', async (e) => {
    const file = (e.target as HTMLInputElement).files?.[0];
    if (!file) return;

    try {
      const text = await file.text();
      const recipe = JSON.parse(text) as Recipe;

      // Validate recipe
      if (!recipe.version || !recipe.canvas || !recipe.strokes) {
        throw new Error('Invalid recipe format');
      }

      console.log('\n=== Importing Recipe ===');
      console.log(`File: ${file.name}`);
      console.log(`Strokes: ${recipe.strokes.length}`);
      console.log(`Seed: ${recipe.seed}`);

      // Replay the imported recipe
      statusText.textContent = 'Replaying imported recipe...';
      statusText.style.color = '#2c5aa0';

      // Disable buttons during replay
      exportRecipeBtn.disabled = true;
      importRecipeBtn.disabled = true;
      exportPNGBtn.disabled = true;
      replayDemoBtn.disabled = true;

      // Replay using animation
      await replayRecipeAnimated(recipe);

      currentRecipe = recipe;
      updateRecipeInfo(recipe);

      statusText.textContent = 'Recipe imported and replayed successfully!';
      statusText.style.color = '#2a9d2a';

      // Re-enable buttons
      exportRecipeBtn.disabled = false;
      importRecipeBtn.disabled = false;
      exportPNGBtn.disabled = false;
      replayDemoBtn.disabled = false;
    } catch (error) {
      console.error('Failed to import recipe:', error);
      alert(`Failed to import recipe: ${(error as Error).message}`);
      statusText.textContent = 'Import failed!';
      statusText.style.color = '#c82333';
    }

    // Reset file input
    fileInput.value = '';
  });

  // Export PNG
  exportPNGBtn.addEventListener('click', () => {
    // Render one more time to ensure current state
    render();

    // Convert canvas to blob
    canvas.toBlob((blob) => {
      if (!blob) {
        alert('Failed to export PNG');
        return;
      }

      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `watercolor-${Date.now()}.png`;
      a.click();
      URL.revokeObjectURL(url);

      console.log('✓ PNG exported');
      statusText.textContent = 'PNG exported successfully!';
      statusText.style.color = '#2a9d2a';
    });
  });

  // Replay recipe with animation
  async function replayRecipeAnimated(recipe: Recipe): Promise<void> {
    return new Promise((resolve) => {
      const iterator = simulation.replayRecipeStepByStep(recipe);
      let frameCount = 0;

      // Reset progress bar at start
      updateProgress(0, 100);

      function animate() {
        const result = iterator.next();

        if (result.done) {
          console.log('✓ Replay animation complete');
          updateProgress(100, 100);
          resolve();
          return;
        }

        const state = result.value;

        // Render every 5 frames for smooth animation
        if (frameCount % 5 === 0) {
          render();
        }

        frameCount++;

        // Update status and progress
        if (frameCount % 20 === 0) {
          statusText.textContent = `Replaying... stroke ${state.strokeIndex + 1}/${state.totalStrokes}, step ${state.simulationStep}`;
        }

        // Update progress bar based on stroke completion
        updateProgress(state.strokeIndex + 1, state.totalStrokes);

        // Continue animation
        requestAnimationFrame(animate);
      }

      animate();
    });
  }

  // Replay demo button
  replayDemoBtn.addEventListener('click', async () => {
    console.log('\n=== Replaying Demo Recipe ===');

    // Create demo recipe
    const demoRecipe = createDemoRecipe();
    currentRecipe = demoRecipe;
    updateRecipeInfo(demoRecipe);

    statusText.textContent = 'Replaying demo...';
    statusText.style.color = '#2c5aa0';

    // Disable buttons during replay
    exportRecipeBtn.disabled = true;
    importRecipeBtn.disabled = true;
    exportPNGBtn.disabled = true;
    replayDemoBtn.disabled = true;

    // Replay with animation
    await replayRecipeAnimated(demoRecipe);

    statusText.textContent = 'Demo replay complete!';
    statusText.style.color = '#2a9d2a';

    // Re-enable buttons
    exportRecipeBtn.disabled = false;
    importRecipeBtn.disabled = false;
    exportPNGBtn.disabled = false;
    replayDemoBtn.disabled = false;
  });

  // Auto-run demo on load
  console.log('\n=== Auto-Running Demo ===');
  statusText.textContent = 'Loading demo...';
  statusText.style.color = '#2c5aa0';

  const initialRecipe = createDemoRecipe();
  currentRecipe = initialRecipe;
  updateRecipeInfo(initialRecipe);

  // Run initial demo
  replayRecipeAnimated(initialRecipe).then(() => {
    statusText.textContent = 'Demo loaded! Try exporting or importing recipes.';
    statusText.style.color = '#2a9d2a';
    console.log('\n✓ Initial demo complete');
    console.log('✓ Try the Export/Import buttons!');
  });
} catch (error) {
  console.error('Failed to initialize:', error);
  throw error;
}
