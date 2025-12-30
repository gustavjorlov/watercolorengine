/**
 * Data structures for watercolor stroke representation and recipe format
 */

/**
 * A single point in a stroke path
 */
export interface Point {
  x: number;           // Canvas coordinates (0 to width)
  y: number;           // Canvas coordinates (0 to height)
  pressure: number;    // 0-1, affects deposit amount
  time: number;        // Relative time within stroke (milliseconds)
}

/**
 * Color representation in RGB (0-1 range)
 */
export interface Color {
  r: number;  // Red component (0-1)
  g: number;  // Green component (0-1)
  b: number;  // Blue component (0-1)
}

/**
 * Parameters that control stroke appearance
 */
export interface StrokeParams {
  color: Color;           // RGB color
  waterAmount: number;    // 0-1, affects spread distance
  pigmentDensity: number; // 0-1, affects opacity
  brushRadius: number;    // Brush radius in pixels
}

/**
 * A single watercolor stroke
 */
export interface Stroke {
  id: string;           // Unique identifier
  timestamp: number;    // Relative time for ordering (milliseconds)
  path: Point[];        // Sequence of positions
  params: StrokeParams; // Stroke parameters
}

/**
 * Canvas configuration
 */
export interface CanvasConfig {
  width: number;
  height: number;
  paperType?: string;   // Future: texture identifier
}

/**
 * Complete recipe for a watercolor painting
 * This format enables reproducibility through deterministic replay
 */
export interface Recipe {
  version: string;      // Schema version for compatibility
  canvas: CanvasConfig; // Canvas dimensions and settings
  seed: number;         // Master seed for all randomness
  strokes: Stroke[];    // Ordered array of strokes
}
