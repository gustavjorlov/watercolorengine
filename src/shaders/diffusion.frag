#version 300 es
precision highp float;

in vec2 v_uv;
out vec2 fragColor;

uniform sampler2D u_wetness;
uniform vec2 u_texelSize;
uniform float u_diffusionRate;
uniform int u_direction;  // 0 = horizontal, 1 = vertical

void main() {
  vec2 wetness = texture(u_wetness, v_uv).rg;
  float centerWater = wetness.r;
  float dryingTimer = wetness.g;

  // Separable Gaussian blur weights (5-tap)
  // Kernel: [0.0625, 0.25, 0.375, 0.25, 0.0625]
  float sum = 0.0;

  vec2 offset = (u_direction == 0) ? vec2(u_texelSize.x, 0.0) : vec2(0.0, u_texelSize.y);

  // Center
  sum += centerWater * 0.375;

  // Adjacent pixels
  sum += texture(u_wetness, v_uv + offset * 1.0).r * 0.25;
  sum += texture(u_wetness, v_uv - offset * 1.0).r * 0.25;

  // Further pixels
  sum += texture(u_wetness, v_uv + offset * 2.0).r * 0.0625;
  sum += texture(u_wetness, v_uv - offset * 2.0).r * 0.0625;

  // Mix based on diffusion rate and wetness
  // Wetter areas diffuse more
  float diffusionStrength = u_diffusionRate * centerWater;
  float newWater = mix(centerWater, sum, diffusionStrength);

  fragColor = vec2(newWater, dryingTimer);
}
