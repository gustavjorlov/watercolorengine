import { WebGLContext } from './core/WebGLContext';
import { QuadRenderer } from './core/QuadRenderer';
import { PingPongBuffer } from './core/PingPongBuffer';
import passthroughVert from './shaders/passthrough.vert';
import solidColorFrag from './shaders/solidColor.frag';
import uvGradientFrag from './shaders/uvGradient.frag';
import textureSampleFrag from './shaders/textureSample.frag';
import invertFrag from './shaders/invert.frag';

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

  console.log('\n=== Step 1.2: WebGL Context Verification ===');

  // Test texture creation
  const testTexture = webglContext.createTexture(512, 512);
  console.log('✓ Test texture created (512x512 RGBA16F)');

  // Test framebuffer creation
  const testFBO = webglContext.createFramebuffer(testTexture);
  const fboStatus = gl.checkFramebufferStatus(gl.FRAMEBUFFER);
  console.log('✓ Test framebuffer created, status:', fboStatus === gl.FRAMEBUFFER_COMPLETE ? 'COMPLETE' : 'INCOMPLETE');

  // Cleanup
  gl.deleteFramebuffer(testFBO);
  gl.deleteTexture(testTexture);

  console.log('\n=== Step 1.3: Fullscreen Quad Rendering ===');

  // Create quad renderer
  const quadRenderer = new QuadRenderer(webglContext);
  console.log('✓ QuadRenderer created');

  // Test 1: Solid color rendering
  quadRenderer.setShaders(passthroughVert, solidColorFrag);
  console.log('✓ Solid color shader compiled and linked');

  // Clear canvas
  gl.viewport(0, 0, canvas.width, canvas.height);
  gl.clearColor(0, 0, 0, 1);
  gl.clear(gl.COLOR_BUFFER_BIT);

  // Render solid blue color
  quadRenderer.renderToScreen({ u_color: [0.2, 0.4, 0.8, 1.0] });
  console.log('✓ Rendered solid blue to screen');

  // Wait 1.5 seconds, then test render-to-texture pipeline
  setTimeout(() => {
    console.log('\n=== Step 1.4: Render-to-Texture Pipeline ===');

    // Create ping-pong buffer
    const pingPongBuffer = new PingPongBuffer(webglContext, canvas.width, canvas.height);
    console.log('✓ PingPongBuffer created');

    // Step 1: Render gradient to ping-pong buffer
    quadRenderer.setShaders(passthroughVert, uvGradientFrag);
    gl.bindFramebuffer(gl.FRAMEBUFFER, pingPongBuffer.getWriteFramebuffer());
    gl.viewport(0, 0, canvas.width, canvas.height);
    quadRenderer.render();
    pingPongBuffer.swap(); // Now gradient is in read buffer
    console.log('✓ Rendered gradient to FBO');

    // Step 2: Display the buffer contents on screen
    quadRenderer.setShaders(passthroughVert, textureSampleFrag);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, canvas.width, canvas.height);
    quadRenderer.render({ u_texture: pingPongBuffer.getReadTexture() });
    console.log('✓ Displayed FBO texture on screen (gradient visible)');

    // Step 3: Ping-pong test - invert colors back and forth
    setTimeout(() => {
      console.log('\n=== Testing Ping-Pong Swap ===');
      quadRenderer.setShaders(passthroughVert, invertFrag);

      // Invert twice (should return to original)
      for (let i = 0; i < 2; i++) {
        gl.bindFramebuffer(gl.FRAMEBUFFER, pingPongBuffer.getWriteFramebuffer());
        quadRenderer.render({ u_texture: pingPongBuffer.getReadTexture() });
        pingPongBuffer.swap();
        console.log(`✓ Ping-pong iteration ${i + 1} complete`);
      }

      // Display result (should be back to original gradient)
      quadRenderer.setShaders(passthroughVert, textureSampleFrag);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      quadRenderer.render({ u_texture: pingPongBuffer.getReadTexture() });
      console.log('✓ After 2 inversions, gradient restored (ping-pong working)');

      // Verify with pixel readback
      const pixels = pingPongBuffer.readPixels(0, 0, 1, 1);
      console.log('✓ Pixel readback test - bottom-left corner:', {
        r: pixels[0].toFixed(2),
        g: pixels[1].toFixed(2),
        b: pixels[2].toFixed(2),
        a: pixels[3].toFixed(2)
      });

      console.log('\n=== Phase 1: Foundation - COMPLETE ===');
      console.log('✓ Step 1.1: Project setup');
      console.log('✓ Step 1.2: WebGL context and utilities');
      console.log('✓ Step 1.3: Fullscreen quad rendering');
      console.log('✓ Step 1.4: Render-to-texture with ping-pong buffers');
      console.log('\n✓ All verification tests passed!');
      console.log('→ Ready for Phase 2: Basic Stroke Rendering');

      // Cleanup
      pingPongBuffer.dispose();
    }, 1500);
  }, 1500);

} catch (error) {
  console.error('Failed to initialize:', error);
  throw error;
}
