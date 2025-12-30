/**
 * xorshift128+ Pseudo-Random Number Generator
 *
 * A fast, high-quality PRNG with seedable state for reproducibility.
 * Uses 128-bit state and produces uniformly distributed random numbers.
 */
export class XorShift128Plus {
  private state: [bigint, bigint];

  constructor(seed: number) {
    this.state = this.initializeState(seed);
  }

  /**
   * Initialize state from seed using SplitMix64 algorithm
   * This ensures good state distribution from simple integer seeds
   */
  private initializeState(seed: number): [bigint, bigint] {
    // Convert seed to bigint
    let state = BigInt(seed);

    // SplitMix64 to generate first state value
    state += 0x9e3779b97f4a7c15n;
    let z = state;
    z = (z ^ (z >> 30n)) * 0xbf58476d1ce4e5b9n;
    z = (z ^ (z >> 27n)) * 0x94d049bb133111ebn;
    const s0 = z ^ (z >> 31n);

    // SplitMix64 again for second state value
    state += 0x9e3779b97f4a7c15n;
    z = state;
    z = (z ^ (z >> 30n)) * 0xbf58476d1ce4e5b9n;
    z = (z ^ (z >> 27n)) * 0x94d049bb133111ebn;
    const s1 = z ^ (z >> 31n);

    return [s0, s1];
  }

  /**
   * Generate next random number
   * Returns a value in the range [0, 1)
   */
  next(): number {
    let [s0, s1] = this.state;
    const result = s0 + s1;

    s1 ^= s0;
    this.state = [
      ((s0 << 24n) | (s0 >> 40n)) ^ s1 ^ (s1 << 16n),
      (s1 << 37n) | (s1 >> 27n),
    ];

    // Convert to float in [0, 1) range
    // Use 53 bits of precision (JavaScript number has 53-bit mantissa)
    return Number(result & 0x1fffffffffffffn) / 0x20000000000000;
  }

  /**
   * Alias for next() for convenience
   */
  random(): number {
    return this.next();
  }

  /**
   * Generate random number in range [min, max)
   */
  randomRange(min: number, max: number): number {
    return min + this.next() * (max - min);
  }

  /**
   * Generate random integer in range [min, max)
   */
  randomInt(min: number, max: number): number {
    return Math.floor(this.randomRange(min, max));
  }

  /**
   * Generate random number from normal (Gaussian) distribution
   * Using Box-Muller transform
   * Mean = 0, Standard deviation = 1
   */
  randomGaussian(): number {
    const u1 = this.next();
    const u2 = this.next();
    return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
  }

  /**
   * Generate random number from normal distribution with custom mean and stddev
   */
  randomGaussianCustom(mean: number, stddev: number): number {
    return mean + this.randomGaussian() * stddev;
  }

  /**
   * Generate random boolean with given probability of true
   */
  randomBool(probability: number = 0.5): boolean {
    return this.next() < probability;
  }

  /**
   * Reset the RNG to a new seed
   */
  reseed(seed: number): void {
    this.state = this.initializeState(seed);
  }

  /**
   * Get current state (for debugging/serialization)
   */
  getState(): [bigint, bigint] {
    return [...this.state];
  }

  /**
   * Set state directly (for deserialization)
   */
  setState(state: [bigint, bigint]): void {
    this.state = [...state];
  }
}

/**
 * Global RNG instance
 * Used throughout the watercolor engine for reproducible randomness
 */
let globalRNG: XorShift128Plus | null = null;

/**
 * Initialize or reset the global RNG with a seed
 */
export function initRNG(seed: number): XorShift128Plus {
  globalRNG = new XorShift128Plus(seed);
  return globalRNG;
}

/**
 * Get the global RNG instance
 * Throws error if not initialized
 */
export function getRNG(): XorShift128Plus {
  if (!globalRNG) {
    throw new Error('Global RNG not initialized. Call initRNG(seed) first.');
  }
  return globalRNG;
}

/**
 * Check if global RNG is initialized
 */
export function isRNGInitialized(): boolean {
  return globalRNG !== null;
}
