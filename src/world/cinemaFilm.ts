// Night Flight. Every layer returns to its first position after one revolution.
// All motion is a function of the playhead, including the paper plane's wake.
export const filmDuration=48
const {sin,cos,PI}=Math, tau=PI*2
const wrap=(v:number,n:number)=>(v%n+n)%n
const noise=(i:number)=>wrap(sin(i*593.1)*3214,1)

export function drawFilm(c:CanvasRenderingContext2D,seconds:number):void{
  const t=wrap(seconds,filmDuration),a=t*tau/filmDuration
  const night=(1-cos(a-.68))*.5
  const rise=230*Math.pow((1+cos(a-4.45))*.5,14)
  const sea=373+rise+14*sin(a*3)
  function rect(color:string,x:number,y:number,w:number,h:number){
    c.fillStyle=color
    c.fillRect(x,y,w,h)
  }
  function oval(color:string,x:number,y:number,w:number,h=w){
    c.fillStyle=color
    c.beginPath()
    c.ellipse(x,y,w,h,0,0,tau)
    c.fill()
  }
  function poly(color:string,...p:number[]){
    c.fillStyle=color
    c.beginPath()
    for(let i=0;i<p.length;i+=2)c.lineTo(p[i]!,p[i+1]!)
    c.fill()
  }
  function glow(x:number,y:number,r:number,color:string){
    const g=c.createRadialGradient(x,y,0,x,y,r)
    g.addColorStop(0,color)
    g.addColorStop(1,color.slice(0,7)+'00')
    c.fillStyle=g
    c.fillRect(x-r,y-r,r*2,r*2)
  }
  function star(x:number,y:number,r:number){
    poly('#fff6cd',x-r,y,x-r*.2,y-r*.25,x,y-r*1.4,x+r*.2,y-r*.25,x+r,y,x+r*.2,y+r*.25,x,y+r*1.4,x-r*.2,y+r*.25)
  }
  c.save()
  const sky=c.createLinearGradient(0,0,0,sea)
  sky.addColorStop(0,'#2b3268')
  sky.addColorStop(.48,'#df7276')
  sky.addColorStop(1,'#ffdb92')
  c.fillStyle=sky
  c.fillRect(0,0,960,540)
  const dusk=c.createLinearGradient(0,0,0,sea)
  dusk.addColorStop(0,'#080f34')
  dusk.addColorStop(.56,'#254583')
  dusk.addColorStop(.88,'#8c6eaf')
  dusk.addColorStop(1,'#ffaba0')
  c.globalAlpha=night
  c.fillStyle=dusk
  c.fillRect(0,0,960,540)
  for(let i=1;i<144;i++){
    const x=wrap(noise(i)*1024-t*1024/48,1024)-32,y=noise(i+149)*(sea-110)
    const r=1.4+.6*sin(3*a+i)
    if(i%9===0)star(x,y,3*r)
    else rect('#fff6cd',x,y,r,r)
  }
  c.globalAlpha=1
  const moonX=536+286*sin(a+1.48), moonY=sea-70-night*223-rise*.76
  glow(moonX,moonY,200,'#ffcc7e90')
  oval('#fff6cc',moonX,moonY,62)
  for(let i=0;i<10;i++){
    const x=wrap(317*i-1600*t/48,1600)-320,y=sea-234+sin(9*i)*97
    oval('#ffcfb52e',x,y,130,4)
    oval('#ffcfb52e',x+56,y-8,37,6)
    oval('#ffcfb542',x+68,y+12,71,2)
  }
  // Receding headlands beyond the water.
  for(let j=0;j<2;j++){
    const shift=2*tau*t*(j+1)/48
    c.beginPath()
    c.moveTo(0,sea)
    for(let x=0;x<=960;x+=16){
      const phase=shift+x*.009
      c.lineTo(x,sea-70+30*j+32*sin(phase)+13*cos(phase*3)+7*sin(7*phase))
    }
    c.lineTo(960,sea)
    c.fillStyle=j?'#242653':'#544372ae'
    c.fill()
  }
  const water=c.createLinearGradient(0,sea,0,sea+178)
  water.addColorStop(0,'#af7795')
  water.addColorStop(.35,'#405782')
  water.addColorStop(1,'#112446')
  c.fillStyle=water
  c.fillRect(0,sea,960,200)
  for(let i=0;i<88;i++){
    const x=wrap(131*i-t*64,1024)-60,y=noise(i)*175
    rect('#ffecbf4d',x,sea+y,8+28*noise(i+7),2)
    if(i<22)rect('#ffdc9d99',moonX-29+23*sin(i*11+a*7),sea+i*7,30+23*cos(i*12+a*6),3)
  }

  // Lanterns along the coast.
  for(let i=0;i<2;i++){
    const shore=wrap(2400+i*3750-t*150,7200)-750
    if(shore< -650 || shore>1650)continue
    oval('#173452',shore,sea+28,615,99)
    for(let j=0;j<28;j++){
      const x=shore-514+j*38,y=sea+18-66*sin(PI*j/28)-noise(j+8)*32
      rect(j%2?'#31335c':'#182744',x,y,45,56)
      poly('#141d3b',x-5,y+1,x+20,y-18,x+50,y+1)
      for(let k=0;k<3;k++)if(noise(k*31+j)>.27)rect('#ffc66b',x+7+k*11,y+9,5,10)
      if(j%4===0)glow(x+18,y+14,34,'#ff9d494d')
    }
    oval('#111f3b',shore,sea+52,613,33)
  }
  // Beacon and its slowly sweeping beam.
  const beacon=690+(24-t)*145
  if(beacon>-700 && beacon<1660){
    c.save()
    c.translate(beacon,sea+66)
    poly('#142443',-268,0,-198,-40,-130,-49,-82,-88,-42,-94,25,-116,104,-86,138,-50,173,-58,262,0)
    poly('#253957',-198,-40,-82,-88,-50,-96,-111,-43,-42,-70,-79,-23)
    poly('#ffdab1',-43,-91,-23,-253,23,-253,43,-91)
    poly('#ce534c',-31,-189,-27,-222,27,-222,31,-189)
    poly('#ce534c',-39,-125,-35,-157,35,-157,39,-125)
    poly('#291e545c',10,-253,23,-253,43,-91,16,-91)
    rect('#212446',-35,-260,70,10)
    rect('#212446',-24,-292,48,33)
    rect('#ffbf4f',-18,-290,36,29)
    poly('#ef7557',-34,-291,0,-317,34,-291)
    rect('#312041',-2,-330,4,18)
    for(let i=0;i<2;i++)rect('#fff29d',-8,-181+65*i,11,17)
    const sweep=cos(a*6)
    poly('#ffea9e28',0,-284,660*sweep,-373,660*sweep,-232,0,-269)
    glow(0,-275,102,'#ffd66aea')
    oval('#fffbd2',0,-275,12)
    c.restore()
  }

  // A leafy ridge passes close to the camera just beyond the studio.
  const ridge=wrap(1050-t*180,8640)
  for(let row=0;row<3;row++){
    for(let i=0;i<34;i++){
      const x=wrap(ridge+i*90+32*row,8640)-2010
      if(x< -140||x>1100)continue
      const y=434+cos(i)*34+78*noise(i+13*row)+row*58
      if(!row && i%4===1){
        // Palms leaning over the water.
        c.save()
        c.translate(x,y-183)
        poly('#133c4a',0,0,21,100,3,100,-6,0)
        for(let j=0;j<7;j++){
          c.rotate(.87)
          const r=47+noise(j+i)*39
          poly('#133c4a',0,0,r*.5,-16,r*.8,-10,r,5,r*.51,-4,r*.42,2)
        }
        c.restore()
      }
      oval(row===0?'#10515b':row===1?'#102a40':'#0a1a34',x,y,82+40*noise(i+2),124)
    }
  }
  // Slide through the window twice, meeting the same frame at the loop seam.
  if(t<5 || t>43){
    const move=(t<5?t:t-48)*244
    c.save()
    c.translate(-move,0)
    for(const x of [10,939]){
      rect('#693436',x-36,0,72,540)
      rect('#e48b56',x-24,0,48,540)
      rect('#472433',x-17,0,34,540)
    }
    rect('#ffad62',0,471,960,15)
    rect('#341b32',0,486,960,54)
    rect('#2a1933',0,0,960,42)
    rect('#8a4140',0,42,960,9)
    for(const x of [82,847]){
      rect('#301a31',x,36,5,108)
      poly('#57243b',x-50,163,x-16,106,x+16,106,x+50,163)
      oval('#ffc863',x,163,50,8)
      glow(x,170,111,'#ffae42cc')
    }
    for(let i=0;i<4;i++)rect(i%2?'#ab4646':'#3e263d',70+i*8,450-i*24,164,23)
    for(let i=0;i<6;i++)oval('#12243b',854+54*sin(i),365+37*cos(i*2),22,60)
    poly('#954042',789,386,919,386,901,471,807,471)
    c.restore()
  }

  function flight(u:number){
    return {x:417+89*sin(u*2),y:238+62*cos(u*3)+34*sin(u*7)}
  }
  for(let i=1;i<=30;i++){
    const tail=flight(a-i*.009)
    const x=tail.x-13*i,y=tail.y+i*.4*sin(8*a+i)
    c.globalAlpha=1-i/31
    if(i%5===0)star(x,y,5)
    else oval('#ffdb78',x,y,4-i*.09)
  }
  c.globalAlpha=1
  const {x,y}=flight(a)
  c.translate(x,y)
  c.rotate(-.31*sin(a*3)+.23*cos(a*7)-.11)
  const size=1+.2*cos(a*2)
  c.scale(size,size)
  glow(0,0,120,'#ffa02db3')
  poly('#fdb62c',-87,-48,92,-6,-28,14)
  poly('#a94b22',-28,14,-31,54,92,-6)
  poly('#ffd043',-31,54,-6,24,92,-6)
  poly('#fff4ad',-90,10,92,-6,-15,33)
  poly('#ffdb5b',-90,10,-15,33,-31,32)
  c.restore()
}
