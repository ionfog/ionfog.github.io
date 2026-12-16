// Three parametric surfaces share particle identities, so each point can travel
// continuously between forms. The mesh is generated once, not on every frame.
type Vec3 = [number, number, number]
const TAU = Math.PI * 2
const cross = (a: Vec3, b: Vec3): Vec3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
]
function unit(v: Vec3): Vec3 {
  const length = Math.hypot(...v) || 1
  return [v[0] / length, v[1] / length, v[2] / length]
}
function knot(t: number): Vec3 {
  return [
    (Math.sin(t) + 2 * Math.sin(2 * t)) * .202,
    (Math.cos(t) - 2 * Math.cos(2 * t)) * .202,
    -.295 * Math.sin(3 * t),
  ]
}
function makeSurface(columns: number, strands: number) {
  let seed = 78324
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
  const count = columns * strands
  // xyz(x3) + random, line, radius, dust.
  const points = new Float32Array(count * 13)
  let k = 0
  for (let row = 0; row < strands; row++) {
    const line = row / strands
    const fray = random()
    for (let i = 0; i < columns; i++) {
      const r = random(), g = random(), q = random()
      const dust = r < .075 ? Math.pow(random(), 1.35) : 0
      const u = (i + random() * .32) / columns
      const t = u * TAU
      const v = (line + (random() - .5) * .002) * TAU
      const center = knot(t)
      const before = knot(t - .001)
      const after = knot(t + .001)
      const tangent = unit([after[0] - before[0], after[1] - before[1], after[2] - before[2]])
      const normal = unit(cross(tangent, [0, 0, 1]))
      const bitangent = cross(tangent, normal)
      const phase = v + t * 1.75 + .23 * Math.sin(t * 3)
      const width = .198 * (.89 + .17 * Math.cos(t * 3.0 + v * 2) + .075 * Math.sin(v * 5 + t * 2)) + .018 * (fray - .5) + dust * .215
      const jitter = .003 + dust * .08
      const cos = Math.cos(phase), sin = Math.sin(phase)
      for (let a = 0; a < 3; a++) {
        points[k++] = center[a] + width * (normal[a] * cos + bitangent[a] * sin) + (random() - .5) * jitter
      }

      const latitude = Math.acos(1 - (line + .5 / strands) * 2)
      const longitude = t + latitude * 2.1
      const sphereR = .665 + .027 * Math.sin(latitude * 15 + t * 3) + .025 * Math.cos(t * 4 + latitude * 5) + dust * .21
      points[k++] = sphereR * Math.sin(latitude) * Math.cos(longitude)
      points[k++] = sphereR * Math.cos(latitude)
      points[k++] = sphereR * Math.sin(latitude) * Math.sin(longitude)

      const fold = v + t * 2
      const tube = .21 + .065 * Math.cos(fold * 3 - t) + dust * .16
      const hoop = .545 + tube * Math.cos(fold) + .028 * Math.cos(5 * t)
      points[k++] = hoop * Math.cos(t)
      points[k++] = hoop * Math.sin(t) * .76 + .17 * Math.sin(t * 3 + .35)
      points[k++] = tube * Math.sin(fold) + .215 * Math.cos(t * 2 + .35)
      points[k++] = g
      points[k++] = fray
      points[k++] = q
      points[k++] = dust
    }
  }
  return { points, count }
}

const vertex = [
  'precision highp float;',
  'attribute vec3 formA, formB, formC;',
  'attribute vec4 seed;',
  'uniform vec3 weights;',
  'uniform vec2 pointer, viewScale;',
  'uniform float clock, pitch, yaw, spin, pointScale, burst, hover, swap, impulse;',
  'varying float opacity, tint;',
  'mat2 rot(float angle) { float c=cos(angle), s=sin(angle); return mat2(c,s,-s,c); }',
  'void main(){',
  '  vec3 p = formA*weights.x + formB*weights.y + formC*weights.z;',
  '  float rnd=seed.x, strand=seed.y, size=seed.z, dust=seed.w;',
  '  float phase=clock*.42 + p.x*4. + p.y*3. + p.z*5.;',
  '  p *= 1.0 + .019*sin(phase)*(.50+strand) + .012*cos(phase*.65);',
  '  p.xy=rot(spin)*p.xy;',
  '  p.yz=rot(pitch)*p.yz;',
  '  p.xz=rot(yaw)*p.xz;',
  '  float perspective=3.8/(3.8-p.z);',
  '  vec2 plane=p.xy*perspective;',
  '  vec2 diff=plane-pointer;',
  '  float d=length(diff);',
  '  float pull=hover*exp(-9.5*d*d);',
  '  vec2 direction=diff/max(.0001,d);',
  '  plane+=direction*pull*(.077+.13*rnd)+vec2(-direction.y,direction.x)*.063*pull;',
  '  float shift=(.1+size*.2)*sin(rnd*61.+clock*1.15);',
  '  vec2 scatter=normalize(p.xy+vec2(.001,.001))*(.12+.65*size)+vec2(cos(38.*rnd),sin(47.*size))*(.09+.42*rnd);',
  '  plane=rot(burst*(.15+shift) + swap*.45*(rnd-.5))*plane;',
  '  plane+=scatter*burst*.62+swap*.19*vec2(cos(31.*rnd),sin(43.*size));',
  '  plane.y+=burst*(rnd-.5)*.30;',
  '  plane+=vec2(-plane.y,plane.x)*impulse*(.12+strand*.20);',
  '  gl_Position=vec4(plane*viewScale,0.,1.);',
  '  float front=smoothstep(-.55,.55,p.z);',
  '  float fleck=mix(1.,.47,smoothstep(.0,.75,dust));',
  '  gl_PointSize=max(1.,pointScale*(.62+size*1.05)*(.77+.54*front)*fleck*(1.+.35*burst+.23*pull));',
  '  float edge=max(abs(gl_Position.x),abs(gl_Position.y));',
  '  opacity=(.37+.49*front)*(.65+.35*strand)*fleck*(1.-.34*burst)*(1.-smoothstep(.78,1.,edge));',
  '  tint=clamp(pull*1.6 + burst*(1.4-rnd*.55)+swap*.97+impulse*.31,0.,1.);',
  '}',
].join('\n')

const fragment = [
  'precision mediump float;',
  'varying float opacity,tint;',
  'void main(){',
  ' float d=length(gl_PointCoord-.5);',
  ' float alpha=1.-smoothstep(.30,.50,d);',
  ' vec3 ink=vec3(mix(.03,.19,tint));',
  ' gl_FragColor=vec4(ink,alpha*opacity*(1.-.12*tint));',
  '}',
].join('\n')

// WebGL objects become invalid after context loss. Rebuild only the GPU
// resources on restoration, keeping the mesh, interaction state and listeners.
function prepare(gl: WebGLRenderingContext, points: Float32Array) {
  if (gl.isContextLost()) return
  const program = gl.createProgram()
  if (!program) return
  for (const [type, src] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) {
    const shader = gl.createShader(type)
    if (!shader) { gl.deleteProgram(program); return }
    gl.shaderSource(shader, src)
    gl.compileShader(shader)
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      gl.deleteShader(shader)
      gl.deleteProgram(program)
      return
    }
    gl.attachShader(program, shader)
    gl.deleteShader(shader)
  }
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) { gl.deleteProgram(program); return }
  gl.useProgram(program)
  gl.enable(gl.BLEND)
  gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
  gl.clearColor(0, 0, 0, 0)
  const buffer = gl.createBuffer()
  if (!buffer) { gl.deleteProgram(program); return }
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
  gl.bufferData(gl.ARRAY_BUFFER, points, gl.STATIC_DRAW)
  for (const [name, length, offset] of [['formA',3,0],['formB',3,3],['formC',3,6],['seed',4,9]] as const) {
    const index = gl.getAttribLocation(program, name)
    gl.enableVertexAttribArray(index)
    gl.vertexAttribPointer(index, length, gl.FLOAT, false, 13 * 4, offset * 4)
  }
  return Object.fromEntries(['weights','pointer','viewScale','clock','pitch','yaw','spin','pointScale','burst','hover','swap','impulse'].map(name => [name, gl.getUniformLocation(program, name)]))
}

function mountSculpture(stage: HTMLElement) {
  const canvas = stage.querySelector<HTMLCanvasElement>('[data-sculpture]')
  const wrap = stage.querySelector<HTMLElement>('.particle-canvas-wrap')
  if (!canvas || !wrap) return
  const mobile = matchMedia('(max-width: 720px)').matches
  const gl = canvas.getContext('webgl', { alpha: true, antialias: false, premultipliedAlpha: true, preserveDrawingBuffer: true, depth: false, powerPreference: 'low-power' })
  const { points, count } = mobile ? makeSurface(360, 80) : makeSurface(530, 108)
  let uniforms = gl ? prepare(gl, points) : undefined
  let losses = 0
  let frameId = 0, last = 0, clock = 0
  let yaw = -.16, pitch = .18, yawGoal = yaw, pitchGoal = pitch
  let velocity = 0, inertia = 0, lastScrollY = window.scrollY, impulse = 0
  let px = 0, py = 0, tx = 0, ty = 0, hover = 0, hoverGoal = 0
  let drag = false, travel = 0, lastX = 0, lastY = 0
  let heldPointer = -1, movedAt = 0
  let visible = true, dirty = true, paused = matchMedia('(prefers-reduced-motion: reduce)').matches
  let requested = 0, burst = 0, burstVelocity = 0, transitionTime = -10
  let lastBurst = -1000, swap = 0
  let weights = [1,0,0], previous = [...weights]
  let sx = 1, sy = 1, pointScale = 1
  let scrollDepth = 0, depthTarget = 0
  function sampleDepth() {
    const bounds = stage.getBoundingClientRect()
    depthTarget = Math.min(1, Math.max(0, (76 - bounds.top) / Math.max(1, bounds.height)))
  }
  // Draw a subset of the same 3D points while WebGL is unavailable. The
  // original canvas stays in place as the input surface, even during a drag.
  let backup: HTMLCanvasElement | undefined
  let ink: CanvasRenderingContext2D | null = null
  let backupLost = false
  function useBackup() {
    if (!backup) {
      backup = document.createElement('canvas')
      backup.className = 'sculpture-backup'
      backup.setAttribute('aria-hidden', 'true')
      canvas!.after(backup)
      ink = backup.getContext('2d', { willReadFrequently: true })
      backup.addEventListener('contextlost', () => {
        backupLost = true
        if (!uniforms) showStatic()
      })
      backup.addEventListener('contextrestored', () => {
        backupLost = false
        if (!uniforms) resize()
      })
    }
    if (!ink || backupLost) return false
    if (backup.width !== canvas!.width) backup.width = canvas!.width
    if (backup.height !== canvas!.height) backup.height = canvas!.height
    return true
  }
  function showStatic() {
    stage.dataset.render = 'fallback'
    cancelAnimationFrame(frameId)
    frameId = 0
    stopDrag()
  }
  function drawBackup(spin: number, ax: number, ay: number, burst: number, swap: number) {
    if (!backup || !ink) return
    const w = backup.width, h = backup.height
    ink.resetTransform()
    ink.clearRect(0, 0, w, h)
    ink.fillStyle = '#111'
    const c = Math.cos(spin), s = Math.sin(spin)
    const cx = Math.cos(ax), cy = Math.cos(ay), dx = Math.sin(ax), dy = Math.sin(ay)
    const [a, b, d] = weights
    const step = mobile ? 5 : 7
    for (let i = 0; i < points.length; i += 13 * step) {
      const x = a * points[i] + b * points[i + 3] + d * points[i + 6]
      const y = a * points[i+1] + b * points[i+4] + d * points[i+7]
      const z = a * points[i+2] + b * points[i+5] + d * points[i+8]
      const u = c*x - s*y, v = s*x + c*y
      const t = dx*v + cx*z
      const depth = dy*u + cy*t
      const k = 3.8 / (3.8 - depth)
      let screenX = (cy*u - dy*t) * k, screenY = (cx*v - dx*z) * k
      const size = points[i+11], seed = points[i+9]
      const rx = screenX - px, ry = screenY - py
      const pull = paused ? 0 : hover * Math.max(0, 1 - 4*(rx*rx + ry*ry))
      const disperse = .52 * burst + .22 * swap
      screenX += rx * pull * .72 + (seed - .5) * disperse + u * burst * size * .52
      screenY += ry * pull * .72 + (size - .5) * disperse + v * burst * seed * .52
      const edge = Math.max(Math.abs(screenX * sx), Math.abs(screenY * sy))
      if (edge >= 1) continue
      ink.globalAlpha = Math.max(.12, .59 + .4 * depth - points[i+12] * .38) * Math.min(1, (1 - edge) * 6)
      const r = pointScale * (1.04 + .84 * size + .33 * depth)
      ink.fillRect((1 + screenX*sx) * w/2 - r/2, (1 - screenY*sy) * h/2 - r/2, r, r)
    }
    ink.globalAlpha = 1
  }
  function resize() {
    if (!canvas) return
    const w = canvas.clientWidth, h = canvas.clientHeight
    if (!w || !h) return
    const ratio = Math.min(devicePixelRatio || 1, uniforms ? (mobile ? 1.85 : 1.5) : 1.25, 1024 / w)
    const bw = Math.round(w * ratio), bh = Math.round(h * ratio)
    if (canvas.width !== bw) canvas.width = bw
    if (canvas.height !== bh) canvas.height = bh
    if (gl && uniforms) gl.viewport(0, 0, bw, bh)
    else if (!useBackup()) { showStatic(); return }
    const scale = Math.min(w * 1.02, h * 1.07)
    sx = scale / w
    sy = scale / h
    pointScale = ratio * Math.max(.82, scale / (mobile ? 300 : 445)) * 1.26
    dirty = true
    request()
  }
  function draw(now: number) {
    frameId = 0
    if (!visible || document.hidden || (uniforms && gl?.isContextLost())) return
    const dt = Math.min(.05, last ? (now - last) / 1000 : .016)
    const moving = hover > .03 || drag || burst > .001 || burstVelocity > .001 || clock - transitionTime < 1.3
    const interval = uniforms ? (moving ? 16 : 32) : (moving ? 32 : 49)
    if (!dirty && now - last < interval) { if (!paused) request(); return }
    last = now
    if (!paused) clock += dt
    const ease = 1 - Math.exp(-dt * 9)
    px += (tx - px) * ease
    py += (ty - py) * ease
    hover += (hoverGoal - hover) * ease
    if (!drag) {
      yawGoal += velocity * dt
      pitchGoal += inertia * dt
      velocity *= Math.exp(-dt * 4.3)
      inertia *= Math.exp(-dt * 4.3)
    }
    yaw += (yawGoal - yaw) * (drag ? .61 : ease)
    pitch += (pitchGoal - pitch) * (drag ? .61 : ease)
    impulse *= Math.exp(-dt * 5.8)
    // A critically damped impulse is continuous through successive clicks.
    // Restarting a time-based burst at zero caused a visible snap on a second tap.
    const decay = Math.exp(-5.35 * dt)
    const slope = burstVelocity + 5.35 * burst
    burst = (burst + slope * dt) * decay
    burstVelocity = (burstVelocity - 5.35 * slope * dt) * decay
    const t = paused ? 1 : Math.min(1, Math.max(0, (clock - transitionTime) / 1.2))
    const b = t * t * (3 - 2*t)
    weights = previous.map((x, i) => x + ((i === requested ? 1 : 0) - x) * b)
    scrollDepth = paused ? 0 : scrollDepth + (depthTarget - scrollDepth) * ease
    const spin = -.30 + scrollDepth * .58 + clock * .09 + Math.sin(clock * .46) * .035
    const ax = pitch + scrollDepth * .32 + Math.sin(clock * .27) * .17
    const ay = yaw - scrollDepth * .42 + Math.sin(clock * .22) * .36
    swap = paused ? 0 : swap + (Math.sin(t * Math.PI) - swap) * (1 - Math.exp(-dt * 19))
    if (gl && uniforms) {
      gl.clear(gl.COLOR_BUFFER_BIT)
      gl.uniform3f(uniforms.weights, weights[0], weights[1], weights[2])
      gl.uniform2f(uniforms.viewScale, sx, sy)
      gl.uniform2f(uniforms.pointer, px, py)
      gl.uniform1f(uniforms.pointScale, pointScale)
      gl.uniform1f(uniforms.clock, clock)
      gl.uniform1f(uniforms.pitch, ax)
      gl.uniform1f(uniforms.yaw, ay)
      gl.uniform1f(uniforms.spin, spin)
      gl.uniform1f(uniforms.burst, burst)
      gl.uniform1f(uniforms.hover, paused ? 0 : hover)
      gl.uniform1f(uniforms.impulse, paused ? 0 : impulse)
      gl.uniform1f(uniforms.swap, swap)
      gl.drawArrays(gl.POINTS, 0, count)
      if (stage.dataset.render !== 'webgl') stage.dataset.render = 'webgl'
    } else {
      if (!ink || backupLost) { showStatic(); return }
      drawBackup(spin, ax, ay, burst, swap)
      if (stage.dataset.render !== 'canvas') stage.dataset.render = 'canvas'
    }
    dirty = false
    if (!paused) request()
  }
  function request() {
    if (!frameId && !document.hidden && visible) frameId = requestAnimationFrame(draw)
  }
  function scatter(origin?: PointerEvent) {
    if (paused) return
    const now = performance.now()
    if (now - lastBurst >= 115) {
      burstVelocity = Math.max(burstVelocity, 11.8 * Math.max(0, 1 - burst * 1.17))
      lastBurst = now
    }
    const bounds = canvas!.getBoundingClientRect()
    document.dispatchEvent(new CustomEvent('ionfog:burst', { detail: {
      x: origin?.clientX ?? bounds.x + bounds.width / 2,
      y: origin?.clientY ?? bounds.y + bounds.height / 2,
    }}))
    dirty = true
    request()
  }
  function changeShape(index: number) {
    if (requested === index) { scatter(); return }
    previous = [...weights]
    requested = index
    const counter = stage.querySelector('.stage-coordinate')
    if (counter) counter.textContent = '0' + (index + 1) + ' / 03'
    transitionTime = clock
    stage.querySelectorAll<HTMLButtonElement>('[data-shape]').forEach(button => {
      button.setAttribute('aria-pressed', String(Number(button.dataset.shape) === index))
    })
    dirty = true
    request()
  }
  stage.querySelectorAll<HTMLButtonElement>('[data-shape]').forEach(button => {
    button.addEventListener('click', () => changeShape(Number(button.dataset.shape)))
  })
  stage.querySelector('[data-scatter]')?.addEventListener('click', () => {
    if (!paused) scatter()
    else changeShape((requested + 1) % 3)
  })
  function locate(event: PointerEvent) {
    const rect = canvas!.getBoundingClientRect()
    tx = ((event.clientX - rect.left) / rect.width * 2 - 1) / sx
    ty = (1 - (event.clientY - rect.top) / rect.height * 2) / sy
  }
  canvas.addEventListener('pointerenter', e => {
    if (e.isPrimary && !paused && !drag) { locate(e); hoverGoal = 1 }
  })
  canvas.addEventListener('pointermove', (e) => {
    if (!e.isPrimary || paused || (drag && e.pointerId !== heldPointer)) return
    locate(e)
    hoverGoal = 1
    if (drag && !paused) {
      const dx = e.clientX - lastX, dy = e.clientY - lastY
      travel += Math.abs(dx) + Math.abs(dy)
      const elapsed = Math.max(8, e.timeStamp - movedAt)
      const limit = (value: number) => Math.max(-3.4, Math.min(3.4, value))
      velocity = limit(dx * 2.8 / elapsed)
      inertia = limit(dy * 2.2 / elapsed)
      movedAt = e.timeStamp
      yawGoal += dx * .011
      pitchGoal += dy * .01
      lastX = e.clientX
      lastY = e.clientY
    }
  })
  canvas.addEventListener('pointerdown', (e) => {
    if (paused || !e.isPrimary || e.button !== 0 || drag) return
    heldPointer = e.pointerId
    drag = true
    movedAt = e.timeStamp
    velocity = inertia = 0
    lastX = e.clientX
    lastY = e.clientY
    travel = 0
    locate(e)
    hoverGoal = 1
    try { canvas.setPointerCapture(e.pointerId) }
    catch { stopDrag(); return }
    canvas.classList.add('is-dragging')
  })
  function stopDrag() {
    const pointer = heldPointer
    heldPointer = -1
    drag = false
    if (pointer >= 0 && canvas!.hasPointerCapture(pointer)) canvas!.releasePointerCapture(pointer)
    hoverGoal = 0
    canvas!.classList.remove('is-dragging')
  }
  function endDrag(e: PointerEvent) {
    if (!drag || e.pointerId !== heldPointer) return
    const up = e.type === 'pointerup'
    const inside = up && document.elementFromPoint(e.clientX, e.clientY) === canvas
    if (!up || e.timeStamp - movedAt > 72) velocity = inertia = 0
    stopDrag()
    if (inside && e.pointerType === 'mouse') hoverGoal = 1
    if (inside && travel < 7) scatter(e)
  }
  canvas.addEventListener('pointerup', endDrag)
  canvas.addEventListener('pointercancel', endDrag)
  canvas.addEventListener('lostpointercapture', endDrag)
  canvas.addEventListener('pointerleave', () => { if (!drag) hoverGoal = 0 })
  function motionChange() {
    paused = document.documentElement.dataset.motion === 'off'
    if (paused) {
      stopDrag()
      burst = burstVelocity = swap = 0
      transitionTime = -10
      velocity = inertia = impulse = hover = hoverGoal = 0
      yawGoal = yaw
      pitchGoal = pitch
    }
    dirty = true
    request()
  }
  document.addEventListener('ionfog:motion', motionChange)
  addEventListener('scroll', () => {
    const distance = scrollY - lastScrollY
    lastScrollY = scrollY
    if (visible && !paused) sampleDepth()
    if (visible && !paused) impulse = Math.max(-1.15, Math.min(1.15, impulse + distance * .0024))
  }, { passive: true })
  function suspend() {
    stopDrag()
    cancelAnimationFrame(frameId)
    last = frameId = velocity = inertia = impulse = 0
    burst = burstVelocity = swap = 0
  }
  window.addEventListener('blur', () => { velocity = inertia = 0; stopDrag() })
  window.addEventListener('pagehide', suspend)
  window.addEventListener('pageshow', e => { if (e.persisted) resize() })
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) suspend()
    else resize()
  })
  canvas.addEventListener('webglcontextlost', e => {
    e.preventDefault()
    losses++
    suspend()
    uniforms = undefined
    resize()
  })
  canvas.addEventListener('webglcontextrestored', () => {
    // Repeated GPU resets can produce a visible loop. Remain on the lighter
    // renderer for this visit if the device has already failed twice.
    if (!gl || losses > 1) return
    uniforms = prepare(gl, points)
    resize()
  })
  new ResizeObserver(resize).observe(wrap)
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    if (visible) { sampleDepth(); dirty = true; request() }
    else suspend()
  }, { rootMargin: '40px 0px' }).observe(stage)
  resize()
}
document.querySelectorAll<HTMLElement>('[data-particle-stage]').forEach(mountSculpture)
