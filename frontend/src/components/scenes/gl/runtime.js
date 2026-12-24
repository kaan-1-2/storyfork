// Plays cinematic scenes as full-screen fragment shaders on one lasting canvas. The next
// scene is prepared behind the current one, so the picture never goes black in between,
// and slower graphics cards render fewer pixels instead of dropping frames.
import { FOOTER, HEADER } from './common.js';
import { AIR_KINDS, DIRECT, LIGHTS, MOMENT_KINDS, MOMENT_SECONDS } from './direct.js';
import { framingAt, shotFor, viewsAt } from './motion.js';
import { BLOOM_DOWN, BLOOM_UP, DEVELOP, PASSAGE, RESOLVE, VERTEX } from './post.js';

// Each scene is its own small chunk, downloaded only when a chapter needs it.
const loaders = import.meta.glob('./scenes/*.js');

const MAX_PIXELS = 900_000; // of the scene itself
const MAX_OUTPUT_PIXELS = 2_300_000;
const MIN_SCALE = 0.3;
const SLOW_FRAME_MS = 27;
const FAST_FRAME_MS = 18;
const BLOOM_LEVELS = 5;
const STILL_FRAMES = 16;
const START_SECONDS = 8;

// Shared by all scenes, so a slower computer keeps its comfortable resolution when the
// chapter changes instead of stuttering through the search again.
let scale = 1;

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

// Returns null when `isCancelled` says that the program is no longer needed.
async function link(gl, fragment, isCancelled) {
  const handle = gl.createProgram();
  const shaders = [
    compile(gl, gl.VERTEX_SHADER, VERTEX),
    compile(gl, gl.FRAGMENT_SHADER, fragment),
  ];
  shaders.forEach((shader) => gl.attachShader(handle, shader));
  gl.linkProgram(handle);

  // Let the driver compile in the background instead of freezing the page.
  const parallel = gl.getExtension('KHR_parallel_shader_compile');
  while (parallel && !isCancelled() && !gl.isContextLost()) {
    if (gl.getProgramParameter(handle, parallel.COMPLETION_STATUS_KHR)) break;
    await new Promise((resolve) => setTimeout(resolve, 16));
  }
  if (isCancelled()) return null;
  if (!gl.getProgramParameter(handle, gl.LINK_STATUS)) {
    throw new Error(
      shaders.map((shader) => gl.getShaderInfoLog(shader)).join('\n') || 'Shader link failed.',
    );
  }
  shaders.forEach((shader) => gl.deleteShader(shader));

  const uniforms = {};
  const count = gl.getProgramParameter(handle, gl.ACTIVE_UNIFORMS);
  for (let index = 0; index < count; index += 1) {
    const { name, type } = gl.getActiveUniform(handle, index);
    uniforms[name] = { location: gl.getUniformLocation(handle, name), type };
  }
  return { handle, uniforms };
}

// The low-discrepancy sequence that spreads the sub-pixel samples of successive frames.
function halton(index, base) {
  let result = 0;
  let fraction = 1;
  for (let rest = index; rest > 0; rest = Math.floor(rest / base)) {
    fraction /= base;
    result += fraction * (rest % base);
  }
  return result;
}

// Without a graphics card some browsers let the processor draw. Our scenes would then block
// the whole page, so such computers get the illustration.
function drawnByProcessor(gl) {
  const info = gl.getExtension('WEBGL_debug_renderer_info');
  const renderer = gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER);
  return /swiftshader|llvmpipe|softpipe|basic render/i.test(renderer);
}

// Opens a stage inside `container`:
//   show(scene, seed, look)   plays a scene; the seed gives each chapter its own camera, and
//                       the look its own light and air
//   play(moment)        lets something happen in the picture (see direct.js)
//   travel(direction)   leans the camera toward a path; null leans it back
//   setTension(value)   0 calm .. 1 terrified
//   setStory(value)     how much of the chapter has been told, 0..1
//   close()             stops everything and frees the graphics card
// `still` shows single frames for reduced motion.
export function openStage(container, { still = false, onReady, onError } = {}) {
  let closed = false;
  let animation = 0;
  let tension = 0;
  let shownTension = 0;
  let story = 0;
  const cleanups = [];
  const programs = new Map();

  const canvas = document.createElement('canvas');
  canvas.className = 'cinematic-canvas';
  const gl = canvas.getContext('webgl2', {
    alpha: false,
    antialias: false,
    depth: false,
    powerPreference: 'high-performance',
    failIfMajorPerformanceCaveat: true,
  });

  function fail(error) {
    if (!closed) onError?.(error);
  }

  if (!gl || drawnByProcessor(gl)) {
    queueMicrotask(() => fail(new Error('WebGL 2 is not available on a graphics card.')));
    return {
      show() {},
      play() {},
      travel() {},
      setTension() {},
      setStory() {},
      close: () => (closed = true),
    };
  }

  container.append(canvas);
  gl.bindVertexArray(gl.createVertexArray());
  const half = gl.getExtension('EXT_color_buffer_float')
    ? { internal: gl.RGBA16F, type: gl.HALF_FLOAT }
    : { internal: gl.RGBA8, type: gl.UNSIGNED_BYTE };
  const onLost = () => fail(new Error('The graphics card took its context back.'));
  canvas.addEventListener('webglcontextlost', onLost);

  function createTarget() {
    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    for (const [name, value] of [
      [gl.TEXTURE_MIN_FILTER, gl.LINEAR],
      [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
      [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
      [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
    ]) {
      gl.texParameteri(gl.TEXTURE_2D, name, value);
    }
    return { texture, buffer: gl.createFramebuffer(), width: 0, height: 0 };
  }

  function sizeTarget(target, width, height) {
    target.width = Math.max(1, Math.round(width));
    target.height = Math.max(1, Math.round(height));
    gl.bindTexture(gl.TEXTURE_2D, target.texture);
    gl.texImage2D(
      gl.TEXTURE_2D,
      0,
      half.internal,
      target.width,
      target.height,
      0,
      gl.RGBA,
      half.type,
      null,
    );
    gl.bindFramebuffer(gl.FRAMEBUFFER, target.buffer);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, target.texture, 0);
  }

  const raw = createTarget(); // the frame as the scene drew it
  const passage = createTarget();
  const directed = createTarget();
  const bloom = Array.from({ length: BLOOM_LEVELS }, createTarget);
  let steady = createTarget(); // the scene, smoothed over time
  let history = createTarget();
  let last = createTarget(); // where the reader came from

  // Runs one full-screen pass. Uniforms are given by name; targets are bound as textures.
  function pass(program, target, values) {
    gl.bindFramebuffer(gl.FRAMEBUFFER, target?.buffer ?? null);
    gl.viewport(0, 0, target?.width ?? canvas.width, target?.height ?? canvas.height);
    gl.useProgram(program.handle);
    let unit = 0;
    for (const [name, value] of Object.entries(values)) {
      const uniform = program.uniforms[name];
      if (!uniform) continue;
      if (uniform.type === gl.SAMPLER_2D) {
        gl.activeTexture(gl.TEXTURE0 + unit);
        gl.bindTexture(gl.TEXTURE_2D, value.texture);
        gl.uniform1i(uniform.location, unit);
        unit += 1;
      } else if (uniform.type === gl.INT) gl.uniform1i(uniform.location, value);
      else if (uniform.type === gl.FLOAT) gl.uniform1f(uniform.location, value);
      else if (uniform.type === gl.FLOAT_VEC2) gl.uniform2fv(uniform.location, value);
      else if (uniform.type === gl.FLOAT_VEC3) gl.uniform3fv(uniform.location, value);
      else gl.uniform4fv(uniform.location, value);
    }
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  let post = null;
  let current = null; // { program, shot, seconds, frames }
  let hasLast = false;
  let leaning = null; // { direction, since, released }
  let arrivedAt = 0;
  let passedFrom = 'fade';
  let moment = { kind: 0, seconds: 0, seed: 0 };
  let light = LIGHTS.plain;
  let airLevel = 0;
  let request = 0;
  let shown = 0;
  const target = { x: 0, y: 0 };
  const pointer = { x: 0, y: 0 };

  function resize() {
    const width = container.clientWidth || 1;
    const height = container.clientHeight || 1;
    const fit = (limit) =>
      Math.min(window.devicePixelRatio || 1, Math.sqrt(limit / (width * height)));
    canvas.width = Math.max(1, Math.round(width * fit(MAX_OUTPUT_PIXELS)));
    canvas.height = Math.max(1, Math.round(height * fit(MAX_OUTPUT_PIXELS)));
    const ratio = fit(MAX_PIXELS) * scale;
    for (const each of [raw, passage, directed, steady, history, last]) {
      sizeTarget(each, width * ratio, height * ratio);
    }
    bloom.forEach((each, level) =>
      sizeTarget(each, (width * ratio) / 2 ** (level + 1), (height * ratio) / 2 ** (level + 1)),
    );
    // The view that the reader came from has the old size; finish the passage at once.
    if (hasLast) leaning = null;
    hasLast = false;
    if (current) current.frames = 0;
  }

  function drawScene() {
    const index = (current.frames % 16) + 1;
    const { frame, roll } = framingAt(
      current.shot,
      current.seconds - START_SECONDS,
      raw.width / raw.height,
      current.look?.steady,
    );
    const ageOf = (kind) =>
      moment.kind === MOMENT_KINDS.indexOf(kind) && moment.seconds < MOMENT_SECONDS
        ? moment.seconds
        : -1;
    pass(current.program, raw, {
      uRes: [raw.width, raw.height],
      uTime: current.seconds + (current.shot?.delay ?? 0),
      uTension: shownTension,
      uPointer: [pointer.x, pointer.y],
      uJitter: [halton(index, 2) - 0.5, halton(index, 3) - 0.5],
      uFrame: frame,
      uRoll: roll,
      uFlashAge: ageOf('flash'),
      uKnockAge: ageOf('knock'),
      uStory: current.story,
      uVariant: current.look?.variant ?? 0,
    });
    [steady, history] = [history, steady];
    pass(post.resolve, steady, {
      uFrameTex: raw,
      uHistory: history,
      uTexel: [1 / raw.width, 1 / raw.height],
      uBlend: still ? 1 / (current.frames + 1) : Math.max(0.18, 1 / (current.frames + 1)),
      uClamp: still ? 0 : 1,
    });
    current.frames += 1;
  }

  function present(now) {
    let picture = steady;
    const views = viewsAt({ now, leaning, arrivedAt, passedFrom, hasLast });
    if (views) {
      const aspect = raw.width / raw.height;
      pass(post.passage, passage, {
        uOld: hasLast ? last : steady,
        uNew: steady,
        uOldView: views.old,
        uNewView: views.next,
        uMix: current ? views.mix : 0,
        uAspect: aspect,
      });
      picture = passage;
    }

    if (current?.look || moment.kind) {
      pass(post.direct, directed, {
        uSource: picture,
        uAspect: raw.width / raw.height,
        uTime: still ? START_SECONDS : now / 1000,
        uAge: moment.seconds,
        uSeed: moment.seed,
        uMoment: moment.seconds < MOMENT_SECONDS ? moment.kind : 0,
        uAir: Math.max(0, AIR_KINDS.indexOf(current?.look?.air)),
        uAirLevel: airLevel,
        uLight: light,
      });
      picture = directed;
    }

    let source = picture;
    bloom.forEach((level, index) => {
      pass(post.bloomDown, level, {
        uSource: source,
        uTexel: [1 / source.width, 1 / source.height],
        uFirst: index === 0 ? 1 : 0,
      });
      source = level;
    });
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);
    for (let index = BLOOM_LEVELS - 1; index > 0; index -= 1) {
      const from = bloom[index];
      pass(post.bloomUp, bloom[index - 1], {
        uSource: from,
        uTexel: [1 / from.width, 1 / from.height],
      });
    }
    gl.disable(gl.BLEND);

    pass(post.develop, null, {
      uSource: picture,
      uBloom: bloom[0],
      uTexel: [1 / picture.width, 1 / picture.height],
      uTime: still ? 0.5 : now / 1000,
      uTension: shownTension,
      uExposure: 1,
    });
  }

  function drawStill() {
    if (!current || !post) return;
    shownTension = tension;
    current.story = story;
    current.frames = 0;
    for (let index = 0; index < STILL_FRAMES; index += 1) drawScene();
    present(0);
  }

  resize();
  const observer = new ResizeObserver(() => {
    resize();
    if (still) drawStill();
  });
  observer.observe(container);
  cleanups.push(() => observer.disconnect());

  function startLoop() {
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

    let previous = 0;
    let average = 16;
    let settled = 0;
    const loop = (now) => {
      animation = requestAnimationFrame(loop);
      if (!onScreen) {
        previous = 0;
        return;
      }
      const elapsed = previous ? now - previous : 16;
      previous = now;
      // Ignore the long gap after a hidden tab comes back.
      const step = elapsed < 250 ? elapsed : 16;
      const calm = 1 - Math.exp(-step / 420);
      pointer.x += (target.x - pointer.x) * calm;
      pointer.y += (target.y - pointer.y) * calm;
      shownTension += (tension - shownTension) * (1 - Math.exp(-step / 900));

      // Light and air of a new chapter settle in gradually.
      const settle = 1 - Math.exp(-step / 700);
      const wanted = LIGHTS[current?.look?.light] ?? LIGHTS.plain;
      light = light.map((value, channel) => value + (wanted[channel] - value) * settle);
      airLevel += ((hasLast ? 0 : 1) - airLevel) * settle;
      moment.seconds += step / 1000;

      const passing = hasLast || leaning;
      if (elapsed < 250 && !passing) {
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

      if (current) {
        current.seconds += step / 1000;
        // The picture follows the text gently, and stays as it is while the next one loads.
        if (shown === request)
          current.story += (story - current.story) * (1 - Math.exp(-step / 1100));
        drawScene();
      }
      if (current || hasLast) present(now);
      const views = viewsAt({ now, leaning, arrivedAt, passedFrom, hasLast });
      if (current && !views) {
        hasLast = false;
        leaning = null;
      }
    };
    animation = requestAnimationFrame(loop);
  }

  async function programFor(scene) {
    if (!programs.has(scene)) {
      const { default: fragment } = await loaders[`./scenes/${scene}.js`]();
      if (closed) return null;
      const program = await link(gl, HEADER + fragment + FOOTER, () => closed);
      if (!program) return null;
      programs.set(scene, program);
    }
    return programs.get(scene);
  }

  async function loadPost() {
    const isClosed = () => closed;
    const [resolve, passageProgram, direct, bloomDown, bloomUp, develop] = await Promise.all(
      [RESOLVE, PASSAGE, DIRECT, BLOOM_DOWN, BLOOM_UP, DEVELOP].map((source) =>
        link(gl, source, isClosed),
      ),
    );
    if (closed) return;
    post = { resolve, passage: passageProgram, direct, bloomDown, bloomUp, develop };
  }
  const postReady = loadPost();
  postReady.catch(fail);

  async function show(scene, seed = '', look = null) {
    const id = (request += 1);
    const [program] = await Promise.all([programFor(scene), postReady]);
    // Another chapter may have been opened while this one was being prepared.
    if (closed || !program || id !== request) return;

    shown = id;
    const first = !current;
    const now = performance.now();
    if (current && !still) {
      [last, steady] = [steady, last];
      hasLast = true;
      passedFrom = leaning && !leaning.released ? leaning.direction : 'fade';
      // The camera keeps the speed it had when the reader chose.
      leaning = leaning && !leaning.released ? leaning : null;
      arrivedAt = now;
    }
    current = {
      program,
      shot: shotFor(seed),
      look,
      seconds: START_SECONDS,
      frames: 0,
      story: 0,
    };

    if (still) {
      light = LIGHTS[look?.light] ?? LIGHTS.plain;
      airLevel = 1;
      drawStill();
    } else if (first) {
      shownTension = tension;
      drawScene();
      present(now);
      startLoop();
    }
    if (first) onReady?.();
    void preloadScenes();
  }

  return {
    show: (scene, seed, look) => show(scene, seed, look).catch(fail),
    play(kind) {
      const index = MOMENT_KINDS.indexOf(kind);
      if (still || index < 1) return;
      moment = { kind: index, seconds: 0, seed: Math.random() };
    },
    travel(direction) {
      if (still) return;
      const now = performance.now();
      if (direction) leaning = { direction, since: now, released: 0 };
      // While the next scene is on its way, the camera keeps going until it arrives.
      else if (leaning && !hasLast && shown === request)
        leaning = { ...leaning, released: leaning.released || now };
    },
    setTension(value) {
      tension = value;
      if (still) drawStill();
    },
    setStory(value) {
      story = value;
      if (still) drawStill();
    },
    close() {
      closed = true;
      cancelAnimationFrame(animation);
      cleanups.splice(0).forEach((cleanup) => cleanup());
      canvas.removeEventListener('webglcontextlost', onLost);
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      canvas.remove();
    },
  };
}
