// Bonuses count as the following deliveries arrive. The tenth frame scores
// its own fill balls directly, without creating another frame.
export function scoreBowling(rolls:readonly number[]){
  let score=0,i=0
  for(let frame=1;frame<=9;frame++){
    const first=rolls[i++]
    if(first===undefined)return {score,frame,remaining:10,over:false}
    score+=first
    if(first===10){
      score+=(rolls[i]??0)+(rolls[i+1]??0)
    }else{
      const second=rolls[i++]
      if(second===undefined)return {score,frame,remaining:10-first,over:false}
      score+=second
      if(first+second===10)score+=rolls[i]??0
    }
  }
  const first=rolls[i]??0,second=rolls[i+1]??0,third=rolls[i+2]??0
  const over=rolls.length-i>=(first+second>=10?3:2)
  const standing=10-(first===10?0:first)-second
  const remaining=(standing||10)-third
  return {score:score+first+second+third,frame:10,remaining,over}
}

const hz=120,settled=222
function rack(){
  const pins=[]
  for(let row=0;row<4;row++)for(let j=0;j<=row;j++){
    pins.push({cx:.37*(j-row/2),cz:-2.5-.37*row*Math.sqrt(.75),
      vx:0,vz:0,fall:0,yaw:0,spin:0,visible:true,
      // The impact moves the body centre. The mesh pivots at its foot.
      get x(){return this.cx-.25*Math.sin(this.fall)*Math.sin(this.yaw)},
      get z(){return this.cz-.25*Math.sin(this.fall)*Math.cos(this.yaw)},
    })
  }
  return pins
}
type Pin=ReturnType<typeof rack>[number]
const start={x:0,z:1.05,vx:0,vz:0,visible:true,gutter:false}

// A heavier ball loses less speed than a pin. Keep a light brush below
// the tipping threshold from sliding a standing pin out of its spot.
function contact(a:typeof start|Pin,b:Pin){
  const ball='gutter' in a
  const dx=b.cx-(ball?a.x:a.cx),dz=b.cz-(ball?a.z:a.cz)
  const reach=ball ? .269 : .228+.075*Math.sin(a.fall)
  const d=Math.hypot(dx,dz)
  if(d>reach || !d)return
  const nx=dx/d,nz=dz/d
  const speed=(a.vx-b.vx)*nx+(a.vz-b.vz)*nz
  if(speed<=0)return
  const impulse=speed*(ball?1.25:.81)
  const recoil=ball ? .23 : 1
  a.vx-=nx*impulse*recoil
  a.vz-=nz*impulse*recoil
  if(!b.spin && impulse<1.2)return
  b.vx+=nx*impulse
  b.vz+=nz*impulse
  if(!b.spin){
    b.yaw=Math.atan2(nx,nz)
    b.spin=Math.min(13,4+impulse)
  }
}

export function createBowling(){
  const ball={...start}
  let pins=rack()
  const rolls:number[]=[]
  let state=scoreBowling(rolls)
  let rolling=false,elapsed=0,tick=0
  function roll(aim:number,power:number){
    if(rolling||state.over||!Number.isFinite(aim)||!Number.isFinite(power))return
    rolling=true
    tick=elapsed=0
    ball.vz=-4.45-3.45*Math.max(0,Math.min(1,power))
    ball.vx=-ball.vz*Math.max(-1.5,Math.min(1.5,aim))/3.55
  }
  function advance(){
    ball.x+=ball.vx/hz
    ball.z+=ball.vz/hz
    if(Math.abs(ball.x)>1.2){
      ball.gutter=true
      ball.vx=0
      ball.x+=(Math.sign(ball.x)*1.34-ball.x)*.24
    }
    if(ball.z< -3.84)ball.visible=false
    for(const p of pins){
      if(!p.visible)continue
      if(ball.visible&&!ball.gutter)contact(ball,p)
      if(!p.spin)continue
      p.cx+=p.vx/hz
      p.cz+=p.vz/hz
      p.vx*=.94
      p.vz*=.94
      p.fall=Math.min(Math.PI/2,p.fall+p.spin/hz)
      // Keep the last row in view as it drops against the back curtain.
      if(p.cz< -3.67){
        p.cz=-3.67
        p.vz*=-.14
      }
      if(Math.abs(p.cx)>1.1){
        p.cx=Math.sign(p.cx)*1.1
        p.vx*=-.14
      }
    }
    for(const p of pins){
      if(!p.visible||!p.spin)continue
      for(const other of pins)if(other.visible && p!==other)contact(p,other)
    }
  }
  function step(dt:number){
    if(!rolling||!Number.isFinite(dt)||dt<=0)return
    elapsed+=dt
    const target=Math.min(settled,Math.floor(elapsed*hz+1e-8))
    while(tick<target){
      advance()
      tick++
    }
    if(tick<settled)return
    rolls.push(pins.filter(p=>p.spin>0).length)
    state=scoreBowling(rolls)
    if(state.remaining===10)pins=rack()
    else for(const p of pins)if(p.spin){p.visible=false;p.spin=0}
    Object.assign(ball,start)
    rolling=false
  }
  function reset(){
    rolls.length=0
    state=scoreBowling(rolls)
    pins=rack()
    Object.assign(ball,start)
    rolling=false
  }
  return {roll,step,reset,ball,get pins(){return pins},get rolls():readonly number[]{return rolls},
    get rolling(){return rolling},get remaining(){return rolling?pins.filter(p=>p.visible&&!p.spin).length:state.remaining},
    get score(){return state.score},get over(){return state.over},get frame(){return state.frame}}
}
