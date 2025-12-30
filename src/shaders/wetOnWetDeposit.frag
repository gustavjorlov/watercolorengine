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

  // Step 4.2: Wet-on-Wet Blending
  if (u_isWetOnWet && existing.a > 0.001) {
    // Wet-on-wet: colors mix more freely
    // Blend colors based on wetness level (wetter = more mixing)
    float mixFactor = u_wetnessLevel * 0.7; // Max 70% mixing

    // Average the colors (subtractive color mixing approximation)
    vec3 mixedColor = mix(
      existing.rgb * existing.a,
      newPigment.rgb * newPigment.a,
      mixFactor
    );

    // Combine concentrations
    float totalConcentration = existing.a + newPigment.a * (1.0 - mixFactor * 0.5);

    // Normalize color
    vec3 finalColor = totalConcentration > 0.001
      ? mixedColor / totalConcentration
      : mixedColor;

    fragColor = vec4(finalColor, totalConcentration);
  } else {
    // Wet-on-dry or first stroke: simple additive blending
    // Weight colors by their concentrations
    float totalAlpha = existing.a + newPigment.a;
    vec3 blendedColor = vec3(0.0);

    if (totalAlpha > 0.001) {
      blendedColor = (existing.rgb * existing.a + newPigment.rgb * newPigment.a) / totalAlpha;
    }

    fragColor = vec4(blendedColor, totalAlpha);
  }

  // Clamp to prevent overflow
  fragColor = clamp(fragColor, 0.0, 10.0);
}
