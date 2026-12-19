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
  function slider(text:string,min:number,max:number,value:number,step:number){
    const label=element('label')
    const name=element('span',text)
    const readout=element('b')
    const input=element('input')
    input.type='range'
    input.min=String(min)
    input.max=String(max)
    input.step=String(step)
    input.valueAsNumber=value
    input.setAttribute('aria-label',text)
    const update=()=>{
      const n=input.valueAsNumber
      readout.textContent=min<0 ? (n===0?'0':(n<0?'← ':'→ ')+Math.abs(n)) : n+'%'
      dirty=true
    }
    update()
    input.oninput=update
    name.append(readout)
    label.append(name,input)
    bar.append(label)
    return input
  }
  let dirty=true,ended=false,request=0,last=0,standing=10,before=10,gutter=false
  const aim=slider(copy.aim,-150,150,0,5)
  const power=slider(copy.power,0,100,75,5)
  bar.append(roll)
  const strip=element('div','','bowl-strip')
  strip.append(status,pins)
  host.replaceChildren(strip,area,bar)
  dialog.classList.add('bowling')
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
  function keys(e:KeyboardEvent){
    if(e.altKey || e.ctrlKey || e.metaKey || e.isComposing || e.target===dialog.querySelector('.arcade-close'))return
    if(e.code==='Space' || e.code==='Enter'){
      e.preventDefault()
      if(!e.repeat)launch()
      return
    }
    if(!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','KeyW','KeyA','KeyS','KeyD'].includes(e.code))return
    e.preventDefault()
    if(ended || game.rolling)return
    const input=['ArrowLeft','ArrowRight','KeyA','KeyD'].includes(e.code)?aim:power
    if(['ArrowRight','ArrowUp','KeyW','KeyD'].includes(e.code))input.stepUp()
    else input.stepDown()
    input.dispatchEvent(new Event('input'))
  }
  function stop(){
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
