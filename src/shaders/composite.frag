#version 300 es
precision highp float;

in vec2 v_uv;
out vec4 fragColor;

uniform sampler2D u_pigment;
uniform vec3 u_paperColor;  // Background paper color (default: white)

// Subtractive compositing for pigment over paper
vec3 subtractiveComposite(vec3 paper, vec3 pigment, float opacity) {
  // Convert colors to absorption space
  vec3 paperReflect = paper;
  vec3 pigmentReflect = pigment;

  // Calculate absorption coefficients
  vec3 kPaper = (1.0 - paperReflect) * (1.0 - paperReflect) / (2.0 * max(paperReflect, 0.001));
  vec3 kPigment = (1.0 - pigmentReflect) * (1.0 - pigmentReflect) / (2.0 * max(pigmentReflect, 0.001));

  // Mix based on opacity (higher opacity = more pigment absorption)
  vec3 kMixed = mix(kPaper, kPigment, opacity);

  // Convert back to reflectance
  vec3 rMixed = 1.0 + kMixed - sqrt(kMixed * kMixed + 2.0 * kMixed);

  return clamp(rMixed, 0.0, 1.0);
}

void main() {
  // Sample pigment buffer
  vec4 pigment = texture(u_pigment, v_uv);

  // Extract pigment color and concentration
  vec3 pigmentColor = pigment.rgb;
  float concentration = pigment.a;

  // Map concentration to opacity
  // Higher concentration = more opaque (blocks more light)
  float opacity = clamp(concentration * 0.5, 0.0, 1.0);

  // Use subtractive compositing for realistic watercolor appearance
  vec3 color;
  if (concentration > 0.001) {
    color = subtractiveComposite(u_paperColor, pigmentColor, opacity);
  } else {
    color = u_paperColor;
  }

  fragColor = vec4(color, 1.0);
}
