const canvas=document.querySelector('#ridge'), ctx=canvas.getContext('2d')
let seed=312
function random(){seed=seed*16807%2147483647;return seed/2147483647}
const grid=Float32Array.from({length:65536},random)
function noise(x,y){
 let a=Math.floor(x),b=Math.floor(y)*256,i=a+b
 let u=x-a,v=y-b/256
 u=u*u*(3-2*u);v=v*v*(3-2*v)
 return (grid[i&65535]*(1-u)+grid[i+1&65535]*u)*(1-v)+(grid[i+256&65535]*(1-u)+grid[i+257&65535]*u)*v
}
function ridge(x,y,count){
 let s=0,w=.55
 for(let i=0;i<count;i++){s+=w*(noise(x,y)-.5);w*=.56;x=x*2.13+19;y=y*2.1+5}
 return s
}
function paint(){
 seed=912
 const W=canvas.width=Math.min(1920,Math.round(canvas.clientWidth*1.6)),H=canvas.height=Math.round(W*canvas.clientHeight/canvas.clientWidth)
 const img=ctx.createImageData(W,H),p=img.data, mobile=canvas.clientWidth<=720
 const cx=W*(mobile?.73:.739),cy=H*(mobile?.60:.385),radius=Math.min(W*.128,H*.219)
 const levels=[.57,.65,.71,.79,.91,1.01]
 for(let X=0;X<W;X++){
 let x=X/W
 let edges=levels.map((l,i)=>{
 let crest=Math.max(0,1-Math.abs(x-[.94,.74,.61,.85,.96,.42][i])*(i==1?5:3.8))
 let h=l-crest*(i==1?.205:.14)+ridge(x*10,14*i,10)*.27
 return (mobile?.41+h*.59:h)*H
 })
 for(let Y=0;Y<H;Y++){
 let y=Y/H,k=(Y*W+X)*4
 let d=Math.hypot(X-cx,Y-cy)/radius
 let fog=ridge(x*4+1,y*6,5),l=16+Math.max(0,1-Math.abs(y-(mobile?.78:.61))*1.62+fog*.42)**2*192
 let r=l,g=l,b=l+1
 if(d<1){r=255;g=76+18*(cy-Y)/radius;b=32}
 for(let i=5;i>=0;i--){
 let h=(Y-edges[i])/H
 if(h<0)continue
 let tex=ridge(x*74+y*9,y*9+i,5),mist=ridge(x*6,y*23+i,4)
 r=g=b=[122,72,50,30,17,11][i]+tex*([34,78,55,35,22,12][i])+Math.max(0,h*4+mist*.48)*[119,140,106,61,20,0][i]
 break
 }
 let opacity=mobile?Math.min(1,Math.max(0,(y-.365)*5)):Math.min(1,Math.max(0,(x-.22)*2.1+y*.30))
 opacity=opacity*opacity*(3-2*opacity)*Math.min(1,(1-y)*9)
 let grain=(random()-.5)*(6+opacity*26)
 p[k]=14+(r-14)*opacity+grain;p[k+1]=15+(g-15)*opacity+grain;p[k+2]=17+(b-17)*opacity+grain;p[k+3]=255
 }
 }
 ctx.putImageData(img,0,0)
}
paint()
let timer
window.addEventListener('resize',()=>{clearTimeout(timer);timer=setTimeout(paint,240)})
