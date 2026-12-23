// Runs one cinematic scene as a full-screen fragment shader and keeps it smooth by
// lowering the render resolution on slower graphics cards.
import { FOOTER, HEADER } from './common.js';

// Each scene is its own small chunk, downloaded only when a chapter needs it.
const loaders = import.meta.glob('./scenes/*.js');

const MAX_PIXELS = 900_000;
const MIN_SCALE = 0.3;
const SLOW_FRAME_MS = 27;
const FAST_FRAME_MS = 18;

// Shared by all scenes, so a slower computer keeps its comfortable resolution when the
// chapter changes instead of stuttering through the search again.
let scale = 1;

const VERTEX = `#version 300 es
void main() {
  vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;

export function hasCinematicScene(scene) {
  return Object.hasOwn(loaders, `./scenes/${scene}.js`);
}

export function supportsCinematics() {
  return typeof window.WebGL2RenderingContext === 'function';
}

// Fetches the remaining scenes one by one while the reader is busy with the current one.
let preloading = false;
async function preloadScenes() {
  if (preloading) return;
  preloading = true;
  for (const load of Object.values(loaders)) await load().catch(() => {});
}

function compile(gl, type, source) {
  const shader = gl.createShader(type);
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  return shader;
}

async function link(gl, fragment, isCancelled) {
  const program = gl.createProgram();
  const shaders = [
    compile(gl, gl.VERTEX_SHADER, VERTEX),
    compile(gl, gl.FRAGMENT_SHADER, HEADER + fragment + FOOTER),
  ];
  shaders.forEach((shader) => gl.attachShader(program, shader));
  gl.linkProgram(program);

  // Let the driver compile in the background instead of freezing the page.
  const parallel = gl.getExtension('KHR_parallel_shader_compile');
  while (parallel && !isCancelled() && !gl.isContextLost()) {
    if (gl.getProgramParameter(program, parallel.COMPLETION_STATUS_KHR)) break;
    await new Promise((resolve) => setTimeout(resolve, 16));
  }
  if (isCancelled()) return null;
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    throw new Error(
      shaders.map((shader) => gl.getShaderInfoLog(shader)).join('\n') || 'Shader link failed.',
    );
  }
  return program;
}

// Draws `scene` inside `container`. `still` renders a single frame for reduced motion.
// Returns a function that stops the scene and frees the graphics card.
export function playScene(container, scene, { tension = 0, still = false, onReady, onError } = {}) {
  let cancelled = false;
  let frame = 0;
  const cleanups = [];

  async function run() {
    const canvas = document.createElement('canvas');
    canvas.className = 'cinematic-canvas';
    const gl = canvas.getContext('webgl2', {
      alpha: false,
      antialias: false,
      depth: false,
      powerPreference: 'high-performance',
    });
    if (!gl) throw new Error('WebGL 2 is not available.');
    cleanups.push(() => {
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      canvas.remove();
    });

    const { default: fragment } = await loaders[`./scenes/${scene}.js`]();
    if (cancelled) return;
    const program = await link(gl, fragment, () => cancelled);
    if (!program) return;

    container.append(canvas);
    gl.bindVertexArray(gl.createVertexArray());
    gl.useProgram(program);
    const uniform = (name) => gl.getUniformLocation(program, name);
    const uniforms = {
      resolution: uniform('uRes'),
      time: uniform('uTime'),
      tension: uniform('uTension'),
      pointer: uniform('uPointer'),
    };

    const target = { x: 0, y: 0 };
    const pointer = { x: 0, y: 0 };

    function resize() {
      const width = container.clientWidth || 1;
      const height = container.clientHeight || 1;
      const ratio = Math.min(
        window.devicePixelRatio || 1,
        Math.sqrt(MAX_PIXELS / (width * height)),
      );
      canvas.width = Math.max(1, Math.round(width * ratio * scale));
      canvas.height = Math.max(1, Math.round(height * ratio * scale));
      gl.viewport(0, 0, canvas.width, canvas.height);
    }

    function draw(seconds) {
      pointer.x += (target.x - pointer.x) * 0.04;
      pointer.y += (target.y - pointer.y) * 0.04;
      gl.uniform2f(uniforms.resolution, canvas.width, canvas.height);
      gl.uniform1f(uniforms.time, seconds);
      gl.uniform1f(uniforms.tension, tension);
      gl.uniform2f(uniforms.pointer, pointer.x, pointer.y);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }

    resize();
    const observer = new ResizeObserver(() => {
      resize();
      if (still) draw(8);
    });
    observer.observe(container);
    cleanups.push(() => observer.disconnect());

    draw(8);
    onReady?.();
    void preloadScenes();
    if (still) return;

    const onPointer = (event) => {
      target.x = (event.clientX / window.innerWidth) * 2 - 1;
      target.y = 1 - (event.clientY / window.innerHeight) * 2;
    };
    window.addEventListener('pointermove', onPointer, { passive: true });
    cleanups.push(() => window.removeEventListener('pointermove', onPointer));

    // A scene scrolled out of view costs nothing.
    let onScreen = true;
    const visibility = new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting;
    });
    visibility.observe(container);
    cleanups.push(() => visibility.disconnect());

    let time = 8;
    let previous = 0;
    let average = 16;
    let settled = 0;
    const loop = (now) => {
      if (!onScreen) {
        previous = 0;
        frame = requestAnimationFrame(loop);
        return;
      }
      const elapsed = previous ? now - previous : 16;
      previous = now;
      // Ignore the long gap after a hidden tab comes back.
      if (elapsed < 250) {
        time += elapsed / 1000;
        average += (elapsed - average) * 0.06;
        settled += 1;
      }
      if (settled > 40 && average > SLOW_FRAME_MS && scale > MIN_SCALE) {
        scale = Math.max(MIN_SCALE, scale * 0.8);
        settled = 0;
        resize();
      } else if (settled > 600 && average < FAST_FRAME_MS && scale < 1) {
        scale = Math.min(1, scale * 1.1);
        settled = 0;
        resize();
      }
      draw(time);
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
  }

  run().catch((error) => {
    if (!cancelled) onError?.(error);
  });

  return () => {
    cancelled = true;
    cancelAnimationFrame(frame);
    cleanups.splice(0).forEach((cleanup) => cleanup());
  };
}
