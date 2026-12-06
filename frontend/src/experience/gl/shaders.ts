const breathe = /* glsl */ `
  uniform float uBreath;
  vec3 breathe(vec3 p) {
    float reach = smoothstep(0.05, 1.35, distance(p, vec3(0.0, 0.52, 0.0)));
    p.x *= 1.0 + uBreath * 0.095 * reach;
    p.z *= 1.0 + uBreath * 0.13 * reach;
    p.y -= uBreath * 0.11 * smoothstep(0.35, -1.0, p.y);
    return p;
  }
`

export const particleVertex = /* glsl */ `
  attribute vec3 aOrb;
  attribute vec3 aAir;
  attribute vec3 aSacs;
  attribute vec4 aInfo;

  uniform float uTime, uScene, uGrow, uSoot, uVoice, uDust, uSmog, uPulse;
  uniform float uPixel, uFocus, uAspect, uPointerPower, uCalm;
  uniform vec2 uPointer;
  uniform vec3 uDeep, uTissue, uSpark;

  varying vec3 vColor;
  varying float vAlpha;

  ${breathe}

  vec3 shapeAt(int i) {
    float seed = aInfo.z;
    if (i == 1) {
      vec3 n = normalize(aOrb);
      float w = sin(n.x * 5.0 + uTime * 1.9) * sin(n.y * 6.0 - uTime * 1.5) * sin(n.z * 4.0 + uTime * 1.2);
      return aOrb * (1.0 + w * (0.09 + uVoice * 0.42) + uBreath * 0.05);
    }
    if (i == 2) {
      vec3 p = aAir;
      p.x = mod(p.x + uTime * (0.05 + seed * 0.12) * uCalm + 4.0, 8.0) - 4.0;
      p.y += sin(uTime * 0.45 * uCalm + seed * 40.0) * 0.12;
      return p;
    }
    if (i == 3) return aSacs * (1.0 + uBreath * 0.085);
    return breathe(position);
  }

  float shapeWeight(float target) { return max(0.0, 1.0 - abs(uScene - target)); }

  void main() {
    float gen = aInfo.x, kind = aInfo.y, seed = aInfo.z;
    int from = int(floor(uScene));
    float f = fract(uScene);
    float t = clamp((f - seed * 0.42) / 0.58, 0.0, 1.0);
    t = t * t * (3.0 - 2.0 * t);
    vec3 p = shapeAt(from);
    if (f > 0.0001) p = mix(p, shapeAt(from + 1), t);
    float swirl = sin(t * 3.14159) * uCalm;
    p += vec3(sin(p.y * 3.1 + uTime + seed * 6.0), cos(p.z * 2.7 - uTime * 0.8 + seed * 4.0), sin(p.x * 2.9 + uTime * 0.6)) * swirl * 0.42;

    float wLung = min(1.0, shapeWeight(0.0) + shapeWeight(4.0));
    float wOrb = shapeWeight(1.0), wAir = shapeWeight(2.0), wSacs = shapeWeight(3.0);

    // Lungs: venous blue at the windpipe, living pink at the far branches.
    vec3 lung = mix(uDeep, uTissue, smoothstep(0.12, 0.92, gen));
    float lungAlpha = 0.8 * mix(0.55, 1.0, smoothstep(0.02, 0.3, gen));
    if (kind > 0.5 && kind < 1.5) { lung = mix(uTissue, uSpark, 0.25); lungAlpha = 0.55; }
    if (kind > 1.5 && kind < 2.5) { lung = mix(uDeep, uTissue, seed * 0.35); lungAlpha = 0.3; }
    if (kind > 2.5) { lung = mix(uSpark, uDeep, 0.25); lungAlpha = 0.75; }
    float wave = exp(-pow((gen - uPulse) * 9.0, 2.0));
    lung = mix(lung, uSpark, wave * 0.85);
    lungAlpha += wave * 0.4;
    // Smoking exposure settles as dark, amber-rimmed patches, heaviest in the upper lobes.
    vec3 cell = floor((position + 0.05 * sin(position.yzx * 19.0)) * 5.2);
    float patchy = fract(sin(dot(cell, vec3(12.9898, 78.233, 37.719))) * 43758.5453);
    float upper = 0.5 + 0.5 * smoothstep(-0.6, 0.8, position.y);
    float stain = (kind > 0.5 || seed < 0.35) && patchy < uSoot * upper * wLung ? 1.0 : 0.0;
    if (stain > 0.5) {
      bool ember = fract(seed * 7.31) < 0.46;
      lung = ember ? mix(vec3(1.0, 0.6, 0.08), vec3(0.85, 0.3, 0.06), fract(seed * 3.7)) : vec3(0.2, 0.12, 0.14);
      lungAlpha = ember ? 0.9 : 0.12;
    }

    vec3 n = normalize(aOrb);
    vec3 orb = mix(uDeep, uSpark, smoothstep(-0.8, 0.9, n.y + sin(uTime * 0.7 + n.x * 3.0) * 0.3));
    orb = mix(orb, uTissue, uVoice * step(0.6, seed));
    vec3 air = mix(vec3(0.74, 0.92, 1.0), vec3(1.0, 0.64, 0.36), uSmog * (0.35 + seed * 0.65));
    float airAlpha = seed < uDust ? 0.62 : 0.0;
    float flow = 0.5 + 0.5 * sin(atan(aSacs.y, aSacs.x) * 2.0 + aSacs.z * 3.0 - uTime * 1.3 * uCalm);
    vec3 sacs = mix(vec3(0.36, 0.45, 1.0), vec3(1.0, 0.29, 0.34), smoothstep(0.25, 0.75, flow));
    sacs = mix(sacs, uSpark, step(0.94, seed));

    vColor = lung * wLung + orb * wOrb + air * wAir + sacs * wSacs;
    float alpha = lungAlpha * wLung + 0.62 * wOrb + airAlpha * wAir + 0.6 * wSacs;

    // Growth from the windpipe outward on first load.
    alpha *= mix(1.0, smoothstep(gen - 0.04, gen + 0.04, uGrow * 1.08), wLung);

    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    vec4 clip = projectionMatrix * mv;
    vec2 d = clip.xy / clip.w - uPointer;
    d.x *= uAspect;
    float push = smoothstep(0.34, 0.0, length(d)) * uPointerPower;
    clip.xy += normalize(d + 0.0001) * vec2(1.0 / uAspect, 1.0) * push * 0.065 * (0.4 + seed) * clip.w;
    vColor = mix(vColor, uSpark, push * 0.7);
    gl_Position = clip;

    float blur = abs(-mv.z - uFocus);
    float size = aInfo.w * (kind > 0.5 && kind < 1.5 ? mix(1.0, 1.9, wLung) : 1.0);
    size *= 1.0 + blur * 0.75 + wave * 0.6 * wLung + push;
    size *= mix(1.0, 1.0 + step(0.965, seed) * 3.2, wAir) * (1.0 + stain * 0.45);
    gl_PointSize = clamp(size * uPixel / -mv.z, 1.0, 56.0);
    vAlpha = alpha / (1.0 + blur * blur * 1.5);
  }
`

export const particleFragment = /* glsl */ `
  uniform float uFade, uInk;
  varying vec3 vColor;
  varying float vAlpha;
  void main() {
    float r = length(gl_PointCoord - 0.5);
    if (r > 0.5 || vAlpha < 0.004) discard;
    float a = smoothstep(0.5, 0.08, r);
    // On the light theme the same particles read as pigment, so they are darkened and firmed up.
    vec3 ink = vColor * mix(1.0, 0.7, uInk);
    gl_FragColor = vec4(ink, min(1.0, a * vAlpha * uFade * mix(1.0, 1.55, uInk)));
  }
`

export const lineVertex = /* glsl */ `
  attribute float aGen;
  uniform float uGrow, uPulse;
  varying float vGen;
  varying float vShow;
  ${breathe}
  void main() {
    vGen = aGen;
    vShow = smoothstep(aGen - 0.02, aGen + 0.02, uGrow * 1.08);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(breathe(position), 1.0);
  }
`

export const lineFragment = /* glsl */ `
  uniform float uPulse, uLine;
  uniform vec3 uDeep, uTissue, uSpark;
  varying float vGen;
  varying float vShow;
  void main() {
    float wave = exp(-pow((vGen - uPulse) * 9.0, 2.0));
    vec3 c = mix(mix(uDeep, uTissue, vGen), uSpark, wave);
    gl_FragColor = vec4(c, (0.34 + wave * 0.5) * uLine * vShow);
  }
`

export const skyVertex = /* glsl */ `
  varying vec2 vUv;
  void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
`

export const skyFragment = /* glsl */ `
  uniform vec3 uTop, uBottom, uGlow;
  uniform vec2 uGlowAt;
  uniform float uAspect, uBreath, uTime;
  varying vec2 vUv;
  float hash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
  void main() {
    vec3 c = mix(uBottom, uTop, smoothstep(0.0, 1.0, vUv.y));
    vec2 d = vUv - uGlowAt;
    d.x *= uAspect;
    c = mix(c, uGlow, exp(-dot(d, d) * (4.4 - uBreath * 1.4)) * 0.78);
    c += (hash(vUv * 900.0 + fract(uTime * 0.07)) - 0.5) * 0.026;
    gl_FragColor = vec4(c, 1.0);
  }
`
