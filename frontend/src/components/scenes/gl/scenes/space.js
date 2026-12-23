// A listening dish on the far side of the moon, with the Earth hanging over the ridge.
export default `
const vec3 SUN = vec3(-0.78, 0.3, 0.42);
const vec3 EARTH = vec3(0.4, 0.33, -1.0);
const vec3 DISH = vec3(-1.7, 0.0, -6.5);

float crater(vec2 p, float cell, float seed) {
  vec2 g = p / cell, id = floor(g); float h = 0.0;
  for (int y = 0; y <= 1; y++) for (int x = 0; x <= 1; x++) {
    vec2 o = id + vec2(x, y) - step(fract(g), vec2(0.5));
    vec2 r = hash22(o + seed);
    float d = length(g - o - 0.3 - 0.4 * r) / (0.16 + 0.24 * r.x);
    h += (smoothstep(0.55, 1.0, d) * 0.45 - 0.3) * smoothstep(1.7, 0.95, d) * (0.16 + 0.24 * r.x);
  }
  return h * cell;
}
float ground(vec2 p) {
  float flatten = smoothstep(1.2, 4.0, length(p - DISH.xz));
  float h = 1.1 * (noise(p * 0.16 + 4.0) - 0.5) * flatten;
  h += crater(p, 7.0, 1.0) * 0.8 * flatten + crater(p, 2.1, 9.0) * 0.55;
  if (p.y < -16.0) h += smoothstep(-16.0, -34.0, p.y) * (2.8 * noise(p * 0.13) + 1.2 * noise(p * 0.4));
  return h;
}
float detail(vec2 p) {
  return crater(p, 0.7, 21.0) * 0.3 + 0.06 * noise(p * 3.1) + 0.014 * noise(p * 9.0) + 0.005 * noise(p * 27.0);
}
vec3 aim;
mat3 aimBasis;
vec3 dishLocal(vec3 p) { return (p - DISH - vec3(0, 2.35, 0)) * aimBasis; }

// Distance and material: 1 regolith, 2 white metal, 3 dark metal, 4 dome.
vec2 map(vec3 p) {
  // Nothing on the ground rises above this height, so skip the terrain noise there.
  float lid = p.z < -16.0 ? 4.2 : 1.5;
  vec2 r = vec2(p.y > lid + 0.3 ? min(p.y - lid, p.z < -16.0 ? 1e3 : max(p.z + 15.5, 0.4)) : (p.y - ground(p.xz)) * 0.68, 1.0);
  vec3 q = p - DISH;
  float bound = length(q - vec3(0.6, 1.8, 0)) - 4.2;
  if (bound > 0.6) return r.x < bound ? r : vec2(bound, 2.0);
  vec3 l = dishLocal(p);
  float rad = length(l.xy);
  // A paraboloid shell opening along +z.
  float bowl = abs(l.z - 0.2 * rad * rad + 0.05) / sqrt(1.0 + 0.16 * rad * rad) - 0.022;
  bowl = max(bowl, rad - 1.75);
  r = bowl < r.x ? vec2(bowl, 2.0) : r;
  float ribs = 1e3;
  float a = atan(l.y, l.x), sector = TAU / 12.0;
  a = mod(a + sector * 0.5, sector) - sector * 0.5;
  vec2 rr = rad * vec2(cos(a), sin(a));
  ribs = max(sdBox(vec2(rr.y, l.z - 0.2 * rad * rad + 0.14), vec2(0.018, 0.08)), rad - 1.7) * 0.8;
  // Feed horn on three struts.
  vec3 s = l; float a3 = mod(atan(l.y, l.x) + PI / 3.0, TAU / 3.0) - PI / 3.0;
  s.xy = rad * vec2(cos(a3), sin(a3));
  ribs = min(ribs, sdCapsule(s, vec3(1.45, 0, 0.42), vec3(0.06, 0, 1.55), 0.018));
  ribs = min(ribs, max(length(l.xy) - 0.09, abs(l.z - 1.58) - 0.13));
  // Hub, fork and lattice tower.
  ribs = min(ribs, sdCapsule(l, vec3(0, 0, -0.1), vec3(0, 0, -0.55), 0.17));
  ribs = min(ribs, sdBox(q - vec3(0, 1.75, 0), vec3(0.3, 0.1, 0.3)) - 0.02);
  ribs = min(ribs, sdBox(vec3(abs(q.x) - 0.3, q.y - 2.05, q.z), vec3(0.05, 0.36, 0.14)));
  vec3 leg = vec3(abs(q.x), q.y, abs(q.z));
  ribs = min(ribs, sdCapsule(leg, vec3(0.26, 1.7, 0.26), vec3(0.75, -0.2, 0.75), 0.04));
  float w = mix(0.75, 0.26, sat((q.y + 0.2) / 1.9));
  float brace = min(sdSegment(leg.xy, vec2(0.0, 0.25), vec2(0.5, 0.95)), abs(q.y - 0.95) + max(leg.x - w, 0.0));
  ribs = min(ribs, max(brace, 0.0) + abs(leg.z - w) - 0.018);
  r = ribs < r.x ? vec2(ribs, 3.0) : r;
  // The observatory with a slit in its dome.
  vec3 o = p - DISH - vec3(3.4, 0.0, -1.0);
  float base = max(length(o.xz) - 0.95, abs(o.y - 0.3) - 0.5);
  float dome = length(o - vec3(0, 0.8, 0)) - 0.92;
  vec3 oo = o; oo.xz *= rot(0.5);
  dome = max(dome, -max(abs(oo.x) - 0.12, max(-oo.z, 0.95 - oo.y)));
  dome = min(dome, max(length(o.xz) - 1.0, abs(o.y - 0.8) - 0.035));
  float hut = min(base, max(dome, 0.76 - o.y));
  hut = min(hut, sdBox(o - vec3(-1.1, 0.25, 0.5), vec3(0.55, 0.35, 0.3)) - 0.03);
  return hut < r.x ? vec2(hut, 4.0) : r;
}
float shadow(vec3 p, vec3 l) {
  float t = 0.05 + 0.07 * hash21(gl_FragCoord.xy), s = 1.0;
  for (int i = 0; i < 18; i++) {
    float h = map(p + l * t).x;
    s = min(s, 15.0 * h / t);
    t += clamp(h * 0.9, 0.05, 1.6);
    if (s < 0.01 || t > 13.0) break;
  }
  return sat(s);
}
vec3 earth(vec3 rd, vec3 sun) {
  vec3 c = normalize(EARTH); float R = 0.17;
  float b = dot(rd, c), d = sqrt(max(1.0 - b * b, 0.0));
  vec3 halo = vec3(0.16, 0.4, 1.0) * exp(-max(d - R, 0.0) * 95.0) * 0.28;
  if (b < 0.0) return vec3(0.0);
  vec3 u = normalize(cross(c, vec3(0, 1, 0))), v = cross(u, c);
  vec2 q = vec2(dot(rd, u), dot(rd, v)) / R;
  float r2 = dot(q, q);
  float edge = smoothstep(1.0, 0.985, r2);
  vec3 n = q.x * u + q.y * v - c * sqrt(max(1.0 - r2, 0.0));
  float day = dot(n, sun);
  halo *= smoothstep(-0.7, 0.8, dot(normalize(q.x * u + q.y * v + 0.0001), sun));
  if (r2 > 1.02) return halo;
  vec3 s = vec3(dot(n, u), dot(n, v), dot(n, -c)); s.xy *= rot(0.4); s.xz *= rot(uTime * 0.012 + 0.6);
  float land = smoothstep(0.5, 0.56, fbm(s * 3.3 + 2.0));
  vec3 ground = mix(vec3(0.04, 0.055, 0.032), vec3(0.15, 0.115, 0.08), noise(s * 5.0));
  vec3 col = mix(vec3(0.005, 0.02, 0.055), ground, land);
  vec3 w = s * 6.0; w += 1.6 * vec3(noise(s * 3.0 + 9.0), noise(s * 3.0 + 19.0), 0.0);
  float cloud = smoothstep(0.46, 0.72, fbm(w + vec3(uTime * 0.01, 0, 0)));
  col = mix(col, vec3(0.5, 0.53, 0.58), cloud * 0.9);
  col *= smoothstep(-0.08, 0.35, day) * 1.5;
  float rim = pow(sat(1.0 - sqrt(max(1.0 - r2, 0.0))), 2.5);
  col += vec3(0.15, 0.42, 1.0) * rim * smoothstep(-0.15, 0.5, day) * 0.6;
  // Cities on the night side, going out as the tension rises.
  float city = step(0.62, noise(s * 26.0)) * noise(s * 60.0) * land * (1.0 - cloud);
  col += vec3(1.0, 0.6, 0.2) * city * smoothstep(0.05, -0.2, day) * (1.0 - uTension) * 0.5;
  return mix(halo, col, edge);
}
vec3 sky(vec3 rd) {
  vec2 p = vec2(atan(rd.x, -rd.z), asin(rd.y));
  vec3 c = vec3(0.9, 0.95, 1.0) * stars(p, 60.0) + vec3(1.0, 0.85, 0.7) * stars(p + 5.0, 110.0) * 0.7;
  float band = exp(-pow((p.y - 0.55 * p.x - 0.55) * 3.2, 2.0));
  float dust = fbm(p * 5.0 + 3.0);
  c += band * mix(vec3(0.02, 0.022, 0.035), vec3(0.055, 0.045, 0.045), dust) * smoothstep(0.25, 0.75, dust);
  c += band * stars(p + 11.0, 170.0) * 0.5;
  return c;
}
vec3 scene(vec2 uv) {
  vec3 sun = normalize(SUN);
  aim = normalize(vec3(0.12 + 0.4 * sin(uTime * 0.09), 0.62, 0.75));
  vec3 ax = normalize(cross(vec3(0, 1, 0), aim));
  aimBasis = mat3(ax, cross(aim, ax), aim);
  float wide = smoothstep(0.5, 1.4, uRes.x / uRes.y);
  vec3 ro = vec3(0.5 * sin(uTime * 0.05) + 0.25 * uPointer.x, 1.25 + 0.1 * uPointer.y, 1.5);
  ro.y += ground(ro.xz) * 0.5;
  vec3 rd = cameraRay(uv, ro, vec3(mix(-0.9, 0.35, wide), 1.75, -6.0), mix(0.72, 1.05, wide));

  float t = 0.2, m = 0.0;
  for (int i = 0; i < 64; i++) {
    vec2 h = map(ro + rd * t);
    if (h.x < 0.0018 * t) { m = h.y; break; }
    t += h.x;
    // Grazing rays that run out of steps are already touching the terrain.
    if (i == 63 && h.x < (t < 28.0 ? 0.35 : 0.006 * t)) m = h.y;
    if (t > 60.0) break;
  }
  vec3 col;
  if (m == 0.0) {
    col = sky(rd);
    vec3 e = earth(rd, normalize(vec3(-0.75, 0.35, 0.35)));
    float cover = smoothstep(0.172, 0.168, length(cross(rd, normalize(EARTH))));
    col = col * (1.0 - cover) + e;
  } else {
    vec3 p = ro + rd * t, n;
    if (m == 1.0) {
      float e = 0.004 + 0.0012 * t;
      vec2 x = vec2(e, 0);
      float h0 = ground(p.xz) + detail(p.xz);
      n = normalize(vec3(h0 - ground(p.xz + x) - detail(p.xz + x), e, h0 - ground(p.xz + x.yx) - detail(p.xz + x.yx)));
    } else {
      vec2 e = vec2(0.002, 0); float d0 = map(p).x;
      n = normalize(vec3(map(p + e.xyy).x, map(p + e.yxy).x, map(p + e.yyx).x) - d0);
    }
    float sh = dot(n, sun) > 0.0 ? shadow(p + n * 0.05, sun) : 0.0;
    float ao = m == 1.0 ? 0.9 : sat(0.3 + 0.7 * map(p + n * 0.4).x / 0.35);
    vec3 alb = vec3(0.16, 0.152, 0.145) * (0.7 + 0.6 * noise(p.xz * 1.3)) * (0.75 + 0.5 * noise(p.xz * 40.0));
    float spec = 0.0;
    if (m > 1.5) {
      vec3 l = dishLocal(p); float seam = 1.0;
      if (m == 2.0) {
        float rad = length(l.xy);
        seam = smoothstep(0.0, 0.03, abs(fract(rad * 2.6) - 0.5)) * smoothstep(0.0, 0.05, abs(fract(atan(l.y, l.x) / TAU * 24.0) - 0.5));
      } else if (m == 4.0) {
        vec3 o = p - DISH - vec3(3.4, 0.0, -1.0);
        seam = smoothstep(0.0, 0.05, abs(fract(atan(o.z, o.x) / TAU * 16.0) - 0.5));
      }
      alb = (m == 3.0 ? vec3(0.2) : vec3(0.42, 0.41, 0.39)) * (0.6 + 0.4 * seam) * (0.65 + 0.5 * fbm(p * 4.0));
      spec = 0.5;
    }
    float diff = sat(dot(n, sun));
    // Regolith scatters light back toward the sun instead of fading at the edge.
    if (m == 1.0) diff = mix(diff, diff / (diff + sat(dot(n, -rd)) + 0.15) * 1.3, 0.55);
    float key = 2.9 - 1.3 * uTension;
    col = alb * vec3(1.0, 0.95, 0.88) * diff * sh * key;
    col += alb * vec3(0.08, 0.17, 0.36) * sat(dot(n, normalize(EARTH))) * ao * 0.8;
    col += alb * 0.02 * ao;
    col += spec * vec3(1.0, 0.95, 0.88) * pow(sat(dot(reflect(rd, n), sun)), 40.0) * sh;
    // Warm light left on inside the dome.
    vec3 o = p - DISH - vec3(3.4, 0.0, -1.0);
    vec2 win = abs(vec2(o.x + 1.1, o.y - 0.33)) - vec2(0.32, 0.1);
    if (m == 4.0 && o.z > 0.75 && max(win.x, win.y) < 0.0) col = vec3(1.6, 0.72, 0.22) * flicker(2.0) * (0.6 + 0.4 * step(0.03, abs(o.x + 1.1)));
    vec3 toW = DISH + vec3(2.3, 0.4, 0.4) - p; float w2 = dot(toW, toW);
    if (m == 1.0) col += alb * vec3(1.4, 0.6, 0.18) * sat(dot(n, normalize(toW)) + 0.25) / (0.3 + 1.6 * w2);
    // The red beacon at the focus sweeps over everything near it.
    vec3 bp = DISH + vec3(0, 2.35, 0) + aim * 1.75, tb = bp - p;
    float beat = pow(0.5 + 0.5 * sin(uTime * (2.0 + 1.5 * uTension)), 6.0);
    col += alb * vec3(1.0, 0.05, 0.02) * beat * 4.0 * sat(dot(n, normalize(tb)) * 0.8 + 0.2) / (0.4 + dot(tb, tb));
    // Something large passes between the ground and the sun.
    float pass = smoothstep(0.62, 0.7, noise(vec2(p.x * 0.1 - uTime * 0.09, p.z * 0.05 + 2.0)));
    if (m == 1.0) col *= 1.0 - 0.8 * pass * (0.3 + 0.7 * uTension);
  }
  vec3 bp = DISH + vec3(0, 2.35, 0) + aim * 1.75 - ro;
  float beat = pow(0.5 + 0.5 * sin(uTime * (2.0 + 1.5 * uTension)), 6.0);
  if (length(bp) < t + 0.3) {
    float g = length(cross(rd, bp)) / length(bp);
    col += vec3(1.0, 0.06, 0.03) * beat * (0.00006 / (g * g + 0.000015));
  }
  // The transmission: faint rings that travel outward from the dish.
  float along = dot(rd, bp), g = length(cross(rd, bp));
  if (along > 0.0) {
    float ring = pow(0.5 + 0.5 * sin(g * 9.0 - uTime * 2.4), 24.0) * exp(-g * 0.75);
    col += vec3(0.25, 0.6, 1.0) * ring * 0.012 * (m == 0.0 ? 1.0 : 0.4);
  }
  return col;
}
`;
