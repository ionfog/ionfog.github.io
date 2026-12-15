// A monochrome vector field spans the viewport. Input supplies energy to the
// field, so it settles to a clean page when the reader stops moving.
type Ripple = { x: number; y: number; age: number; force: number }
type Body = { x: number; y: number; vx: number; vy: number; mass: number; phase: number }
export function mountFlow(canvasElement: HTMLCanvasElement | null) {
  const ctx = canvasElement?.getContext('2d')
  const coarse = matchMedia('(pointer:coarse)').matches
  let running = true, w = 0, h = 0, frameId = 0, last = 0, clock = 0
  let px = -100, py = -100, targetX = -100, targetY = -100
  let energy = 0, input = 0, speedX = 0, speedY = 0, scrollV = 0, scrollGoal = 0
  let lastY = scrollY, touch = false, hasPointer = false
  let ripples: Ripple[] = []
  let bodies: Body[] = []
  let sampledAt = 0, oldX = 0, oldY = 0

  function resetBody(body: Body) {
    body.x = Math.random() * w
    body.y = Math.random() * h
    body.vx = body.vy = 0
  }
  function resize() {
    if (!canvasElement || !ctx) return
    w = innerWidth
    h = innerHeight
    const ratio = Math.min(devicePixelRatio || 1, coarse ? 1.5 : 1.3, Math.sqrt(5_000_000/(w*h)))
    canvasElement.width = Math.round(w * ratio)
    canvasElement.height = Math.round(h * ratio)
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
    bodies = Array.from({length: coarse ? 185 : 390}, () => {
      const body = {x:0,y:0,vx:0,vy:0,mass:.5+Math.random(),phase:Math.random()*20}
      resetBody(body)
      return body
    })
  }
  function enabled(on: boolean) {
    running = on
    if (!on) {
      cancelAnimationFrame(frameId)
      frameId = 0
      last = speedX = speedY = input = energy = scrollV = scrollGoal = 0
      ripples = []
      ctx?.clearRect(0,0,w,h)
    }
  }
  function point(x: number, y: number, isTouch: boolean) {
    if (!running) return
    const now = performance.now()
    if (hasPointer && now - sampledAt > 4) {
      const dt = Math.max(10, now - sampledAt)
      speedX = Math.max(-1400, Math.min(1400, (x-oldX)/dt*1000))
      speedY = Math.max(-1400, Math.min(1400, (y-oldY)/dt*1000))
    }
    if (!hasPointer) { px = x; py = y; speedX = speedY = 0 }
    targetX = oldX = x
    targetY = oldY = y
    sampledAt = now
    touch = isTouch
    hasPointer = true
    input = Math.min(1.35, .73 + Math.hypot(speedX,speedY)/1700)
    start()
  }
  function leave() { hasPointer = false; input *= .6 }
  function scroll(y: number) {
    const distance = y - lastY
    lastY = y
    if (!running || Math.abs(distance) < .5) return
    if (!hasPointer) { px=targetX=w*.57; py=targetY=h*.52 }
    scrollGoal = Math.max(-1.8, Math.min(1.8, scrollGoal+distance*.006))
    input = Math.max(input,.78+Math.min(.38,Math.abs(distance)*.004))
    start()
  }
  function ripple(x: number, y: number, force: number) {
    if (!running) return
    if (!hasPointer) { px=targetX=x; py=targetY=y }
    input = 1.1
    ripples.push({x,y,age:0,force})
    if (ripples.length>4)ripples.shift()
    start()
  }
  function arrive() {
    if (!running || hasPointer || !ctx) return
    px = w * .64
    py = h * .23
    targetX = w * .57
    targetY = h * .48
    input = 1.16
    scrollGoal = -.7
    start()
  }
  function start() {
    if (!frameId && running && !document.hidden && ctx)frameId=requestAnimationFrame(draw)
  }
  function contours() {
    if (!ctx)return
    const lineCount = Math.round(Math.max(37, Math.min(92, h / (coarse ? 18 : 14))))
    const sample = coarse ? 44 : Math.min(120, Math.max(68, Math.ceil(w / 18)))
    const radius = Math.max(230,Math.min(w*.46,h*.62))
    const r2=radius*radius
    const rise=touch ? .75 : 1
    const direction=Math.atan2(speedY,speedX+.001)
    const overall=Math.min(.63,energy*.54)
    ctx.lineWidth=.64
    for (let line=0;line<lineCount;line++){
      const t=line/(lineCount-1)
      const base=(t*1.45-.225+.011*Math.sin(t*22+clock*.4)*energy)*h
      const band=(line%7)/7
      let closest=1
      ctx.beginPath()
      for(let j=0;j<=sample;j++){
        const u=j/sample
        let xx=(u*1.34-.17)*w
        let yy=base+Math.sin(u*6.3+clock*.22+t*8)*h*.026*energy
        yy+=Math.sin(u*12.7-clock*.32+t*14)*h*.013*energy
        yy+=scrollV*(u-.5)*h*.18
        const dx=xx-px,dy=yy-py
        const influence=Math.exp(-(dx*dx*.84+dy*dy)/r2)
        closest=Math.min(closest,Math.abs(dy)/h)
        const angle=influence*(.8+energy*.40)*rise
        const ca=Math.cos(angle),sa=Math.sin(angle)
        xx=px+dx*ca-dy*sa
        yy=py+dx*sa+dy*ca
        const current=energy*influence
        xx+=Math.sin(u*5.8+t*10+clock*.36)*16*current
        yy+=Math.cos(u*6.1+t*13-clock*.25)*14*current
        yy+=Math.sin(direction)*influence*9
        if(!j)ctx.moveTo(xx,yy)
        else ctx.lineTo(xx,yy)
      }
      // Fine and stronger contours make the same field legible across white,
      // gray panels, black buttons, and text.
      const accent=line%9===0
      const a=(accent ? .70 : .25+band*.21)*overall*(.48+.52*Math.exp(-closest*3.7))
      ctx.strokeStyle='rgba(255,255,255,'+a+')'
      ctx.lineWidth=accent ? 1.06 : .68
      ctx.stroke()
      // The shorter strokes travel along the same paths as the contours.
      if (accent && energy > .08) {
        ctx.setLineDash([Math.max(13, w*.025), w*.38])
        ctx.lineDashOffset = -w*(clock*.19 + t*1.82)
        ctx.strokeStyle = 'rgba(255,255,255,' + Math.min(.64, (energy-.08)*.52) + ')'
        ctx.lineWidth = 1.36
        ctx.stroke()
        ctx.setLineDash([])
      }
    }
  }
  function particles(dt:number) {
    if(!ctx)return
    const r=Math.max(220,Math.min(w*.4,h*.52))
    for(const b of bodies){
      const dx=b.x-px,dy=b.y-py,d=Math.hypot(dx,dy)+1
      const near=Math.exp(-(d*d)/(r*r))
      const noise=Math.sin(b.x*.004+b.phase+clock*.19)+Math.cos(b.y*.006-b.phase-clock*.23)
      const targetVX=(-dy/d*205*near+Math.cos(noise)*18+speedX*.09*near)*energy
      const targetVY=(dx/d*205*near+Math.sin(noise)*18+speedY*.09*near-scrollV*108)*energy
      const lerp=1-Math.exp(-dt*4/b.mass)
      b.vx+=(targetVX-b.vx)*lerp
      b.vy+=(targetVY-b.vy)*lerp
      b.x+=b.vx*dt; b.y+=b.vy*dt
      if(b.x < -30 || b.x>w+30 || b.y< -30 || b.y>h+30){resetBody(b);continue}
      const speed=Math.hypot(b.vx,b.vy)
      ctx.strokeStyle='rgba(255,255,255,'+Math.min(.78,energy*(.16+near*.54))+')'
      ctx.lineWidth=(.6+b.mass*.4)
      ctx.beginPath()
      ctx.moveTo(b.x,b.y)
      ctx.lineTo(b.x-b.vx*.054,b.y-b.vy*.054)
      ctx.stroke()
      if(near>.25 && speed>36){
        ctx.fillStyle='rgba(255,255,255,'+energy*.75+')'
        const size=.6+b.mass*.6
        ctx.fillRect(b.x,b.y,size,size)
      }
    }
  }
  function draw(now:number) {
    frameId=0
    if(!running||document.hidden||!ctx)return
    const interval = !coarse && (input>.4 || ripples.length) && w*h<3100000 ? 15 : 30
    if(now-last<interval){start();return}
    const dt=Math.min(.05,last?(now-last)*.001:.016)
    last=now
    clock+=dt
    input*=Math.exp(-dt*3.7)
    const ease=1-Math.exp(-dt*8)
    energy+=(input-energy)*(input>energy?ease:dt*2.25)
    px+=(targetX-px)*ease
    py+=(targetY-py)*ease
    scrollV+=(scrollGoal-scrollV)*ease
    scrollGoal*=Math.exp(-dt*4)
    speedX*=Math.exp(-dt*2.4);speedY*=Math.exp(-dt*2.4)
    ctx.clearRect(0,0,w,h)
    contours()
    particles(dt)
    for(const wave of ripples){
      wave.age+=dt
      const t=Math.min(1,wave.age/1.45)
      const max=Math.hypot(w,h)*.8*wave.force
      const radius=(1-Math.pow(1-t,2.5))*max
      const alpha=(1-t)**1.5
      const count=coarse?11:17
      for(let i=0;i<count;i++){
        const rr=Math.max(1,radius+i*(2.5+radius*.006))
        ctx.beginPath()
        ctx.ellipse(wave.x,wave.y,rr,rr*(.82+Math.sin(clock*.7)*.06),-.15,0,Math.PI*2)
        ctx.strokeStyle='rgba(255,255,255,'+alpha*(i===0?.68:.21*(1-i/count))+')'
        ctx.lineWidth=i===0?Math.max(1,5*(1-t)):Math.max(.5,1.4*(1-t))
        ctx.stroke()
      }
    }
    ripples=ripples.filter(r=>r.age<1.45)
    if(energy>.008||input>.008||Math.abs(scrollV)>.008||ripples.length)start()
    else { ctx.clearRect(0,0,w,h);last=0 }
  }
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden){cancelAnimationFrame(frameId);frameId=0;ctx?.clearRect(0,0,w,h)}
    else {last=0;start()}
  })
  resize()
  return {point,leave,scroll,ripple,resize,enabled,arrive}
}
