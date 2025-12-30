import { Stroke, Point } from '../types/stroke';

/**
 * Result of stroke rasterization
 */
export interface RasterizedStroke {
  data: Float32Array;  // RGBA data (R,G,B = pigment color, A = water amount)
  width: number;
  height: number;
  offsetX: number;     // Offset from canvas origin
  offsetY: number;     // Offset from canvas origin
}

/**
 * Interpolate path points to uniform spacing
 * Returns evenly spaced points along the stroke path
 */
function interpolatePath(path: Point[], spacing: number): Point[] {
  if (path.length === 0) return [];
  if (path.length === 1) return [path[0]];

  const interpolated: Point[] = [];
  let accumulatedDistance = 0;

  // Start with first point
  interpolated.push(path[0]);

  for (let i = 0; i < path.length - 1; i++) {
    const p0 = path[i];
    const p1 = path[i + 1];

    const dx = p1.x - p0.x;
    const dy = p1.y - p0.y;
    const segmentLength = Math.sqrt(dx * dx + dy * dy);

    if (segmentLength === 0) continue;

    const numSteps = Math.ceil(segmentLength / spacing);
    const stepSize = segmentLength / numSteps;

    for (let step = 1; step <= numSteps; step++) {
      const t = step / numSteps;
      const point: Point = {
        x: p0.x + dx * t,
        y: p0.y + dy * t,
        pressure: p0.pressure + (p1.pressure - p0.pressure) * t,
        time: p0.time + (p1.time - p0.time) * t,
      };
      interpolated.push(point);
    }
  }

  return interpolated;
}

/**
 * Smooth step function for falloff
 */
function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

/**
 * Rasterize a stroke into a Float32Array
 *
 * The stroke is rasterized into a bounding box with circular splats
 * Output format: RGBA32F where:
 * - RGB = pigment color * pigment density * pressure * falloff
 * - A = water amount * pressure * falloff
 */
export function rasterizeStroke(
  stroke: Stroke,
  canvasWidth: number,
  canvasHeight: number
): RasterizedStroke {
  const { path, params } = stroke;
  const { color, waterAmount, pigmentDensity, brushRadius } = params;

  if (path.length === 0) {
    return {
      data: new Float32Array(0),
      width: 0,
      height: 0,
      offsetX: 0,
      offsetY: 0,
    };
  }

  // Interpolate path to uniform spacing (quarter of brush radius)
  const spacing = Math.max(1, brushRadius / 4);
  const interpolatedPath = interpolatePath(path, spacing);

  // Calculate bounding box
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;

  for (const point of interpolatedPath) {
    minX = Math.min(minX, point.x - brushRadius);
    minY = Math.min(minY, point.y - brushRadius);
    maxX = Math.max(maxX, point.x + brushRadius);
    maxY = Math.max(maxY, point.y + brushRadius);
  }

  // Clamp to canvas bounds
  minX = Math.max(0, Math.floor(minX));
  minY = Math.max(0, Math.floor(minY));
  maxX = Math.min(canvasWidth, Math.ceil(maxX));
  maxY = Math.min(canvasHeight, Math.ceil(maxY));

  const width = maxX - minX;
  const height = maxY - minY;

  if (width <= 0 || height <= 0) {
    return {
      data: new Float32Array(0),
      width: 0,
      height: 0,
      offsetX: 0,
      offsetY: 0,
    };
  }

  // Create output buffer (RGBA)
  const data = new Float32Array(width * height * 4);

  // Rasterize each point as a circular splat
  for (const point of interpolatedPath) {
    const centerX = point.x - minX;
    const centerY = point.y - minY;

    // Bounding box for this splat
    const splatMinX = Math.max(0, Math.floor(centerX - brushRadius));
    const splatMinY = Math.max(0, Math.floor(centerY - brushRadius));
    const splatMaxX = Math.min(width, Math.ceil(centerX + brushRadius));
    const splatMaxY = Math.min(height, Math.ceil(centerY + brushRadius));

    // Deposit splat
    for (let y = splatMinY; y < splatMaxY; y++) {
      for (let x = splatMinX; x < splatMaxX; x++) {
        const dx = x - centerX;
        const dy = y - centerY;
        const dist = Math.sqrt(dx * dx + dy * dy);

        // Circular falloff
        const falloff = smoothstep(brushRadius, 0, dist);

        if (falloff > 0) {
          const index = (y * width + x) * 4;

          // Pigment deposit (RGB)
          const pigmentAmount = pigmentDensity * point.pressure * falloff;
          data[index + 0] += color.r * pigmentAmount;
          data[index + 1] += color.g * pigmentAmount;
          data[index + 2] += color.b * pigmentAmount;

          // Water deposit (Alpha)
          const waterDeposit = waterAmount * point.pressure * falloff;
          data[index + 3] += waterDeposit;
        }
      }
    }
  }

  return {
    data,
    width,
    height,
    offsetX: minX,
    offsetY: minY,
  };
}

/**
 * Helper to create a simple test stroke
 */
export function createTestStroke(
  x: number,
  y: number,
  radius: number,
  color: { r: number; g: number; b: number } = { r: 0.8, g: 0.2, b: 0.2 }
): Stroke {
  return {
    id: `test-${Date.now()}`,
    timestamp: 0,
    path: [
      { x, y, pressure: 0.8, time: 0 },
    ],
    params: {
      color,
      waterAmount: 0.6,
      pigmentDensity: 0.7,
      brushRadius: radius,
    },
  };
}
