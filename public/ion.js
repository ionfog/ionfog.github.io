const canvas = document.querySelector('#ion')
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const button = document.querySelector('#motion')
const gl = canvas.getContext('webgl',{alpha:false,antialias:false})
const fragment = `
precision highp float;
uniform vec2 size, pointer;
uniform float time, mobile;
float hash(vec2 p){
 vec3 p3=fract(p.xyx*.1031);
 p3+=dot(p3,p3.yzx+33.33);
 return fract((p3.x+p3.y)*p3.z);
}
float n(vec2 p){
 vec2 i=floor(p),u=fract(p);
 u=u*u*(3.-2.*u);
 return mix(mix(hash(i),hash(i+vec2(1,0)),u.x),mix(hash(i+vec2(0,1)),hash(i+1.),u.x),u.y);
}
float fog(vec2 p){
 float f=0.,a=.5;
 for(int i=0;i<6;i++){
  f+=a*(n(p)-.5);
  p=mat2(1.68,1.19,-1.19,1.68)*p+vec2(5.2,9.8);
  a*=.535;
 }
 return f;
}
mat2 rot(float t){return mat2(cos(t),sin(t),-sin(t),cos(t));}
void main(){
 vec2 uv=gl_FragCoord.xy/size;
 vec2 center=mix(vec2(.728,.46),vec2(.52,.278),mobile);
 vec2 p=(uv-center)*size/min(size.y,size.x*.68)*mix(2.25,1.88,mobile);
 p-=pointer*.053;
 float t=time*.105;
 vec2 q=rot(-.51)*p;
 q.y*=1.37;
 float r=length(q);
 vec2 z=rot(r*2.45-t)*q;
 float a=fog(z*2.1+t*.28);
 float b=fog(z*3.5+4.*a-t*.34);
 float c=fog(z*7.+b*3.+t*.5);
 float d=r-.725+a*.58+b*.21+c*.075;
 float density=exp(-abs(d)*5.2);
 float streak=abs(d+.048*sin(32.*b+9.*c));
 float light=density*(.55+1.45*b+1.1*c)+.46*exp(-abs(d)*56.)+.19*exp(-streak*160.);
 vec3 blue=vec3(.045,.34,1.35),ice=vec3(.21,1.32,1.54),violet=vec3(.67,.21,1.54);
 vec3 tone=mix(mix(blue,ice,smoothstep(-.5,.7,-q.x+2.*a)),violet,smoothstep(-.4,.76,q.x-q.y*.3+b));
 vec3 base=vec3(.018,.026,.058);
 vec3 col=tone*(light+.26*exp(-r*r)*(.75+a))+vec3(.68,.8,1.)*pow(max(light,0.),3.)*.34;
 col+=vec3(.09,.14,.42)*exp(-abs(r-.78)*1.7);
 for(int i=0;i<3;i++){
  vec2 cell=rot(t*.14*float(i+1))*p*(22.+float(i)*17.);
  float h=hash(floor(cell));
  float dst=length(fract(cell)-.5);
  col+=tone*(1.-smoothstep(.0,.066,dst))*step(.82,h)*(.42+1.8*density)*(.8+.2*cos(time+h*80.));
 }
 float mask=mix(smoothstep(.19,.53,uv.x),1.-smoothstep(.45,.65,uv.y),mobile)*smoothstep(.0,.13,uv.y);
 gl_FragColor=vec4(base+col*mask+(hash(gl_FragCoord.xy)-.5)*.029,1.);
}`
function start(){
 if(!gl)throw Error('WebGL unavailable')
 const program=gl.createProgram()
 for(const [type,source] of [[gl.VERTEX_SHADER,'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}'],[gl.FRAGMENT_SHADER,fragment]]){
  const shader=gl.createShader(type)
  gl.shaderSource(shader,source);gl.compileShader(shader)
  if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader))
  gl.attachShader(program,shader)
 }
 gl.linkProgram(program)
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program))
 gl.useProgram(program)
 gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer())
 gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW)
 const attr=gl.getAttribLocation(program,'p')
 gl.enableVertexAttribArray(attr);gl.vertexAttribPointer(attr,2,gl.FLOAT,false,0,0)
 const [size,pointer,time,mobile]=['size','pointer','time','mobile'].map(k=>gl.getUniformLocation(program,k))
 let x=0,y=0,u=0,v=0,last=0,elapsed=0,paused=reduced.matches,visible=true,id
 function frame(now){
  cancelAnimationFrame(id)
  if(!paused&&visible)id=requestAnimationFrame(frame)
  if(now&&now-last<33)return
  const scale=Math.min(devicePixelRatio,1.5,1350/canvas.clientWidth)
  const w=Math.round(canvas.clientWidth*scale),h=Math.round(canvas.clientHeight*scale)
  if(w!==canvas.width||h!==canvas.height){canvas.width=w;canvas.height=h;gl.viewport(0,0,w,h)}
  if(now){elapsed+=Math.min(now-last,60);last=now}
  gl.uniform2f(size,w,h);gl.uniform1f(mobile,canvas.clientWidth<=720?1:0)
  gl.uniform2f(pointer,u+=(x-u)*.08,v+=(y-v)*.08);gl.uniform1f(time,elapsed/1000)
  gl.drawArrays(gl.TRIANGLES,0,3)
  if(button.dataset.paused!==String(paused)){button.dataset.paused=String(paused);button.textContent=paused?'▷  播放离子雾':'Ⅱ  暂停动效'}
 }
 addEventListener('pointermove',e=>{x=e.clientX/innerWidth*2-1;y=1-e.clientY/innerHeight*2})
 button.onclick=()=>{paused=!paused;frame()}
 new ResizeObserver(()=>frame()).observe(canvas)
 new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;frame()}).observe(canvas)
 frame()
}
function fallback(){canvas.hidden=true;button.hidden=true}
canvas.addEventListener('webglcontextlost',fallback)
try{start()}catch(error){console.warn(error);fallback()}
