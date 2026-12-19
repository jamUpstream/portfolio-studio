import { danceCopy as copy } from '../data/content.ts'
import { button, element } from './projectPanel.ts'
import './dance.css'

// Head, shoulder and leg gestures in the same clockwise order as the moves.
const poses=[
  '<circle cx="18" cy="6" r="3.2"/><path d="M4 14l5 3 6-5 6 3 5-6m-11 3-2 8-6 8m6-8 8 2 3 6"/>',
  '<circle cx="15" cy="7" r="3.2"/><path d="M26 3 16 13l-7 3-1 5m8-8 2 7-8 8m8-8 5 9"/>',
  '<circle cx="13" cy="6" r="3.2"/><path d="M4 12l4 4 6-4 7 4 4-2m-11-2 3 8-8 1 3 6m5-7 5 8h5"/>',
  '<circle cx="16" cy="8" r="3.2"/><path d="M4 11l5-3 6 6 7-2 4 5m-11-3 3 6-7 8m7-8 4 8"/>',
  '<circle cx="17" cy="6" r="3.2"/><path d="M5 9l4 5 7-2 6 2 5-4m-11 2-3 8 7 3-5 6m-2-9-4 3 1 5"/>',
  '<circle cx="16" cy="8" r="3.2"/><path d="M5 6l2 6 9 2 8-2 3-6m-11 8v6l-7 2-2 6m9-8 7 2 2 6"/>',
  '<circle cx="16" cy="6" r="3.2"/><path d="M6 6v7h20v7m-10-7v7H9v8m7-8h6v8"/>',
  '<circle cx="17" cy="6" r="3.2"/><path d="M4 14l12-2 12 2m-12-2-2 8 2 8m-2-8 8 1-2 4"/><path stroke-width="1.5" d="M7 22c-10 7 27 8 20 0"/>',
]
const icon=(art:string)=>'<svg aria-hidden="true" viewBox="0 0 32 32">'+art+'</svg>'

export function bindDance(controls:HTMLElement,reset:()=>void,select:(id:number)=>void) {
  const trigger=button('',copy.title,()=>show(trigger))
  trigger.id='dance'
  trigger.title=copy.title+' (Q)'
  trigger.setAttribute('aria-haspopup','dialog')
  trigger.setAttribute('aria-keyshortcuts','Q')
  trigger.innerHTML=icon(poses[1]!)
  trigger.append(element('span',copy.title),element('kbd','Q'))

  let current=0
  let origin:HTMLElement|null=null
  const wheel=element('dialog')
  wheel.id='dance-wheel'
  wheel.setAttribute('aria-label',copy.title)
  const wedges=copy.moves.map((name,i)=>{
    const item=button('',name,()=>choose(i+1))
    item.dataset.dance=String(i+1)
    item.style.setProperty('--angle',i*45+'deg')
    const label=element('span')
    label.innerHTML=icon(poses[i]!)
    label.append(name)
    item.append(label)
    return item
  })
  const center=element('button')
  center.id='dance-center'
  center.onclick=()=>current ? choose(0) : close()
  wheel.append(...wedges,center)
  controls.append(trigger,wheel)

  function choose(id:number) {
    if (trigger.disabled || !wheel.open) return
    select(id)
    close()
  }
  function show(from:HTMLElement|null) {
    if (trigger.disabled || controls.hidden || document.hidden ||
        document.querySelector('dialog[open],#chat-panel:not([hidden])')) return
    origin=from
    reset()
    const selected=wedges[current-1] ?? wedges[0]!
    for (const item of wedges) {
      item.autofocus=item===selected
      item.setAttribute('aria-pressed',String(Number(item.dataset.dance)===current))
    }
    center.innerHTML=icon(current ? '<rect x="7" y="7" width="18" height="18" rx="4"/>' : '<path d="m8 8 16 16M8 24 24 8"/>')
    center.append(current ? copy.stop : copy.close)
    wheel.showModal()
    selected.focus({preventScroll:true})
  }
  function close() {
    if (!wheel.open) return
    wheel.close()
    reset()
    if (origin && origin!==document.body && origin.isConnected) origin.focus({preventScroll:true})
    else document.querySelector('canvas')?.focus({preventScroll:true})
    origin=null
  }
  wheel.oncancel=event=>{
    event.preventDefault()
    close()
  }
  wheel.onclick=event=>{
    if (event.target===wheel) close()
  }
  wheel.onkeydown=event=>{
    event.stopPropagation()
    const i=wedges.indexOf(event.target as HTMLButtonElement)
    const next={ArrowRight:i+1,ArrowDown:i+1,ArrowLeft:i-1,ArrowUp:i-1,Home:0,End:wedges.length-1}[event.key]
    if (next===undefined) return
    event.preventDefault()
    wedges[(next+wedges.length)%wedges.length]!.focus({preventScroll:true})
  }
  function shortcut(event:KeyboardEvent) {
    if (event.code!=='KeyQ' || event.defaultPrevented || event.repeat || event.isComposing ||
        event.ctrlKey || event.shiftKey || event.metaKey || event.altKey) return
    const focus=document.activeElement
    if (focus instanceof HTMLElement && (focus.isContentEditable || focus.matches('input,textarea,select'))) return
    show(focus instanceof HTMLElement ? focus : null)
  }
  window.addEventListener('keydown',shortcut)
  return {
    update(id:number,standing:boolean) {
      if (current!==id) {
        current=id
        trigger.classList.toggle('dancing',id!==0)
      }
      if (trigger.disabled===standing) {
        trigger.disabled=!standing
        if (!standing) close()
      }
    },
    get open(){return wheel.open},
    close,
    dispose(){
      window.removeEventListener('keydown',shortcut)
      close()
      trigger.remove()
      wheel.remove()
    },
  }
}
