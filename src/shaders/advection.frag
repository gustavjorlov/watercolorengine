#version 300 es
precision highp float;

in vec2 v_uv;
out vec4 fragColor;

uniform sampler2D u_pigment;
uniform sampler2D u_velocity;
uniform sampler2D u_wetness;
uniform vec2 u_texelSize;
uniform float u_deltaTime;

void main() {
  // Sample velocity and wetness at current position
  vec2 velocity = texture(u_velocity, v_uv).rg;
  float wetness = texture(u_wetness, v_uv).r;

  // Semi-Lagrangian advection: trace backward along velocity
  // Find where the pigment came from
  vec2 sourceUV = v_uv - velocity * u_deltaTime;

  // Clamp to texture bounds
  sourceUV = clamp(sourceUV, vec2(0.0), vec2(1.0));

  // Sample pigment from source location
  vec4 pigment = texture(u_pigment, sourceUV);

  // Only advect pigment where there's water
  // Dry pigment stays in place
  vec4 currentPigment = texture(u_pigment, v_uv);
  fragColor = mix(currentPigment, pigment, wetness);
}
