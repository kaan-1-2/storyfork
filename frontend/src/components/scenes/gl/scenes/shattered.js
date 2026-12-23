// Broken echoes: shards of glass turning in the air in front of a whispering blue fire.
export default `
const int SHARDS = 11;
vec3 pos[SHARDS];
mat3 turnM[SHARDS];
vec3 size[SHARDS];

mat3 axisTurn(vec3 a, float t) {
  float c = cos(t), s = sin(t), o = 1.0 - c;
  return mat3(o * a.x * a.x + c, o * a.x * a.y - a.z * s, o * a.z * a.x + a.y * s,
              o * a.x * a.y + a.z * s, o * a.y * a.y + c, o * a.y * a.z - a.x * s,
              o * a.z * a.x - a.y * s, o * a.y * a.z + a.x * s, o * a.z * a.z + c);
}
void setShards() {
  for (int i = 0; i < SHARDS; i++) {
    float k = float(i);
    float a = k * 2.399 + 0.5 + uTime * 0.025, r = 0.75 + 0.5 * sqrt(k);
    pos[i] = vec3(cos(a) * r * 1.35, 0.55 + sin(a) * r * 0.62 + 0.1 * sin(uTime * 0.4 + k * 1.9), 1.3 * (hash11(k + 2.0) - 0.5) + 0.25 * sin(uTime * 0.21 + k));
    if (i == 0) pos[i] = vec3(-0.85, 0.85 + 0.05 * sin(uTime * 0.5), 0.6);
    vec3 ax = normalize(vec3(hash11(k + 9.0), hash11(k + 19.0), hash11(k + 29.0)) - 0.48);
    float speed = (0.12 + 0.22 * hash11(k + 40.0)) * (i == 0 ? 0.35 : 1.0);
    turnM[i] = axisTurn(ax, uTime * speed + k * 2.1);
    float s = i == 0 ? 0.5 : 0.12 + 0.26 * hash11(k + 55.0);
    size[i] = vec3(s, s * (1.0 + 1.1 * hash11(k + 71.0)), hash11(k + 80.0));
  }
}
// An irregular splinter: a thin slab cut by five planes.
float shard(vec3 p, vec3 s) {
  float d = abs(p.z + 0.07 * p.x * p.x) - 0.016;
  float edge = -10.0;
  for (int i = 0; i < 5; i++) {
    float a = TAU * (float(i) + 0.62 * hash11(float(i) * 7.0 + s.z * 90.0)) / 5.0;
    float w = 0.25 + 0.75 * hash11(float(i) * 3.0 + s.z * 50.0);
    edge = max(edge, dot(p.xy, vec2(cos(a) , sin(a)) ) - w * (abs(cos(a)) * s.x + abs(sin(a)) * s.y));
  }
  // Conchoidal chips along the rim.
  edge += 0.004 * sin(p.x * 41.0 + s.z * 20.0) * sin(p.y * 29.0);
  return max(d, edge + 0.5 * max(d, 0.0));
}
int hitId;
float map(vec3 p) {
  float d = 1e3; hitId = -1;
  for (int i = 0; i < SHARDS; i++) {
    vec3 q = p - pos[i];
    float r = max(size[i].x, size[i].y) * 1.25;
    float b = length(q) - r;
    if (b > d) continue;
    if (b > 0.25) { if (b < d) { d = b; hitId = i; } continue; }
    b = shard(turnM[i] * q, size[i]);
    if (b < d) { d = b; hitId = i; }
  }
  return d;
}
// Fire and smoke as a function of direction, so glass can bend and mirror it.
vec3 backdrop(vec3 rd) {
  vec2 p = vec2(rd.x, rd.y) / max(-rd.z, 0.28);
  float t = uTime;
  float low = p.y + 0.62;
  vec2 q = vec2(p.x * 2.1, low * 1.15 - t * 0.55);
  vec2 wq = q * 1.1 + vec2(3.0, -t * 0.2);
  float warp = 0.62 * noise(wq) + 0.33 * noise(FBM_ROT * wq * 2.1);
  float n = fbm(q * vec2(1.5, 0.95) + vec2(1.9 * warp, -t * 0.35));
  float hump = 0.62 + 0.38 * noise(vec2(p.x * 1.5 + 4.0, t * 0.13)) + 0.22 * uTension;
  float body = n * 1.75 - low / hump * 1.12 + 0.02;
  float heat = smoothstep(0.0, 0.85, body);
  // Thin, bright filaments where the flame folds over itself.
  float fold = pow(sat(1.0 - abs(n - 0.5) * 7.0), 3.0) * smoothstep(-0.15, 0.4, body) * smoothstep(1.4, 0.2, low);
  vec3 col = vec3(0.01, 0.055, 0.32) * heat * 0.5 + vec3(0.03, 0.22, 0.85) * pow(heat, 3.0) * 0.7 + vec3(0.7, 0.95, 1.2) * pow(heat, 10.0) * 0.75;
  col += vec3(0.08, 0.32, 0.85) * fold * 0.28;
  float smoke = fbm(vec2(p.x * 1.3 + 0.3 * sin(t * 0.1), p.y * 1.1 - t * 0.12) + 1.3 * warp);
  col += vec3(0.02, 0.036, 0.075) * smoothstep(0.35, 0.85, smoke) * smoothstep(1.7, 0.1, low) * (1.6 - 0.7 * uTension);
  col += vec3(0.7, 0.8, 1.0) * stars(p + 3.0, 22.0) * smoothstep(0.35, 0.8, p.y) * smoothstep(0.6, 0.35, smoke) * 0.6;
  col += vec3(0.0025, 0.0035, 0.008);
  // The shadow of a child, hugging its knees, waits inside the flames.
  vec2 c = p - vec2(0.02, 0.02); c.x += 0.012 * sin(p.y * 26.0 + t * 4.0); c /= 0.74 + 0.2 * uTension;
  float kid = length(c - vec2(-0.015, 0.145)) - 0.066;
  kid = smin(kid, sdSegment(c, vec2(0.08, -0.15), vec2(0.075, -0.02)) - 0.056, 0.03);
  kid = smin(kid, sdSegment(c, vec2(0.075, -0.02), vec2(0.025, 0.07)) - 0.048, 0.04);
  kid = min(kid, sdSegment(c, vec2(0.07, -0.16), vec2(-0.09, 0.005)) - 0.036);
  kid = smin(kid, sdSegment(c, vec2(-0.09, 0.005), vec2(-0.085, -0.175)) - 0.028, 0.02);
  kid = smin(kid, sdSegment(c, vec2(-0.085, -0.185), vec2(-0.135, -0.19)) - 0.018, 0.02);
  kid = min(kid, sdSegment(c, vec2(0.04, 0.03), vec2(-0.11, -0.07)) - 0.022);
  kid += 0.006 * (noise(p * 40.0) - 0.5);
  col *= 1.0 - 0.985 * smoothstep(0.008, -0.008, kid) * smoothstep(0.05, 0.4, uTension);
  return col;
}
vec3 scene(vec2 uv) {
  setShards();
  float wide = smoothstep(0.5, 1.4, uRes.x / uRes.y);
  vec3 ro = vec3(0.3 * sin(uTime * 0.09) + 0.22 * uPointer.x, 0.35 + 0.1 * uPointer.y, 4.4 - 0.25 * sin(uTime * 0.07));
  vec3 rd = cameraRay(uv, ro, vec3(0, 0.38, 0), mix(1.0, 1.35, wide));
  vec3 view = rd, through = vec3(1.0), sum = vec3(0.0);
  float t = 2.2;
  // Up to two panes deep, so shards overlap like real glass.
  for (int layer = 0; layer < 2; layer++) {
    int id = -1;
    for (int i = 0; i < 40; i++) {
      float h = map(ro + rd * t);
      if (h < 0.0015) { id = hitId; break; }
      t += h * 0.85;
      if (t > 7.0) break;
    }
    if (id < 0) break;
    vec3 p = ro + rd * t; vec2 e = vec2(0.0015, 0); float d0 = map(p);
    vec3 n = normalize(vec3(map(p + e.xyy), map(p + e.yxy), map(p + e.yyx)) - d0);
    vec3 lp = turnM[id] * (p - pos[id]);
    // Old glass is never flat.
    vec2 rip = vec2(noise(lp.xy * 4.0), noise(lp.xy * 4.0 + 13.0)) - 0.5;
    n = normalize(n + vec3(rip * 0.12, 0.0) * turnM[id]);
    float nv = sat(dot(n, -rd));
    float fres = 0.05 + 0.95 * pow(1.0 - nv, 5.0);
    vec3 r = reflect(rd, n);
    vec3 mirrored = fres > 0.055 ? backdrop(vec3(r.xy, -abs(r.z))) : vec3(0.0);
    vec3 bent = refract(rd, n, 0.75); if (dot(bent, bent) < 0.01) bent = r;
    view = normalize(mix(rd, bent, 0.55));
    // A face of the cut edge catches far more light than the pane.
    vec3 local = turnM[id] * n;
    float rim = smoothstep(0.75, 0.35, abs(local.z));
    vec3 key = normalize(vec3(-0.6, 0.9, 0.7)), under = normalize(vec3(0.15, -0.8, -0.55));
    float glint = pow(sat(dot(r, key)), 260.0) * 1.8 + pow(sat(dot(r, under)), 60.0) * 0.16;
    vec3 surf = mirrored * smoothstep(0.055, 0.12, fres) * fres * 1.4 + vec3(0.004, 0.01, 0.02) + vec3(0.55, 0.75, 1.0) * glint * 0.7 + vec3(0.12, 0.42, 0.75) * rim * (0.35 + 0.8 * sat(dot(n, under) + 0.4));
    float dust = smoothstep(0.55, 0.8, fbm(lp.xy * 9.0)) * 0.03;
    // Something warm is remembered inside each shard.
    float memory = smoothstep(0.55, 0.0, length(lp.xy) / size[id].x) * (0.5 + 0.5 * sin(uTime * 0.6 + float(id) * 2.2));
    float mist = fbm(lp.xy * 5.0 + vec2(uTime * 0.12, float(id)));
    surf += vec3(1.0, 0.44, 0.14) * memory * smoothstep(0.3, 0.75, mist) * 0.3 * (1.0 - 0.55 * uTension);
    sum += through * (surf + dust);
    through *= mix(vec3(0.75, 0.9, 0.96), vec3(0.2, 0.34, 0.42), rim) * (1.0 - fres);
    t += 0.09;
  }
  // The fire is sampled once, along whatever path the glass left us with.
  vec3 col = backdrop(view) * through + sum;

  // Splinters and ash lifted by the heat, some sharp and some near the lens.
  for (int i = 0; i < 26; i++) {
    float k = float(i), life = fract(uTime * (0.02 + 0.035 * hash11(k + 5.0)) + hash11(k + 15.0));
    float near = step(0.8, hash11(k + 25.0));
    vec2 c = vec2((hash11(k + 35.0) - 0.5) * 2.0 + 0.07 * sin(uTime * 0.6 + k * 3.0), life * 1.2 - 0.6);
    c += uPointer * (0.01 + 0.03 * near);
    vec2 q = rot(uTime * (0.6 + hash11(k)) + k) * (uv - c);
    float g = length(q * vec2(1.0, 2.6));
    float spark = 0.15 + 0.85 * pow(abs(sin(uTime * (1.2 + hash11(k + 45.0)) + k)), 8.0);
    float fade = sin(life * PI);
    vec3 tint = mix(vec3(0.3, 0.62, 1.0), vec3(1.0, 0.5, 0.2), step(0.85, hash11(k + 65.0)));
    col += tint * spark * fade * mix(0.0000075 / (g * g + 0.000005), 0.06 * smoothstep(0.02, 0.008, g), near);
  }
  return col;
}
`;
