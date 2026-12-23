// High above the village in the rain: wet slate, smoking chimneys, a vast moon,
// and something on the far ridge that was not there a moment ago.
export default `
const vec3 MOON = normalize(vec3(0.2, 0.19, -1.0));
const float CW = 4.4;
const float CD = 5.2;

float roofHeight(vec2 id) {
  if (id == vec2(1.0, -3.0)) return 0.75;
  // A street runs away from the camera, so the roofs step down towards the middle.
  return -3.0 + 1.9 * hash21(id + 3.0) + 0.55 * min(abs(id.x + 0.3), 3.0);
}
vec3 cellSpace(vec3 p, out vec2 id) {
  id = floor(vec2(p.x / CW, p.z / CD) + 0.5);
  vec3 q = vec3(p.x - id.x * CW, p.y - roofHeight(id), p.z - id.y * CD);
  q.xz *= rot((hash21(id + 9.0) - 0.5) * 0.16);
  // Some ridges run along the street and some across it.
  if (hash21(id + 5.0) > 0.55) q = vec3(q.z, q.y, -q.x);
  return q;
}
vec2 building(vec3 q, vec2 id) {
  float half1 = 1.95;
  vec2 slope = normalize(vec2(1.75, 2.1));
  float sag = 0.07 * sin(q.z * 1.3 + id.x * 2.0) * smoothstep(2.4, 0.0, abs(q.x));
  float roof = dot(vec2(abs(q.x), q.y - 1.75 + sag), slope);
  roof = max(max(roof, -roof - 0.12), abs(q.z) - 2.1);
  roof = max(roof, abs(q.x) - 2.25);
  float body = max(dot(vec2(abs(q.x), q.y - 1.65), slope), max(abs(q.x) - half1, abs(q.z) - 1.95));
  float ridge = sdCapsule(q, vec3(0, 1.78 - sag, -2.1), vec3(0, 1.78 - sag, 2.1), 0.07);
  vec3 c = q - vec3(0.75, 1.5, 0.9 * (hash21(id + 2.0) * 2.0 - 1.0));
  float stack = sdBox(c, vec3(0.27, 0.95, 0.36)) ;
  stack = min(stack, sdBox(c - vec3(0, 0.9, 0), vec3(0.33, 0.06, 0.42)));
  vec3 pc = vec3(c.x, c.y - 1.1, abs(c.z) - 0.17);
  float pots = max(length(pc.xz) - 0.1, abs(pc.y) - 0.18);
  // A dormer looks out from the slope.
  vec3 w = q - vec3(-1.05, 0.95, 0.0);
  float dormer = max(max(abs(w.z) - 0.42, w.y - 0.42 + abs(w.z) * 0.6), max(-w.x - 0.42, w.x - 0.8));
  vec2 r = vec2(roof, 1.0);
  if (ridge < r.x) r = vec2(ridge, 1.5);
  if (body < r.x) r = vec2(body, 2.0);
  stack = min(stack, pots);
  if (stack < r.x) r = vec2(stack, 3.0);
  if (dormer < r.x) r = vec2(dormer, 4.0);
  return r;
}
// The one who follows, balancing on a distant ridge.
const vec3 STALKER = vec3(4.35, 2.62, -15.6);
float stalker(vec3 p) {
  vec3 q = p - STALKER;
  float bound = length(q - vec3(0, 1.1, 0)) - 1.5;
  if (bound > 0.6) return bound;
  q.x += 0.05 * sin(uTime * 0.6) * q.y;
  float d = sdCapsule(q, vec3(0, 0.95, 0), vec3(0.02, 1.62, 0), 0.13);
  d = smin(d, sdCapsule(q, vec3(0.02, 1.7, 0), vec3(0.05, 2.0, 0.02), 0.115), 0.08);
  d = smin(d, sdCapsule(q, vec3(-0.09, 0.95, 0), vec3(-0.16, -0.1, 0), 0.055), 0.08);
  d = smin(d, sdCapsule(q, vec3(0.09, 0.95, 0), vec3(0.17, -0.1, 0), 0.055), 0.08);
  float arm = 0.12 * sin(uTime * 0.9);
  d = smin(d, sdCapsule(q, vec3(-0.12, 1.55, 0), vec3(-0.5, 0.95 + arm, 0), 0.04), 0.06);
  d = smin(d, sdCapsule(q, vec3(-0.5, 0.95 + arm, 0), vec3(-0.42, 0.28, 0.05), 0.03), 0.04);
  d = smin(d, sdCapsule(q, vec3(0.14, 1.55, 0), vec3(0.46, 0.95 - arm, 0), 0.04), 0.06);
  d = smin(d, sdCapsule(q, vec3(0.46, 0.95 - arm, 0), vec3(0.5, 0.25, 0.05), 0.03), 0.04);
  // Coat tails in the wind.
  float wave = 0.06 * sin(uTime * 5.0 + q.x * 9.0);
  vec3 c = q - vec3(0.2 + 0.2 * (1.1 - q.y), 0.85, wave);
  d = min(d, sdBox(c, vec3(0.2, 0.4, 0.02)) * 0.7);
  return d;
}
vec2 map(vec3 p) {
  vec2 id; vec3 q = cellSpace(p, id);
  vec2 r = building(q, id);
  float s = stalker(p);
  if (s < r.x) r = vec2(s, 5.0);
  return r;
}
vec3 normalAt(vec3 p) {
  vec2 e = vec2(0.005, -0.005);
  return normalize(e.xyy * map(p + e.xyy).x + e.yyx * map(p + e.yyx).x + e.yxy * map(p + e.yxy).x + e.xxx * map(p + e.xxx).x);
}
float shadow(vec3 p) {
  float s = 1.0, t = 0.05 + 0.08 * hash21(gl_FragCoord.xy);
  for (int i = 0; i < 20; i++) {
    float d = map(p + MOON * t).x;
    s = min(s, 10.0 * d / t);
    t += clamp(d * 0.7, 0.06, 0.8);
    if (s < 0.02 || t > 12.0) break;
  }
  return sat(s);
}

vec3 moonDisc(vec3 rd, float cloud) {
  vec3 r = normalize(cross(MOON, vec3(0, 1, 0))), u = cross(r, MOON);
  vec2 m = vec2(dot(rd, r), dot(rd, u)) / 0.2;
  float d = length(m);
  float z = sqrt(max(1.0 - d * d, 0.0));
  float maria = smoothstep(0.38, 0.68, fbm(m * 1.9 + 3.7));
  float fine = fbm(m * 9.0 + 1.0);
  float crater = 0.0;
  for (int i = 0; i < 7; i++) {
    vec2 c = (hash22(vec2(float(i), 4.0)) - 0.5) * 1.5;
    float cd = length(m - c), cr = 0.05 + 0.09 * hash11(float(i) + 6.0);
    crater += smoothstep(cr * 1.3, cr, cd) * smoothstep(cr * 0.6, cr, cd) * 0.35;
    crater += exp(-cd * 9.0) * 0.22;
  }
  vec3 surf = mix(vec3(1.0, 0.9, 0.74), vec3(0.45, 0.42, 0.42), maria) * (0.6 + 0.6 * fine) + crater * 0.3;
  surf = mix(surf, surf * vec3(1.0, 0.42, 0.3), 0.75 * uTension);
  return surf * smoothstep(1.0, 0.985, d) * (0.45 + 0.55 * z) * (1.0 - cloud * 0.88);
}
vec3 sky(vec3 rd) {
  float h = max(rd.y, 0.0);
  float md = acos(clamp(dot(rd, MOON), -1.0, 1.0));
  vec3 tint = mix(vec3(0.5, 0.58, 0.72), vec3(0.75, 0.27, 0.18), 0.75 * uTension);
  vec3 c = mix(vec3(0.02, 0.026, 0.038), vec3(0.004, 0.006, 0.013), smoothstep(0.0, 0.5, h));
  vec2 cp = rd.xz / (h + 0.17);
  float cl = fbm(cp * vec2(0.55, 0.9) + vec2(uTime * 0.045, uTime * 0.015));
  float thin = fbm(cp * vec2(1.5, 2.4) + vec2(uTime * 0.08, 3.0));
  float dens = smoothstep(0.4, 0.72, cl + 0.25 * (thin - 0.5));
  float edge = dens * (1.0 - dens) * 4.0;
  c += tint * (exp(-md * 5.5) * 0.24 + exp(-md * 16.0) * 0.2);
  c += moonDisc(rd, dens) * 0.95;
  c = mix(c, c * 0.4, dens);
  c += tint * edge * exp(-md * 3.6) * 0.3 * (0.4 + thin);
  return c;
}

// Smoke blown sideways from a chimney, drawn on a plane facing the camera.
vec3 chimneyTop(vec2 id) {
  vec3 q = vec3(0.75, 2.75, 0.9 * (hash21(id + 2.0) * 2.0 - 1.0));
  if (hash21(id + 5.0) > 0.55) q = vec3(-q.z, q.y, q.x);
  q.xz *= rot(-(hash21(id + 9.0) - 0.5) * 0.16);
  return q + vec3(id.x * CW, roofHeight(id), id.y * CD);
}
vec4 smoke(vec3 ro, vec3 rd, vec3 src, float limit, float seed) {
  float t = (src.z - ro.z) / rd.z;
  if (t < 0.0 || t > limit) return vec4(0.0);
  vec2 q = (ro + rd * t).xy - src.xy;
  if (q.y < -0.1 || q.y > 6.0) return vec4(0.0);
  float bend = 0.16 * q.y * q.y + 0.18 * sin(q.y * 1.5 - uTime * 0.7 + seed);
  float w = 0.13 + 0.27 * q.y;
  float x = (q.x - bend) / w;
  float n = fbm(vec2((q.x - bend) * 1.5, q.y * 1.1 - uTime * 0.75) + seed * 7.0);
  float n2 = noise(vec2(q.x * 3.6 + n * 3.0, q.y * 3.0 - uTime * 1.2 + seed));
  float a = smoothstep(1.0, 0.0, abs(x) + (n - 0.5) * 1.5) * smoothstep(-0.1, 0.25, q.y) * exp(-q.y * 0.42);
  a *= 0.45 + 0.75 * n2;
  float md = acos(clamp(dot(rd, MOON), -1.0, 1.0));
  vec3 tint = mix(vec3(0.42, 0.48, 0.6), vec3(0.55, 0.22, 0.16), 0.75 * uTension);
  vec3 c = tint * (0.09 + 0.55 * exp(-md * 3.0)) * (0.35 + 1.3 * n) * (1.0 - 0.45 * sat(x));
  return vec4(c, sat(a * 1.15));
}

float rain(vec2 uv, float scale, float speed, float seed) {
  vec2 p = uv; p.x += p.y * 0.13;
  p *= vec2(scale, scale * 0.055);
  p.y += uTime * speed;
  float col = floor(p.x);
  p.y += hash11(col + seed) * 17.0;
  float row = floor(p.y);
  vec2 f = fract(p);
  float h = hash21(vec2(col, row) + seed);
  float x = abs(f.x - 0.2 - 0.6 * h);
  return smoothstep(0.075, 0.0, x) * smoothstep(0.0, 0.3, f.y) * smoothstep(0.85, 0.35, f.y) * step(0.62, h);
}

vec3 shade(vec3 p, vec3 rd, float mat) {
  vec3 n = normalAt(p), base = vec3(0.05), emit = vec3(0.0);
  vec2 id; vec3 q = cellSpace(p, id);
  float gloss = 0.2, power = 24.0;
  if (mat < 1.8) {
    // Hand-cut slates, each tilted a little differently and running with water.
    vec2 s = vec2(q.z * 3.4, length(vec2(q.x, q.y - 1.75)) * 4.6);
    s.x += 0.5 * mod(floor(s.y), 2.0);
    vec2 f = fract(s), sid = floor(s) + id * 31.0;
    float h = hash21(sid);
    float fade = exp(-0.06 * length(p));
    base = mix(vec3(0.03, 0.034, 0.042), vec3(0.062, 0.058, 0.06), h) * (0.6 + 0.7 * noise(q.zy * vec2(9.0, 14.0)));
    float gap = smoothstep(0.0, 0.07, f.x) * smoothstep(1.0, 0.93, f.x) * smoothstep(1.0, 0.86, f.y);
    base *= mix(1.0, 0.25 + 0.75 * gap, fade);
    vec3 tilt = vec3(hash21(sid + 1.0), hash21(sid + 2.0), hash21(sid + 3.0)) - 0.5;
    float drops = noise(vec2(q.z * 24.0, s.y * 3.0 + uTime * 2.6)) - 0.5;
    n = normalize(n + fade * (0.17 * tilt + vec3(0.07, 0, 0.09) * drops));
    base = mix(base, vec3(0.03, 0.045, 0.022), smoothstep(0.62, 0.8, fbm(q.zy * 1.4 + id)) * 0.7);
    gloss = 0.85 * (0.3 + 0.7 * gap); power = 38.0;
  } else if (mat < 2.5) {
    base = vec3(0.075, 0.065, 0.055) * (0.4 + noise(q * 5.0));
    if (abs(q.z) > 1.8) {
      vec2 w = vec2(abs(q.x) - 0.55, q.y + 0.15);
      float d = sdBox(w, vec2(0.24, 0.36));
      vec2 b = abs(fract(w / vec2(0.16, 0.24) + 0.5) - 0.5);
      float on = step(0.45 + 0.3 * uTension, hash21(id + sign(q.x)));
      emit = vec3(1.0, 0.4, 0.1) * 0.9 * on * smoothstep(0.01, -0.01, d) * smoothstep(0.03, 0.09, min(b.x, b.y)) * flicker(id.x + id.y * 3.0);
    }
  } else if (mat < 3.5) {
    vec2 b = vec2(q.x + q.z, q.y) * vec2(4.5, 9.0); b.x += 0.5 * mod(floor(b.y), 2.0);
    vec2 f = abs(fract(b) - 0.5);
    base = vec3(0.09, 0.05, 0.04) * (0.35 + 0.8 * hash21(floor(b))) * smoothstep(0.5, 0.4, max(f.x, f.y));
  } else if (mat < 4.5) {
    base = vec3(0.045, 0.042, 0.045);
    vec2 w = vec2(q.z, q.y - 0.9);
    if (q.x < -1.44) {
      float on = step(0.4, hash21(id + 13.0));
      float d = sdBox(w, vec2(0.25, 0.22));
      emit = vec3(1.0, 0.42, 0.11) * 1.1 * on * smoothstep(0.01, -0.01, d) * step(0.025, abs(w.x)) * step(0.02, abs(w.y)) * flicker(id.x * 5.0 + id.y);
    }
  } else {
    return vec3(0.004, 0.004, 0.006);
  }
  float ao = sat(0.35 + 0.65 * map(p + n * 0.45).x / 0.45) * sat(0.3 + 0.7 * map(p + n * 0.15).x / 0.15);
  ao *= smoothstep(-4.2, 0.4, p.y);
  vec3 tint = mix(vec3(0.62, 0.72, 0.95), vec3(0.95, 0.4, 0.28), 0.7 * uTension);
  float dif = sat(dot(n, MOON));
  float sh = shadow(p + n * 0.03);
  vec3 h = normalize(MOON - rd);
  float fres = 0.06 + 0.94 * pow(1.0 - sat(dot(n, -rd)), 5.0);
  vec3 col = base * (tint * 2.1 * dif * sh + vec3(0.06, 0.075, 0.115) * (0.6 + 0.4 * n.y) * ao);
  col += tint * gloss * sh * (0.75 * pow(sat(dot(n, h)), power) + 0.35 * pow(sat(dot(n, h)), 7.0) * 0.4);
  // Wet slate mirrors the glowing sky.
  col += gloss * fres * ao * tint * 0.13;
  return col + emit;
}

vec3 scene(vec2 uv) {
  vec3 ro = vec3(0.5 * sin(uTime * 0.08) - 0.4 + 0.45 * uPointer.x, 2.75 + 0.12 * sin(uTime * 0.13) + 0.15 * uPointer.y, 5.6 - 0.35 * sin(uTime * 0.06));
  vec3 ta = vec3(0.9 + 0.12 * sin(uTime * 0.1), 1.95, -10.0);
  vec3 rd = cameraRay(uv, ro, ta, 1.18);
  float t = 0.1, mat = -1.0;
  for (int i = 0; i < 92; i++) {
    vec3 p = ro + rd * t;
    if (p.y > 5.2 && rd.y > 0.0) break;
    vec2 d = map(p);
    if (d.x < 0.001 * t) { mat = d.y; break; }
    // Never step past a neighbouring roof.
    t += min(d.x * 0.7, 1.2);
    if (t > 46.0) break;
  }
  vec3 back = sky(rd), col = back;
  if (mat > 0.0) {
    vec3 p = ro + rd * t;
    col = shade(p, rd, mat);
    float md = acos(clamp(dot(normalize(rd * vec3(1, 0, 1)), normalize(MOON * vec3(1, 0, 1))), -1.0, 1.0));
    vec3 tint = mix(vec3(0.42, 0.5, 0.66), vec3(0.6, 0.22, 0.15), 0.75 * uTension);
    vec3 haze = tint * (0.018 + 0.15 * exp(-md * 2.6));
    float low = 1.0 - exp(-max(t - 5.0, 0.0) * 0.042 * exp(-0.3 * (p.y - 0.5)));
    col = mix(col, haze, sat(low) * (mat > 4.5 ? 0.5 : 1.0));
  }
  float limit = mat > 0.0 ? t : 60.0;
  vec4 s = smoke(ro, rd, chimneyTop(vec2(-2.0, -3.0)), limit, 1.0); col = mix(col, s.rgb, s.a);
  s = smoke(ro, rd, chimneyTop(vec2(2.0, -2.0)), limit, 2.0); col = mix(col, s.rgb, s.a);
  s = smoke(ro, rd, chimneyTop(vec2(-1.0, -1.0)), limit, 3.0); col = mix(col, s.rgb, s.a);

  float drops = rain(uv, 26.0, 2.6, 1.0) * 0.55 + rain(uv * 1.7, 30.0, 2.2, 7.0) * 0.4 + rain(uv * 3.0, 34.0, 1.7, 13.0) * 0.28;
  float near = exp(-3.0 * length(rd.xy / -rd.z - MOON.xy / -MOON.z));
  col += drops * mix(vec3(0.55, 0.65, 0.85), vec3(0.8, 0.42, 0.34), 0.6 * uTension) * (0.022 + 0.13 * near);
  // Far-off lightning, more often as the chase tightens.
  float beat = floor(uTime * 0.5);
  float strike = step(0.9 - 0.12 * uTension, hash11(beat + 2.0));
  float f = fract(uTime * 0.5);
  col += strike * exp(-f * 13.0) * (0.6 + 0.4 * sin(f * 90.0)) * vec3(0.05, 0.065, 0.1) * (0.4 + 2.0 * smoothstep(-0.1, 0.4, uv.y));
  return col * (1.25 - 0.2 * uTension);
}
`;
