import { Mesh, Raycaster, Vector2 } from 'three'
import { startHearts } from '../core/hearts.ts'
import { heartCopy as copy, projectCopy, type Project } from '../data/content.ts'
import type { createStudio } from '../world/studio.ts'
import { element, button } from './projectPanel.ts'
import './hearts.css'

export type HeartControl=(target:string)=>HTMLButtonElement

export function bindHearts(canvas:HTMLCanvasElement,studio:ReturnType<typeof createStudio>,
  projects:readonly Project[],reset:()=>void,onGuide:()=>void) {
  const names=new Map(projects.map(p=>[p.id,p.name]))
  names.set('portfolio',copy.portfolio)
  let closed=false
  const feed=startHearts(()=>{
    if(closed) return
    studio.setHearts(feed.read)
    document.querySelectorAll<HTMLButtonElement>('button[data-heart]').forEach(draw)
  })
  function draw(node:HTMLButtonElement) {
    const target=node.dataset.heart!
    const {liked,total,status}=feed.read(target)
    const count=total?.toLocaleString('en-US') ?? '—'
    const name=names.get(target)!
    const action=(liked?copy.undo:copy.give)+name
    const busy=status==='saving'||status==='loading'
    const confirmed=status==='added'||status==='removed'
    const message=status==='ready'?action:confirmed?copy[status]+name+' · '+copy.reverse:copy[status]
    node.setAttribute('aria-label',[message,status==='ready'||confirmed?'':name,copy.count+' '+count,
      feed.preview?copy.preview:''].filter(Boolean).join(' · '))
    node.setAttribute('aria-pressed',String(liked))
    node.setAttribute('aria-disabled',String(busy))
    node.title=action
    const label=node.querySelector('.heart-message')!
    if(label.textContent!==message) label.textContent=message
    node.querySelector('.heart-count')!.textContent=count
  }
  function control(target:string) {
    const node=button('','',()=>void feed.press(target),'heart-action')
    node.dataset.heart=target
    const icon=element('span','','heart-symbol')
    icon.setAttribute('aria-hidden','true')
    const label=element('span','','heart-message')
    label.setAttribute('role','status')
    node.append(icon,label,element('span','','heart-count'))
    if(feed.preview) node.append(element('span',copy.preview,'heart-preview'))
    draw(node)
    return node
  }

  // A tap only opens the same explicit action. Camera drags never cast a vote.
  let dialog:HTMLDialogElement|undefined, start:PointerEvent|undefined
  const listeners=new AbortController()
  const options={signal:listeners.signal}
  canvas.addEventListener('pointerdown',e=>{start=e.button===0 && e.isPrimary?e:undefined},options)
  canvas.addEventListener('pointermove',e=>{
    if(start && Math.hypot(e.clientX-start.clientX,e.clientY-start.clientY)>7) start=undefined
  },options)
  canvas.addEventListener('pointerup',e=>{
    if(!start || e.pointerId!==start.pointerId || document.querySelector('dialog[open]')) return
    start=undefined
    const box=canvas.getBoundingClientRect()
    const ray=new Raycaster()
    ray.setFromCamera(new Vector2((e.clientX-box.left)*2/box.width-1,1-(e.clientY-box.top)*2/box.height),studio.camera)
    const hit=ray.intersectObject(studio.scene).find(({object})=>object.visible && object instanceof Mesh &&
      object.material.colorWrite && object.material.opacity>.25)
    for(let node=hit?.object;node;node=node.parent??undefined) {
      if(node.name==='Studio guide') return onGuide()
    }
    const id=hit?.object.parent?.userData.target
    if(!names.has(id)) return
    reset()
    const panel=element('dialog')
    dialog=panel
    panel.id='heart-panel'
    panel.setAttribute('aria-label',copy.title)
    panel.append(control(id),button('×',projectCopy.close,()=>panel.close(),'dismiss'))
    panel.onclose=()=>{
      reset()
      panel.remove()
      dialog=undefined
      canvas.focus({preventScroll:true})
    }
    document.body.append(panel)
    panel.showModal()
  },options)
  return {control,receive:feed.receive,refresh:feed.refresh,get open(){return !!dialog?.open},
    close:()=>dialog?.close(),dispose(){
      closed=true
      dialog?.close()
      listeners.abort()
      feed.dispose()
    }}
}
