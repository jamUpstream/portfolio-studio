import { cinemaCopy as copy } from '../data/content.ts'
import type { createCinema } from '../world/cinema.ts'
import { button,element } from './projectPanel.ts'
import './cinema.css'

type Screening=ReturnType<typeof createCinema>

export function bindCinema(controls:HTMLElement,reset:()=>void){
  let film:Screening|undefined
  let position=0,playing=false,started=0
  const dialog=element('dialog')
  dialog.id='screening'
  dialog.setAttribute('aria-label',copy.activity)
  const bar=element('div')
  const title=element('strong',copy.activity)
  const toggle=element('button')
  const leave=button(copy.close,copy.close,()=>dialog.close())
  const watch=button(copy.watch,copy.watch,open)
  watch.id='watch-film'
  watch.hidden=true
  bar.append(title,toggle,leave)
  dialog.append(bar)
  controls.append(watch,dialog)
  function setPlaying(active:boolean){
    playing=active
    toggle.textContent=active?copy.pause:copy.play
    started=performance.now()
  }
  toggle.onclick=()=>{
    if(playing)draw()
    setPlaying(!playing)
  }
  function draw(){
    if(!film)return
    const now=performance.now()
    if(playing)position=(position+(now-started)/1000)%film.duration
    started=now
    film.show(position)
  }
  function open(){
    if(!film || dialog.open)return
    reset()
    const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
    position=reduced?24:film.liveTime()
    setPlaying(!reduced)
    draw()
    dialog.prepend(film.canvas)
    dialog.showModal()
  }
  dialog.onclose=()=>film?.canvas.remove()
  return {
    update(current:Screening|undefined,seated:boolean){
      film=current
      watch.hidden=!film || !seated
    },
    get active(){return dialog.open},
    open,draw,
    dispose(){dialog.remove();watch.remove()}
  }
}
