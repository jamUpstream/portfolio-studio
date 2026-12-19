import { courtCopy as copy } from '../data/content.ts'
import { holdBasketball } from '../player/courtPose.ts'
import { nearSpot, path, practice, spots } from '../player/shots.ts'
import type { createWalk } from '../player/walk.ts'
import type { createStudio } from '../world/studio.ts'
import { element } from './projectPanel.ts'
import './court.css'

const key='studio.basketball.best'
function personalBest(){
  try{
    const n=Number(localStorage.getItem(key))
    if(Number.isSafeInteger(n)&&n>0)return n
  }catch{/* Private browsing can block storage. */}
  return 0
}

export function bindCourt(controls:HTMLElement,studio:ReturnType<typeof createStudio>,walk:ReturnType<typeof createWalk>,
  sound:(made:boolean)=>void) {
  const score=element('div','','court-score')
  const streak=element('strong'),best=element('strong')
  const feedback=element('div','','court-note')
  const message=element('span'),meter=element('div','','shot-meter'),needle=element('i')
  const status=element('span','','visually-hidden')
  status.setAttribute('role','status')
  meter.setAttribute('aria-hidden','true')
  const band=element('span')
  meter.append(band,needle)
  feedback.append(message,meter)
  score.append(element('span',copy.streak),streak,element('span',copy.best),best)
  controls.append(score,feedback,status)
  feedback.hidden=score.hidden=true
  let current:typeof studio.court, game=practice(personalBest()), hold=0
  const player=walk.root
  function action(){
    if(!studio.court||studio.court!==current||game.shot||walk.move||!nearSpot(player.position))return
    return game.aiming?'shoot' as const:'aim' as const
  }
  function press(reduced:boolean){
    if(!action())return
    if(!game.aiming)walk.faceBasket(reduced)
    game.press(player.position,current!.ball.position)
    if(game.shot)sound(false)
  }
  function step(dt:number,moving:boolean,reduced:boolean){
    const art=studio.court
    if(current!==art){
      current=art
      score.hidden=feedback.hidden=!art
      game=practice(Math.max(game.best,personalBest()),reduced)
      hold=0
      status.textContent=''
      streak.textContent='0'
      best.textContent=String(game.best)
    }
    if(!art)return
    const {ball,shade,rings}=art, p=player.position
    const spot=nearSpot(p)
    if(moving||!spot||walk.move) game.cancel()
    const prev=game.best
    const result=game.step(dt)
    if(result){
      sound(result==='made')
      streak.textContent=String(game.streak)
      best.textContent=String(game.best)
      if(game.best>prev)try{localStorage.setItem(key,String(Math.max(game.best,personalBest())))}catch{/* Session only. */}
      status.textContent=copy[result]+' · '+copy.streak+' '+game.streak+' · '+copy.best+' '+game.best
    }
    const aiming=game.aiming, shot=game.shot
    const text=aiming?copy.timing:shot?game.result?copy[game.result]:copy.release:!spot?copy.spot:''
    if(message.textContent!==text)message.textContent=text
    const hide=!text||!!walk.move
    if(feedback.hidden!==hide)feedback.hidden=hide
    if(meter.hidden===aiming)meter.hidden=!aiming
    if(aiming){
      const {center,width}=game.zone
      band.style.left=((center-width/2)*100)+'%'
      band.style.width=(width*100)+'%'
      needle.style.left=(game.level*100)+'%'
    }
    rings.forEach((ring,i)=>ring.material.color.setHex(spot===spots[i]?0xffad42:0xfff4c9))

    const target=aiming?1:shot&&game.elapsed<.18&&!moving?1.22:0
    hold=reduced?target:hold+(target-hold)*(1-Math.exp(-dt*22))
    if(hold>.01&&!walk.move){
      const left=player.getObjectByName('Left arm')!
      left.rotation.x+=1.12*hold
      left.rotation.z+=.48*hold
      if(shot){
        const right=player.getObjectByName('Right arm')!
        right.rotation.x+=2.07*hold
        right.rotation.z+=.36*hold
      }
    }
    ball.visible=shade.visible=!!shot||(!walk.move&&!!spot)
    if(!ball.visible)return
    if(shot){
      const pos=path(shot,game.elapsed)
      ball.position.set(pos.x,pos.y,pos.z)
      if(!reduced)ball.rotation.x+=dt*8
    }else{
      holdBasketball(player,ball.position,hold)
      ball.parent!.worldToLocal(ball.position)
    }
    shade.position.set(ball.position.x,.029,ball.position.z)
    shade.material.opacity=.32/(1+ball.position.y)
  }
  return {action,press,step,dispose(){score.remove();feedback.remove();status.remove()}}
}
