import { mountScore,shotKeys,slider } from './shotControls.ts'
import type { WebGLRenderer } from 'three'
import { bowlingCopy as copy } from '../data/content.ts'
import type { createAlley } from '../world/bowling.ts'
import { button,element } from './projectPanel.ts'

export function playBowling(host:HTMLElement,alley:NonNullable<Awaited<ReturnType<typeof createAlley>>>,renderer:WebGLRenderer,
  score:(n:number)=>void,finish:(n:number)=>void,sound:(ok:boolean)=>void){
  const lane=alley.play(renderer)
  const {game}=lane
  const bar=element('div','','bowl-bar')
  const status=element('div','','bowl-status')
  const frame=element('strong')
  const result=element('span')
  status.setAttribute('role','status')
  status.append(frame,result)
  const area=element('div','','bowl-view')
  const roll=button(copy.roll,copy.roll,launch,'bowl-roll')
  const dialog=host.closest('dialog')!
  const pins=element('div','','bowl-pins')
  pins.setAttribute('aria-label',copy.standing)
  let dirty=true,ended=false,request=0,last=0,standing=10,before=10,gutter=false
  const aim=slider(bar,()=>{dirty=true},copy.aim,-150,150,0,5)
  const power=slider(bar,()=>{dirty=true},copy.power,0,100,75,5)
  bar.append(roll)
  const strip=element('div','','bowl-strip')
  strip.append(status,pins)
  host.replaceChildren(strip,area,bar)
  dialog.classList.add('bowling')
  mountScore(dialog,strip)
  const resize=new ResizeObserver(()=>{dirty=true})
  resize.observe(area)
  function update(){
    score(game.score)
    frame.textContent=copy.frame+' '+game.frame+' / 10'
    pins.replaceChildren(...game.pins.map(pin=>element('i','',pin.visible?'up':'')))
    pins.setAttribute('aria-label',game.remaining+' '+copy.standing)
  }
  function launch(){
    if(game.rolling || ended)return
    gutter=false
    before=standing=game.remaining
    game.roll(aim.valueAsNumber/100,power.valueAsNumber/100)
    roll.focus({preventScroll:true})
    aim.disabled=power.disabled=true
    roll.setAttribute('aria-disabled','true')
    result.textContent=copy.rolling
    sound(false)
    last=performance.now()
  }
  function point(e:PointerEvent){
    const value=lane.point(e.clientX,e.clientY)
    if(value===undefined || value===aim.valueAsNumber)return
    aim.valueAsNumber=value
    aim.dispatchEvent(new Event('input'))
  }
  area.onpointerdown=e=>{
    if(!e.isPrimary || e.button!==0 || aim.disabled)return
    area.setPointerCapture(e.pointerId)
    point(e)
  }
  area.onpointermove=e=>{if(area.hasPointerCapture(e.pointerId))point(e)}
  const keys=shotKeys(dialog,aim,power,launch)
  function stop(){
    strip.remove()
    cancelAnimationFrame(request)
    resize.disconnect()
    dialog.removeEventListener('keydown',keys)
    dialog.classList.remove('bowling')
    lane.stop()
    host.replaceChildren()
  }
  let endAt=0
  function tick(now:number){
    if(ended && now>=endAt){
      const total=game.score
      stop()
      finish(total)
      return
    }
    if(game.rolling){
      game.step(Math.min(.1,Math.max(0,(now-last)/1000)))
      gutter ||= game.ball.gutter
      if(game.remaining<standing && standing===before)sound(true)
      standing=game.remaining
      dirty=true
      if(!game.rolling){
        const n=game.rolls.at(-1)!
        result.textContent=n===10?copy.strike:n===before?copy.spare:n===0 && gutter?copy.gutter:copy.pins+' · '+n
        update()
        ended=game.over
        if(ended)endAt=now+720
        else{
          roll.removeAttribute('aria-disabled')
          aim.disabled=power.disabled=false
        }
      }
    }
    last=now
    if(dirty && area.clientWidth && area.clientHeight){
      lane.draw(aim.valueAsNumber/100,area.getBoundingClientRect())
      dirty=false
    }
    request=requestAnimationFrame(tick)
  }
  dialog.addEventListener('keydown',keys)
  update()
  roll.focus({preventScroll:true})
  request=requestAnimationFrame(tick)
  return stop
}
