/**
 * IONFOG v5 — 65,000-Particle Volumetric Curl-Fluid & 3D Perspective Engine
 *
 * Fixes every regression from v3 & v4:
 *  - ZERO pivot discontinuities: single C2 quintic getOffset() shared by position & rotation
 *  - ZERO giant blurry bokeh blobs: strictly crisp 1.1px–5.2px optical particles
 *  - ZERO boxy wireframe cubes/floor grids: pure sculptural 3D formations + 1,600 filaments
 *  - TRUE front-to-back depth: close wide-angle lens (camZ = 2.95) + local Z-depth shading
 *  - REAL cursor fluid vortex & ignition glow directly on the 3D particles
 *  - HIGH-CONTRAST 3D spherical shockwave pulse (Space / PULSE button)
 *
 * 100% WebGL1 compatible · zero dependencies · rAF-throttled ResizeObserver.
 */

const SCULPTURE_COUNT = 62000;
const STAR_COUNT = 3000;
const TOTAL_PARTICLES = SCULPTURE_COUNT + STAR_COUNT;
const FILAMENT_SEGMENTS = 1600;

const POINT_VERT = `
  precision highp float;

  attribute vec3 aP0;
  attribute vec3 aP1;
  attribute vec3 aP2;
  attribute vec3 aP3;
  attribute vec3 aP4;
  attribute vec3 aSeed; // x: phase, y: size weight, z: thermal tint / star depth

  uniform float uStage;
  uniform float uScrollVel;
  uniform float uTime;
  uniform vec2 uMouse;      // NDC -1..1
  uniform float uMouseSpeed;
  uniform float uAspect;
  uniform float uDpr;
  uniform float uPulse;     // 0..1 spherical shockwave progress
  uniform float uPulseActive;
  uniform float uWaveMode;
  uniform float uTurbulence;
  uniform float uMobile;    // 0 desktop, 1 mobile

  varying float vDepth;     // 0 far back -> 1 crisp front
  varying float vAlpha;
  varying float vTemp;
  varying float vSpark;
  varying float vHover;
  varying float vIsStar;

  mat2 rot(float a) {
    float c = cos(a), s = sin(a);
    return mat2(c, -s, s, c);
  }

  float quintic(float t) {
    t = clamp(t, 0.0, 1.0);
    return t * t * t * (t * (t * 6.0 - 15.0) + 10.0);
  }

  // Smooth C2 offset shared IDENTICALLY by position and rotation pivot (zero jump!)
  vec3 getOffset(float stage, float mobile) {
    float off = mix(1.0, 0.0, mobile);
    vec3 o0 = vec3(0.92 * off, 0.02, 0.0);
    vec3 o1 = vec3(0.88 * off, 0.0, 0.0);
    vec3 o2 = vec3(-0.88 * off, 0.0, 0.0);
    vec3 o3 = vec3(0.76 * off, -0.06, 0.0);
    vec3 o4 = vec3(0.0, 0.0, 0.0);

    float s = clamp(stage, 0.0, 4.0);
    if (s < 1.0) return mix(o0, o1, quintic(s));
    if (s < 2.0) return mix(o1, o2, quintic(s - 1.0));
    if (s < 3.0) return mix(o2, o3, quintic(s - 2.0));
    return mix(o3, o4, quintic(s - 3.0));
  }

  vec3 getLocalTarget(float stage) {
    float s = clamp(stage, 0.0, 4.0);
    if (s < 1.0) return mix(aP0, aP1, quintic(s));
    if (s < 2.0) return mix(aP1, aP2, quintic(s - 1.0));
    if (s < 3.0) return mix(aP2, aP3, quintic(s - 2.0));
    return mix(aP3, aP4, quintic(s - 3.0));
  }

  void main() {
    float isStar = step(1.5, aSeed.y); // stars encode sizeWeight = 2.0 + r
    vIsStar = isStar;

    if (isStar > 0.5) {
      // Multi-plane deep-space parallax stars
      float depthLayer = aSeed.z; // 0 far -> 1 closer
      vec3 sp = aP0;
      sp.x += uMouse.x * (-0.08 - depthLayer * 0.14);
      sp.y += uMouse.y * (-0.06 - depthLayer * 0.1) + uStage * (0.14 + depthLayer * 0.25);
      sp.y = mod(sp.y + 3.2, 6.4) - 3.2;

      float zCam = max(1.2, 4.2 - sp.z);
      gl_Position = vec4((sp.x * 1.45) / (zCam * uAspect), (sp.y * 1.45) / zCam, 0.9, 1.0);
      gl_PointSize = clamp((1.0 + depthLayer * 1.4) * uDpr, 1.0, 2.8);
      vDepth = 0.2 + depthLayer * 0.55;
      vAlpha = (0.14 + depthLayer * 0.28) * (0.7 + 0.3 * sin(uTime * 1.4 + aSeed.x * 20.0));
      vTemp = aSeed.x;
      vSpark = 0.0;
      vHover = 0.0;
      return;
    }

    vec3 local = getLocalTarget(uStage);
    float phase = aSeed.x * 6.2831853;
    float t = uTime;

    // Live interactive Cymatics standing-wave modulation near Stage 3
    float waveWeight = 1.0 - smoothstep(0.0, 0.9, abs(uStage - 3.0));
    if (waveWeight > 0.001) {
      float distR = length(local.xz);
      float freq = mix(2.6, 5.2, clamp(uWaveMode, 0.0, 1.0));
      float h = sin(local.x * freq + t * 1.8) * cos(local.z * freq * 0.85 - t * 1.5);
      if (uWaveMode > 1.5) {
        h = cos(distR * 4.8 - t * 2.6) * exp(-distR * 0.38);
      }
      float turb = sin(local.x * 8.5 + t * 3.8 + phase) * 0.14 * uTurbulence;
      local.y += waveWeight * (h * (0.18 + uTurbulence * 0.42) + turb);
    }

    // Silk mid-transition curl dispersion (zero jitter when resting at integer stages)
    float fracS = fract(clamp(uStage, 0.0, 3.999));
    float trans = pow(max(sin(fracS * 3.14159265), 0.0), 2.1);
    vec3 curl = vec3(
      sin(local.y * 2.6 + t * 0.9 + phase),
      cos(local.z * 2.4 - t * 0.8 + phase * 1.3),
      sin(local.x * 2.7 + t * 1.1 - phase)
    );
    local += curl * (trans * 0.38 + 0.012);

    // Subtle scroll-velocity banking twist
    local.xz *= rot(uScrollVel * 0.22 * (local.y * 0.6));

    // Smooth continuous 3D orbit around local center (never jumps!)
    float pitchBase = mix(0.28, 0.56, waveWeight);
    float yaw = t * 0.18 + uStage * 0.55 + uMouse.x * 0.34;
    float pitch = pitchBase + sin(t * 0.23) * 0.08 + uMouse.y * 0.22;
    local.xz *= rot(yaw);
    local.yz *= rot(pitch);

    // Strong 3D local depth factor: 0 = rear lobe, 1 = close foreground lobe
    float depthT = clamp((local.z + 1.32) / 2.64, 0.0, 1.0);

    // Translate smoothly with shared C2 pivot offset
    vec3 pivot = getOffset(uStage, uMobile);
    vec3 pos = local + pivot;

    // Dramatic 3D spherical shockwave pulse (Space / PULSE)
    float spark = 0.0;
    if (uPulseActive > 0.01) {
      float pRad = uPulse * 2.95;
      float dOrigin = length(local);
      spark = exp(-pow((dOrigin - pRad) / 0.28, 2.0));
      vec3 dir = normalize(local + vec3(0.0001));
      pos += dir * spark * 0.42 * (1.0 - uPulse * 0.45);
    }

    // Direct 3D perspective projection (close wide-angle lens for ~3:1 perspective!)
    float camZ = 3.05;
    vec3 camRel = pos - vec3(0.0, 0.0, camZ);
    float vz = max(0.75, -camRel.z);
    float fov = 1.44;
    vec2 ndc = vec2((camRel.x * fov) / (vz * uAspect), (camRel.y * fov) / vz);

    // Live cursor fluid vortex swirl + radial repulsion + local ignition glow
    vec2 toCur = ndc - uMouse;
    vec2 toCurAspect = vec2(toCur.x * uAspect, toCur.y);
    float dCur = length(toCurAspect);
    float hover = exp(-dCur * dCur * 13.5);
    float hoverWide = exp(-dCur * dCur * 4.5);
    vec2 dirCur = normalize(toCurAspect + vec2(0.0001));
    vec2 tangent = vec2(-dirCur.y, dirCur.x);
    float swirlAmt = (0.14 + uMouseSpeed * 0.16) * hover;
    pos.xy += dirCur * hover * 0.18 + tangent * swirlAmt * 0.22;
    pos.z += hover * 0.26;

    // Re-project after cursor fluid displacement
    camRel = pos - vec3(0.0, 0.0, camZ);
    vz = max(0.75, -camRel.z);
    gl_Position = vec4((camRel.x * fov) / (vz * uAspect), (camRel.y * fov) / vz, (vz / 8.0) * 2.0 - 1.0, 1.0);

    // Tightly sculpted razor-sharp optical particle sizes (ZERO blurry cotton balls!)
    float sizeBase = mix(1.15, 3.15, aSeed.y * aSeed.y);
    float depthSize = mix(0.68, 1.38, depthT);
    float fxBoost = 1.0 + spark * 0.72 + hover * 0.58;
    gl_PointSize = clamp(sizeBase * depthSize * fxBoost * uDpr, 1.1, 5.4);

    vDepth = depthT;
    vSpark = spark;
    vHover = clamp(hover * 0.9 + hoverWide * 0.25, 0.0, 1.0);
    vTemp = aSeed.z;

    // Strong front-to-back opacity hierarchy so foreground lobes cleanly lead rear lobes
    float depthAlpha = mix(0.14, 0.56, depthT * depthT);
    vAlpha = clamp((depthAlpha + aSeed.y * 0.18 + spark * 0.62 + hover * 0.48), 0.08, 0.96);
  }
`;

const POINT_FRAG = `
  precision highp float;
  varying float vDepth;
  varying float vAlpha;
  varying float vTemp;
  varying float vSpark;
  varying float vHover;
  varying float vIsStar;

  void main() {
    vec2 c = gl_PointCoord - vec2(0.5);
    float r2 = dot(c, c);
    if (r2 > 0.25) discard;

    // Crisp pinpoint optical Airy core with tight subtle halo
    float core = exp(-r2 * 34.0);
    float halo = exp(-r2 * 10.5);
    float energy = core * 0.98 + halo * 0.46;

    // Depth-graded bi-thermal palette:
    //   Rear lobes -> deep cobalt-sapphire
    //   Mid tones  -> ionized ice-cyan
    //   Front/hot  -> luminous alabaster & warm champagne gold
    vec3 deepSapphire = vec3(0.12, 0.27, 0.52);
    vec3 iceCyan = vec3(0.38, 0.76, 1.0);
    vec3 champagne = vec3(0.98, 0.80, 0.52);
    vec3 hotWhite = vec3(1.0, 0.99, 0.97);

    vec3 tint = mix(iceCyan, champagne, smoothstep(0.35, 0.82, vTemp));
    vec3 col = mix(deepSapphire, tint, clamp(vDepth * 1.15, 0.0, 1.0));

    // Ignited cursor glow shifts gently cyan->warm white
    col = mix(col, vec3(0.75, 0.92, 1.0), vHover * 0.55);
    col = mix(col, hotWhite, core * (0.28 + vDepth * 0.35) + vSpark * 0.78);

    if (vIsStar > 0.5) {
      col = mix(vec3(0.52, 0.74, 0.98), vec3(0.96, 0.88, 0.74), vTemp);
    }

    gl_FragColor = vec4(col * (1.0 + vSpark * 1.35 + vHover * 0.55), energy * vAlpha);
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
  uniform float uScrollVel;
  uniform float uTime;
  uniform vec2 uMouse;
  uniform float uAspect;
  uniform float uMobile;
  uniform float uPulse;
  uniform float uPulseActive;

  varying float vAlpha;
  varying float vDepth;
  varying float vSpark;

  mat2 rot(float a) {
    float c = cos(a), s = sin(a);
    return mat2(c, -s, s, c);
  }

  float quintic(float t) {
    t = clamp(t, 0.0, 1.0);
    return t * t * t * (t * (t * 6.0 - 15.0) + 10.0);
  }

  vec3 getOffset(float stage, float mobile) {
    float off = mix(1.0, 0.0, mobile);
    vec3 o0 = vec3(0.92 * off, 0.02, 0.0);
    vec3 o1 = vec3(0.88 * off, 0.0, 0.0);
    vec3 o2 = vec3(-0.88 * off, 0.0, 0.0);
    vec3 o3 = vec3(0.76 * off, -0.06, 0.0);
    vec3 o4 = vec3(0.0, 0.0, 0.0);
    float s = clamp(stage, 0.0, 4.0);
    if (s < 1.0) return mix(o0, o1, quintic(s));
    if (s < 2.0) return mix(o1, o2, quintic(s - 1.0));
    if (s < 3.0) return mix(o2, o3, quintic(s - 2.0));
    return mix(o3, o4, quintic(s - 3.0));
  }

  void main() {
    float s = clamp(uStage, 0.0, 4.0);
    vec3 local;
    if (s < 1.0) local = mix(aP0, aP1, quintic(s));
    else if (s < 2.0) local = mix(aP1, aP2, quintic(s - 1.0));
    else if (s < 3.0) local = mix(aP2, aP3, quintic(s - 2.0));
    else local = mix(aP3, aP4, quintic(s - 3.0));

    float waveWeight = 1.0 - smoothstep(0.0, 0.9, abs(uStage - 3.0));
    local.xz *= rot(uScrollVel * 0.22 * (local.y * 0.6));
    float pitchBase = mix(0.28, 0.56, waveWeight);
    local.xz *= rot(uTime * 0.18 + uStage * 0.55 + uMouse.x * 0.34);
    local.yz *= rot(pitchBase + sin(uTime * 0.23) * 0.08 + uMouse.y * 0.22);

    float depthT = clamp((local.z + 1.32) / 2.64, 0.0, 1.0);
    vec3 pos = local + getOffset(uStage, uMobile);

    float spark = 0.0;
    if (uPulseActive > 0.01) {
      spark = exp(-pow((length(local) - uPulse * 2.95) / 0.28, 2.0));
    }

    vec3 camRel = pos - vec3(0.0, 0.0, 3.05);
    float vz = max(0.75, -camRel.z);
    gl_Position = vec4((camRel.x * 1.44) / (vz * uAspect), (camRel.y * 1.44) / vz, (vz / 8.0) * 2.0 - 1.0, 1.0);

    float transFade = 1.0 - sin(fract(clamp(uStage, 0.0, 3.999)) * 3.14159265) * 0.72;
    vAlpha = (mix(0.03, 0.16, depthT) + spark * 0.45) * transFade;
    vDepth = depthT;
    vSpark = spark;
  }
`;

const LINE_FRAG = `
  precision highp float;
  varying float vAlpha;
  varying float vDepth;
  varying float vSpark;
  void main() {
    vec3 col = mix(vec3(0.22, 0.48, 0.85), vec3(0.95, 0.82, 0.58), vDepth * 0.65 + vSpark * 0.35);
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

function buildBuffers() {
  const rand = mulberry32(20260505);
  const p0 = new Float32Array(TOTAL_PARTICLES * 3);
  const p1 = new Float32Array(TOTAL_PARTICLES * 3);
  const p2 = new Float32Array(TOTAL_PARTICLES * 3);
  const p3 = new Float32Array(TOTAL_PARTICLES * 3);
  const p4 = new Float32Array(TOTAL_PARTICLES * 3);
  const seed = new Float32Array(TOTAL_PARTICLES * 3);
  const golden = Math.PI * (3 - Math.sqrt(5));

  for (let i = 0; i < SCULPTURE_COUNT; i++) {
    const i3 = i * 3;
    const u = rand();
    const v = rand();
    const w = rand();
    seed[i3] = u;
    seed[i3 + 1] = Math.pow(v, 1.3); // strictly < 1.5
    seed[i3 + 2] = w;

    // --- State 0: 3D (2,3) Trefoil Torus-Knot Flow Ribbon ---
    if (i < SCULPTURE_COUNT * 0.78) {
      const strand = i % 48;
      const t = rand() * Math.PI * 2;
      const pK = 2, qK = 3;
      const rCore = 0.72 + 0.34 * Math.cos(qK * t);
      const cx = rCore * Math.cos(pK * t);
      const cy = rCore * Math.sin(pK * t);
      const cz = 0.42 * Math.sin(qK * t);
      // Local tubular cross-section ribbon offset
      const strandAng = (strand / 48) * Math.PI * 2 + t * 2.0;
      const tubeR = 0.14 + (rand() - 0.5) * 0.045;
      p0[i3] = cx + Math.cos(strandAng) * tubeR * 1.1;
      p0[i3 + 1] = cy + Math.sin(strandAng) * tubeR * 0.9;
      p0[i3 + 2] = cz + Math.cos(strandAng + t) * tubeR * 1.25;
    } else if (i < SCULPTURE_COUNT * 0.93) {
      // Tilted equatorial accretion ring
      const a = rand() * Math.PI * 2;
      const rr = 1.28 + (rand() - 0.5) * 0.08;
      p0[i3] = Math.cos(a) * rr;
      p0[i3 + 1] = Math.sin(a * 2) * 0.05 + (rand() - 0.5) * 0.025;
      p0[i3 + 2] = Math.sin(a) * rr;
    } else {
      // Crisp luminous inner singularity core
      const rr = Math.pow(rand(), 2.2) * 0.38;
      const th = rand() * Math.PI * 2;
      const ph = Math.acos(2 * rand() - 1);
      p0[i3] = rr * Math.sin(ph) * Math.cos(th);
      p0[i3 + 1] = rr * Math.sin(ph) * Math.sin(th);
      p0[i3 + 2] = rr * Math.cos(ph);
    }

    // --- State 1: Sculptural Helical Tensor Core (No boxy wireframe cube!) ---
    if (i < SCULPTURE_COUNT * 0.52) {
      // 7 coaxial precision compute rings stacked vertically
      const ringIdx = i % 7;
      const a = rand() * Math.PI * 2;
      const rRing = 0.88 + (ringIdx % 2 === 0 ? 0.16 : 0.0) + (rand() - 0.5) * 0.03;
      const y = (ringIdx - 3) * 0.25 + (rand() - 0.5) * 0.02;
      p1[i3] = Math.cos(a) * rRing;
      p1[i3 + 1] = y;
      p1[i3 + 2] = Math.sin(a) * rRing;
    } else if (i < SCULPTURE_COUNT * 0.84) {
      // 12 vertical helical data-stream columns connecting the rings
      const col = i % 12;
      const yy = (rand() - 0.5) * 1.65;
      const a = (col / 12) * Math.PI * 2 + yy * 0.95;
      const rr = 0.62 + (rand() - 0.5) * 0.04;
      p1[i3] = Math.cos(a) * rr;
      p1[i3 + 1] = yy;
      p1[i3 + 2] = Math.sin(a) * rr;
    } else {
      // Central spindle & radial spokes
      const spoke = i % 6;
      const rr = rand() * 0.96;
      const a = (spoke / 6) * Math.PI * 2;
      const yy = ((Math.floor(rand() * 3) - 1) * 0.52) + (rand() - 0.5) * 0.02;
      p1[i3] = Math.cos(a) * rr;
      p1[i3 + 1] = yy;
      p1[i3 + 2] = Math.sin(a) * rr;
    }

    // --- State 2: Dual-Shell Zero-Trust Astrolabe & Gyro Rings ---
    if (i < SCULPTURE_COUNT * 0.62) {
      const k = i % Math.floor(SCULPTURE_COUNT * 0.62);
      const total = SCULPTURE_COUNT * 0.62;
      const yy = 1 - (k / (total - 1)) * 2;
      const rad = Math.sqrt(Math.max(0, 1 - yy * yy));
      const theta = golden * k;
      const shellR = i % 4 === 0 ? 0.58 : 0.98;
      p2[i3] = Math.cos(theta) * rad * shellR;
      p2[i3 + 1] = yy * shellR;
      p2[i3 + 2] = Math.sin(theta) * rad * shellR;
    } else {
      const rIdx = i % 3;
      const a = rand() * Math.PI * 2;
      const rRing = 1.24 + rIdx * 0.1 + (rand() - 0.5) * 0.028;
      let rx = Math.cos(a) * rRing;
      let ry = (rand() - 0.5) * 0.025;
      let rz = Math.sin(a) * rRing;
      if (rIdx === 1) {
        const y1 = ry * Math.cos(1.0) - rz * Math.sin(1.0);
        rz = ry * Math.sin(1.0) + rz * Math.cos(1.0);
        ry = y1;
      } else if (rIdx === 2) {
        const x2 = rx * Math.cos(-0.92) - ry * Math.sin(-0.92);
        ry = rx * Math.sin(-0.92) + ry * Math.cos(-0.92);
        rx = x2;
      }
      p2[i3] = rx;
      p2[i3 + 1] = ry;
      p2[i3 + 2] = rz;
    }

    // --- State 3: Circular Cymatics Standing-Wave Disc (Dramatic Tilt) ---
    const rr3 = Math.sqrt(rand()) * 1.48;
    const ang3 = rand() * Math.PI * 2;
    p3[i3] = Math.cos(ang3) * rr3;
    p3[i3 + 1] = Math.cos(rr3 * 4.5) * 0.14 - 0.08;
    p3[i3 + 2] = Math.sin(ang3) * rr3;

    // --- State 4: Wide Outer Corona Sanctuary Ring (Clean Empty Center for Text!) ---
    const a4 = rand() * Math.PI * 2;
    const r4 = 1.42 + Math.pow(rand(), 1.8) * 0.42;
    p4[i3] = Math.cos(a4) * r4;
    p4[i3 + 1] = Math.sin(a4) * r4 * 0.88;
    p4[i3 + 2] = (rand() - 0.5) * 0.28;
  }

  // Multi-plane deep-space parallax stars
  for (let i = SCULPTURE_COUNT; i < TOTAL_PARTICLES; i++) {
    const i3 = i * 3;
    const x = (rand() - 0.5) * 7.6;
    const y = (rand() - 0.5) * 6.4;
    const z = -0.8 + rand() * 3.0;
    p0[i3] = x; p0[i3 + 1] = y; p0[i3 + 2] = z;
    p1[i3] = x; p1[i3 + 1] = y; p1[i3 + 2] = z;
    p2[i3] = x; p2[i3 + 1] = y; p2[i3 + 2] = z;
    p3[i3] = x; p3[i3 + 1] = y; p3[i3 + 2] = z;
    p4[i3] = x; p4[i3 + 1] = y; p4[i3 + 2] = z;
    seed[i3] = rand();
    seed[i3 + 1] = 2.0 + rand(); // flag as star
    seed[i3 + 2] = rand();
  }

  // Gossamer structural filament pairs sampled from sculpture particles
  const f0 = new Float32Array(FILAMENT_SEGMENTS * 2 * 3);
  const f1 = new Float32Array(FILAMENT_SEGMENTS * 2 * 3);
  const f2 = new Float32Array(FILAMENT_SEGMENTS * 2 * 3);
  const f3 = new Float32Array(FILAMENT_SEGMENTS * 2 * 3);
  const f4 = new Float32Array(FILAMENT_SEGMENTS * 2 * 3);
  const fs = new Float32Array(FILAMENT_SEGMENTS * 2 * 3);

  const sampleMax = Math.floor(SCULPTURE_COUNT * 0.72);
  for (let s = 0; s < FILAMENT_SEGMENTS; s++) {
    const a = Math.floor(rand() * sampleMax);
    const b = (a + 1 + Math.floor(rand() * 36)) % sampleMax;
    const wA = s * 6;
    const wB = s * 6 + 3;
    const mapPairs = [[p0, f0], [p1, f1], [p2, f2], [p3, f3], [p4, f4], [seed, fs]];
    for (const [src, dst] of mapPairs) {
      dst[wA] = src[a * 3]; dst[wA + 1] = src[a * 3 + 1]; dst[wA + 2] = src[a * 3 + 2];
      dst[wB] = src[b * 3]; dst[wB + 1] = src[b * 3 + 1]; dst[wB + 2] = src[b * 3 + 2];
    }
  }

  return { p0, p1, p2, p3, p4, seed, f0, f1, f2, f3, f4, fs };
}

export function initIonEngine(canvasEl) {
  if (!canvasEl) {
    return { setScrollState() {}, setPreviewStage() {}, triggerPulse() {}, setWaveParams() {}, destroy() {} };
  }

  const gl = canvasEl.getContext('webgl', {
    antialias: true,
    alpha: true,
    powerPreference: 'high-performance',
  });
  if (!gl) {
    return { setScrollState() {}, setPreviewStage() {}, triggerPulse() {}, setWaveParams() {}, destroy() {} };
  }

  function makeProg(vsSrc, fsSrc) {
    const compile = (type, src) => {
      const sh = gl.createShader(type);
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
        console.warn('IonEngine shader error:', gl.getShaderInfoLog(sh));
        return null;
      }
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

  const pointProg = makeProg(POINT_VERT, POINT_FRAG);
  const lineProg = makeProg(LINE_VERT, LINE_FRAG);
  if (!pointProg || !lineProg) {
    return { setScrollState() {}, setPreviewStage() {}, triggerPulse() {}, setWaveParams() {}, destroy() {} };
  }

  const d = buildBuffers();
  const makeBuf = (arr) => {
    const b = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, b);
    gl.bufferData(gl.ARRAY_BUFFER, arr, gl.STATIC_DRAW);
    return b;
  };

  const pBufs = { aP0: makeBuf(d.p0), aP1: makeBuf(d.p1), aP2: makeBuf(d.p2), aP3: makeBuf(d.p3), aP4: makeBuf(d.p4), aSeed: makeBuf(d.seed) };
  const lBufs = { aP0: makeBuf(d.f0), aP1: makeBuf(d.f1), aP2: makeBuf(d.f2), aP3: makeBuf(d.f3), aP4: makeBuf(d.f4), aSeed: makeBuf(d.fs) };

  const bindAll = (prog, bufs) => {
    for (const [name, buf] of Object.entries(bufs)) {
      const loc = gl.getAttribLocation(prog, name);
      if (loc === -1) continue;
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, 3, gl.FLOAT, false, 0, 0);
    }
  };

  let targetStage = 0;
  let previewStage = null;
  let currentStage = 0;
  let targetScrollVel = 0;
  let currentScrollVel = 0;
  let targetMouseX = 0;
  let targetMouseY = 0;
  let mouseX = 0;
  let mouseY = 0;
  let mouseSpeed = 0;
  let pulse = 0;
  let pulseActive = 0;
  let waveMode = 0;
  let targetTurb = 0.22;
  let currentTurb = 0.22;
  let rafId = 0;
  let resizeRaf = 0;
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
      const desired = previewStage !== null ? previewStage : targetStage;
      currentStage += (desired - currentStage) * 0.075;
      currentScrollVel += (targetScrollVel - currentScrollVel) * 0.08;
      targetScrollVel *= 0.88;

      const prevMX = mouseX;
      const prevMY = mouseY;
      mouseX += (targetMouseX - mouseX) * 0.12;
      mouseY += (targetMouseY - mouseY) * 0.12;
      const spd = Math.min(2.0, Math.hypot(mouseX - prevMX, mouseY - prevMY) * 18.0);
      mouseSpeed += (spd - mouseSpeed) * 0.15;

      currentTurb += (targetTurb - currentTurb) * 0.07;

      if (pulseActive > 0.01) {
        pulse += 0.022;
        if (pulse >= 1.0) {
          pulse = 0;
          pulseActive = 0;
        }
      }

      const aspect = Math.max(0.4, canvasEl.width / Math.max(1, canvasEl.height));
      const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
      const isMobile = window.innerWidth <= 820 ? 1.0 : 0.0;

      gl.clearColor(0.012, 0.019, 0.038, 1.0);
      gl.clear(gl.COLOR_BUFFER_BIT);

      // Gossamer filaments
      gl.useProgram(lineProg);
      bindAll(lineProg, lBufs);
      gl.uniform1f(gl.getUniformLocation(lineProg, 'uStage'), currentStage);
      gl.uniform1f(gl.getUniformLocation(lineProg, 'uScrollVel'), currentScrollVel);
      gl.uniform1f(gl.getUniformLocation(lineProg, 'uTime'), t);
      gl.uniform2f(gl.getUniformLocation(lineProg, 'uMouse'), mouseX, mouseY);
      gl.uniform1f(gl.getUniformLocation(lineProg, 'uAspect'), aspect);
      gl.uniform1f(gl.getUniformLocation(lineProg, 'uMobile'), isMobile);
      gl.uniform1f(gl.getUniformLocation(lineProg, 'uPulse'), pulse);
      gl.uniform1f(gl.getUniformLocation(lineProg, 'uPulseActive'), pulseActive);
      gl.drawArrays(gl.LINES, 0, FILAMENT_SEGMENTS * 2);

      // 65,000 crisp additive particles
      gl.useProgram(pointProg);
      bindAll(pointProg, pBufs);
      gl.uniform1f(gl.getUniformLocation(pointProg, 'uStage'), currentStage);
      gl.uniform1f(gl.getUniformLocation(pointProg, 'uScrollVel'), currentScrollVel);
      gl.uniform1f(gl.getUniformLocation(pointProg, 'uTime'), t);
      gl.uniform2f(gl.getUniformLocation(pointProg, 'uMouse'), mouseX, mouseY);
      gl.uniform1f(gl.getUniformLocation(pointProg, 'uMouseSpeed'), mouseSpeed);
      gl.uniform1f(gl.getUniformLocation(pointProg, 'uAspect'), aspect);
      gl.uniform1f(gl.getUniformLocation(pointProg, 'uDpr'), dpr);
      gl.uniform1f(gl.getUniformLocation(pointProg, 'uPulse'), pulse);
      gl.uniform1f(gl.getUniformLocation(pointProg, 'uPulseActive'), pulseActive);
      gl.uniform1f(gl.getUniformLocation(pointProg, 'uWaveMode'), waveMode);
      gl.uniform1f(gl.getUniformLocation(pointProg, 'uTurbulence'), currentTurb);
      gl.uniform1f(gl.getUniformLocation(pointProg, 'uMobile'), isMobile);
      gl.drawArrays(gl.POINTS, 0, TOTAL_PARTICLES);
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
    setScrollState(stage, velocity = 0) {
      targetStage = Math.max(0, Math.min(4, stage));
      targetScrollVel = Math.max(-2.5, Math.min(2.5, velocity));
    },
    setPreviewStage(stageOrNull) {
      previewStage = stageOrNull === null ? null : Math.max(0, Math.min(4, stageOrNull));
    },
    triggerPulse() {
      pulse = 0;
      pulseActive = 1.0;
    },
    setWaveParams({ mode, turbulence }) {
      if (typeof mode === 'number') waveMode = mode;
      if (typeof turbulence === 'number') targetTurb = Math.max(0, Math.min(1, turbulence));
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
