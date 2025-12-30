import { Recipe, Stroke, CanvasConfig } from '../types/stroke';

/**
 * Manages the current painting state as a collection of strokes
 * Provides serialization/deserialization for recipe save/load
 */
export class PaintingModel {
  private recipe: Recipe;

  constructor(width: number, height: number, seed: number = Date.now()) {
    this.recipe = {
      version: '1.0.0',
      canvas: {
        width,
        height,
      },
      seed,
      strokes: [],
    };
  }

  /**
   * Add a stroke to the painting
   */
  addStroke(stroke: Stroke): void {
    this.strokes.push(stroke);
  }

  /**
   * Get all strokes in order
   */
  getStrokes(): Stroke[] {
    return [...this.strokes]; // Return copy to prevent external modification
  }

  /**
   * Get the current recipe
   */
  getRecipe(): Recipe {
    return {
      ...this.recipe,
      strokes: [...this.strokes],
    };
  }

  /**
   * Clear all strokes
   */
  clear(): void {
    this.strokes = [];
  }

  /**
   * Get canvas configuration
   */
  getCanvas(): CanvasConfig {
    return { ...this.recipe.canvas };
  }

  /**
   * Get the master seed
   */
  getSeed(): number {
    return this.recipe.seed;
  }

  /**
   * Set the master seed
   */
  setSeed(seed: number): void {
    this.recipe.seed = seed;
  }

  /**
   * Get the number of strokes
   */
  getStrokeCount(): number {
    return this.strokes.length;
  }

  /**
   * Serialize the recipe to JSON string
   */
  serialize(): string {
    return JSON.stringify(this.recipe, null, 2);
  }

  /**
   * Deserialize a recipe from JSON string
   * Returns a new PaintingModel instance
   */
  static deserialize(json: string): PaintingModel {
    const recipe = JSON.parse(json) as Recipe;

    // Validate basic structure
    if (!recipe.version || !recipe.canvas || !recipe.strokes) {
      throw new Error('Invalid recipe format: missing required fields');
    }

    if (!Array.isArray(recipe.strokes)) {
      throw new Error('Invalid recipe format: strokes must be an array');
    }

    // Create new model
    const model = new PaintingModel(
      recipe.canvas.width,
      recipe.canvas.height,
      recipe.seed
    );

    // Set canvas config
    model.recipe.canvas = { ...recipe.canvas };

    // Add all strokes
    for (const stroke of recipe.strokes) {
      model.addStroke(stroke);
    }

    return model;
  }

  /**
   * Load recipe data into this model (replaces current state)
   */
  loadRecipe(recipe: Recipe): void {
    this.recipe = {
      version: recipe.version,
      canvas: { ...recipe.canvas },
      seed: recipe.seed,
      strokes: [...recipe.strokes],
    };
  }

  /**
   * Create a new model from a Recipe object
   */
  static fromRecipe(recipe: Recipe): PaintingModel {
    const model = new PaintingModel(
      recipe.canvas.width,
      recipe.canvas.height,
      recipe.seed
    );
    model.loadRecipe(recipe);
    return model;
  }

  /**
   * Private accessor for strokes array (for internal manipulation)
   */
  private get strokes(): Stroke[] {
    return this.recipe.strokes;
  }

  private set strokes(strokes: Stroke[]) {
    this.recipe.strokes = strokes;
  }
}
