// The advancing front displaces the same paths that follow the pointer and
// the wheel. Shorter, finer caustics form near the point of contact.
const TAU = Math.PI * 2
const clamp = (n: number, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, n))
const follow = (dt: number, rate: number) => 1 - Math.exp(-dt * rate)
const fract = (n: number) => n - Math.floor(n)
type Pulse = {
  x: number; y: number; age: number; force: number; phase: number
  radius: number; width: number; power: number; reach: number
}

function advancePulse(p: Pulse, dt: number) {
  p.age += dt
  const t = clamp(p.age / 1.45)
  p.radius = p.reach * (1 - (1 - t) ** 2.15)
  p.width = 40 + 72 * t
  p.power = p.force * Math.min(1, t * 16) * (1 - t) ** 1.65
}

function contact(ctx: CanvasRenderingContext2D, p: Pulse, size: number, compact: boolean) {
  const t = clamp(p.age / 1.17)
  if (t >= 1) return
  const rise = Math.min(1, t * 22)
  const strength = Math.min(1, p.force)
  const scale = size * (.72 + .28 * p.force)
  const radius = 7 + scale * (1 - (1 - t) ** 2.6)
  const fade = (1 - t) ** 1.56 * rise * (.12 + .88 * strength)
  const twist = p.phase + .26 * Math.sin(t * 3.2)
  const points = compact ? 104 : 156
  const layers = compact ? 17 : 25
  ctx.save()
  ctx.translate(p.x, p.y)
  ctx.rotate(twist)
  const gradient = ctx.createLinearGradient(-radius, 0, radius, 0)
  gradient.addColorStop(0, 'rgba(255,255,255,.94)')
  gradient.addColorStop(.31, 'rgba(255,255,255,.19)')
  gradient.addColorStop(.62, 'rgba(255,255,255,.63)')
  gradient.addColorStop(.86, 'rgba(255,255,255,.25)')
  gradient.addColorStop(1, 'white')
  ctx.strokeStyle = gradient
  for (let i = 0; i < layers; i++) {
    const u = i / (layers - 1)
    const delay = u * .078
    const f = clamp((t - delay) / (1 - delay))
    if (!f) continue
    const r = 7 + scale * (1 - (1 - f) ** 2.6) * (1 - .37 * u)
    const fold = Math.sin(u * Math.PI)
    const amplitude = (.084 + .12 * fold) * Math.min(1, f * 9)
    const phase = 5.2 * u + f * 4.1
    ctx.beginPath()
    for (let j = 0; j <= points; j++) {
      const a = TAU * j / points
      const ripple = .78 * Math.sin(a * 3 + phase) + .31 * Math.sin(a * 5 - phase * .77)
        + .15 * Math.cos(8 * a + 5 * u + t * 3.5)
      const d = r * (1 + amplitude * ripple)
      const x = d * Math.cos(a)
      const y = d * Math.sin(a) * (1 - .082 * fold)
      if (j === 0) ctx.moveTo(x, y)
      else ctx.lineTo(x, y)
    }
    ctx.closePath()
    ctx.globalAlpha = clamp(fade * (.38 + .53 * fold + .21 * Math.cos(u * TAU * 2)) * Math.min(f * 27, 1))
    ctx.lineWidth = .67 + .29 * fold
    ctx.stroke()
  }
  ctx.fillStyle = 'white'
  // Small bright and dark grains separate from the rim at different speeds.
  const motes = compact ? 96 : 180
  for (let j = 0; j < motes; j++) {
    const seed = fract(j * .754877666 + .81)
    const drift = fract(j * .56984029)
    const f = clamp((t - drift * .085) / (.51 + seed * .44))
    if (f === 0 || f === 1) continue
    const a = j * 2.399963 + .84 * f + .21 * Math.sin(j * 7.2)
    const d = scale * (.34 + 1.19 * seed) * (1 - (1 - f) ** 2.65)
    const len = (.49 + drift * .77 + (1 - f) ** 3 * 1.22) * (.5 + strength * .5)
    ctx.globalAlpha = clamp(.96 * Math.sin(Math.PI * Math.sqrt(f)) * (.26 + .74 * seed) * strength)
    ctx.beginPath()
    ctx.ellipse(Math.cos(a) * d, Math.sin(a) * d, len, .34 + seed * .36, a + 1.12 + drift * .48, 0, TAU)
    ctx.fill()
  }
  if (t < .28) {
    ctx.globalAlpha = .58 * strength * rise * (1 - t / .28) ** 2
    ctx.beginPath()
    ctx.arc(0, 0, 2 + 7 * (1 - (1 - t / .28) ** 3), 0, TAU)
    ctx.lineWidth = .9
    ctx.stroke()
  }
  ctx.restore()
}

export function mountFlow(canvas: HTMLCanvasElement | null) {
  const ctx = canvas?.getContext('2d')
  const coarse = matchMedia('(pointer: coarse)').matches
  let running = false, lost = false
  let pixelRatio = 0
  let w = 0, h = 0, short = 0, frame = 0, previous = 0
  let time = 0, phase = 0, travel = 0
  let lastY = window.scrollY, distance = 0, speed = 0, wheel = 0
  let px = 0, py = 0, targetX = 0, targetY = 0
  let input = 0, pressure = 0, energy = 0, aim = 0, lastPoint = 0
  let priorX = 0, priorY = 0, tilt = 0, bend = 0
  let lastPulse = -1000
  const pulses: Pulse[] = []
  let columns = 0, rows = 0
  let xs = new Float32Array(0), ys = new Float32Array(0)
  let pen: CanvasGradient | undefined
  let reducedQuality = false, slowFrames = 0

  function resize() {
    if (!ctx || !canvas || lost || !running) return
    const width = Math.max(1, document.documentElement.clientWidth)
    const height = Math.max(1, innerHeight)
    const ratio = Math.min(devicePixelRatio || 1, coarse ? 1.7 : 1.4, Math.sqrt(3_700_000 / (width * height)))
    if (w === width && h === height && pixelRatio === ratio && pen) return
    pixelRatio = ratio
    const scaleX = w ? width / w : 1
    const scaleY = h ? height / h : 1
    px *= scaleX; py *= scaleY
    targetX *= scaleX; targetY *= scaleY
    w = width; h = height; short = Math.min(w, h)
    const bw = Math.max(1, Math.round(w * ratio)), bh = Math.max(1, Math.round(h * ratio))
    if (canvas.width !== bw) canvas.width = bw
    if (canvas.height !== bh) canvas.height = bh
    ctx.setTransform(canvas.width / w, 0, 0, canvas.height / h, 0, 0)
    pen = ctx.createLinearGradient(0, 0, w, 0)
    // Keep the margins bold and leave the centre light enough for text.
    for (const [stop, a] of [[0,1],[.12,.83],[.33,.42],[.54,.64],[.72,.45],[.91,.87],[1,1]]) {
      pen.addColorStop(stop, 'rgba(255,255,255,' + a + ')')
    }
    columns = Math.ceil(clamp(w / 13, 50, 156))
    rows = Math.ceil(clamp(h / (coarse ? 14 : 10.8), 52, 113))
    xs = new Float32Array(columns + 1)
    ys = new Float32Array(columns + 1)
  }

  function schedule() {
    if (running && ctx && !lost && !frame && !document.hidden) frame = requestAnimationFrame(draw)
  }
  // A context reset drops the transform without changing the CSS size.
  // Always clear every physical pixel, even on the last frame before idle.
  function erase() {
    if (!ctx || !canvas || lost) return
    ctx.resetTransform()
    ctx.clearRect(0, 0, canvas.width, canvas.height)
  }
  function clear() {
    cancelAnimationFrame(frame)
    frame = previous = energy = aim = pressure = input = speed = distance = wheel = 0
    lastPoint = 0
    pulses.length = 0
    slowFrames = tilt = bend = 0
    reducedQuality = false
    erase()
  }
  function enabled(on: boolean) {
    running = on
    lastY = scrollY
    if (on) resize()
    else clear()
  }

  function point(x: number, y: number, touch: boolean) {
    if (!running || lost) return
    const now = performance.now()
    const elapsed = now - lastPoint
    const fresh = !lastPoint || elapsed > 270
    if (fresh && !pressure) { px = x; py = y }
    if (!fresh && elapsed < 4) return
    const dx = x - priorX, dy = y - priorY
    const velocity = fresh ? 0 : Math.hypot(dx, dy) / Math.max(7, elapsed)
    targetX = priorX = x
    targetY = priorY = y
    lastPoint = now
    tilt = fresh ? 0 : clamp((dx - dy * .3) / (elapsed * 2.3), -1, 1)
    input = Math.max(input, (touch ? .32 : .48) + .54 * Math.tanh(velocity * .95))
    schedule()
  }
  function leave() { lastPoint = 0; input *= .4 }
  function scroll(y: number) {
    if (running && !lost) {
      distance += y - lastY
      if (distance) schedule()
    }
    lastY = y
  }
  function ripple(x: number, y: number, force: number) {
    if (!running || lost) return
    const now = performance.now()
    if (now - lastPulse < 82) return
    const close = now - lastPulse < 235
    lastPulse = now
    phase += 2.399963
    const reach = Math.min(Math.hypot(w, h) * .69, short * 1.52)
    pulses.push({
      x, y, age: 0, phase, radius: 0, width: 38, power: 0,
      reach: reach * (.77 + .23 * force), force: close ? force * .72 : force,
    })
    // Keep just the two latest waves. A click storm must not build a queue.
    if (pulses.length > 2) pulses.shift()
    aim = Math.max(aim, .85 * Math.min(force, 1))
    schedule()
  }
  function arrive() {
    if (!running || lost || lastPoint) return
    px = targetX = w * .67
    py = targetY = h * .4
    aim = .64
    schedule()
  }

  function ribbons(c: CanvasRenderingContext2D) {
    const scroll = Math.abs(wheel)
    const spread = Math.max(155, short * .46)
    const radius2 = spread * spread
    const span = short * (.16 + .08 * scroll)
    const offset = time * .56 + travel * 1.65
    const turns = .56 + .18 * bend
    const density = reducedQuality ? .6 : .9
    const count = rows
    const steps = Math.round(columns * density)
    const strength = clamp(energy)
    const scale = (coarse ? .8 : .94) * strength
    const pointer = pressure * (1 - .46 * scroll)
    const pulseCount = pulses.length
    const phaseY = Math.sin(travel * .64) * .088
    const drift = offset * .067
    for (let i = 0; i <= count; i++) {
      const v = i / count
      const y = (v * 1.6 - .3) * h
      const curl = .025 * Math.sin(13 * v + offset * .71)
      const crest = .5 + .5 * Math.cos(14 * v - offset * .62)
      const accent = i % 8 === 2
      const depth = .105 + .18 * crest * crest + (accent ? .108 : 0)
      const slope = wheel * (v - .5) * .54
      const r = v * TAU + phaseY
      for (let j = 0; j <= steps; j++) {
        const u = j / steps
        const x0 = (u * 1.48 - .24) * w
        // Compress adjacent strands into pleats without a mechanical grid.
        const fold = Math.sin(7.3 * u + 1.75 * r + offset)
        const creases = Math.sin(4.75 * u - r * 1.42 + .46 * offset + fold * .37)
        const x1 = x0 + span * (.16 * fold + slope) * strength
        const y1 = y + h * curl * strength + span * (
          (.45 * fold + .46 * creases) * strength
          + wheel * (.94 * (u - .5) + .28 * Math.sin(4.62 * u + r + offset))
          + .17 * Math.sin(3.8 * u + r * 2.3 - time * .63) * strength
        )
        const dx = x1 - px, dy = y1 - py
        const near = Math.exp(-(dx * dx + dy * dy) / radius2)
        const angle = turns * near * pointer
        const cs = Math.cos(angle), sn = Math.sin(angle)
        const spreadOut = 1 + .47 * near * pointer
        let x = px + (dx * cs - dy * sn) * spreadOut
        let yy = py + (dx * sn + dy * cs) * spreadOut
        for (let k = 0; k < pulseCount; k++) {
          const p = pulses[k]
          const a = x - p.x, b = yy - p.y
          const d = Math.sqrt(a * a + b * b) + .001
          const t = (d - p.radius) / p.width
          if (t > 2.7 || t < -3.2) continue
          const impulse = p.power * Math.exp(-t * t * .83) * Math.cos(t * 1.95)
          const displacement = 34 * impulse / (d + 16)
          x += (a - b * .41) * displacement
          yy += (b + a * .41) * displacement
        }
        xs[j] = x
        ys[j] = yy
      }
      // Quadratic interpolation keeps even tight turns and high-DPI edges smooth.
      c.beginPath()
      c.moveTo(xs[0], ys[0])
      for (let k = 1; k < steps; k++) {
        c.quadraticCurveTo(xs[k], ys[k], .5 * (xs[k] + xs[k+1]), .5 * (ys[k] + ys[k+1]))
      }
      c.lineTo(xs[steps], ys[steps])
      c.globalAlpha = clamp(depth * scale)
      c.strokeStyle = pen || 'white'
      c.lineWidth = accent ? 1.1 : .76
      c.stroke()
      // Sparse tapered highlights move along the lines, with direction and
      // speed inherited from the wheel. No per-frame random positions.
      c.fillStyle = 'white'
      if (i % 3 === 1) {
        const start = fract(v * 21.763 + drift * (1.2 + crest * .5) + travel * .058)
        for (let n = 0; n < 4; n++) {
          const s = fract(start + n * .25)
          const t = s * steps
          const index = Math.floor(t)
          const a = xs[index], b = ys[index], dx = xs[index + 1] - a, dy = ys[index + 1] - b
          const length = .65 + (n === 0 ? 3.1 : .7) * (.9 + scroll)
          const opacity = strength * (n === 0 ? .67 : .42) * (.63 + .37 * crest)
          c.globalAlpha = clamp(opacity)
          c.beginPath()
          c.ellipse(a + dx * (t - index), b + dy * (t - index), length, .77, Math.atan2(dy, dx), 0, TAU)
          c.fill()
        }
      }
    }
    c.globalAlpha = 1
  }

  function draw(now: number) {
    frame = 0
    if (!canvas || !ctx || !running || lost || document.hidden) return
    const elapsed = previous ? (now - previous) / 1000 : .016
    if (elapsed < .013) { schedule(); return }
    // Keep strand positions stable, reducing path samples on slower frames.
    slowFrames = clamp(slowFrames + (elapsed > .028 ? 1 : -.33), 0, 8)
    if (slowFrames > 6) reducedQuality = true
    if (elapsed > .45) { clear(); return }
    const dt = Math.min(elapsed, .09)
    previous = now
    time += dt
    const yDelta = clamp(distance, -h * .35, h * .35)
    distance = 0
    const raw = Math.tanh(yDelta / (dt * Math.max(1000, h * 1.85)))
    speed += (raw - speed) * follow(dt, raw === 0 ? 11 : 23)
    wheel += (speed - wheel) * follow(dt, speed * wheel < 0 ? 22 : 12)
    travel += wheel * dt * 2.3
    px += (targetX - px) * follow(dt, 15)
    py += (targetY - py) * follow(dt, 15)
    bend += (tilt - bend) * follow(dt, 8)
    tilt *= Math.exp(-dt * 4)
    pressure += (input - pressure) * follow(dt, input > pressure ? 14 : 4.5)
    input *= Math.exp(-dt * 5.3)
    const flow = Math.pow(Math.abs(wheel), .56)
    const desired = Math.max(aim, flow, pressure)
    energy += (desired - energy) * follow(dt, desired > energy ? 18 : 4.8)
    aim *= Math.exp(-dt * 3.7)
    erase()
    ctx.setTransform(canvas.width / w, 0, 0, canvas.height / h, 0, 0)
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    ctx.globalAlpha = 1
    for (let i = pulses.length - 1; i >= 0; i--) {
      advancePulse(pulses[i], elapsed)
      if (pulses[i].age >= 1.45) pulses.splice(i, 1)
    }
    if (energy > .008) ribbons(ctx)
    const size = clamp(short * .29, 105, 234)
    for (const p of pulses) contact(ctx, p, size, coarse || reducedQuality || pulses.length > 1)
    if (energy > .008 || pressure > .008 || Math.abs(wheel) > .001 || pulses.length) {
      schedule()
    } else {
      clear()
    }
  }

  canvas?.addEventListener('contextlost', () => {
    // Allow the browser's default 2D restoration. Hide the old bitmap until
    // the backing store, gradient and scale have all been rebuilt.
    lost = true
    canvas.hidden = true
    pen = undefined
    clear()
  })
  canvas?.addEventListener('contextrestored', () => {
    lost = false
    lastY = scrollY
    resize()
    clear()
    canvas.hidden = false
  })
  function resume() {
    lastY = scrollY
    resize()
    clear()
  }
  window.addEventListener('pagehide', clear)
  window.addEventListener('pageshow', e => { if (e.persisted) resume() })
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) clear()
    else resume()
  })
  return { point, leave, scroll, ripple, resize, enabled, arrive }
}
