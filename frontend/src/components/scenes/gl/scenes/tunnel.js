// Walking through the passage under the village with a lantern in hand.
export default `
float path(float z) { return 0.35 * sin(z * 0.16) + 0.18 * sin(z * 0.37 + 1.0); }
float dist; // how far the reader has walked

// Distance to the arched lining, positive inside the passage.
float lining(vec3 p) {
  vec2 q = vec2(abs(p.x - path(p.z)), p.y - 1.25);
  float side = 1.12 - q.x;
  float roof = 1.12 - length(q);
  return q.y > 0.0 ? roof : side;
}
vec2 brickUv(vec3 p) {
  float x = p.x - path(p.z), y = p.y - 1.25;
  float around = y > 0.0 ? atan(y, abs(x)) * 1.12 : y;
  return vec2(p.z / 0.46, around / 0.185);
}
float bricks(vec3 p, out float seed) {
  vec2 b = brickUv(p); float r = floor(b.y);
  b.x += 0.5 * mod(r, 2.0);
  vec2 id = vec2(floor(b.x), r + step(0.0, p.x - path(p.z)) * 90.0), f = fract(b) - 0.5;
  seed = hash21(id);
  vec2 q = abs(f * vec2(0.46, 0.185)) - vec2(0.205, 0.07);
  float d = length(max(q + 0.018, 0.0)) - 0.018;
  return smoothstep(0.022, -0.02, d) * (0.022 + 0.05 * seed * seed);
}
float roots(vec3 p) {
  float cell = floor(p.z / 1.7), h = hash11(cell + 2.0);
  vec3 q = p; q.z = mod(p.z, 1.7) - 0.85; q.x -= path(p.z) + (h - 0.5) * 1.1;
  float len = 0.25 + 0.65 * hash11(cell + 9.0), y = 2.4 - p.y;
  q.x += 0.10 * sin(y * 5.0 + h * 20.0) + 0.05 * sin(y * 13.0) + 0.015 * sin(uTime * 0.8 + cell) * y;
  q.z += 0.09 * sin(y * 6.0 + h * 9.0);
  float r = 0.034 * smoothstep(len + 0.25, 0.0, y);
  float d = max(length(q.xz) - r, y - len - 0.2);
  q.x += 0.13 * y - 0.05; q.z -= 0.16 * y;
  return min(d, max(length(q.xz) - r * 0.6, y - len)) * 0.7;
}
float ribs(vec3 p) {
  float z = mod(p.z, 4.2) - 2.1;
  return max(lining(p) - 0.13, abs(z) - 0.17);
}
float map(vec3 p) {
  float s, w = lining(p);
  if (w < 0.2) w -= bricks(p, s) + 0.05 * noise(p * 4.0); else w -= 0.1;
  float rb = ribs(p); if (rb < 0.1) rb -= 0.02 * noise(p * 9.0); else rb -= 0.02;
  w = min(w, rb);
  float fl = p.y - 0.07; if (fl < 0.15) fl = p.y - 0.05 * noise(p.xz * 1.7) - 0.02 * noise(p.xz * 9.0);
  return min(min(w, fl) * 0.8, p.y > 1.2 ? roots(p) : p.y > 0.3 ? 1.3 - p.y + 0.05 : 1.0);
}
float march(vec3 ro, vec3 rd, float far, int steps) {
  float t = 0.02;
  for (int i = 0; i < 90; i++) {
    if (i >= steps) break;
    float d = map(ro + rd * t);
    if (d < 0.0015 * t + 0.0004) return t;
    t += d; if (t > far) return far;
  }
  return t;
}
vec3 lamp; float fire;
vec3 shade(vec3 p, vec3 rd, bool full) {
  vec2 e = vec2(0.003, 0); float d = map(p);
  vec3 g = p * 30.0; float n0 = noise(g) + 0.6 * noise(g * 2.3);
  vec3 n = normalize(vec3(map(p + e.xyy), map(p + e.yxy), map(p + e.yyx)) - d);
  n = normalize(n - 0.42 * (vec3(noise(g + vec3(0.3, 0, 0)) + 0.6 * noise(g * 2.3 + vec3(0.7, 0, 0)), noise(g + vec3(0, 0.3, 0)) + 0.6 * noise(g * 2.3 + vec3(0, 0.7, 0)), noise(g + vec3(0, 0, 0.3)) + 0.6 * noise(g * 2.3 + vec3(0, 0, 0.7))) - n0));
  float ao = sat(0.3 + 0.7 * map(p + n * 0.08) / 0.07) * sat(0.45 + 0.6 * map(p + n * 0.3) / 0.25);
  float s; float h = bricks(p, s);
  float grime = fbm(brickUv(p) * vec2(0.7, 0.33));
  vec3 alb = mix(vec3(0.085, 0.055, 0.045), vec3(0.17, 0.125, 0.10), s) * (0.1 + 1.5 * grime * grime) * (0.55 + 0.6 * n0);
  alb = mix(vec3(0.04, 0.036, 0.032) * (0.3 + grime), alb, smoothstep(0.0, 0.025, h));
  alb = mix(alb, vec3(0.022, 0.032, 0.016), smoothstep(0.5, 0.72, noise(p * vec3(1.4, 2.0, 1.4))) * 0.7);
  if (roots(p) < 0.01) alb = vec3(0.13, 0.085, 0.05) * (0.5 + noise(p * vec3(50.0, 8.0, 50.0)));
  if (n.y > 0.75 && p.y < 0.2) alb = vec3(0.075, 0.06, 0.045) * (0.4 + fbm(p.xz * 5.0));
  vec3 l = lamp - p; float r2 = dot(l, l), r = sqrt(r2); l /= r;
  float sh = 1.0;
  if (full) {
    float t = 0.05;
    for (int i = 0; i < 11; i++) {
      float m = map(p + n * 0.012 + l * t);
      sh = min(sh, 9.0 * m / t); t += clamp(m, 0.05, 0.5);
      if (sh < 0.01 || t > r - 0.1) break;
    }
    sh = sat(sh);
  }
  float streak = smoothstep(0.4, 0.7, noise(vec2(p.z * 5.0, p.y * 0.7 + uTime * 0.12)));
  float spec = pow(sat(dot(reflect(rd, n), l)), 30.0) * (0.15 + 0.9 * streak);
  vec3 warm = vec3(1.0, 0.50, 0.19) * fire * 2.9 / (0.25 + r2 * 0.9);
  vec3 c = warm * sh * (alb * sat(dot(n, l)) + spec * 0.13) + alb * warm * 0.05;
  return c * ao;
}
// Too tall for the passage, so it stands with its head bent against the vault.
float figure(vec2 q) {
  float sway = 0.03 * sin(uTime * 0.5);
  vec2 h = q - vec2(0.13 + sway, 1.62); h *= rot(0.55 + 0.12 * sin(uTime * 0.33));
  float d = length(h * vec2(1.5, 1.0)) - 0.17;
  d = smin(d, sdSegment(q, vec2(0.09 + sway, 1.5), vec2(0.0, 1.3)) - 0.045, 0.06);
  d = smin(d, sdSegment(q, vec2(0.0, 1.22), vec2(0.0, 0.85)) - 0.12, 0.12);
  float arm = min(sdSegment(q, vec2(0.13, 1.3), vec2(0.27, 0.85)), sdSegment(q, vec2(0.27, 0.85), vec2(0.22, 0.28)));
  arm = min(arm, min(sdSegment(q, vec2(-0.13, 1.3), vec2(-0.33, 0.95)), sdSegment(q, vec2(-0.33, 0.95), vec2(-0.25, 0.4 + sway))));
  d = smin(d, arm - 0.026, 0.05);
  float legs = min(sdSegment(q, vec2(0.05, 0.85), vec2(0.1, 0.0)), sdSegment(q, vec2(-0.05, 0.85), vec2(-0.12, 0.0)));
  return smin(d, legs - 0.045, 0.08);
}
vec3 scene(vec2 uv) {
  dist = uTime * 0.34;
  float step1 = uTime * 2.1;
  vec3 ro = vec3(path(dist) + 0.03 * sin(step1 * 0.5) + 0.12 * uPointer.x, 1.32 + 0.022 * abs(sin(step1 * 0.5)) + 0.06 * uPointer.y, dist);
  vec3 ta = vec3(path(dist + 4.0) + 0.05 * sin(uTime * 0.23), 1.12, dist + 4.0);
  vec3 rd = cameraRay(uv, ro, ta, 0.85);
  fire = flicker(3.0) * (1.0 - 0.35 * uTension) * mix(1.0, 0.45 + 0.55 * smoothstep(0.2, 0.45, noise(vec2(uTime * 2.6, 8.0))), uTension);
  lamp = vec3(path(dist + 1.35) + 0.5 + 0.07 * sin(step1 * 0.5), 1.18 + 0.03 * sin(step1), dist + 1.35);
  float far = 18.0;
  float t = march(ro, rd, far, 58);
  vec3 p = ro + rd * t, col = vec3(0.0);
  if (t < far) {
    col = shade(p, rd, true);
    // Standing water in the hollows of the floor.
    float pud = smoothstep(0.62, 0.52, noise(p.xz * vec2(1.5, 0.8))) * step(p.y, 0.1);
    if (pud > 0.01) {
      vec2 r = 0.05 * (vec2(noise(p.xz * 9.0 + uTime * 0.7), noise(p.xz * 9.0 - uTime * 0.6 + 4.0)) - 0.5);
      float k = floor(uTime * 0.7), f = fract(uTime * 0.7);
      vec2 c = vec2(path(dist + 2.6) - 0.3 + 0.5 * hash11(k), floor(dist) + 2.8 + hash11(k + 4.0));
      float w = length(p.xz - c) - f * 0.8;
      r += normalize(p.xz - c + 0.001) * 0.10 * sin(w * 55.0) * exp(-w * w * 90.0) * (1.0 - f);
      vec3 rr = normalize(vec3(rd.x + r.x, -rd.y, rd.z + r.y));
      float t2 = march(p + vec3(0, 0.03, 0), rr, 8.0, 22);
      float fr = 0.12 + 0.88 * pow(1.0 - sat(-rd.y), 2.5);
      col = mix(col, t2 < 8.0 ? shade(p + rr * t2, rr, false) : vec3(0.0), pud * fr);
      // The lantern and the cold light both hang upside down in the water.
      float ra = max(dot(lamp - p, rr), 0.0), rm = length(lamp - p - rr * ra);
      col += vec3(1.0, 0.5, 0.18) * fire * pud * (0.9 * smoothstep(0.11, 0.02, rm) + 0.004 / (rm * rm + 0.02));
      float cz = (dist + 13.0 - p.z) / max(rr.z, 0.05); vec2 cq = (p + rr * cz).xy - vec2(path(dist + 13.0), 1.2);
      col += vec3(0.10, 0.17, 0.21) * pud * fr * exp(-dot(cq, cq) * 0.5) * 0.8;
    }
  }
  // Cold light leaks in from the far end; what stands in front of it only shows as a gap.
  float zf = dist + 13.0 - 5.0 * uTension;
  float tf = (zf - ro.z) / rd.z;
  float haze = 1.0 - exp(-min(t, far) * 0.07);
  vec2 q = (ro + rd * tf).xy - vec2(path(zf), 0.0);
  float cold = exp(-dot(q - vec2(0, 1.2), q - vec2(0, 1.2)) * 0.55) * haze * (0.7 + 0.5 * noise(vec3(uv * 5.0, uTime * 0.2)));
  float body = 1.0;
  if (t > tf - 0.5) body = mix(1.0, smoothstep(-0.02, 0.07, figure(q)), smoothstep(0.15, 0.5, uTension));
  col += vec3(0.10, 0.17, 0.21) * cold * body;
  if (t > tf - 0.5) col *= mix(1.0, 0.25 + 0.75 * body, smoothstep(0.15, 0.5, uTension));

  // The lantern's own glow hanging in the damp air.
  vec3 tl = lamp - ro; float al = clamp(dot(tl, rd), 0.0, t);
  float m = length(tl - rd * al);
  float smoke = 0.6 + 0.8 * noise(vec3((ro + rd * al).xy * 3.0, uTime * 0.4));
  col += vec3(1.0, 0.42, 0.13) * fire * smoke * 0.0085 * (m < 0.5 ? 1.0 - smoothstep(0.3, 0.5, m) * 0.3 : 0.7) / (m * m + 0.03);
  // The lantern itself: iron frame, glass and flame.
  vec3 lf = normalize(tl);
  vec3 rx = normalize(cross(lf, vec3(0, 1, 0))), uy = cross(rx, lf);
  vec2 lq = vec2(dot(rd, rx), dot(rd, uy)) / max(dot(rd, lf), 0.01) * length(tl);
  lq *= rot(0.07 * sin(step1 * 0.5 + 0.6));
  float glass = sdBox(lq, vec2(0.062, 0.095)) - 0.012;
  float frame = min(abs(glass) - 0.006, min(sdBox(lq - vec2(0, 0.125), vec2(0.045, 0.02)) - 0.01, sdBox(lq + vec2(0, 0.12), vec2(0.075, 0.012))));
  frame = min(frame, abs(length(lq - vec2(0, 0.19)) - 0.055) - 0.005);
  frame = min(frame, max(abs(abs(lq.x) - 0.036) - 0.0022, abs(lq.y) - 0.1));
  vec2 fq = lq + vec2(0.006 * sin(uTime * 9.0) * smoothstep(-0.05, 0.05, lq.y), 0.03);
  float flame = length(fq * vec2(1.9 + 9.0 * max(fq.y, 0.0), 0.8)) - 0.032;
  float aa = 1.6 / uRes.y;
  if (glass < 0.0) col = mix(col, vec3(1.0, 0.5, 0.16) * 0.85 * fire, 0.55 * exp(-length(fq) * 9.0) + 0.12);
  col += vec3(1.0, 0.62, 0.25) * 6.0 * smoothstep(0.012, -0.012, flame) * fire;
  col = mix(col, vec3(0.012, 0.008, 0.005) + vec3(0.25, 0.11, 0.035) * exp(-length(lq) * 14.0), smoothstep(aa, -aa, frame));
  // Drops catching the light as they fall.
  for (int i = 0; i < 7; i++) {
    float k = float(i), tt = uTime * (0.5 + 0.3 * hash11(k)) + hash11(k + 3.0) * 5.0, n = floor(tt), f = fract(tt);
    vec2 c = vec2((hash11(n + k * 13.0) - 0.5) * 1.1, 0.42 - f * f * 1.5);
    vec2 g = (uv - c) * vec2(1.0, 0.18);
    col += vec3(1.0, 0.65, 0.35) * smoothstep(0.0022, 0.0004, length(g)) * 0.45 * fire;
  }
  return col;
}
`;
