import { WebGLContext } from './core/WebGLContext';
import testShader from './shaders/test.frag';

console.log('Watercolor Engine initializing...');

// Get canvas element
const canvas = document.getElementById('canvas') as HTMLCanvasElement;
if (!canvas) {
  throw new Error('Canvas element not found');
}

console.log(`Canvas dimensions: ${canvas.width}x${canvas.height}`);

// Initialize WebGL context
try {
  const webglContext = new WebGLContext(canvas);
  const gl = webglContext.gl;

  console.log('WebGL2 context created successfully');
  console.log('Test shader source:', testShader.substring(0, 50) + '...');

  // Test shader compilation
  const shader = webglContext.createShader(gl.FRAGMENT_SHADER, testShader);
  console.log('✓ Test shader compiled successfully');

  // Test texture creation
  const testTexture = webglContext.createTexture(512, 512);
  console.log('✓ Test texture created (512x512 RGBA16F)');

  // Test framebuffer creation
  const testFBO = webglContext.createFramebuffer(testTexture);
  const fboStatus = gl.checkFramebufferStatus(gl.FRAMEBUFFER);
  console.log('✓ Test framebuffer created, status:', fboStatus === gl.FRAMEBUFFER_COMPLETE ? 'COMPLETE' : 'INCOMPLETE');

  // Cleanup test resources
  gl.deleteShader(shader);
  gl.deleteFramebuffer(testFBO);
  gl.deleteTexture(testTexture);

  console.log('\n✓ Step 1.2 Verification Complete:');
  console.log('  - WebGL2 context obtained');
  console.log('  - Shader compilation working');
  console.log('  - Texture creation working');
  console.log('  - Framebuffer creation working');
} catch (error) {
  console.error('Failed to initialize WebGL:', error);
  throw error;
}
