#version 300 es
precision highp float;

in vec2 v_uv;
out vec4 fragColor;

uniform sampler2D u_existingPigment;
uniform sampler2D u_newDeposit;
uniform vec2 u_depositOffset;
uniform vec2 u_depositSize;
uniform vec2 u_canvasSize;
uniform float u_wetnessLevel;  // How wet the existing surface is
uniform bool u_isWetOnWet;     // Whether this is wet-on-wet

// Subtractive color mixing using Kubelka-Munk approximation
vec3 subtractiveBlend(vec3 color1, float weight1, vec3 color2, float weight2) {
  // Convert RGB to reflectance (inverse of absorption)
  vec3 r1 = color1;
  vec3 r2 = color2;

  // Calculate absorption coefficients (K)
  // K = (1 - R)^2 / (2R)
  vec3 k1 = (1.0 - r1) * (1.0 - r1) / (2.0 * max(r1, 0.001));
  vec3 k2 = (1.0 - r2) * (1.0 - r2) / (2.0 * max(r2, 0.001));

  // Mix absorption coefficients (weighted average)
  float totalWeight = weight1 + weight2;
  vec3 kMixed = (k1 * weight1 + k2 * weight2) / max(totalWeight, 0.001);

  // Convert back to reflectance: R = 1 + k - sqrt(k^2 + 2k)
  vec3 rMixed = 1.0 + kMixed - sqrt(kMixed * kMixed + 2.0 * kMixed);

  // Clamp to valid range
  return clamp(rMixed, 0.0, 1.0);
}

void main() {
  // Sample existing pigment
  vec4 existing = texture(u_existingPigment, v_uv);

  // Calculate UV in deposit texture space
  vec2 canvasPos = v_uv * u_canvasSize;
  vec2 depositPos = canvasPos - u_depositOffset;
  vec2 depositUV = depositPos / u_depositSize;

  // Sample new deposit (if within bounds)
  vec4 newPigment = vec4(0.0);
  if (depositUV.x >= 0.0 && depositUV.x <= 1.0 &&
      depositUV.y >= 0.0 && depositUV.y <= 1.0) {
    newPigment = texture(u_newDeposit, depositUV);
  }

  // If no new pigment at this pixel, keep existing
  if (newPigment.a < 0.001) {
    fragColor = existing;
    return;
  }

  // Subtractive color mixing
  vec3 mixedColor;
  float totalConcentration;

  if (u_isWetOnWet && existing.a > 0.001) {
    // Wet-on-wet: colors mix more freely based on wetness
    float mixFactor = u_wetnessLevel * 0.8; // Wetness affects mixing

    // Use subtractive blending for realistic pigment mixing
    mixedColor = subtractiveBlend(existing.rgb, existing.a, newPigment.rgb, newPigment.a);

    // Concentration increases but wetness reduces accumulation slightly
    totalConcentration = existing.a + newPigment.a * (1.0 - mixFactor * 0.3);
  } else {
    // Wet-on-dry: layer on top with subtractive blending
    if (existing.a > 0.001) {
      mixedColor = subtractiveBlend(existing.rgb, existing.a, newPigment.rgb, newPigment.a);
    } else {
      mixedColor = newPigment.rgb;
    }
    totalConcentration = existing.a + newPigment.a;
  }

  fragColor = vec4(mixedColor, totalConcentration);

  // Clamp to prevent overflow
  fragColor = clamp(fragColor, 0.0, 10.0);
}
