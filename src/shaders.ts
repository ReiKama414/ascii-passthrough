export const screenVert = /* glsl */ `
varying vec2 vUv;
void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }
`;

// Real-time ASCII shader: source texture is sampled per cell (mip-filtered), luminance picks a glyph from the atlas.
export const screenFrag = /* glsl */ `
precision highp float;
varying vec2 vUv;
uniform sampler2D uSource;
uniform sampler2D uAtlas;
uniform float uCols;
uniform float uGlyphs;
uniform float uSrcSize;
uniform float uDensity;
uniform float uBrightness;
uniform float uContrast;
uniform float uGlow;
uniform float uInvert;
uniform float uMode;
uniform float uTime;
uniform float uTile;
uniform vec3 uBg;

vec3 heat(float t){
  // blue-green-yellow-orange-red ramp as seen on the card
  vec3 a = vec3(0.10,0.85,0.30), b = vec3(0.95,0.90,0.15), c = vec3(1.0,0.45,0.08), d = vec3(1.0,0.12,0.05);
  return t<0.4 ? mix(a,b,t/0.4) : (t<0.75 ? mix(b,c,(t-0.4)/0.35) : mix(c,d,(t-0.75)/0.25));
}
vec3 sat(vec3 c, float s){ float l = dot(c, vec3(.299,.587,.114)); return mix(vec3(l), c, s); }

void main(){
  vec2 g = vUv * uCols;
  vec2 cell = floor(g);
  vec2 loc = fract(g);
  vec2 suv = (cell + 0.5) / uCols;
  float lod = max(0.0, log2(uSrcSize / uCols) - 0.5);
  vec4 s = textureLod(uSource, suv, lod);
  vec3 col = pow(max(s.rgb, 0.0), vec3(1.0/2.2));
  float lum = dot(col, vec3(.299,.587,.114));
  float l = clamp((lum - 0.5) * uContrast + 0.5 + uBrightness, 0.0, 1.0);
  l = pow(l, mix(1.6, 0.55, uDensity));
  float idx = floor(l * (uGlyphs - 0.001));
  float vis = smoothstep(0.0, 0.08, l);
  // glyph lookup (margin keeps neighbours out)
  vec2 gl = vec2((idx + loc.x) / uGlyphs, loc.y);
  float cov = textureLod(uAtlas, gl, 0.0).r;
  float halo = textureLod(uAtlas, gl, 2.2).r;
  float inten = cov * mix(0.22, 1.0, vis) + halo * uGlow * 1.3 * vis;

  vec3 tint;
  if (uMode < 0.5) tint = sat(col, 1.8) * 1.5 + 0.15 * vis;
  else if (uMode < 1.5) tint = vec3(0.25,1.0,0.45);
  else if (uMode < 2.5) tint = heat(l);
  else if (uMode < 3.5) tint = mix(vec3(0.15,0.42,1.0), vec3(1.0,0.2,0.95), smoothstep(0.35,0.0,suv.y)) * (0.7 + 0.8*l);
  else tint = vec3(0.92,0.95,1.0);
  tint = mix(tint, vec3(1.0,0.95,0.8), smoothstep(0.82, 1.0, l) * 0.6);

  vec3 out_;
  if (uInvert > 0.5) {
    // light plate, dark glyphs (tile mode in the film)
    float a = clamp(cov * mix(0.0,1.0,vis), 0.0, 1.0);
    out_ = mix(uBg, tint * 0.12, a);
  } else {
    out_ = vec3(0.012,0.018,0.04) + tint * inten;
  }
  if (uMode > 1.5 && uMode < 2.5 && uTile < 0.5) {
    // heat card: warm grey plate, dense white dots, smooth red->yellow->green blob
    float blob = smoothstep(0.06, 0.2, l);
    vec3 plate = vec3(0.50, 0.47, 0.41);
    vec3 hc = heat(clamp(smoothstep(0.1, 0.9, suv.y) * 0.8 + l * 0.2, 0.0, 1.0));
    vec3 base = mix(plate, hc, blob);
    float d = length(loc - 0.5);
    float dotm = smoothstep(0.30, 0.20, d);
    vec3 hv = mix(base * 0.78, vec3(0.97, 0.95, 0.9), dotm * mix(0.8, 0.55, blob));
    hv += hc * halo * uGlow * 0.15 * blob;
    gl_FragColor = vec4(hv, 1.0);
    return;
  }
  if (uTile > 0.5) {
    vec4 at = textureLod(uAtlas, gl, 0.0);
    out_ = mix(uBg * 0.4, at.rgb, 1.0) * (0.55 + 0.6 * l);
    out_ = mix(out_, out_ * tint, 0.0);
  }
  gl_FragColor = vec4(out_, 1.0);
}
`;

// Tile mode: user-supplied image is the glyph tile, modulated by source luminance (sprite sheet column picks the tile)
export const tileFrag = screenFrag;
