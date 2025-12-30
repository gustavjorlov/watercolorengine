#version 300 es
precision highp float;

in vec2 v_uv;
out vec4 fragColor;

uniform sampler2D u_pigment;
uniform sampler2D u_wetness;
uniform sampler2D u_prevWetness;
uniform vec2 u_texelSize;
uniform float u_edgeDarkenFactor;

void main() {
  vec4 pigment = texture(u_pigment, v_uv);
  float currentWet = texture(u_wetness, v_uv).r;
  float prevWet = texture(u_prevWetness, v_uv).r;

  // Detect drying boundary: wetness is decreasing
  float dryingRate = max(0.0, prevWet - currentWet);

  // Sample neighbor wetness (4-connected)
  vec2 ts = u_texelSize;
  float neighborAvg = 0.25 * (
    texture(u_wetness, v_uv + vec2(-ts.x, 0.0)).r +
    texture(u_wetness, v_uv + vec2( ts.x, 0.0)).r +
    texture(u_wetness, v_uv + vec2(0.0, -ts.y)).r +
    texture(u_wetness, v_uv + vec2(0.0,  ts.y)).r
  );

  // Boundary detection: current pixel wetter than neighbors AND drying
  float isBoundary = 0.0;
  if (currentWet > neighborAvg && dryingRate > 0.001) {
    isBoundary = 1.0;
  }

  // Concentrate pigment at drying edges
  // This creates the characteristic cauliflower/dark edge effect
  float concentrationBoost = 1.0 + isBoundary * u_edgeDarkenFactor * dryingRate;

  // Apply to pigment concentration (alpha channel)
  pigment.a *= concentrationBoost;

  // Clamp to prevent overflow
  pigment = clamp(pigment, 0.0, 10.0);

  fragColor = pigment;
}
