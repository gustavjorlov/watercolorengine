#version 300 es

// Fullscreen quad vertex shader
// Generates clip space coordinates and UVs without vertex buffer input

out vec2 v_uv;

void main() {
  // Generate fullscreen quad from vertex ID
  // 0: (-1, -1), 1: (3, -1), 2: (-1, 3)
  // This oversized triangle covers the entire screen
  float x = float((gl_VertexID & 1) << 2);
  float y = float((gl_VertexID & 2) << 1);

  v_uv = vec2(x * 0.5, y * 0.5);
  gl_Position = vec4(x - 1.0, y - 1.0, 0.0, 1.0);
}
