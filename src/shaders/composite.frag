#version 300 es
precision highp float;

in vec2 v_uv;
out vec4 fragColor;

uniform sampler2D u_pigment;
uniform vec3 u_paperColor;  // Background paper color (default: white)

void main() {
  // Sample pigment buffer
  vec4 pigment = texture(u_pigment, v_uv);

  // Extract pigment color and concentration
  vec3 pigmentColor = pigment.rgb;
  float concentration = pigment.a;

  // Map concentration to opacity
  // Higher concentration = more opaque
  // This creates the characteristic watercolor transparency
  float opacity = clamp(concentration, 0.0, 1.0);

  // Blend pigment over paper using alpha blending
  // Standard alpha compositing: result = foreground * alpha + background * (1 - alpha)
  vec3 color = mix(u_paperColor, pigmentColor, opacity);

  fragColor = vec4(color, 1.0);
}
