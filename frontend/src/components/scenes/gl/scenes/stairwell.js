// Looking up through the well of an old staircase. Somewhere above, a door is ajar, and
// there is a hand on the rail.
export default `
const float RISE = 3.0;    // height of one turn
const float HOLE = 0.95;   // half width of the well
const float WALL = 2.35;
// Position along the square spiral, 0..1 around the well.
float around(vec2 q) {
  float m = max(abs(q.x), abs(q.y)); vec2 k = q / max(m, 0.001);
  float s = k.x >= 0.999 ? 0.5 + 0.5 * k.y : k.y >= 0.999 ? 1.5 - 0.5 * k.x : k.x <= -0.999 ? 2.5 - 0.5 * k.y : 3.5 + 0.5 * k.x;
  return s / 4.0;
}
// Three flights climb and the corners between them are landings.
float climb(float s) {
  float f = fract(s * 4.0), i = floor(s * 4.0);
  return (i + smoothstep(0.17, 0.83, f) * 0.0 + clamp((f - 0.2) / 0.6, 0.0, 1.0)) / 4.0 * RISE;
}
float stepped(float s, out float edge) {
  float f = fract(s * 4.0), i = floor(s * 4.0), u = clamp((f - 0.2) / 0.6, 0.0, 1.0) * 6.0;
  edge = fract(u); return (i + min(ceil(u - 0.001), 6.0) / 6.0) / 4.0 * RISE;
}
float rails(vec3 p, float s) {
  float m = max(abs(p.x), abs(p.z)), h = climb(s);
  float y = mod(p.y - h, RISE);
  float out_ = m - HOLE - 0.05;
  float d = length(vec2(out_, y - 1.02)) - 0.038;
  d = min(d, length(vec2(out_, y - 0.10)) - 0.018);
  float a = s * 4.0 * 2.0 * HOLE / 0.15; float c = (fract(a) - 0.5) * 0.15;
  float curl = 0.022 * sin(y * 18.0) * smoothstep(0.5, 0.3, abs(y - 0.55));
  float bar = max(length(vec2(out_, c + curl)) - 0.011, abs(y - 0.55) - 0.48);
  return min(d, bar);
}
float map(vec3 p) {
  float m = max(abs(p.x), abs(p.z)), s = around(p.xz), e;
  float top = stepped(s, e), under = climb(s);
  float y = mod(p.y - top + 0.9, RISE) - 0.9;
  float ys = mod(p.y - under + 1.5, RISE) - 1.5;
  float slab = max(y, -ys - 0.17) ;
  slab = max(slab, HOLE - m) * 0.62;
  float d = min(slab, WALL - m);
  float r = m < HOLE + 0.3 ? rails(p, s) * 0.62 : m - HOLE - 0.12;
  d = min(d, r);
  // The door that is ajar.
  return d;
}
float march(vec3 ro, vec3 rd, float far) {
  float t = 0.05;
  for (int i = 0; i < 130; i++) {
    float d = map(ro + rd * t); if (d < 0.0011 * t + 0.0004) break;
    t += d; if (t > far) return far;
  }
  return t;
}
vec3 normalAt(vec3 p) {
  vec2 e = vec2(0.003, 0); float d = map(p);
  return normalize(vec3(map(p + e.xyy), map(p + e.yxy), map(p + e.yyx)) - d);
}
float shadow(vec3 p, vec3 l, float far) {
  float s = 1.0, t = 0.06;
  for (int i = 0; i < 26; i++) { float d = map(p + l * t); s = min(s, 9.0 * d / t); t += clamp(d, 0.05, 0.6); if (s < 0.01 || t > far) break; }
  return sat(s);
}
vec3 scene(vec2 uv) {
  float turn = 0.35 + 0.10 * sin(uTime * 0.05) + 0.03 * uPointer.x;
  vec3 ro = vec3(0.42 + 0.06 * sin(uTime * 0.21), 1.35 + 0.012 * sin(uTime * 1.2) + 0.25 * sin(uTime * 0.04), -0.55);
  vec3 f = normalize(vec3(-0.30 + 0.04 * uPointer.x, 1.0, 0.42 + 0.05 * uPointer.y)), r = normalize(cross(f, vec3(sin(turn), 0.0, cos(turn)))), u = cross(r, f);
  vec3 rd = normalize(uv.x * r + uv.y * u + 0.66 * f);
  float far = 20.0, t = march(ro, rd, far);
  float top = 17.0;
  float flash = pow(noise(vec2(uTime * 0.6, 3.0)), 10.0) * 3.0;
  vec3 skyL = vec3(0.16, 0.22, 0.36) * (1.0 + flash);
  vec3 door = vec3(-1.9, 7.4, 1.0);     // light of an open door three floors up
  float fire = (0.9 + 0.1 * noise(vec2(uTime * 3.0, 1.0))) * mix(1.0, 0.3 + 0.7 * step(0.35, noise(vec2(uTime * 5.0, 9.0))), uTension * 0.8);
  vec3 warm = vec3(1.0, 0.55, 0.23) * fire;
  vec3 torch = ro + vec3(-0.1, 0.1, 0.1);
  vec3 col, p = ro + rd * t;
  if (t >= far || p.y > top) {
    // A skylight of small wet panes.
    vec2 q = (ro + rd * ((top - ro.y) / max(rd.y, 0.05))).xz;
    vec2 g = abs(fract(q * 1.25) - 0.5);
    col = skyL * (0.8 + 0.7 * fbm(q * 1.5 + uTime * 0.05)) * smoothstep(0.5, 0.44, max(g.x, g.y)) * smoothstep(2.6, 1.6, max(abs(q.x), abs(q.y)));
    t = min(t, far);
  } else {
    vec3 n = normalAt(p); float m = max(abs(p.x), abs(p.z)), s = around(p.xz), e; stepped(s, e);
    vec3 alb; float gloss = 0.05;
    float wear = fbm(p.xz * 3.0 + p.y);
    if (m > WALL - 0.03) {
      vec2 w = vec2(s * 4.0 * 2.0 * WALL, p.y); float y = mod(p.y - climb(s), RISE);
      float peel = smoothstep(0.52, 0.56, fbm(w * vec2(0.9, 1.1)));
      vec3 paint = y < 1.25 ? vec3(0.10, 0.17, 0.145) : vec3(0.40, 0.36, 0.28);
      alb = mix(paint, vec3(0.27, 0.23, 0.19), peel) * (0.45 + 0.8 * fbm(w * 2.6)); alb *= 0.6 + 0.4 * smoothstep(0.0, 0.03, abs(y - 1.25));
      gloss = y < 1.25 ? 0.25 : 0.03;
    } else if (rails(p, s) < 0.015) {
      float y = mod(p.y - climb(s), RISE);
      alb = y > 0.9 ? vec3(0.20, 0.085, 0.03) * (0.6 + 0.6 * noise(p * 20.0)) : vec3(0.035); gloss = y > 0.9 ? 0.8 : 0.35;
    } else {
      alb = vec3(0.34, 0.32, 0.29) * (0.45 + 0.75 * wear);
      if (n.y < -0.4) alb = vec3(0.38, 0.35, 0.29) * (0.4 + 0.8 * fbm(p.xz * 1.6 + 7.0)); // plaster underside
      if (abs(n.y) < 0.4) alb *= 0.8 + 0.3 * step(0.5, fract(p.y * 9.0));
    }
    float ao = sat(0.3 + map(p + n * 0.10) / 0.10) * sat(0.35 + map(p + n * 0.45) / 0.5);
    float depth = exp(-(top - p.y) * 0.13);
    vec3 up = normalize(vec3(0.0, top + 1.0, 0.0) - p);
    float sh = shadow(p + n * 0.02, up, top - p.y);
    col = alb * skyL * (sat(dot(n, up)) * sh * 3.4 + 0.30 * (0.6 + 0.4 * n.y) * ao) * depth;
    vec3 l = door - p; float r2 = dot(l, l); l /= sqrt(r2);
    float sd = r2 < 60.0 ? shadow(p + n * 0.02, l, sqrt(r2) - 0.2) : 0.0;
    col += alb * warm * (sat(dot(n, l)) * sd * 6.5 / (0.5 + r2) + 0.45 * ao / (1.0 + r2 * 0.6));
    l = torch - p; r2 = dot(l, l); l /= sqrt(r2);
    float beam = smoothstep(0.80, 0.97, dot(-l, normalize(f + vec3(-0.15 + 0.05 * sin(uTime * 0.7), 0.0, 0.10))));
    vec3 cool = vec3(0.85, 0.92, 1.0);
    col += cool * beam * (alb * sat(dot(n, l)) + gloss * pow(sat(dot(reflect(rd, n), l)), 30.0)) * 3.0 / (1.0 + r2 * 0.5);
    col += alb * 0.012 * ao;
    // A white cuff on the rail, two floors up; it is gone when one looks again.
    float seen = smoothstep(0.25, 0.4, uTension) * step(0.55, noise(vec2(uTime * 0.23, 5.0)));
    vec3 h = p - vec3(-HOLE - 0.05, 0.0, 0.25); float y = mod(p.y - climb(s), RISE);
    if (seen > 0.0 && p.y > 6.0 && p.y < 9.0 && length(vec3(h.x, y - 1.02, h.z) * vec3(1, 1, 0.6)) < 0.10) col = mix(vec3(0.30, 0.17, 0.11), vec3(0.42), step(0.03, h.z)) * (0.35 * warm + 0.12);
  }
  // Dust in the shaft of light that falls down the well.
  float shaft = 0.0, s = 0.4;
  for (int i = 0; i < 10; i++) { vec3 q = ro + rd * s; float m = max(abs(q.x), abs(q.z)); shaft += smoothstep(HOLE + 0.1, HOLE - 0.5, m) * (0.5 + noise(vec3(q * 1.3 + vec3(0, uTime * 0.12, 0)))) * step(s, t); s += 1.5; }
  col += skyL * shaft * 0.022;
  vec3 l = door - ro; float al = clamp(dot(l, rd), 0.0, t), m = length(l - rd * al);
  col += warm * 0.012 / (m * m + 0.25);
  for (int i = 0; i < 14; i++) {
    float k = float(i); vec2 c = vec2(hash11(k) - 0.5, fract(hash11(k + 5.0) - uTime * 0.012) - 0.5) * vec2(1.3, 1.0) + 0.02 * sin(uTime * 0.3 + k);
    col += vec3(0.7, 0.8, 1.0) * 0.16 * smoothstep(0.003, 0.0, length(uv - c));
  }
  return col * 1.7;
}
`;
