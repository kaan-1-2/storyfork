// The village square after dusk: crooked houses, wet cobbles, and a bell that will not rest.
export default `
const float ROW = 3.35;
const float CELL = 3.3;
const vec3 LAMP_A = vec3(-1.95, 2.25, 0.4);
const vec3 LAMP_B = vec3(2.1, 2.25, -4.6);
const vec3 WELL = vec3(0.95, 0.0, -0.6);
const float TOWER_Z = -13.0;

float bellAngle() { return 0.5 * sin(uTime * 1.7); }

// Local house space. The front wall faces +x, whichever side of the street it is on.
vec3 houseSpace(vec3 p, out float id) {
  float side = p.x < 0.0 ? 0.0 : 1.0;
  float z = p.z + side * 1.4;
  float cell = clamp(floor(z / CELL + 0.5), -4.0, 1.0);
  id = cell + side * 17.0 + 40.0;
  vec3 q = vec3(ROW + 1.4 - abs(p.x), p.y, z - cell * CELL);
  float lean = (hash11(id * 1.7) - 0.5) * 0.13;
  q.xy *= rot(lean);
  q.zy *= rot((hash11(id * 2.9) - 0.5) * 0.09);
  q.x += 0.35 * hash11(id * 4.1);
  return q;
}
float houseHeight(float id) { return 2.3 + 1.5 * hash11(id * 5.3); }

vec2 house(vec3 q, float id) {
  float h = houseHeight(id);
  float rise = 1.25 + 0.7 * hash11(id * 7.7);
  float body = sdBox(q - vec3(0, h * 0.5, 0), vec3(1.2, h * 0.5, 1.32));
  // The upper floor leans out over the street.
  body = min(body, sdBox(q - vec3(0.12, h * 0.75, 0), vec3(1.24, h * 0.25, 1.36)));
  float beam = sdBox(q - vec3(0.12, h * 0.5, 0), vec3(1.3, 0.05, 1.4));
  vec2 slope = normalize(vec2(rise, 1.62));
  float roof = dot(vec2(abs(q.z), q.y - h - rise), slope);
  roof = max(roof, -roof - 0.13);
  roof = max(roof, abs(q.x - 0.1) - 1.55);
  float gable = max(dot(vec2(abs(q.z), q.y - h - rise), slope) + 0.06, max(abs(q.x) - 1.25, h - q.y - 0.05));
  float chimney = sdBox(q - vec3(-0.3, h + rise * 0.8, 0.72), vec3(0.19, 0.75, 0.19));
  vec2 r = vec2(min(body, gable), 1.0);
  if (roof < r.x) r = vec2(roof, 2.0);
  if (chimney < r.x) r = vec2(chimney, 4.0);
  if (beam < r.x) r = vec2(beam, 3.0);
  return r;
}

vec2 tower(vec3 p) {
  if (p.z > -9.0) return vec2(p.z - TOWER_Z - 2.2, 4.0);
  vec3 q = p - vec3(0.0, 0.0, TOWER_Z);
  float bound = sdBox(q - vec3(0, 5.5, 0), vec3(2.2, 6.0, 2.2));
  if (bound > 1.5) return vec2(bound, 4.0);
  float body = sdBox(q - vec3(0, 3.1, 0), vec3(1.25, 3.1, 1.25));
  float ledge = sdBox(q - vec3(0, 6.25, 0), vec3(1.5, 0.12, 1.5));
  float top = sdBox(q - vec3(0, 7.3, 0), vec3(1.25, 1.0, 1.25));
  float arch = min(sdBox(q.xy - vec2(0, 7.05), vec2(0.78, 0.62)), length(q.xy - vec2(0, 7.55)) - 0.78);
  float arch2 = min(sdBox(q.zy - vec2(0, 7.05), vec2(0.78, 0.62)), length(q.zy - vec2(0, 7.55)) - 0.78);
  top = max(top, -min(arch, arch2));
  vec3 s = q - vec3(0, 11.3, 0);
  float spire = dot(vec2(max(abs(s.x), abs(s.z)), s.y), normalize(vec2(3.0, 1.62)));
  spire = max(spire, 8.3 - q.y);
  vec2 r = vec2(min(body, min(ledge, top)), 4.0);
  if (spire < r.x) r = vec2(spire, 2.0);
  vec3 b = q - vec3(0, 8.05, 0);
  b.xy *= rot(bellAngle());
  float y = -b.y;
  float radius = 0.2 + 0.16 * smoothstep(0.1, 0.5, y) + 0.2 * smoothstep(0.55, 0.95, y);
  float bell = max(length(b.xz) - radius, abs(y - 0.52) - 0.42) * 0.7;
  bell = min(bell, length(b - vec3(0, -1.0, 0)) - 0.1);
  if (bell < r.x) r = vec2(bell, 5.0);
  return r;
}

vec2 well(vec3 p) {
  vec3 q = p - WELL;
  float bound = length(q - vec3(0, 0.9, 0)) - 1.5;
  if (bound > 0.8) return vec2(bound, 4.0);
  float r = length(q.xz);
  float wall = max(abs(r - 0.6) - 0.1, abs(q.y - 0.36) - 0.38);
  vec3 m = vec3(abs(q.x), q.yz);
  float posts = sdBox(m - vec3(0.62, 1.05, 0), vec3(0.045, 0.75, 0.045));
  float axle = sdCapsule(q, vec3(-0.62, 1.4, 0), vec3(0.62, 1.4, 0), 0.05);
  float sway = 0.05 * sin(uTime * 1.3);
  float rope = sdCapsule(q, vec3(0.1, 1.4, 0), vec3(0.1 + sway, 0.95, 0), 0.014);
  float bucket = max(length(q.xz - vec2(0.1 + sway, 0)) - 0.13, abs(q.y - 0.85) - 0.12);
  float cap = dot(vec2(abs(q.z), q.y - 2.2), normalize(vec2(0.5, 0.62)));
  cap = max(max(cap, -cap - 0.05), max(abs(q.x) - 0.82, 1.72 - q.y));
  vec2 d = vec2(wall, 4.0);
  float wood = min(min(posts, axle), min(rope, bucket));
  if (wood < d.x) d = vec2(wood, 3.0);
  if (cap < d.x) d = vec2(cap, 2.0);
  return d;
}

vec2 lamp(vec3 p, vec3 l) {
  vec3 q = p - l;
  float s = sign(-l.x);
  float post = sdCapsule(q, vec3(-0.3 * s, -2.4, 0), vec3(-0.3 * s, 0.45, 0), 0.035);
  post = min(post, sdCapsule(q, vec3(-0.3 * s, 0.4, 0), vec3(0, 0.3, 0), 0.02));
  float cage = max(sdBox(q, vec3(0.1, 0.15, 0.1)), -sdBox(q, vec3(0.085, 0.13, 0.2)));
  cage = max(cage, -sdBox(q, vec3(0.2, 0.13, 0.085)));
  cage = min(cage, sdBox(q - vec3(0, 0.2, 0), vec3(0.12, 0.03, 0.12)));
  float d = min(post, cage), g = length(q) - 0.055;
  return g < d ? vec2(g, 6.0) : vec2(d, 3.0);
}

// Worn, rounded cobbles laid in uneven courses.
float groundHeight(vec2 p) {
  p += 0.05 * vec2(noise(p * 2.3), noise(p * 2.3 + 9.0));
  vec2 g = p * vec2(5.6, 6.6); g.x += 0.5 * mod(floor(g.y), 2.0) + 0.3 * hash11(floor(g.y));
  vec2 id = floor(g), f = fract(g) - 0.5 - 0.12 * (hash22(id) - 0.5);
  float d = pow(pow(abs(f.x), 3.0) + pow(abs(f.y), 3.0), 0.3333);
  float stone = sqrt(sat(1.0 - d * d * 4.6));
  return 0.035 * stone * (0.55 + 0.6 * hash21(id));
}

vec2 map(vec3 p) {
  float id;
  vec2 r = vec2(1.75 - abs(p.x) + 0.2, 1.0);
  // Houses only exist beyond the street's edge, so open air stays cheap.
  if (r.x < 0.35) { vec3 q = houseSpace(p, id); r = house(q, id); }
  vec2 o = tower(p); if (o.x < r.x) r = o;
  o = well(p); if (o.x < r.x) r = o;
  o = lamp(p, LAMP_A); if (o.x < r.x) r = o;
  o = lamp(p, LAMP_B); if (o.x < r.x) r = o;
  float g = p.y - 0.05;
  if (g < r.x) r = vec2(g, 0.0);
  return r;
}

vec3 normalAt(vec3 p) {
  vec2 e = vec2(0.004, -0.004);
  return normalize(e.xyy * map(p + e.xyy).x + e.yyx * map(p + e.yyx).x + e.yxy * map(p + e.yxy).x + e.xxx * map(p + e.xxx).x);
}
float shadow(vec3 p, vec3 l, float far) {
  float s = 1.0, t = 0.03 + 0.07 * hash21(gl_FragCoord.xy + 3.0);
  for (int i = 0; i < 10; i++) {
    float d = map(p + l * t).x;
    s = min(s, 7.0 * d / t);
    t += clamp(d * 0.9, 0.06, 0.9);
    if (s < 0.02 || t > far) break;
  }
  return sat(s);
}

vec3 sky(vec3 rd) {
  float h = max(rd.y, 0.0);
  vec3 c = mix(vec3(0.12, 0.052, 0.04), vec3(0.006, 0.011, 0.026), smoothstep(0.0, 0.36, h));
  c = mix(c, vec3(0.13, 0.018, 0.015), 0.65 * uTension * smoothstep(0.5, 0.0, h));
  vec2 cp = rd.xz / (h + 0.22);
  float cl = fbm(cp * 0.9 + vec2(uTime * 0.02, uTime * 0.012));
  float dens = smoothstep(0.42, 0.75, cl);
  c += vec3(0.7, 0.8, 1.0) * stars(rd.xy / max(abs(rd.z), 0.2), 46.0) * smoothstep(0.2, 0.6, h) * (1.0 - dens) * 0.3;
  c = mix(c, c * 0.35 + vec3(0.07, 0.045, 0.055) * smoothstep(0.8, 0.45, cl) * smoothstep(0.5, 0.0, h), dens * 0.85);
  return c;
}

// Emission of a lit, leaded window on the street wall. pos is (along wall, height).
vec3 windows(vec2 pos, float id, float h, out float glass) {
  glass = 0.0;
  vec3 sum = vec3(0.0);
  for (int fl = 0; fl < 2; fl++) {
    float cy = h * (fl == 0 ? 0.26 : 0.76);
    float column = pos.x < 0.0 ? -1.0 : 1.0;
    vec2 q = vec2(pos.x - column * 0.62, pos.y - cy);
    vec2 size = vec2(0.24, fl == 0 ? 0.36 : 0.32);
    float d = sdBox(q, size);
    float inside = smoothstep(0.012, -0.012, d);
    vec2 bars = abs(fract(q / vec2(0.16, 0.21) + 0.5) - 0.5);
    float lead = smoothstep(0.03, 0.09, min(bars.x, bars.y));
    float seed = id * 3.1 + column * 5.0 + float(fl) * 11.0;
    float on = step(0.42 + 0.3 * uTension, hash11(seed));
    // One lamp gutters out and struggles back as fear rises.
    on *= mix(1.0, smoothstep(0.25, 0.45, noise(vec2(uTime * 1.4, seed))), 0.8 * uTension);
    vec3 warm = mix(vec3(1.0, 0.3, 0.06), vec3(1.0, 0.45, 0.13), hash11(seed + 2.0));
    float depth = 0.45 + 0.75 * exp(-7.0 * dot(q + vec2(0, 0.12), q + vec2(0, 0.12)));
    // A figure stands in one of the windows.
    float person = smoothstep(0.02, 0.0, min(length(q - vec2(0.05, 0.02)) - 0.075, sdBox(q - vec2(0.05, -0.27), vec2(0.12, 0.2)) - 0.03));
    person *= step(0.82, hash11(seed + 9.0));
    sum += warm * inside * lead * on * depth * (1.0 - 0.9 * person) * (0.85 + 0.15 * flicker(seed));
    glass = max(glass, inside);
  }
  return sum;
}

vec3 pointLight(vec3 p, vec3 n, vec3 l, vec3 color, bool shadowed) {
  vec3 d = l - p; float len = length(d); d /= len;
  float a = sat(dot(n, d)) / (0.35 + len * len);
  if (a < 0.004) return vec3(0.0);
  return color * a * (shadowed ? shadow(p + n * 0.02, d, len - 0.35) : 1.0);
}

vec3 shade(vec3 p, vec3 rd, float mat, bool primary, out float wet) {
  vec3 n = normalAt(p);
  vec3 base = vec3(0.1), emit = vec3(0.0);
  float gloss = 0.1; wet = 0.0;
  float id; vec3 q = houseSpace(p, id); float h = houseHeight(id);
  if (mat < 0.5) {
    vec2 e = vec2(0.02, 0);
    float g = groundHeight(p.xz);
    n = normalize(vec3(g - groundHeight(p.xz + e.xy), 0.028, g - groundHeight(p.xz + e.yx)));
    base = vec3(0.09, 0.085, 0.085) * (0.1 + 30.0 * g) * (0.6 + 0.7 * noise(p.xz * 11.0)); gloss = 0.35;
    wet = 0.12 + 0.88 * smoothstep(0.5, 0.68, noise(p.xz * 0.8 + 4.0));
    n = normalize(mix(n, vec3(0, 1, 0), 0.8 * wet));
  } else if (mat < 1.5) {
    float grime = fbm(q.zy * vec2(2.0, 1.3) + id);
    base = mix(vec3(0.24, 0.2, 0.16), vec3(0.2, 0.13, 0.1), hash11(id * 8.0)) * (0.3 + 0.8 * grime) * (0.75 + 0.5 * noise(q.zy * 26.0));
    base *= 0.45 + 0.55 * smoothstep(0.0, 1.2, p.y);
    // Dark oak framing.
    float z = abs(q.z);
    float timber = min(abs(z - 1.24), abs(q.y - h * 0.97));
    timber = min(timber, q.y > h * 0.5 ? abs(z - 0.16) : 1.0);
    if (q.y > h * 0.52) timber = min(timber, abs(z - 1.24 + (q.y - h * 0.52) * 0.34));
    float wood = smoothstep(0.075, 0.055, timber);
    base = mix(base, vec3(0.035, 0.024, 0.018) * (0.6 + noise(q.zy * vec2(30.0, 4.0))), wood);
    if (abs(n.x) > 0.7 && q.x > 0.0) {
      float glass;
      emit = windows(q.zy, id, h, glass) * 0.95;
      base = mix(base, vec3(0.012), glass); gloss = mix(gloss, 0.6, glass);
      float door = sdBox(vec2(q.z, q.y - 0.55), vec2(0.27, 0.62));
      base = mix(base, vec3(0.03, 0.02, 0.016) * (0.5 + step(0.12, fract(q.z * 7.0))), smoothstep(0.02, 0.0, door));
    }
  } else if (mat < 2.5) {
    float row = p.y * 7.5;
    float along = (abs(n.z) > abs(n.x) ? p.x : p.z) * 5.0 + 0.5 * mod(floor(row), 2.0);
    float tile = hash21(vec2(floor(along), floor(row)));
    base = vec3(0.05, 0.047, 0.055) * (0.45 + 0.9 * tile) * smoothstep(0.0, 0.22, fract(row));
    n = normalize(n + 0.12 * (vec3(tile, hash11(tile * 91.0), hash11(tile * 37.0)) - 0.5));
    gloss = 0.5;
  } else if (mat < 3.5) {
    base = vec3(0.045, 0.032, 0.024) * (0.5 + noise(p * vec3(16.0, 3.0, 16.0)));
  } else if (mat < 4.5) {
    vec2 b = vec2(p.x + p.z, p.y * 2.6); b.x = b.x * 1.6 + 0.5 * mod(floor(b.y), 2.0);
    vec2 f = abs(fract(b) - 0.5);
    base = vec3(0.13, 0.12, 0.12) * (0.35 + 0.8 * hash21(floor(b))) * smoothstep(0.5, 0.42, max(f.x, f.y));
    base *= 0.6 + 0.7 * noise(p * 5.0);
  } else if (mat < 5.5) {
    base = vec3(0.3, 0.17, 0.06); gloss = 0.9;
  } else {
    wet = 0.0; return vec3(3.6, 1.75, 0.6) * flicker(p.x > 0.0 ? 2.0 : 1.0);
  }

  float ao = 1.0;
  if (primary) {
    ao = 0.0; float w = 0.55;
    for (int i = 1; i <= 3; i++) { float r = 0.15 * float(i); ao += w * (r - map(p + n * r).x) / r; w *= 0.6; }
    ao = sat(1.0 - 0.8 * ao);
  }
  vec3 moon = normalize(vec3(-0.45, 0.62, -0.5));
  float key = sat(dot(n, moon));
  if (primary && key > 0.0) key *= shadow(p + n * 0.02, moon, 7.0);
  vec3 light = vec3(0.075, 0.1, 0.17) * (0.5 + 0.5 * n.y) * ao;
  light += vec3(0.16, 0.24, 0.42) * key * (1.0 - 0.35 * uTension);
  light += vec3(0.17, 0.055, 0.03) * sat(-n.z * 0.6 + 0.2) * ao;
  vec3 warm = vec3(3.6, 1.5, 0.48);
  light += pointLight(p, n, LAMP_A, warm * flicker(1.0), primary);
  light += pointLight(p, n, LAMP_B, warm * flicker(2.0), false);
  light += mat > 5.0 ? vec3(0.8, 0.35, 0.1) : vec3(0.0);
  light += pointLight(p, n, vec3(0.0, 6.7, TOWER_Z), vec3(2.6, 1.0, 0.3) * flicker(3.0), false);
  // Window light spilling onto the street between the rows.
  if (mat < 0.5) light += vec3(0.2, 0.08, 0.024) * smoothstep(0.4, 2.6, abs(p.x)) * (0.5 + 0.5 * sin(p.z * 1.9 + p.x)) * (1.0 - 0.6 * uTension);
  vec3 col = base * light;
  vec3 r = reflect(rd, n);
  vec3 la = normalize(LAMP_A - p);
  col += gloss * warm * 0.35 * pow(sat(dot(r, la)), 30.0) / (1.0 + dot(LAMP_A - p, LAMP_A - p) * 0.3);
  col += gloss * vec3(0.12, 0.17, 0.28) * pow(sat(dot(r, moon)), 14.0) * key;
  return col + emit;
}

float march(vec3 ro, vec3 rd, int steps, float far, out float mat) {
  float t = 0.05; mat = -1.0;
  for (int i = 0; i < steps; i++) {
    if (rd.y > 0.0 && ro.y + rd.y * t > 11.5) break;
    vec2 d = map(ro + rd * t);
    if (d.x < 0.0015 * t + 0.0006) { mat = d.y; break; }
    t += d.x * 0.82;
    if (t > far) break;
  }
  return t;
}

// Light scattered toward the lens by haze around a lamp, integrated along the ray.
float halo(vec3 ro, vec3 rd, vec3 l, float t) {
  vec3 q = l - ro; float b = dot(q, rd);
  float h = sqrt(max(dot(q, q) - b * b, 0.0008));
  return (atan((t - b) / h) + atan(b / h)) / h;
}

vec3 scene(vec2 uv) {
  float narrow = smoothstep(1.1, 0.5, uRes.x / uRes.y);
  vec3 ro = vec3(-0.25 + 0.3 * sin(uTime * 0.09) + 0.28 * uPointer.x, 1.25 + 0.1 * uPointer.y, 6.2 - 0.5 * sin(uTime * 0.05));
  vec3 ta = vec3(0.12 * sin(uTime * 0.07), 2.05 + 0.6 * narrow, -5.0);
  vec3 rd = cameraRay(uv, ro, ta, 0.98);
  float mat;
  float t = march(ro, rd, 66, 28.0, mat);
  vec3 back = sky(rd), col = back;
  if (mat >= 0.0) {
    vec3 p = ro + rd * t; float wet;
    col = shade(p, rd, mat, true, wet);
    if (mat < 0.5) {
      float e = 0.03, g = groundHeight(p.xz);
      vec3 n = normalize(vec3(g - groundHeight(p.xz + vec2(e, 0)), mix(0.16, 0.8, wet), g - groundHeight(p.xz + vec2(0, e))));
      vec3 r = reflect(rd, n); r.y = abs(r.y) + 0.01;
      float fresnel = sat((0.05 + 0.95 * pow(1.0 - sat(-rd.y), 4.0)) * (0.55 + 0.9 * wet));
      if (fresnel > 0.065) {
      float m2, w2; float t2 = march(p + vec3(0, 0.03, 0), r, 22, 16.0, m2);
      vec3 rc = sky(r);
      if (m2 > 0.5) rc = shade(p + vec3(0, 0.03, 0) + r * t2, r, m2, false, w2);
      col = mix(col, rc, fresnel * smoothstep(0.065, 0.11, fresnel));
      }
    }
    col = mix(col, back * 0.8 + vec3(0.012, 0.014, 0.022), 1.0 - exp(-0.0017 * t * t));
  }
  // Low mist creeping over the stones.
  float far = min(t, 26.0), through = 1.0; vec3 fog = vec3(0.0);
  float dt = far / 7.0, s = dt * hash21(gl_FragCoord.xy + fract(uTime) * 71.0);
  for (int i = 0; i < 7; i++) {
    vec3 p = ro + rd * s;
    if (p.y < 1.8) {
      float d = 0.16 * exp(-2.6 * p.y) * smoothstep(0.32, 0.8, noise(p * vec3(0.6, 1.3, 0.6) + vec3(uTime * 0.12, 0, uTime * 0.17)));
      d *= 0.8 + 0.9 * uTension;
      float a = 1.0 / (0.5 + dot(p - LAMP_A, p - LAMP_A)), b = 1.0 / (0.5 + dot(p - LAMP_B, p - LAMP_B));
      vec3 lit = vec3(0.012, 0.017, 0.032) + vec3(1.0, 0.42, 0.13) * (a + b) * 0.4;
      fog += through * lit * d * dt; through *= exp(-d * dt);
    }
    s += dt;
  }
  col = col * through + fog * 1.6;
  vec3 glow = vec3(1.0, 0.42, 0.13);
  col += glow * 0.0085 * (halo(ro, rd, LAMP_A, t) * flicker(1.0) + halo(ro, rd, LAMP_B, t) * flicker(2.0));
  col += glow * 0.014 * halo(ro, rd, vec3(0.0, 6.9, TOWER_Z), t) * flicker(3.0);
  return col * (1.5 - 0.35 * uTension);
}
`;
