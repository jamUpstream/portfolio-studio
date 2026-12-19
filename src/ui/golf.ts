import type { WebGLRenderer } from 'three'
import { golfCopy as copy } from '../data/content.ts'
import { createGolf,holes,putt,stepGolf,stepSeconds } from '../player/golf.ts'
import type { createGarden } from '../world/golf.ts'
import { button,element } from './projectPanel.ts'
import { mountScore,shotKeys,slider } from './shotControls.ts'

export function playGolf(host:HTMLElement,garden:NonNullable<Awaited<ReturnType<typeof createGarden>>>,renderer:WebGLRenderer,
  tee:number,score:(n:number)=>void,finish:(n:number)=>void,sound:(ok:boolean)=>void){
  const course=garden.play(renderer)
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
  let index=tee,played=0,total=0,strokes=0,done=false
  let game=createGolf(holes[index]!,reduced)
  const dialog=host.closest('dialog')!
  const strip=element('div','','bowl-strip')
  const info=element('strong')
  const result=element('span')
  strip.setAttribute('role','status')
  const name=element('small')
  strip.append(info,name,result)
  const bar=element('div','','bowl-bar')
  const area=element('div','','bowl-view')
  const action=button(copy.putt,copy.putt,launch,'bowl-roll')
  let dirty=true,request=0,last=performance.now(),elapsed=0
  const refresh=()=>{dirty=true}
  const aim=slider(bar,refresh,copy.aim,-180,180,0,1)
  const power=slider(bar,refresh,copy.power,1,100,65,1)
  bar.append(action)
  host.replaceChildren(strip,area,bar)
  dialog.classList.add('bowling')
  mountScore(dialog,strip)
  const resize=new ResizeObserver(refresh)
  resize.observe(area)
  function label(text:string){
    action.textContent=text
    action.setAttribute('aria-label',text)
  }
  function update(){
    info.textContent=copy.hole+' '+(index+1)+' · '+copy.par+' '+game.hole.par
    name.textContent=game.hole.name
    score(total)
    dirty=true
  }
  function launch(){
    if(game.moving)return
    if(done){
      if(++played===holes.length){
        stop()
        finish(61-total)
        return
      }
      index=(index+1)%holes.length
      game=createGolf(holes[index]!,reduced)
      strokes=0
      done=false
      for(const input of [aim,power]){
        input.disabled=false
        input.valueAsNumber=input===aim?0:65
        input.dispatchEvent(new Event('input'))
      }
      label(copy.putt)
      result.textContent=''
      update()
      return
    }
    putt(game,aim.valueAsNumber,power.valueAsNumber)
    aim.disabled=power.disabled=true
    total++
    strokes++
    action.focus({preventScroll:true})
    action.setAttribute('aria-disabled','true')
    result.textContent=copy.rolling
    sound(false)
    update()
  }
  function settle(){
    done=game.sunk || strokes>=10
    result.textContent=game.sunk ? strokes===1?copy.ace:copy.sunk : done?copy.limit:copy.strokes+' '+strokes+'/10'
    action.removeAttribute('aria-disabled')
    if(done){
      label(played===holes.length-1?copy.results:copy.next)
      if(game.sunk)sound(true)
    }else{
      aim.disabled=power.disabled=false
    }
  }
  function point(e:PointerEvent){
    if(done || game.moving || !e.isPrimary)return
    const angle=course.point(game,area.getBoundingClientRect(),e.clientX,e.clientY)
    if(angle===undefined || aim.valueAsNumber===angle)return
    aim.valueAsNumber=angle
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
    course.stop()
    host.replaceChildren()
  }
  function tick(now:number){
    const moving=game.moving
    if(moving || (!done && !reduced && game.hole.obstacles.some(o=>o.travel))){
      elapsed+=Math.min(.1,(now-last)/1000)
      while(elapsed>=stepSeconds){
        stepGolf(game)
        elapsed-=stepSeconds
      }
      if(moving && !game.moving)settle()
      dirty=true
    }
    last=now
    if(dirty && area.clientWidth && area.clientHeight){
      course.draw(index,game,aim.valueAsNumber,done?0:power.valueAsNumber,area.getBoundingClientRect())
      dirty=false
    }
    request=requestAnimationFrame(tick)
  }
  dialog.addEventListener('keydown',keys)
  update()
  action.focus({preventScroll:true})
  request=requestAnimationFrame(tick)
  return stop
}
