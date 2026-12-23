// A wolf folded from old newspapers, breathing in a moonlit clearing. The paper is a real
// triangle mesh, so every facet catches the light like a crease in a sheet.

// Cross-sections along the spine: top crease, side, belly. x runs from tail to nose.
const BODY = [
  [
    [-0.88, 1.0, 0],
    [-0.93, 0.86, 0.13],
    [-0.86, 0.68, 0],
  ],
  [
    [-0.62, 1.13, 0],
    [-0.62, 0.88, 0.25],
    [-0.55, 0.63, 0],
  ],
  [
    [-0.12, 1.07, 0],
    [-0.1, 0.88, 0.2],
    [-0.1, 0.7, 0],
  ],
  [
    [0.34, 1.24, 0],
    [0.38, 0.92, 0.33],
    [0.42, 0.45, 0],
  ],
  [
    [0.56, 1.42, 0],
    [0.7, 1.08, 0.29],
    [0.82, 0.68, 0],
  ],
  [
    [0.76, 1.6, 0],
    [0.93, 1.34, 0.22],
    [1.04, 1.06, 0],
  ],
];
const HEAD = [
  [
    [0.76, 1.6, 0],
    [0.93, 1.34, 0.22],
    [1.04, 1.06, 0],
  ],
  [
    [0.98, 1.74, 0],
    [1.05, 1.5, 0.2],
    [1.1, 1.3, 0],
  ],
  [
    [1.2, 1.63, 0],
    [1.22, 1.49, 0.12],
    [1.22, 1.36, 0],
  ],
  [
    [1.53, 1.52, 0],
    [1.55, 1.44, 0.065],
    [1.5, 1.35, 0],
  ],
];
const TAIL = [
  [
    [-0.88, 1.0, 0],
    [-0.92, 0.92, 0.05],
    [-0.9, 0.84, 0],
  ],
  [
    [-1.24, 0.9, 0],
    [-1.2, 0.76, 0.14],
    [-1.1, 0.62, 0],
  ],
  [
    [-1.5, 0.42, 0],
    [-1.42, 0.38, 0.09],
    [-1.32, 0.36, 0],
  ],
  [
    [-1.56, 0.14, 0],
    [-1.56, 0.14, 0],
    [-1.56, 0.14, 0],
  ],
];

const flip = ([x, y, z]) => [x, y, -z];
const same = (a, b) => a.every((value, index) => Math.abs(value - b[index]) < 1e-6);

function add(list, a, b, c) {
  if (!same(a, b) && !same(b, c) && !same(a, c)) list.push([a, b, c]);
}
function quad(list, a, b, c, d) {
  add(list, a, b, c);
  add(list, a, c, d);
}
function strip(rings) {
  const list = [];
  for (let index = 0; index + 1 < rings.length; index += 1) {
    const [t0, s0, b0] = rings[index];
    const [t1, s1, b1] = rings[index + 1];
    quad(list, t0, t1, s1, s0);
    quad(list, s0, s1, b1, b0);
    quad(list, t0, t1, flip(s1), flip(s0));
    quad(list, flip(s0), flip(s1), b1, b0);
  }
  return list;
}
// A leg is a folded three-sided prism that narrows at every joint.
function leg(joints) {
  const list = [];
  const ring = ([x, y, z, w]) => [
    [x + w, y, z],
    [x - w * 0.7, y, z + w * 0.65],
    [x - w * 0.7, y, z - w * 0.65],
  ];
  for (let index = 0; index + 1 < joints.length; index += 1) {
    const a = ring(joints[index]);
    const b = ring(joints[index + 1]);
    for (let side = 0; side < 3; side += 1) {
      const next = (side + 1) % 3;
      quad(list, a[side], a[next], b[next], b[side]);
    }
  }
  return list;
}

const nose = HEAD.at(-1);
const head = strip(HEAD);
add(head, nose[0], nose[1], nose[2]);
add(head, nose[0], flip(nose[1]), nose[2]);
for (const s of [1, -1]) {
  // Tall, pricked ears.
  const tip = [0.93, 1.99, 0.17 * s];
  const front = [1.11, 1.67, 0.05 * s];
  const outer = [0.99, 1.57, 0.21 * s];
  const back = [0.82, 1.64, 0.05 * s];
  add(head, tip, front, outer);
  add(head, tip, outer, back);
  add(head, tip, back, front);
  // Lower jaw, hanging slightly open.
  add(head, [1.08, 1.36, 0.1 * s], [1.44, 1.23, 0], [1.1, 1.24, 0]);
  add(head, [1.08, 1.36, 0.1 * s], [1.44, 1.23, 0], [1.08, 1.36, 0]);
  // Cheek ruff.
  add(head, [1.05, 1.5, 0.2 * s], [0.86, 1.18, 0.25 * s], [1.04, 1.26, 0.1 * s]);
}

const legs = [
  ...leg([
    [0.5, 0.92, 0.17, 0.17],
    [0.5, 0.5, 0.17, 0.085],
    [0.47, 0.1, 0.17, 0.05],
    [0.56, 0, 0.17, 0.09],
  ]),
  ...leg([
    [0.42, 0.92, -0.17, 0.17],
    [0.34, 0.5, -0.17, 0.085],
    [0.24, 0.12, -0.17, 0.05],
    [0.31, 0, -0.17, 0.09],
  ]),
  ...leg([
    [-0.62, 0.95, 0.17, 0.23],
    [-0.56, 0.6, 0.17, 0.14],
    [-0.8, 0.34, 0.17, 0.06],
    [-0.72, 0.08, 0.17, 0.045],
    [-0.63, 0, 0.17, 0.09],
  ]),
  ...leg([
    [-0.66, 0.95, -0.17, 0.23],
    [-0.74, 0.6, -0.17, 0.13],
    [-1.02, 0.36, -0.17, 0.06],
    [-0.98, 0.08, -0.17, 0.045],
    [-0.89, 0, -0.17, 0.09],
  ]),
];

const groups = [strip(BODY), legs, strip(TAIL), head];
const triangles = groups.flat();
const vec = (v) => `vec3(${v.map((x) => x.toFixed(4)).join(',')})`;
const ends = groups.map((_, index) => groups.slice(0, index + 1).flat().length);

// Bounding spheres skip whole parts of the animal for most pixels.
const bounds = groups.map((list) => {
  const points = list.flat();
  const centre = [0, 1, 2].map((axis) => {
    const values = points.map((point) => point[axis]);
    return (Math.min(...values) + Math.max(...values)) / 2;
  });
  const radius = Math.max(...points.map((p) => Math.hypot(...p.map((x, i) => x - centre[i]))));
  return `vec4(${[...centre, radius + 0.04].map((x) => x.toFixed(4)).join(',')})`;
});

export default `
// Interleaved gradient noise hides the fog's sampling steps.
float dither() { return fract(fract(52.9829189 * fract(dot(gl_FragCoord.xy + 5.588 * floor(mod(uTime * 60.0, 64.0)), vec2(0.06711056, 0.00583715)))) + 0.4 * hash21(gl_FragCoord.xy + fract(uTime) * 61.0)); }
const int TRIS = ${triangles.length};
const vec3 MESH[${triangles.length * 3}] = vec3[](
${triangles.flat().map(vec).join(',\n')});
const int ENDS[4] = int[](${ends.join(',')});
const vec4 BOUNDS[4] = vec4[](${bounds.join(',')});
const vec3 WOLF_MOON = vec3(-0.30, 0.42, -0.855);
const float YAW = 0.62;

struct WolfHit { float t; vec3 n; vec3 b; vec2 uv; int id; };

mat3 wolfRot() { float a = YAW; return mat3(cos(a), 0, -sin(a), 0, 1, 0, sin(a), 0, cos(a)); }
// Breathing swells the ribs; the head lifts and turns as it listens.
vec3 pose(vec3 p, float breath, vec3 look) {
  float ribs = smoothstep(-0.8, 0.2, p.x) * smoothstep(0.8, 0.3, p.x) * smoothstep(0.45, 0.8, p.y);
  p.z *= 1.0 + 0.13 * breath * ribs;
  p.y += 0.022 * breath * smoothstep(0.4, 1.0, p.y);
  float h = smoothstep(0.6, 1.02, p.x) * step(0.9, p.y);
  if (h > 0.0) {
    vec3 q = p - vec3(0.82, 1.42, 0.0);
    q.xy = rot(-look.x * h) * q.xy; q.xz = rot(-look.y * h) * q.xz;
    p = q + vec3(0.82, 1.42, 0.0);
  }
  p.z += look.z * smoothstep(-0.9, -1.55, p.x);
  return p;
}
vec3 lookNow() {
  return vec3(0.07 * sin(uTime * 0.37) - 0.10 * uTension, 0.42 + 0.20 * sin(uTime * 0.23) + 0.12 * uPointer.x, 0.14 * sin(uTime * 0.9));
}
WolfHit hitWolf(vec3 o, vec3 d, float maxT, bool any) {
  WolfHit h; h.t = maxT; h.n = vec3(0, 1, 0); h.b = vec3(1); h.uv = vec2(0); h.id = -1;
  float breath = sin(uTime * 1.25); vec3 look = lookNow();
  int start = 0;
  for (int g = 0; g < 4; g++) {
    vec4 s = BOUNDS[g]; vec3 c = s.xyz - o; float al = dot(c, d);
    float pad = g == 3 ? 0.12 : 0.05;
    if (dot(c, c) - al * al < (s.w + pad) * (s.w + pad)) {
      for (int i = start; i < ENDS[g]; i++) {
        vec3 a = pose(MESH[i * 3], breath, look), b = pose(MESH[i * 3 + 1], breath, look), e = pose(MESH[i * 3 + 2], breath, look);
        vec3 e1 = b - a, e2 = e - a, p = cross(d, e2), w = o - a;
        float inv = 1.0 / dot(e1, p), u = dot(w, p) * inv;
        if (u < 0.0 || u > 1.0) continue;
        vec3 q = cross(w, e1); float v = dot(d, q) * inv;
        if (v < 0.0 || u + v > 1.0) continue;
        float t = dot(e2, q) * inv;
        if (t > 0.004 && t < h.t) {
          h.t = t; h.id = i; h.n = normalize(cross(e1, e2)); h.b = vec3(1.0 - u - v, u, v);
          vec3 x = normalize(e1); h.uv = vec2(u * length(e1) + v * dot(e2, x), v * dot(e2, cross(h.n, x)));
          if (any) return h;
        }
      }
    }
    start = ENDS[g];
  }
  return h;
}
// Columns of tiny type, with a headline or a photograph now and then.
float newsprint(vec2 p, float id) {
  p *= 1.45;
  p = rot(floor(hash11(id * 1.7) * 4.0) * 0.52 + 0.1) * p + hash11(id) * 7.0;
  float col = fract(p.x * 3.4), block = floor(p.y * 3.1) + 13.0 * floor(p.x * 3.4);
  float kind = hash11(block + id);
  float inCol = step(0.06, col) * step(col, 0.94);
  if (kind > 0.86) return inCol * step(0.12, fract(p.y * 3.1)) * (0.35 + 0.5 * fbm(p * 9.0));
  if (kind > 0.62) {
    float ly = fract(p.y * 9.3), w = noise(vec2(p.x * 44.0, floor(p.y * 9.3) * 7.0));
    return inCol * step(0.25, ly) * step(ly, 0.8) * step(0.4, w) * 0.95;
  }
  float ly = fract(p.y * 37.0), w = noise(vec2(p.x * 95.0, floor(p.y * 37.0) * 3.0));
  return inCol * step(0.35, ly) * step(0.34, w) * 0.72;
}
float glade(vec2 p) { return 0.10 * noise(p * 0.9) + 0.03 * noise(p * 4.0) - 0.06; }
float pines(vec2 p, float scale, float seed) {
  float x = p.x * scale + seed, id = floor(x), f = fract(x) - 0.5, d = 0.0;
  for (int k = -1; k <= 1; k++) {
    float j = id + float(k), h = 0.32 + 0.38 * hash11(j + seed), c = f - float(k) - 0.4 * (hash11(j * 3.0) - 0.5);
    float y = p.y / h, grow = 1.0 - y;
    // Drooping boughs, with needles that fray the outline.
    float w = abs(c), bough = fract(-y * 11.0 - w * 2.2 + 0.7 * hash11(j));
    float tier = 0.31 * grow * (0.45 + 0.55 * bough);
    tier *= 0.80 + 0.40 * noise(vec2(floor(y * 11.0 + w * 2.2) * 3.7 + sign(c) * 5.0, j));
    tier += 0.045 * (noise(vec2(w * 60.0 + j * 9.0, (y + w * 0.35) * 120.0)) - 0.5);
    float sway = 0.02 * sin(uTime * 0.5 + j) * y;
    d = max(d, smoothstep(0.035, -0.03, abs(c + sway) - max(tier, 0.012 * step(y, 1.0))) * smoothstep(1.02, 1.0, y));
  }
  return d;
}
vec3 scene(vec2 uv) {
  float portrait = smoothstep(1.1, 0.6, uRes.x / uRes.y);
  float push = 0.28 * sin(uTime * 0.09) + 0.35 * uTension;
  vec3 ro = vec3(0.25 + 0.35 * sin(uTime * 0.07) + 0.25 * uPointer.x, 0.92 + 0.10 * uPointer.y, 4.35 - push + 2.9 * portrait);
  vec3 rd = cameraRay(uv, ro, vec3(0.12 + 0.38 * portrait, 0.80, 0.0), 1.22);
  mat3 m = wolfRot(); vec3 moon = vec3(0.52, 0.66, 0.88), L = WOLF_MOON;
  vec3 o = ro * m, d = rd * m, l = L * m;
  vec3 key = normalize(vec3(-0.55, 0.75, 0.62)) * m;

  float md = length(rd.xy / -rd.z - vec2(-0.30, 0.24));
  vec2 b = rd.xy / -rd.z; b.y += 0.02;
  float roll = fbm(vec2(b.x * 2.4 + uTime * 0.05, b.y * 5.0 - uTime * 0.01));
  vec3 haze = moon * (0.030 + 0.17 * exp(-md * 2.2));
  vec3 col = vec3(0.0);
  float t = 14.0, tg = rd.y < 0.0 ? -ro.y / rd.y : 1e4;
  if (tg < 40.0) for (int i = 0; i < 3; i++) { vec3 p = ro + rd * tg; tg += (p.y - glade(p.xz)) / max(-rd.y, 0.08); }
  WolfHit h = hitWolf(o, d, min(tg, 12.0), false);
  if (h.id < 0 && tg >= 40.0) {
    // Backdrop: a huge low moon behind mist and layers of pines.
    col = vec3(0.010, 0.016, 0.030) + moon * (0.20 * exp(-md * 3.0) + 0.05 * exp(-md * 0.9));
    float disc = smoothstep(0.166, 0.161, md);
    col += vec3(0.95, 0.92, 0.80) * disc * (0.20 + 0.62 * fbm(rd.xy * 14.0)) * (1.0 - 0.45 * uTension);
    col *= 0.5 + 0.8 * fbm(vec2(rd.x * 3.0 + uTime * 0.018, rd.y * 9.0));
    col = mix(col, haze * 0.42, pines(b, 7.0, 3.0));
    col += haze * 0.5 * roll * smoothstep(0.35, 0.0, b.y);
    col = mix(col, haze * 0.16, pines(b * 0.82, 3.6, 11.0) * smoothstep(0.13, 0.26, abs(b.x + 0.30)));
    col += haze * 0.6 * roll * smoothstep(0.26, 0.0, b.y);
    col = mix(col, vec3(0.003, 0.005, 0.009), pines(b * 0.5 + vec2(0.0, 0.02), 1.55, 21.6) * smoothstep(0.35, 0.65, abs(b.x + 0.02)));
  }
  if (h.id >= 0) {
    t = h.t; vec3 p = o + d * t, n = dot(h.n, d) > 0.0 ? -h.n : h.n; float id = float(h.id);
    vec2 cu = h.uv * 13.0 + id * 3.1; float crumple = noise(cu) * 0.6 + noise(cu * 2.3) * 0.3, fine = noise(h.uv * 90.0 + id);
    vec2 cr = vec2(noise(cu + vec2(0.08, 0)), noise(cu + vec2(0, 0.08))) - noise(cu);
    n = normalize(n + 1.3 * vec3(cr.x, cr.y, cr.x - cr.y));
    vec3 paper = mix(vec3(0.60, 0.52, 0.38), vec3(0.76, 0.70, 0.57), crumple) * (0.9 + 0.2 * fine);
    paper *= mix(vec3(1), vec3(0.62, 0.46, 0.30), smoothstep(0.5, 0.85, noise(h.uv * 4.0 + id)) * 0.6);
    paper *= 1.0 - 0.80 * newsprint(h.uv, id);
    paper *= 0.45 + 0.55 * smoothstep(0.0, 0.35, p.y);
    float edge = min(h.b.x, min(h.b.y, h.b.z));
    paper = mix(paper, vec3(0.82, 0.78, 0.68), 0.55 * smoothstep(0.022, 0.004, edge) * smoothstep(0.3, 0.6, noise(h.uv * 25.0)));
    float rim = pow(1.0 - abs(dot(n, d)), 3.0);
    float shadow = hitWolf(p + n * 0.02, l, 3.0, true).id >= 0 ? 0.12 : 1.0;
    float under = mix(0.35, 1.0, smoothstep(-0.6, 0.5, n.y)) * smoothstep(-0.1, 0.5, p.y + 0.25);
    col = paper * (moon * 1.7 * sat(dot(n, l)) * shadow + moon * 0.44 * sat(dot(n, key)) + moon * 0.035 * under);
    // Moonlight bleeding through single sheets.
    col += paper * vec3(0.75, 0.62, 0.42) * 0.22 * sat(dot(-n, l)) * shadow;
    col += moon * rim * 0.30 * sat(0.5 + dot(d, l)) * under;
    if (p.x > 1.47 && p.y > 1.2) col *= 0.18;
  } else if (tg < 40.0) {
    t = tg; vec3 p = ro + rd * t; vec2 e = vec2(0.03, 0);
    float g = glade(p.xz); vec3 n = normalize(vec3(g - glade(p.xz + e.xy), e.x, g - glade(p.xz + e.yx)));
    float grass = fbm(p.xz * vec2(16.0, 5.0));
    n = normalize(n + 0.5 * vec3(noise(p.xz * 30.0) - 0.5, 0.0, grass - 0.5));
    vec3 alb = mix(vec3(0.016, 0.018, 0.016), vec3(0.08, 0.08, 0.065), grass);
    // Scraps of newspaper pressed into the grass.
    vec2 c = p.xz * 2.1, id = floor(c), r = hash22(id + 3.0);
    vec2 q = rot(r.x * TAU) * (fract(c) - 0.5);
    float s = smoothstep(0.02, 0.0, sdBox(q, vec2(0.10 + 0.15 * r.y, 0.13))) * step(0.62, hash21(id + 8.0));
    alb = mix(alb, vec3(0.42, 0.38, 0.30) * (1.0 - 0.7 * newsprint(q * 0.7, r.x * 40.0)), s);
    float shadow = 1.0;
    if (dot(p.xz, p.xz) < 9.0) shadow = hitWolf((p + vec3(0, 0.02, 0)) * m, l, 4.0, true).id >= 0 ? 0.08 : 1.0;
    float contact = 0.35 + 0.65 * smoothstep(0.1, 0.9, length((p * m).xz * vec2(0.8, 1.7)));
    col = alb * moon * (1.9 * sat(dot(n, L)) * shadow + 0.10) * contact;
    col += moon * 0.10 * pow(sat(dot(reflect(rd, n), L)), 12.0) * shadow;
    col = mix(col, haze * 0.55 * (0.5 + roll), smoothstep(3.5, 11.0, t));
  }

  if (h.id < 0) col = mix(col, haze * (0.55 + 0.7 * roll), 0.9 * exp(-abs(rd.y + 0.015) * 17.0));

  // Eyes: hidden when the skull is in the way.
  vec3 look = lookNow(); float breath = sin(uTime * 1.25);
  float blink = smoothstep(0.03, 0.10, abs(sin(uTime * 0.31 + 0.6)));
  for (int i = 0; i < 2; i++) {
    float side = i == 0 ? 1.0 : -1.0;
    vec3 eye = pose(vec3(1.175, 1.555, 0.128 * side), breath, look);
    vec3 v = eye - o; float al = dot(v, d);
    vec3 off = v - d * al;
    if (dot(off, off) > 0.12) continue;
    vec3 dir = normalize(v);
    float block = hitWolf(o, dir, length(v) - 0.035, true).id >= 0 ? 0.0 : 1.0;
    vec3 right = normalize(cross(d, vec3(0, 1, 0)));
    vec2 q = rot(-0.35 * side) * vec2(dot(off, right), off.y);
    float lid = length(q * vec2(1.0, 2.1 / max(blink, 0.05))) - 0.030;
    float slit = smoothstep(0.002, 0.007, length(q * vec2(1.0, 0.35)));
    float pulse = 0.85 + 0.15 * sin(uTime * 1.25) + 0.7 * uTension;
    col = mix(col, vec3(1.0, 0.56, 0.10) * 1.8 * pulse * (0.15 + 0.85 * slit), smoothstep(0.004, -0.004, lid) * block);
    col += vec3(1.0, 0.42, 0.07) * block * blink * pulse * max(0.00055 / (dot(q, q) + 0.0016) - 0.0046, 0.0);
  }

  // Ground fog, in front of and behind the animal; breath steams from its jaws.
  float dt = min(t, 9.0) / 16.0, s = dt * dither(), through = 1.0; vec3 fog = vec3(0);
  float phase = 0.35 + 1.1 * pow(sat(dot(rd, L)), 6.0);
  for (int i = 0; i < 16; i++) {
    vec3 p = ro + rd * s;
    float dens = 0.42 * exp(-max(p.y, 0.0) * 3.4) * smoothstep(0.32, 0.8, noise(p * vec3(0.9, 1.8, 0.9) + vec3(uTime * 0.16, 0.0, uTime * 0.07)));
    fog += through * dens * dt * moon * 0.27 * phase; through *= exp(-dens * dt); s += dt;
  }
  col = col * through + fog;
  vec3 mouth = pose(vec3(1.54, 1.31, 0.0), breath, look) - o; float ml = dot(mouth, d);
  vec3 mo = mouth - d * ml; float puff = fract(uTime * 1.25 / TAU);
  float r = length(mo - vec3(0, 0.12 * puff, 0));
  col += moon * 0.10 * sin(PI * puff) * exp(-r * r / (0.006 + 0.05 * puff)) * noise(vec3(mo.xy * 14.0, uTime * 0.8)) * 2.0;

  // Loose scraps drifting down.
  for (int i = 0; i < 10; i++) {
    float k = float(i), f = fract(hash11(k + 3.0) + uTime * (0.03 + 0.02 * hash11(k + 6.0)));
    float sw = uTime * 0.9 + k * 2.0;
    vec2 c = vec2((hash11(k + 14.0) - 0.5) * 1.9 + 0.05 * sin(sw), 0.6 - f * 1.25);
    vec2 q = rot(sw * 0.6) * (uv - c); q.y /= 0.25 + 0.75 * abs(sin(sw * 0.8));
    float size = 0.007 + 0.009 * hash11(k + 30.0);
    col = mix(col, moon * (0.16 + 0.22 * abs(cos(sw))), smoothstep(0.002, 0.0, sdBox(q, vec2(size, size * 0.7))) * 0.9);
  }
  col *= 1.0 - 0.40 * uTension * smoothstep(0.35, 0.95, length(uv));
  return col * 1.45;
}
`;
