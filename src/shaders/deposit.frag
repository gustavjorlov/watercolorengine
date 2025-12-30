#version 300 es
precision highp float;

in vec2 v_uv;
out vec4 fragColor;

uniform sampler2D u_existingPigment;  // Current pigment buffer
uniform sampler2D u_newDeposit;       // New stroke deposit
uniform vec2 u_depositOffset;         // Offset of deposit in canvas space
uniform vec2 u_depositSize;           // Size of deposit texture
uniform vec2 u_canvasSize;            // Canvas dimensions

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

  // Blend: add new deposit to existing
  // RGB: pigment color accumulates
  // A: pigment concentration/density accumulates
  vec4 result = existing + deposit;

  // Clamp to reasonable values to prevent overflow
  result = clamp(result, 0.0, 10.0);

  fragColor = result;
}
