/**
 * IONFOG v4 — Continuous 115-Meter 3D Z-Corridor WebGL Flythrough Engine
 *
 * Real moving orthonormal 3D perspective camera flying along Z (+2.0 -> -86.0),
 * perspective horizon runway grid, 5,500 volumetric corridor bokeh dust particles,
 * 5 deep architectural portal monuments (8-16m Z-depth each), and Beer-Lambert
 * front-to-back shading.
 */

const MONUMENT_PARTICLES = 10000;
const CORRIDOR_DUST = 5500;
const TOTAL_PARTICLES = MONUMENT_PARTICLES * 5 + CORRIDOR_DUST;
const STATION_Z = [-8.0, -30.0, -52.0, -74.0, -96.0];

const POINT_VERT = `
  precision highp float;

  attribute vec3 aPos;
  attribute vec3 aSeed;
  attribute float aGroup;

  uniform vec3 uCamPos;
  uniform vec3 uCamRight;
  uniform vec3 uCamUp;
  uniform vec3 uCamFwd;
  uniform float uAspect;
  uniform float uDpr;
  uniform float uTime;
  uniform float uPulseZ;
  uniform float uPulseActive;
  uniform float uWaveMode;
  uniform float uTurbulence;

  varying float vAlpha;
  varying float vWarm;
  varying float vPulse;
  varying float vBokeh;

  void main() {
    vec3 p = aPos;
    float phase = aSeed.x * 6.2831853;
    p.y += sin(uTime * 0.65 + phase + p.z * 0.25) * 0.035;
    p.x += cos(uTime * 0.52 + phase * 1.1) * 0.02;

    if (abs(aGroup - 3.0) < 0.1) {
      float dx = p.x;
      float dz = p.z + 74.0;
      float distR = length(vec2(dx, dz));
      float freq = mix(0.65, 1.35, clamp(uWaveMode, 0.0, 1.0));
      float h = sin(dx * freq + uTime * 1.4) * cos(dz * freq * 0.72 - uTime * 1.1);
      if (uWaveMode > 1.5) h = cos(distR * 1.1 - uTime * 2.2) * exp(-distR * 0.12);
      float turb = sin(dx * 3.1 + uTime * 3.0 + phase) * 0.16 * uTurbulence;
      p.y += h * (0.28 + uTurbulence * 0.68) + turb;
    }

    vec3 rel = p - uCamPos;
    float vz = dot(rel, uCamFwd);
    if (vz < 0.35 || vz > 78.0) {
      gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
      gl_PointSize = 0.0;
      vAlpha = 0.0; vWarm = 0.0; vPulse = 0.0; vBokeh = 0.0;
      return;
    }

    float vx = dot(rel, uCamRight);
    float vy = dot(rel, uCamUp);
    float fov = 1.82;
    gl_Position = vec4((vx * fov) / (vz * uAspect), (vy * fov) / vz, (vz / 80.0) * 2.0 - 1.0, 1.0);

    float pHit = 0.0;
    if (uPulseActive > 0.01) {
      float dzPulse = abs(p.z - uPulseZ);
      pHit = exp(-dzPulse * dzPulse * 0.24);
    }

    float focusDist = 9.5;
    float coc = clamp(abs(vz - focusDist) / 14.0, 0.0, 1.0);
    float nearBlur = smoothstep(5.5, 1.0, vz);
    float baseSize = mix(1.5, 3.8, aSeed.y * aSeed.y);
    float sizePx = (baseSize * uDpr * 18.0) / max(vz, 1.2);
    sizePx *= (1.0 + nearBlur * 2.8 + pHit * 0.9);
    gl_PointSize = clamp(sizePx, 1.15, 22.0);

    float fog = exp(-max(0.0, vz - 6.0) * 0.058);
    float nearFade = smoothstep(0.45, 2.6, vz);
    float dustScale = aGroup > 4.5 ? 0.52 : 1.0;
    float energyNorm = 1.0 / (1.0 + nearBlur * 3.8 + coc * 0.9);
    vAlpha = clamp((0.26 + aSeed.y * 0.36 + pHit * 0.5) * fog * nearFade * dustScale * energyNorm, 0.0, 0.88);

    float depthWarm = exp(-max(0.0, vz - 3.5) * 0.14);
    vWarm = clamp(depthWarm * 0.72 + aSeed.z * 0.28 + pHit * 0.45, 0.0, 1.0);
    vPulse = pHit;
    vBokeh = nearBlur;
  }
`;

const POINT_FRAG = `
  precision highp float;
  varying float vAlpha;
  varying float vWarm;
  varying float vPulse;
  varying float vBokeh;

  void main() {
    if (vAlpha < 0.008) discard;
    vec2 c = gl_PointCoord - vec2(0.5);
    float r = length(c);
    if (r > 0.5) discard;

    float disc = smoothstep(0.5, 0.16, r);
    float crisp = exp(-r * r * 24.0) * 0.9 + exp(-r * r * 7.5) * 0.45;
    float shape = mix(crisp, disc * 0.65, vBokeh);

    vec3 farBlue = vec3(0.28, 0.52, 0.84);
    vec3 midIce = vec3(0.68, 0.83, 0.98);
    vec3 nearWarm = vec3(0.96, 0.84, 0.66);

    vec3 col = vWarm < 0.5
      ? mix(farBlue, midIce, vWarm * 2.0)
      : mix(midIce, nearWarm, (vWarm - 0.5) * 2.0);
    col = mix(col, vec3(1.0, 0.98, 0.94), vPulse * 0.55);

    gl_FragColor = vec4(col * (0.95 + vPulse * 0.6), shape * vAlpha);
  }
`;

const LINE_VERT = `
  precision highp float;
  attribute vec3 aPos;
  attribute float aKind;
  uniform vec3 uCamPos;
  uniform vec3 uCamRight;
  uniform vec3 uCamUp;
  uniform vec3 uCamFwd;
  uniform float uAspect;
  uniform float uPulseZ;
  uniform float uPulseActive;
  varying float vAlpha;
  varying float vWarm;

  void main() {
    vec3 rel = aPos - uCamPos;
    float vz = dot(rel, uCamFwd);
    if (vz < 0.25) {
      gl_Position = vec4(0.0, 0.0, 2.0, 1.0);
      vAlpha = 0.0; vWarm = 0.0;
      return;
    }
    float vx = dot(rel, uCamRight);
    float vy = dot(rel, uCamUp);
    float fov = 1.82;
    gl_Position = vec4((vx * fov) / (vz * uAspect), (vy * fov) / vz, (vz / 80.0) * 2.0 - 1.0, 1.0);

    float pHit = 0.0;
    if (uPulseActive > 0.01) {
      float dzPulse = abs(aPos.z - uPulseZ);
      pHit = exp(-dzPulse * dzPulse * 0.35);
    }
    float fog = exp(-max(0.0, vz - 3.0) * (aKind < 0.5 ? 0.068 : 0.052));
    float nearFade = smoothstep(0.3, 2.0, vz);
    float baseA = aKind < 0.5 ? 0.14 : 0.24;
    vAlpha = clamp((baseA + pHit * 0.42) * fog * nearFade, 0.0, 0.72);
    vWarm = clamp(exp(-max(0.0, vz - 3.0) * 0.12) * 0.55 + pHit * 0.65, 0.0, 1.0);
  }
`;

const LINE_FRAG = `
  precision highp float;
  varying float vAlpha;
  varying float vWarm;
  void main() {
    if (vAlpha < 0.005) discard;
    vec3 col = mix(vec3(0.32, 0.56, 0.86), vec3(0.92, 0.82, 0.66), vWarm);
    gl_FragColor = vec4(col, vAlpha);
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

function buildWorldGeometry() {
  const rand = mulberry32(420261229);
  const pPos = new Float32Array(TOTAL_PARTICLES * 3);
  const pSeed = new Float32Array(TOTAL_PARTICLES * 3);
  const pGroup = new Float32Array(TOTAL_PARTICLES);
  const lineCoords = [];
  const lineKinds = [];
  const addLine = (ax, ay, az, bx, by, bz, kind) => {
    lineCoords.push(ax, ay, az, bx, by, bz);
    lineKinds.push(kind, kind);
  };

  let ptr = 0;
  const pushP = (x, y, z, group) => {
    const i3 = ptr * 3;
    pPos[i3] = x; pPos[i3 + 1] = y; pPos[i3 + 2] = z;
    pSeed[i3] = rand(); pSeed[i3 + 1] = Math.pow(rand(), 1.25); pSeed[i3 + 2] = rand();
    pGroup[ptr] = group;
    ptr++;
  };

  const railXs = [-6.0, -4.0, -2.0, 0.0, 2.0, 4.0, 6.0];
  for (const rx of railXs) {
    for (let z = 4; z > -114; z -= 4) {
      addLine(rx, -2.05, z, rx, -2.05, z - 4, 0);
      if (Math.abs(rx) === 6.0 || Math.abs(rx) === 2.0) addLine(rx, 2.25, z, rx, 2.25, z - 4, 0);
    }
  }
  for (let z = 4; z >= -114; z -= 2.5) {
    addLine(-6.0, -2.05, z, 6.0, -2.05, z, 0);
    if (Math.abs(z % 10) < 0.01) {
      addLine(-6.0, 2.25, z, 6.0, 2.25, z, 0);
      addLine(-6.0, -2.05, z, -6.0, 2.25, z, 0);
      addLine(6.0, -2.05, z, 6.0, 2.25, z, 0);
    }
  }

  // Station 00: Vortex Astrolabe & Nested Depth Tunnel
  const s0cx = 1.65, s0cy = 0.08;
  for (let rIdx = 0; rIdx < 7; rIdx++) {
    const rz = -3.2 - rIdx * 1.75;
    const rad = 1.55 + rIdx * 0.22;
    const segs = 48;
    for (let s = 0; s < segs; s++) {
      const a0 = (s / segs) * Math.PI * 2;
      const a1 = ((s + 1) / segs) * Math.PI * 2;
      addLine(s0cx + Math.cos(a0) * rad, s0cy + Math.sin(a0) * rad * 0.86, rz, s0cx + Math.cos(a1) * rad, s0cy + Math.sin(a1) * rad * 0.86, rz, 1);
    }
  }
  for (let i = 0; i < MONUMENT_PARTICLES; i++) {
    if (i < MONUMENT_PARTICLES * 0.65) {
      const arm = i % 3;
      const u = rand();
      const z = -2.2 - u * 12.8;
      const angle = u * Math.PI * 5.2 + (arm * Math.PI * 2) / 3;
      const rad = 0.95 + u * 1.45 + (rand() - 0.5) * 0.22;
      pushP(s0cx + Math.cos(angle) * rad, s0cy + Math.sin(angle) * rad * 0.85, z, 0);
    } else {
      const ring = i % 7;
      const z = -3.2 - ring * 1.75 + (rand() - 0.5) * 0.08;
      const a = rand() * Math.PI * 2;
      const rad = 1.55 + ring * 0.22 + (rand() - 0.5) * 0.09;
      pushP(s0cx + Math.cos(a) * rad, s0cy + Math.sin(a) * rad * 0.86, z, 0);
    }
  }

  // Station 01: Compute & GPU Blade Corridor
  const s1cx = 1.95;
  for (let bay = 0; bay < 6; bay++) {
    const bz = -24.0 - bay * 2.3;
    const xL = s1cx - 1.55, xR = s1cx + 1.55;
    addLine(xL, -1.75, bz, xL, 1.85, bz, 1);
    addLine(xR, -1.75, bz, xR, 1.85, bz, 1);
    addLine(xL, 1.85, bz, xR, 1.85, bz, 1);
    addLine(xL, -1.75, bz, xR, -1.75, bz, 1);
    if (bay < 5) { addLine(xL, 1.85, bz, xL, 1.85, bz - 2.3, 1); addLine(xR, 1.85, bz, xR, 1.85, bz - 2.3, 1); }
  }
  for (let i = 0; i < MONUMENT_PARTICLES; i++) {
    const bay = Math.floor(rand() * 6);
    const bz = -24.0 - bay * 2.3 + (rand() - 0.5) * 0.45;
    if (i < MONUMENT_PARTICLES * 0.6) {
      const layer = Math.floor(rand() * 5);
      pushP(s1cx + (rand() - 0.5) * 2.95, -1.35 + layer * 0.72 + (rand() - 0.5) * 0.08, bz, 1);
    } else {
      const side = i % 2 === 0 ? -1 : 1;
      pushP(s1cx + side * (1.42 + (rand() - 0.5) * 0.35), -1.75 + rand() * 3.6, -24.0 - rand() * 11.8, 1);
    }
  }

  // Station 02: Dual-Shell Geodesic Dome & Gyro Rings
  const s2cx = -1.85, s2cz = -52.0;
  const golden = Math.PI * (3 - Math.sqrt(5));
  for (let r = 0; r < 3; r++) {
    const rad = 2.05 + r * 0.28;
    const tiltX = r === 0 ? 0.2 : r === 1 ? 0.95 : -0.75;
    const tiltZ = r === 2 ? 0.6 : 0.15;
    const segs = 56;
    for (let s = 0; s < segs; s++) {
      const pt = (a) => {
        const x = Math.cos(a) * rad, z = Math.sin(a) * rad;
        const y1 = -z * Math.sin(tiltX), z1 = z * Math.cos(tiltX);
        return [s2cx + x * Math.cos(tiltZ) - y1 * Math.sin(tiltZ), x * Math.sin(tiltZ) + y1 * Math.cos(tiltZ), s2cz + z1];
      };
      const A = pt((s / segs) * Math.PI * 2), B = pt(((s + 1) / segs) * Math.PI * 2);
      addLine(A[0], A[1], A[2], B[0], B[1], B[2], 1);
    }
  }
  for (let i = 0; i < MONUMENT_PARTICLES; i++) {
    if (i < MONUMENT_PARTICLES * 0.72) {
      const total = Math.floor(MONUMENT_PARTICLES * 0.72);
      const k = i % total;
      const yy = 1 - (k / (total - 1)) * 2;
      const radXY = Math.sqrt(Math.max(0, 1 - yy * yy));
      const theta = golden * k;
      const shellR = i % 4 === 0 ? 0.96 : 1.72;
      pushP(s2cx + Math.cos(theta) * radXY * shellR + (rand() - 0.5) * 0.03, yy * shellR + (rand() - 0.5) * 0.03, s2cz + Math.sin(theta) * radXY * shellR + (rand() - 0.5) * 0.03, 2);
    } else {
      const r = i % 3;
      const a = rand() * Math.PI * 2;
      const rad = 2.05 + r * 0.28 + (rand() - 0.5) * 0.07;
      const tiltX = r === 0 ? 0.2 : r === 1 ? 0.95 : -0.75;
      const tiltZ = r === 2 ? 0.6 : 0.15;
      const x = Math.cos(a) * rad, y1 = -Math.sin(a) * rad * Math.sin(tiltX), z1 = Math.sin(a) * rad * Math.cos(tiltX);
      pushP(s2cx + x * Math.cos(tiltZ) - y1 * Math.sin(tiltZ), x * Math.sin(tiltZ) + y1 * Math.cos(tiltZ), s2cz + z1, 2);
    }
  }

  // Station 03: 16m Deep Telemetry Wavefield
  for (let i = 0; i < MONUMENT_PARTICLES; i++) {
    const x = 1.1 + (rand() - 0.5) * 8.4;
    const z = -66.0 - rand() * 16.0;
    pushP(x, -0.55 + Math.sin(x * 0.85) * Math.cos((z + 74.0) * 0.55) * 0.42, z, 3);
  }
  for (let row = 0; row < 10; row++) addLine(-3.1, -1.2, -66.0 - row * 1.7, 5.3, -1.2, -66.0 - row * 1.7, 1);

  // Station 04: Deep Horizon Eclipse Portal
  for (let r = 0; r < 5; r++) {
    const rz = -92.5 - r * 2.4, rad = 2.6 + r * 0.45, segs = 64;
    for (let s = 0; s < segs; s++) {
      const a0 = (s / segs) * Math.PI * 2, a1 = ((s + 1) / segs) * Math.PI * 2;
      addLine(Math.cos(a0) * rad, Math.sin(a0) * rad * 0.92, rz, Math.cos(a1) * rad, Math.sin(a1) * rad * 0.92, rz, 1);
    }
  }
  for (let i = 0; i < MONUMENT_PARTICLES; i++) {
    const ring = i % 5;
    const rz = -92.5 - ring * 2.4 + (rand() - 0.5) * 0.3;
    const a = rand() * Math.PI * 2;
    const rad = 2.55 + ring * 0.42 + Math.pow(rand(), 1.9) * 0.72;
    pushP(Math.cos(a) * rad, Math.sin(a) * rad * 0.92, rz, 4);
  }

  // Volumetric Corridor Dust
  for (let i = 0; i < CORRIDOR_DUST; i++) pushP((rand() - 0.5) * 14.0, (rand() - 0.5) * 6.4, 4.0 - rand() * 116.0, 5);

  return { pPos, pSeed, pGroup, lPos: new Float32Array(lineCoords), lKind: new Float32Array(lineKinds), lineVertexCount: lineKinds.length };
}

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (v) => { const len = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / len, v[1] / len, v[2] / len]; };

function computeCameraRig(stage, mouseX, mouseY, isMobile) {
  const s = Math.max(0, Math.min(4, stage));
  const camZ = 2.0 - s * 22.0;
  const swayAmp = isMobile ? 0.12 : 0.42;
  const camX = Math.sin(s * Math.PI * 0.85) * swayAmp + mouseX * (isMobile ? 0.1 : 0.48);
  const camY = 0.22 + Math.cos(s * Math.PI * 0.5) * 0.16 + mouseY * (isMobile ? 0.08 : 0.28);
  const lookZ = camZ - 11.0;
  const lookX = (Math.cos(s * Math.PI * 0.5) * 0.35 + Math.sin(s * Math.PI) * 0.2) * (isMobile ? 0.15 : 1.0) + mouseX * 0.35;
  const lookY = 0.02 + mouseY * 0.22;
  const camPos = [camX, camY, camZ];
  const camFwd = norm(sub([lookX, lookY, lookZ], camPos));
  const camRight = norm(cross(camFwd, [0, 1, 0]));
  const camUp = cross(camRight, camFwd);
  return { camPos, camRight, camUp, camFwd };
}

export function initIonEngine(canvasEl) {
  if (!canvasEl) return { setWaveParams() {}, triggerPulse() {}, renderFrame() {}, destroy() {} };
  const gl = canvasEl.getContext('webgl', { antialias: true, alpha: true, powerPreference: 'high-performance' });
  if (!gl) return { setWaveParams() {}, triggerPulse() {}, renderFrame() {}, destroy() {} };

  function makeProg(vsSrc, fsSrc) {
    const compile = (type, src) => {
      const sh = gl.createShader(type);
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      return gl.getShaderParameter(sh, gl.COMPILE_STATUS) ? sh : null;
    };
    const vs = compile(gl.VERTEX_SHADER, vsSrc), fs = compile(gl.FRAGMENT_SHADER, fsSrc);
    if (!vs || !fs) return null;
    const prog = gl.createProgram();
    gl.attachShader(prog, vs); gl.attachShader(prog, fs); gl.linkProgram(prog);
    return gl.getProgramParameter(prog, gl.LINK_STATUS) ? prog : null;
  }

  const pointProg = makeProg(POINT_VERT, POINT_FRAG);
  const lineProg = makeProg(LINE_VERT, LINE_FRAG);
  if (!pointProg || !lineProg) return { setWaveParams() {}, triggerPulse() {}, renderFrame() {}, destroy() {} };

  const geo = buildWorldGeometry();
  const makeBuf = (data) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); return b; };
  const pPosBuf = makeBuf(geo.pPos), pSeedBuf = makeBuf(geo.pSeed), pGroupBuf = makeBuf(geo.pGroup);
  const lPosBuf = makeBuf(geo.lPos), lKindBuf = makeBuf(geo.lKind);

  const pLoc = {
    aPos: gl.getAttribLocation(pointProg, 'aPos'), aSeed: gl.getAttribLocation(pointProg, 'aSeed'), aGroup: gl.getAttribLocation(pointProg, 'aGroup'),
    uCamPos: gl.getUniformLocation(pointProg, 'uCamPos'), uCamRight: gl.getUniformLocation(pointProg, 'uCamRight'), uCamUp: gl.getUniformLocation(pointProg, 'uCamUp'), uCamFwd: gl.getUniformLocation(pointProg, 'uCamFwd'),
    uAspect: gl.getUniformLocation(pointProg, 'uAspect'), uDpr: gl.getUniformLocation(pointProg, 'uDpr'), uTime: gl.getUniformLocation(pointProg, 'uTime'),
    uPulseZ: gl.getUniformLocation(pointProg, 'uPulseZ'), uPulseActive: gl.getUniformLocation(pointProg, 'uPulseActive'),
    uWaveMode: gl.getUniformLocation(pointProg, 'uWaveMode'), uTurbulence: gl.getUniformLocation(pointProg, 'uTurbulence'),
  };
  const lLoc = {
    aPos: gl.getAttribLocation(lineProg, 'aPos'), aKind: gl.getAttribLocation(lineProg, 'aKind'),
    uCamPos: gl.getUniformLocation(lineProg, 'uCamPos'), uCamRight: gl.getUniformLocation(lineProg, 'uCamRight'), uCamUp: gl.getUniformLocation(lineProg, 'uCamUp'), uCamFwd: gl.getUniformLocation(lineProg, 'uCamFwd'),
    uAspect: gl.getUniformLocation(lineProg, 'uAspect'), uPulseZ: gl.getUniformLocation(lineProg, 'uPulseZ'), uPulseActive: gl.getUniformLocation(lineProg, 'uPulseActive'),
  };

  gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE); gl.disable(gl.DEPTH_TEST);

  let resizeRaf = 0, pulseDist = 0, pulseActive = 0, waveMode = 0, targetTurb = 0.22, currentTurb = 0.22;
  const start = performance.now();

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
    const w = Math.max(200, Math.round(window.innerWidth * dpr));
    const h = Math.max(200, Math.round(window.innerHeight * dpr));
    if (canvasEl.width !== w || canvasEl.height !== h) { canvasEl.width = w; canvasEl.height = h; gl.viewport(0, 0, w, h); }
  }
  const scheduleResize = () => { cancelAnimationFrame(resizeRaf); resizeRaf = requestAnimationFrame(resize); };
  const ro = new ResizeObserver(scheduleResize);
  ro.observe(document.documentElement);
  window.addEventListener('resize', scheduleResize);
  resize();

  function renderFrame({ stage, mouseX, mouseY, now }) {
    const t = ((now ?? performance.now()) - start) * 0.001;
    const isMobile = window.innerWidth <= 820;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
    const aspect = Math.max(0.4, canvasEl.width / Math.max(1, canvasEl.height));
    currentTurb += (targetTurb - currentTurb) * 0.06;
    const rig = computeCameraRig(stage, mouseX, mouseY, isMobile);

    if (pulseActive > 0.01) {
      pulseDist += 0.65;
      if (pulseDist > 34.0) { pulseDist = 0; pulseActive = 0; }
    }
    const pulseZ = rig.camPos[2] - pulseDist;

    gl.clearColor(0.012, 0.02, 0.039, 1.0);
    gl.clear(gl.COLOR_BUFFER_BIT);

    gl.useProgram(lineProg);
    gl.bindBuffer(gl.ARRAY_BUFFER, lPosBuf); gl.enableVertexAttribArray(lLoc.aPos); gl.vertexAttribPointer(lLoc.aPos, 3, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, lKindBuf); gl.enableVertexAttribArray(lLoc.aKind); gl.vertexAttribPointer(lLoc.aKind, 1, gl.FLOAT, false, 0, 0);
    gl.uniform3fv(lLoc.uCamPos, rig.camPos); gl.uniform3fv(lLoc.uCamRight, rig.camRight); gl.uniform3fv(lLoc.uCamUp, rig.camUp); gl.uniform3fv(lLoc.uCamFwd, rig.camFwd);
    gl.uniform1f(lLoc.uAspect, aspect); gl.uniform1f(lLoc.uPulseZ, pulseZ); gl.uniform1f(lLoc.uPulseActive, pulseActive);
    gl.drawArrays(gl.LINES, 0, geo.lineVertexCount);

    gl.useProgram(pointProg);
    gl.bindBuffer(gl.ARRAY_BUFFER, pPosBuf); gl.enableVertexAttribArray(pLoc.aPos); gl.vertexAttribPointer(pLoc.aPos, 3, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, pSeedBuf); gl.enableVertexAttribArray(pLoc.aSeed); gl.vertexAttribPointer(pLoc.aSeed, 3, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, pGroupBuf); gl.enableVertexAttribArray(pLoc.aGroup); gl.vertexAttribPointer(pLoc.aGroup, 1, gl.FLOAT, false, 0, 0);
    gl.uniform3fv(pLoc.uCamPos, rig.camPos); gl.uniform3fv(pLoc.uCamRight, rig.camRight); gl.uniform3fv(pLoc.uCamUp, rig.camUp); gl.uniform3fv(pLoc.uCamFwd, rig.camFwd);
    gl.uniform1f(pLoc.uAspect, aspect); gl.uniform1f(pLoc.uDpr, dpr); gl.uniform1f(pLoc.uTime, t);
    gl.uniform1f(pLoc.uPulseZ, pulseZ); gl.uniform1f(pLoc.uPulseActive, pulseActive);
    gl.uniform1f(pLoc.uWaveMode, waveMode); gl.uniform1f(pLoc.uTurbulence, currentTurb);
    gl.drawArrays(gl.POINTS, 0, TOTAL_PARTICLES);
    return rig.camPos[2];
  }

  return {
    STATION_Z,
    triggerPulse() { pulseDist = 0; pulseActive = 1.0; },
    setWaveParams({ mode, turbulence }) { if (typeof mode === 'number') waveMode = mode; if (typeof turbulence === 'number') targetTurb = Math.max(0, Math.min(1, turbulence)); },
    renderFrame,
    destroy() { cancelAnimationFrame(resizeRaf); ro.disconnect(); window.removeEventListener('resize', scheduleResize); },
  };
}
