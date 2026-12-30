/**
 * IONFOG v3 — 48,000-Particle GPU WebGL Scrollytelling Engine + Structural Filaments
 *
 * Signature formation: Crisp Infinity Double-Ribbon Attractor (offset at 0.98)
 * Morphs across 5 architectural 3D formations driven by scroll:
 *   0: Ionized Singularity & Sculpted Double-Ribbon Attractor (∞)
 *   1: 3D Isometric Compute & GPU Tensor Lattice
 *   2: Dual-Shell Geodesic Zero-Trust Dome & Gyro Rings
 *   3: 3D Topographic Telemetry Wavefield (interactive controls)
 *   4: Luminous Horizon Eclipse Corona Ring
 *
 * 100% WebGL1 compatible · zero dependencies · rAF-throttled ResizeObserver.
 */

const PARTICLE_COUNT = 48000;
const FILAMENT_SEGMENTS = 1500;

const POINT_VERT = `
  precision highp float;

  attribute vec3 aP0;
  attribute vec3 aP1;
  attribute vec3 aP2;
  attribute vec3 aP3;
  attribute vec3 aP4;
  attribute vec3 aSeed;

  uniform float uStage;
  uniform float uTime;
  uniform vec2 uMouse;
  uniform float uAspect;
  uniform float uDpr;
  uniform float uPulse;
  uniform float uPulseActive;
  uniform float uWaveMode;
  uniform float uTurbulence;
  uniform float uMobile;

  varying float vTemp;
  varying float vAlpha;
  varying float vSpark;

  mat2 rot(float a) {
    float c = cos(a), s = sin(a);
    return mat2(c, -s, s, c);
  }

  float quintic(float t) {
    t = clamp(t, 0.0, 1.0);
    return t * t * t * (t * (t * 6.0 - 15.0) + 10.0);
  }

  vec3 getTarget(float stage, float mobile) {
    vec3 p;
    float s = clamp(stage, 0.0, 4.0);
    float offScale = mix(1.0, 0.0, mobile);

    vec3 m0 = aP0 + vec3(0.98 * offScale, 0.04, 0.0);
    vec3 m1 = aP1 + vec3(0.82 * offScale, 0.0, 0.0);
    vec3 m2 = aP2 + vec3(-0.82 * offScale, 0.0, 0.0);
    vec3 m3 = aP3 + vec3(0.55 * offScale, -0.08, 0.0);
    vec3 m4 = aP4;

    if (s < 1.0) p = mix(m0, m1, quintic(s));
    else if (s < 2.0) p = mix(m1, m2, quintic(s - 1.0));
    else if (s < 3.0) p = mix(m2, m3, quintic(s - 2.0));
    else p = mix(m3, m4, quintic(s - 3.0));
    return p;
  }

  void main() {
    vec3 pos = getTarget(uStage, uMobile);
    float phase = aSeed.x * 6.2831853;
    float t = uTime;

    float waveWeight = 1.0 - smoothstep(0.0, 0.95, abs(uStage - 3.0));
    if (waveWeight > 0.001) {
      float distR = length(pos.xz);
      float freq = mix(2.2, 4.6, clamp(uWaveMode, 0.0, 1.0));
      float h = sin(pos.x * freq + t * 1.4) * cos(pos.z * freq * 0.85 - t * 1.15);
      if (uWaveMode > 1.5) h = cos(distR * 3.8 - t * 2.2) * exp(-distR * 0.35);
      float jitter = sin(pos.x * 9.0 + t * 3.4 + phase) * 0.14 * uTurbulence;
      pos.y += waveWeight * (h * (0.18 + uTurbulence * 0.42) + jitter);
    }

    float fracStage = fract(clamp(uStage, 0.0, 3.999));
    float transAmt = sin(fracStage * 3.14159265);
    transAmt = pow(max(transAmt, 0.0), 2.2);
    vec3 curl = vec3(
      sin(pos.y * 2.3 + t * 0.9 + phase),
      cos(pos.z * 2.1 - t * 0.8 + phase * 1.3),
      sin(pos.x * 2.4 + t * 1.1 - phase)
    );
    pos += curl * (transAmt * 0.44 + 0.016);

    vec3 pivot = vec3(0.0);
    float offScale = mix(1.0, 0.0, uMobile);
    if (uStage < 0.5) pivot = vec3(0.98 * offScale, 0.04, 0.0);
    else if (uStage < 1.5) pivot = vec3(0.82 * offScale, 0.0, 0.0);
    else if (uStage < 2.5) pivot = vec3(-0.82 * offScale, 0.0, 0.0);
    else if (uStage < 3.5) pivot = vec3(0.55 * offScale, -0.08, 0.0);

    vec3 local = pos - pivot;
    float spinRate = mix(0.14, 0.08, waveWeight);
    local.xz *= rot(t * spinRate + uMouse.x * 0.28);
    local.yz *= rot(uMouse.y * 0.16);
    pos = local + pivot;

    if (uPulseActive > 0.01) {
      float pRadius = uPulse * 4.8;
      float dOrigin = length(local);
      float ring = exp(-pow((dOrigin - pRadius) / 0.42, 2.0));
      vec3 dir = normalize(local + vec3(0.0001));
      pos += dir * ring * 0.42 * (1.0 - uPulse * 0.65);
      vSpark = ring;
    } else {
      vSpark = 0.0;
    }

    vec3 viewPos = pos - vec3(0.0, 0.0, 3.85);
    float invZ = 1.0 / max(0.65, -viewPos.z);
    vec2 proj = vec2(viewPos.x * invZ * 1.48 / uAspect, viewPos.y * invZ * 1.48);
    vec2 toCursor = proj - uMouse;
    float dCursor = length(toCursor);
    float repulse = exp(-dCursor * dCursor * 10.5);
    pos.xy -= normalize(toCursor + vec2(0.0001)) * repulse * 0.22;
    pos.z += repulse * 0.18;

    vec3 cam = pos - vec3(0.0, 0.0, 3.85);
    float fov = 1.52;
    float z = max(0.4, -cam.z);
    gl_Position = vec4((cam.x * fov) / (z * uAspect), (cam.y * fov) / z, cam.z * 0.1, 1.0);

    float baseSize = mix(1.5, 4.3, aSeed.y * aSeed.y);
    float boost = 1.0 + vSpark * 0.85 + repulse * 0.55;
    gl_PointSize = clamp((baseSize * boost * uDpr * 3.1) / z, 1.1, 11.5);

    vTemp = clamp(aSeed.z + vSpark * 0.38, 0.0, 1.0);
    vAlpha = clamp((0.24 + aSeed.y * 0.32 + vSpark * 0.55) * (1.35 / max(1.0, z * 0.45)), 0.14, 0.92);
  }
`;

const POINT_FRAG = `
  precision highp float;
  varying float vTemp;
  varying float vAlpha;
  varying float vSpark;

  void main() {
    vec2 c = gl_PointCoord - vec2(0.5);
    float r2 = dot(c, c);
    if (r2 > 0.25) discard;

    float core = exp(-r2 * 28.0);
    float halo = exp(-r2 * 8.2);
    float energy = core * 0.92 + halo * 0.55;

    vec3 ice = vec3(0.32, 0.72, 1.0);
    vec3 white = vec3(0.98, 0.99, 1.0);
    vec3 champagne = vec3(1.0, 0.74, 0.42);

    vec3 col = vTemp < 0.48
      ? mix(ice, white, vTemp / 0.48)
      : mix(white, champagne, (vTemp - 0.48) / 0.52);
    col = mix(col, white, core * 0.34 + vSpark * 0.32);

    gl_FragColor = vec4(col * energy * 1.24, energy * vAlpha);
  }
`;

const LINE_VERT = `
  precision highp float;

  attribute vec3 aP0;
  attribute vec3 aP1;
  attribute vec3 aP2;
  attribute vec3 aP3;
  attribute vec3 aP4;
  attribute vec3 aSeed;

  uniform float uStage;
  uniform float uTime;
  uniform vec2 uMouse;
  uniform float uAspect;
  uniform float uMobile;

  varying float vLineAlpha;
  varying float vTemp;

  mat2 rot(float a) {
    float c = cos(a), s = sin(a);
    return mat2(c, -s, s, c);
  }

  float quintic(float t) {
    t = clamp(t, 0.0, 1.0);
    return t * t * t * (t * (t * 6.0 - 15.0) + 10.0);
  }

  void main() {
    float offScale = mix(1.0, 0.0, uMobile);
    float s = clamp(uStage, 0.0, 4.0);
    vec3 m0 = aP0 + vec3(0.98 * offScale, 0.04, 0.0);
    vec3 m1 = aP1 + vec3(0.82 * offScale, 0.0, 0.0);
    vec3 m2 = aP2 + vec3(-0.82 * offScale, 0.0, 0.0);
    vec3 m3 = aP3 + vec3(0.55 * offScale, -0.08, 0.0);
    vec3 m4 = aP4;

    vec3 pos;
    if (s < 1.0) pos = mix(m0, m1, quintic(s));
    else if (s < 2.0) pos = mix(m1, m2, quintic(s - 1.0));
    else if (s < 3.0) pos = mix(m2, m3, quintic(s - 2.0));
    else pos = mix(m3, m4, quintic(s - 3.0));

    vec3 pivot = vec3(0.0);
    if (uStage < 0.5) pivot = vec3(0.98 * offScale, 0.04, 0.0);
    else if (uStage < 1.5) pivot = vec3(0.82 * offScale, 0.0, 0.0);
    else if (uStage < 2.5) pivot = vec3(-0.82 * offScale, 0.0, 0.0);
    else if (uStage < 3.5) pivot = vec3(0.55 * offScale, -0.08, 0.0);

    vec3 local = pos - pivot;
    local.xz *= rot(uTime * 0.14 + uMouse.x * 0.28);
    local.yz *= rot(uMouse.y * 0.16);
    pos = local + pivot;

    vec3 cam = pos - vec3(0.0, 0.0, 3.85);
    float fov = 1.52;
    float z = max(0.4, -cam.z);
    gl_Position = vec4((cam.x * fov) / (z * uAspect), (cam.y * fov) / z, cam.z * 0.1, 1.0);

    float fadeTrans = 1.0 - sin(fract(clamp(uStage, 0.0, 3.999)) * 3.14159265) * 0.65;
    vLineAlpha = (0.14 + aSeed.y * 0.14) * fadeTrans;
    vTemp = aSeed.z;
  }
`;

const LINE_FRAG = `
  precision highp float;
  varying float vLineAlpha;
  varying float vTemp;
  void main() {
    vec3 col = mix(vec3(0.48, 0.78, 0.99), vec3(0.95, 0.82, 0.61), vTemp);
    gl_FragColor = vec4(col, vLineAlpha);
  }
`;

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function buildParticleBuffers(count) {
  const rand = mulberry32(20261229);
  const p0 = new Float32Array(count * 3);
  const p1 = new Float32Array(count * 3);
  const p2 = new Float32Array(count * 3);
  const p3 = new Float32Array(count * 3);
  const p4 = new Float32Array(count * 3);
  const seed = new Float32Array(count * 3);
  const golden = Math.PI * (3 - Math.sqrt(5));

  for (let i = 0; i < count; i++) {
    const i3 = i * 3;
    const u = rand();
    const v = rand();
    const w = rand();
    seed[i3] = u;
    seed[i3 + 1] = Math.pow(v, 1.35);
    seed[i3 + 2] = w;

    // --- State 0: Sculpted Double-Ribbon Attractor (∞) ---
    if (i < count * 0.66) {
      const t = (i / (count * 0.66)) * Math.PI * 2 * 10;
      const ribbon = (u - 0.5) * 0.24;
      const R = 1.12 + Math.cos(t * 0.5) * 0.28;
      const r = 0.16 + (v - 0.5) * 0.08;
      p0[i3] = (R + r * Math.cos(t * 0.5)) * Math.cos(t * 0.25) + ribbon * 0.22;
      p0[i3 + 1] = Math.sin(t * 0.5) * 0.64 + ribbon * Math.sin(t * 0.18) * 0.28;
      p0[i3 + 2] = (R + r * Math.cos(t * 0.5)) * Math.sin(t * 0.25);
    } else if (i < count * 0.88) {
      const a = rand() * Math.PI * 2;
      const rr = 1.48 + (rand() - 0.5) * 0.16;
      p0[i3] = Math.cos(a) * rr;
      p0[i3 + 1] = (rand() - 0.5) * 0.045 + Math.sin(a * 2) * 0.06;
      p0[i3 + 2] = Math.sin(a) * rr;
    } else {
      const rr = Math.pow(rand(), 2.2) * 0.56;
      const theta = rand() * Math.PI * 2;
      const phi = Math.acos(2 * rand() - 1);
      p0[i3] = rr * Math.sin(phi) * Math.cos(theta);
      p0[i3 + 1] = rr * Math.sin(phi) * Math.sin(theta);
      p0[i3 + 2] = rr * Math.cos(phi);
    }

    // --- State 1: 3D Isometric Compute & GPU Tensor Lattice ---
    if (i < count * 0.74) {
      const layer = i % 4;
      p1[i3] = ((Math.floor(rand() * 14) / 13) - 0.5) * 2.25 + (rand() - 0.5) * 0.06;
      p1[i3 + 1] = (layer - 1.5) * 0.52 + (rand() - 0.5) * 0.04;
      p1[i3 + 2] = ((Math.floor(rand() * 14) / 13) - 0.5) * 1.9 + (rand() - 0.5) * 0.06;
    } else {
      p1[i3] = ((Math.floor(rand() * 5) / 4) - 0.5) * 2.05 + (rand() - 0.5) * 0.045;
      p1[i3 + 1] = (rand() - 0.5) * 1.78;
      p1[i3 + 2] = ((Math.floor(rand() * 4) / 3) - 0.5) * 1.65 + (rand() - 0.5) * 0.045;
    }

    // --- State 2: Dual-Shell Geodesic Zero-Trust Dome & Gyro Rings ---
    if (i < count * 0.62) {
      const k = i % Math.floor(count * 0.62);
      const total = count * 0.62;
      const yy = 1 - (k / (total - 1)) * 2;
      const rad = Math.sqrt(Math.max(0, 1 - yy * yy));
      const theta = golden * k;
      const shellR = i % 5 === 0 ? 0.74 : 1.18;
      p2[i3] = Math.cos(theta) * rad * shellR + (rand() - 0.5) * 0.025;
      p2[i3 + 1] = yy * shellR + (rand() - 0.5) * 0.025;
      p2[i3 + 2] = Math.sin(theta) * rad * shellR + (rand() - 0.5) * 0.025;
    } else {
      const ringIdx = i % 3;
      const ang = rand() * Math.PI * 2;
      const rRing = 1.48 + (rand() - 0.5) * 0.08 + ringIdx * 0.09;
      let rx = Math.cos(ang) * rRing;
      let ry = (rand() - 0.5) * 0.04;
      let rz = Math.sin(ang) * rRing;
      if (ringIdx === 1) {
        const tmp = ry * Math.cos(0.95) - rz * Math.sin(0.95);
        rz = ry * Math.sin(0.95) + rz * Math.cos(0.95);
        ry = tmp;
      } else if (ringIdx === 2) {
        const tmp = rx * Math.cos(-0.85) - ry * Math.sin(-0.85);
        ry = rx * Math.sin(-0.85) + ry * Math.cos(-0.85);
        rx = tmp;
      }
      p2[i3] = rx; p2[i3 + 1] = ry; p2[i3 + 2] = rz;
    }

    // --- State 3: 3D Topographic Telemetry Wavefield ---
    const wx = (rand() - 0.5) * 3.6;
    const wz = (rand() - 0.5) * 2.85;
    p3[i3] = wx;
    p3[i3 + 1] = Math.sin(wx * 2.1) * Math.cos(wz * 2.0) * 0.24 - 0.16 + (rand() - 0.5) * 0.03;
    p3[i3 + 2] = wz;

    // --- State 4: Luminous Horizon Eclipse Corona Ring ---
    if (i < count * 0.72) {
      const a = rand() * Math.PI * 2;
      const corona = 1.24 + Math.pow(rand(), 2.2) * 0.65;
      p4[i3] = Math.cos(a) * corona;
      p4[i3 + 1] = Math.sin(a) * corona * 0.96;
      p4[i3 + 2] = (rand() - 0.5) * 0.16;
    } else {
      const a = rand() * Math.PI * 2;
      const inner = 1.21 + (rand() - 0.5) * 0.04;
      p4[i3] = Math.cos(a) * inner;
      p4[i3 + 1] = Math.sin(a) * inner * 0.96;
      p4[i3 + 2] = (rand() - 0.5) * 0.05;
    }
  }

  return { p0, p1, p2, p3, p4, seed };
}

function buildFilamentBuffers(particles, segCount) {
  const rand = mulberry32(998877);
  const vCount = segCount * 2;
  const f0 = new Float32Array(vCount * 3);
  const f1 = new Float32Array(vCount * 3);
  const f2 = new Float32Array(vCount * 3);
  const f3 = new Float32Array(vCount * 3);
  const f4 = new Float32Array(vCount * 3);
  const fs = new Float32Array(vCount * 3);
  const sampleIdx = Math.floor(PARTICLE_COUNT * 0.6);

  for (let s = 0; s < segCount; s++) {
    const a = Math.floor(rand() * sampleIdx);
    const b = (a + 1 + Math.floor(rand() * 24)) % sampleIdx;
    const wA = s * 6;
    const wB = s * 6 + 3;
    const pairs = [[particles.p0, f0], [particles.p1, f1], [particles.p2, f2], [particles.p3, f3], [particles.p4, f4], [particles.seed, fs]];
    for (const [src, dst] of pairs) {
      dst[wA] = src[a * 3]; dst[wA + 1] = src[a * 3 + 1]; dst[wA + 2] = src[a * 3 + 2];
      dst[wB] = src[b * 3]; dst[wB + 1] = src[b * 3 + 1]; dst[wB + 2] = src[b * 3 + 2];
    }
  }
  return { f0, f1, f2, f3, f4, fs };
}

export function initIonEngine(canvasEl) {
  if (!canvasEl) return { setScrollStage() {}, setPreviewStage() {}, triggerPulse() {}, setWaveParams() {}, destroy() {} };
  const gl = canvasEl.getContext('webgl', { antialias: true, alpha: true, powerPreference: 'high-performance' });
  if (!gl) return { setScrollStage() {}, setPreviewStage() {}, triggerPulse() {}, setWaveParams() {}, destroy() {} };

  function makeProgram(vsSrc, fsSrc) {
    const compile = (type, src) => {
      const sh = gl.createShader(type);
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) return null;
      return sh;
    };
    const vs = compile(gl.VERTEX_SHADER, vsSrc);
    const fs = compile(gl.FRAGMENT_SHADER, fsSrc);
    if (!vs || !fs) return null;
    const prog = gl.createProgram();
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    return gl.getProgramParameter(prog, gl.LINK_STATUS) ? prog : null;
  }

  const pointProg = makeProgram(POINT_VERT, POINT_FRAG);
  const lineProg = makeProgram(LINE_VERT, LINE_FRAG);
  if (!pointProg || !lineProg) return { setScrollStage() {}, setPreviewStage() {}, triggerPulse() {}, setWaveParams() {}, destroy() {} };

  const particles = buildParticleBuffers(PARTICLE_COUNT);
  const filaments = buildFilamentBuffers(particles, FILAMENT_SEGMENTS);
  const makeBuf = (data) => {
    const b = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, b);
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    return b;
  };
  const pBufs = { aP0: makeBuf(particles.p0), aP1: makeBuf(particles.p1), aP2: makeBuf(particles.p2), aP3: makeBuf(particles.p3), aP4: makeBuf(particles.p4), aSeed: makeBuf(particles.seed) };
  const lBufs = { aP0: makeBuf(filaments.f0), aP1: makeBuf(filaments.f1), aP2: makeBuf(filaments.f2), aP3: makeBuf(filaments.f3), aP4: makeBuf(filaments.f4), aSeed: makeBuf(filaments.fs) };

  const bindAttribs = (prog, bufs) => {
    for (const [name, buf] of Object.entries(bufs)) {
      const loc = gl.getAttribLocation(prog, name);
      if (loc === -1) continue;
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, 3, gl.FLOAT, false, 0, 0);
    }
  };

  let targetScrollStage = 0, previewStage = null, currentStage = 0;
  let mouseX = 0, mouseY = 0, targetMouseX = 0, targetMouseY = 0;
  let pulseProgress = 0, pulseActive = 0;
  let waveMode = 0, targetTurbulence = 0.22, currentTurbulence = 0.22;
  let rafId = 0, resizeRaf = 0;
  const start = performance.now();

  gl.enable(gl.BLEND);
  gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
  gl.disable(gl.DEPTH_TEST);

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
    const w = Math.max(200, Math.round(window.innerWidth * dpr));
    const h = Math.max(200, Math.round(window.innerHeight * dpr));
    if (canvasEl.width !== w || canvasEl.height !== h) {
      canvasEl.width = w;
      canvasEl.height = h;
      gl.viewport(0, 0, w, h);
    }
  }

  function frame(now) {
    if (!document.hidden) {
      const t = (now - start) * 0.001;
      const desired = previewStage !== null ? previewStage : targetScrollStage;
      currentStage += (desired - currentStage) * 0.065;
      mouseX += (targetMouseX - mouseX) * 0.06;
      mouseY += (targetMouseY - mouseY) * 0.06;
      currentTurbulence += (targetTurbulence - currentTurbulence) * 0.06;

      if (pulseActive > 0.01) {
        pulseProgress += 0.016;
        if (pulseProgress >= 1.0) { pulseProgress = 0; pulseActive = 0; }
      }

      const aspect = Math.max(0.4, canvasEl.width / Math.max(1, canvasEl.height));
      const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
      const isMobile = window.innerWidth <= 820 ? 1.0 : 0.0;

      gl.clearColor(0.012, 0.016, 0.031, 1.0);
      gl.clear(gl.COLOR_BUFFER_BIT);

      gl.useProgram(lineProg);
      bindAttribs(lineProg, lBufs);
      gl.uniform1f(gl.getUniformLocation(lineProg, 'uStage'), currentStage);
      gl.uniform1f(gl.getUniformLocation(lineProg, 'uTime'), t);
      gl.uniform2f(gl.getUniformLocation(lineProg, 'uMouse'), mouseX, mouseY);
      gl.uniform1f(gl.getUniformLocation(lineProg, 'uAspect'), aspect);
      gl.uniform1f(gl.getUniformLocation(lineProg, 'uMobile'), isMobile);
      gl.drawArrays(gl.LINES, 0, FILAMENT_SEGMENTS * 2);

      gl.useProgram(pointProg);
      bindAttribs(pointProg, pBufs);
      gl.uniform1f(gl.getUniformLocation(pointProg, 'uStage'), currentStage);
      gl.uniform1f(gl.getUniformLocation(pointProg, 'uTime'), t);
      gl.uniform2f(gl.getUniformLocation(pointProg, 'uMouse'), mouseX, mouseY);
      gl.uniform1f(gl.getUniformLocation(pointProg, 'uAspect'), aspect);
      gl.uniform1f(gl.getUniformLocation(pointProg, 'uDpr'), dpr);
      gl.uniform1f(gl.getUniformLocation(pointProg, 'uPulse'), pulseProgress);
      gl.uniform1f(gl.getUniformLocation(pointProg, 'uPulseActive'), pulseActive);
      gl.uniform1f(gl.getUniformLocation(pointProg, 'uWaveMode'), waveMode);
      gl.uniform1f(gl.getUniformLocation(pointProg, 'uTurbulence'), currentTurbulence);
      gl.uniform1f(gl.getUniformLocation(pointProg, 'uMobile'), isMobile);
      gl.drawArrays(gl.POINTS, 0, PARTICLE_COUNT);
    }
    rafId = requestAnimationFrame(frame);
  }

  const onPointerMove = (e) => {
    targetMouseX = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
    targetMouseY = -((e.clientY / Math.max(1, window.innerHeight)) * 2 - 1);
  };
  const scheduleResize = () => {
    cancelAnimationFrame(resizeRaf);
    resizeRaf = requestAnimationFrame(resize);
  };

  window.addEventListener('pointermove', onPointerMove, { passive: true });
  window.addEventListener('resize', scheduleResize);
  const ro = new ResizeObserver(scheduleResize);
  ro.observe(document.documentElement);

  resize();
  rafId = requestAnimationFrame(frame);

  return {
    setScrollStage(stage) { targetScrollStage = Math.max(0, Math.min(4, stage)); },
    setPreviewStage(stageOrNull) { previewStage = stageOrNull === null ? null : Math.max(0, Math.min(4, stageOrNull)); },
    triggerPulse() { pulseProgress = 0; pulseActive = 1.0; },
    setWaveParams({ mode, turbulence }) {
      if (typeof mode === 'number') waveMode = mode;
      if (typeof turbulence === 'number') targetTurbulence = Math.max(0, Math.min(1, turbulence));
    },
    destroy() {
      cancelAnimationFrame(rafId);
      cancelAnimationFrame(resizeRaf);
      ro.disconnect();
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('resize', scheduleResize);
    },
  };
}
