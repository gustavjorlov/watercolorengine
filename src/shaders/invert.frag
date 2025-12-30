#version 300 es
precision highp float;

in vec2 v_uv;
out vec4 fragColor;

uniform sampler2D u_texture;

void main() {
  vec4 color = texture(u_texture, v_uv);
  // Invert RGB channels, keep alpha
  fragColor = vec4(1.0 - color.rgb, color.a);
}
