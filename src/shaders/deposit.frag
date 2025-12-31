#version 300 es
precision highp float;

in vec2 v_uv;
out vec4 fragColor;

uniform sampler2D u_existingPigment;  // Current pigment buffer
uniform sampler2D u_newDeposit;       // New stroke deposit
uniform vec2 u_depositOffset;         // Offset of deposit in canvas space
uniform vec2 u_depositSize;           // Size of deposit texture
uniform vec2 u_canvasSize;            // Canvas dimensions

// Subtractive color mixing using Kubelka-Munk approximation
vec3 subtractiveBlend(vec3 color1, float weight1, vec3 color2, float weight2) {
  // Convert RGB to reflectance (inverse of absorption)
  // Darker colors have lower reflectance (absorb more light)
  vec3 r1 = color1;
  vec3 r2 = color2;

  // Calculate absorption coefficients (K) and scattering (S)
  // K/S ratio determines final color in Kubelka-Munk theory
  // Simplified: absorption = (1 - R)^2 / (2R)
  vec3 k1 = (1.0 - r1) * (1.0 - r1) / (2.0 * max(r1, 0.001));
  vec3 k2 = (1.0 - r2) * (1.0 - r2) / (2.0 * max(r2, 0.001));

  // Mix absorption coefficients (weighted average)
  float totalWeight = weight1 + weight2;
  vec3 kMixed = (k1 * weight1 + k2 * weight2) / max(totalWeight, 0.001);

  // Convert back to reflectance: R = 1 + K/S - sqrt((K/S)^2 + 2*K/S)
  // Simplified inverse: R = 1 + k - sqrt(k^2 + 2k)
  vec3 rMixed = 1.0 + kMixed - sqrt(kMixed * kMixed + 2.0 * kMixed);

  // Clamp to valid range
  return clamp(rMixed, 0.0, 1.0);
}

void main() {
  // Sample existing pigment at this location
  vec4 existing = texture(u_existingPigment, v_uv);

  // Calculate UV in deposit texture
  vec2 canvasPos = v_uv * u_canvasSize;
  vec2 depositPos = canvasPos - u_depositOffset;
  vec2 depositUV = depositPos / u_depositSize;

  // Sample new deposit (0 if outside bounds)
  vec4 deposit = vec4(0.0);
  if (depositUV.x >= 0.0 && depositUV.x <= 1.0 &&
      depositUV.y >= 0.0 && depositUV.y <= 1.0) {
    deposit = texture(u_newDeposit, depositUV);
  }

  // Subtractive color mixing for pigments
  vec3 mixedColor;
  float totalConcentration = existing.a + deposit.a;

  if (existing.a > 0.001 && deposit.a > 0.001) {
    // Both pigments present - use subtractive blending
    mixedColor = subtractiveBlend(existing.rgb, existing.a, deposit.rgb, deposit.a);
  } else if (deposit.a > 0.001) {
    // Only new deposit
    mixedColor = deposit.rgb;
  } else {
    // Only existing pigment
    mixedColor = existing.rgb;
  }

  vec4 result = vec4(mixedColor, totalConcentration);

  // Clamp to reasonable values to prevent overflow
  result = clamp(result, 0.0, 10.0);

  fragColor = result;
}
