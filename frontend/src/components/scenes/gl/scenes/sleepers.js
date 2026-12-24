// The hall where two thousand people sleep under glass, seen by the light of one lamp.
// In variant 1 they wake: lid after lid turns from blue to the colour of morning.
export default `
const vec2 STEP = vec2(3.1, 1.75);
vec3 toPod(vec3 p, out vec2 id) {
  float side = p.x < 0.0 ? -1.0 : 1.0;
  float ax = abs(p.x);
  float n = clamp(floor((ax - 2.15) / STEP.x + 0.5), 0.0, 5.0);
  float m = floor(p.z / STEP.y + 0.5);
  id = vec2(side * (n + 1.0), m);
  return vec3(ax - 2.15 - n * STEP.x, p.y, p.z - m * STEP.y);
}
float lid(vec3 q) {
  // Glass, a little higher at the head than at the feet.
  q.y -= 0.72 + 0.10 * q.x; q /= vec3(1.0, 0.36, 0.44);
  return (length(q) - 1.0) * 0.36;
}
float body(vec3 q) {
  vec3 b = q - vec3(0.0, 0.42, 0.0); b.y -= 0.10 * q.x;
  float d = sdBox(b, vec3(1.0, 0.24, 0.44)) - 0.08;
  d = max(d, -(sdBox(b - vec3(0, 0.0, 0.52), vec3(0.75, 0.07, 0.03)) - 0.01));
  d = min(d, sdBox(q - vec3(0.0, 0.08, 0.0), vec3(0.6, 0.12, 0.28)) - 0.02);
  d = min(d, sdBox(b - vec3(1.08, 0.12, 0.0), vec3(0.06, 0.34, 0.36)) - 0.04);
  return d;
}
float hall(vec3 p) {
  float d = p.y + 0.012 * noise(p.xz * 6.0);
  float z = mod(p.z, 7.0) - 3.5;
  float beam = max(abs(z) - 0.16, abs(p.y - 5.4 + 0.02 * p.x * p.x) - 0.2);
  d = min(d, beam);
  vec2 c = vec2(abs(p.x) - 9.4, z);
  d = min(d, sdBox(c, vec2(0.22)) - 0.03);
  return min(d, 6.4 - p.y);
}
float map(vec3 p, out float glass) {
  vec2 id; vec3 q = toPod(p, id);
  float b = body(q);
  glass = max(lid(q), -(b - 0.0));
  return min(b, hall(p));
}
float solid(vec3 p) { float g; float d = map(p, g); return min(d, g); }
vec3 normalAt(vec3 p) {
  vec2 e = vec2(0.003, 0); float d = solid(p);
  return normalize(vec3(solid(p + e.xyy), solid(p + e.yxy), solid(p + e.yyx)) - d);
}
float awake(vec2 id) { return hash21(id * 3.1 + 1.7); }
vec3 podLight(vec2 id) {
  float h = awake(id), beat = 0.85 + 0.15 * sin(uTime * (0.5 + 0.3 * h) + h * TAU);
  vec3 c = mix(vec3(0.10, 0.42, 0.62), vec3(0.16, 0.55, 0.60), h);
  c = mix(c, vec3(0.95, 0.60, 0.30), step(0.5, uVariant) * smoothstep(h * 0.85, h * 0.85 + 0.12, uStory));
  float out_ = step(0.93, h) * uTension;
  return c * beat * (1.0 - 0.9 * out_);
}
vec3 lamp;
vec3 light(vec3 p, vec3 n, vec3 rd, vec3 alb, float gloss) {
  vec2 id; vec3 q = toPod(p, id);
  float g; float ao = sat(0.3 + map(p + n * 0.2, g) / 0.25);
  vec3 c = alb * vec3(0.007, 0.012, 0.018) * (0.5 + 0.5 * n.y);
  // Neighbouring lids light the floor and each other.
  for (int i = -1; i <= 1; i++) {
    vec2 k = id + vec2(0.0, float(i));
    float x = (abs(k.x) - 1.0) * STEP.x + 2.15;
    vec3 lp = vec3(sign(k.x) * (x + clamp(abs(p.x) - x, -0.7, 0.7)), 0.95, k.y * STEP.y);
    vec3 l = lp - p; float r2 = dot(l, l); l /= sqrt(r2);
    c += podLight(k) * (alb * sat(dot(n, l) * 0.8 + 0.2) + gloss * pow(sat(dot(reflect(rd, n), l)), 20.0)) * 0.5 / (0.25 + r2 * 1.6);
  }
  float beam = floor(p.z / 7.0) * 7.0 + 3.5;
  vec3 l = vec3(p.x * 0.6, 5.0, beam) - p; float r2 = dot(l, l); l /= sqrt(r2);
  c += mix(vec3(0.10, 0.22, 0.36), vec3(0.62, 0.42, 0.24), step(0.5, uVariant) * uStory) * alb * sat(dot(n, l)) * 2.2 / (1.0 + r2 * 0.3);
  l = lamp - p; r2 = dot(l, l); l /= sqrt(r2);
  c += vec3(1.0, 0.56, 0.24) * flicker(2.0) * 0.8 / (0.4 + r2) * (alb * sat(dot(n, l)) + gloss * pow(sat(dot(reflect(rd, n), l)), 50.0));
  return c * ao;
}
// Someone asleep behind the frosted glass.
vec3 sleeper(vec3 q, vec2 id) {
  float h = awake(id + 9.0), breath = 0.012 * sin(uTime * 0.6 + h * TAU);
  vec2 s = vec2(-q.x - 0.06, q.z + 0.06 * (h - 0.5));
  float head = length((s - vec2(0.56, 0.0)) * vec2(0.80, 1.05)) - 0.072;
  float hair = length((s - vec2(0.61, 0.0)) * vec2(0.85, 0.9)) - 0.115;
  float torso = sdBox(s - vec2(0.02, 0.0), vec2(0.42, 0.13 + breath)) - 0.09;
  vec3 skin = mix(vec3(0.42, 0.27, 0.20), vec3(0.20, 0.12, 0.08), h);
  vec3 c = vec3(0.02, 0.035, 0.045);
  float folds = 0.45 + 0.55 * noise(vec2(s.x * 7.0 + 3.0 * s.y, s.y * 16.0));
  c = mix(c, vec3(0.16, 0.19, 0.21) * folds, smoothstep(0.07, -0.07, torso));
  c = mix(c, vec3(0.05, 0.035, 0.03) + 0.12 * step(0.75, h), smoothstep(0.05, -0.03, hair));
  // Only as much of a face as frosted glass lets through: brow, nose and mouth as shadows.
  vec2 f = s - vec2(0.56, 0.0);
  float brow = exp(-dot((vec2(f.x - 0.018, abs(f.y) - 0.028)) * vec2(1.6, 1.0), (vec2(f.x - 0.018, abs(f.y) - 0.028)) * vec2(1.6, 1.0)) * 2600.0);
  float mouth = exp(-dot((f + vec2(0.043, 0.0)) * vec2(2.2, 0.9), (f + vec2(0.043, 0.0)) * vec2(2.2, 0.9)) * 2400.0);
  skin *= (1.0 - 0.45 * brow - 0.3 * mouth) * (0.75 + 2.0 * f.y + 0.3 * smoothstep(0.02, 0.0, abs(f.y)));
  return mix(c, skin * 0.7, smoothstep(0.035, -0.03, head));
}
vec3 scene(vec2 uv) {
  float z = uTime * 0.22;
  vec3 ro = vec3(0.25 * sin(uTime * 0.11) + 0.2 * uPointer.x, 1.72 + 0.015 * sin(uTime * 1.4) + 0.1 * uPointer.y, z);
  vec3 ta = vec3(0.9 * sin(uTime * 0.07), 0.95, z + 5.0);
  vec3 rd = cameraRay(uv, ro, ta, 0.88);
  lamp = vec3(0.55, 1.15 + 0.02 * sin(uTime * 1.4), z + 1.7);
  float t = 0.05, far = 46.0, g = 1.0, d = 1.0; bool hitGlass = false;
  for (int i = 0; i < 100; i++) {
    vec3 p = ro + rd * t; d = map(p, g);
    if (g < 0.001 * t + 0.0005 && g < d) { hitGlass = true; break; }
    if (d < 0.001 * t + 0.0005) break;
    t += min(d, g) * 0.85; if (t > far) { t = far; break; }
  }
  vec3 col = vec3(0.0), p = ro + rd * t;
  if (t < far) {
    vec3 n = normalAt(p); vec2 id; vec3 q = toPod(p, id);
    if (hitGlass) {
      float ice = smoothstep(0.62, 1.12, fbm(q * 3.2 + vec3(id, 1.0) * 5.0) + 0.62 * dot(q.xz * vec2(0.85, 1.9), q.xz * vec2(0.85, 1.9)) - 0.06);
      vec3 inner = sleeper(q + vec3(rd.x * sign(p.x), 0, rd.z) * 0.16, id) * (podLight(id) * 1.7 + vec3(0.34, 0.31, 0.27));
      float crystal = noise(q * 46.0) * noise(q * 17.0 + 3.0) * 1.4;
      col = mix(inner, podLight(id) * (0.12 + 0.75 * crystal), ice * 0.8);
      float fr = pow(1.0 - sat(dot(-rd, n)), 4.0);
      col += podLight(id) * fr * 0.35 + light(p, n, rd, vec3(0.01 + 0.10 * ice), 0.5);
    } else {
      float dirt = fbm(p.xz * 2.2 + p.y);
      vec3 alb = vec3(0.17, 0.19, 0.21) * (0.6 + 0.6 * dirt);
      float gloss = 0.35;
      if (p.y < 0.03) {
        // Frost lies on the floor like a cloth, except where bare feet have gone to and fro.
        float path = 1.0 - smoothstep(0.24, 0.42, abs(p.x - 0.25 * sin(p.z * 0.35)) + 0.12 * noise(p.xz * 5.0));
        alb = mix(vec3(0.30, 0.37, 0.43) * (0.5 + 0.7 * noise(p.xz * 40.0)), vec3(0.05, 0.06, 0.07), path);
        gloss = 0.15 + path * 0.8;
      }
      col = light(p, n, rd, alb, gloss);
      float led = smoothstep(0.02, 0.0, abs(q.y - 0.42 - 0.1 * q.x)) * step(0.45, abs(q.z)) * step(abs(q.x), 0.7) * step(0.0, q.y - 0.2);
      if (p.y > 0.1 && p.y < 1.0) col += podLight(id) * led * 2.2;
      if (p.y > 5.0 && p.y < 5.45) col += vec3(0.25, 0.55, 0.85) * 2.0 * smoothstep(0.05, 0.0, abs(mod(p.z, 7.0) - 3.5) - 0.04) * step(n.y, -0.5);
    }
  }
  // Mist lies between the beds; the lids shine into it.
  vec3 fog = vec3(0.0); float through = 1.0, dt = min(t, 26.0) / 14.0, s = dt * hash21(gl_FragCoord.xy + fract(uTime) * 61.0);
  for (int i = 0; i < 14; i++) {
    vec3 q = ro + rd * s; vec2 id; vec3 k = toPod(q, id);
    float dens = exp(-max(q.y, 0.0) * 1.7) * (0.35 + 1.1 * noise(vec3(q.xz * 0.9 + vec2(uTime * 0.09, 0.0), uTime * 0.07))) * 0.11 + 0.006;
    float near = exp(-dot(k * vec3(0.6, 1, 1.2) - vec3(0, 0.8, 0), k * vec3(0.6, 1, 1.2) - vec3(0, 0.8, 0)) * 1.4);
    vec3 l = podLight(id) * (0.06 + 0.75 * near) + vec3(1.0, 0.52, 0.2) * 0.16 / (0.3 + dot(lamp - q, lamp - q));
    float a = 1.0 - exp(-dens * dt * 2.0);
    fog += through * a * l; through *= 1.0 - a; s += dt;
  }
  col = col * through + fog;
  col = mix(col, vec3(0.006, 0.019, 0.032), 1.0 - exp(-t * t * 0.0011));
  return col * 1.15;
}
`;
