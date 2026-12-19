import { workshopCopy as copy, type Project } from '../data/content.ts'
import { atBoard,blank,inks,papers,paintLine,readNotes,validDraft,type Note } from '../player/notes.ts'
import type { createStudio } from '../world/studio.ts'
import type { sharedStudio } from '../world/shared.ts'
import type { createWalk } from '../player/walk.ts'
import { button,element } from './projectPanel.ts'
import './workshop.css'

const key='studio.workshop.v1'
function draw(canvas:HTMLCanvasElement,art:string,paper:number,cursor=-1){
  const c=canvas.getContext('2d')!
  c.fillStyle=papers[paper]!
  c.fillRect(0,0,320,200)
  for(let i=0;i<160;i++){
    const x=i%16*20,y=Math.floor(i/16)*20
    const ink=inks[Number(art[i])]
    if(ink){c.fillStyle=ink;c.fillRect(x,y,20,20)}
    else {c.fillStyle='#49361e30';c.fillRect(x+9,y+9,2,2)}
    if(i===cursor){
      c.strokeStyle=ink?'white':'#212721'
      c.lineWidth=2
      c.strokeRect(x+1,y+1,18,18)
    }
  }
}
function sheet(){
  const canvas=element('canvas')
  canvas.width=320
  canvas.height=200
  canvas.setAttribute('aria-label',copy.sketchLabel)
  return canvas
}

export function bindWorkshop(controls:HTMLElement,studio:ReturnType<typeof createStudio>,walk:ReturnType<typeof createWalk>,
  projects:readonly Project[],shared:ReturnType<typeof sharedStudio>,reset:()=>void){
  const dialog=element('dialog')
  dialog.id='workshop'
  const header=element('header'),title=element('h2',copy.title)
  title.id='board-title'
  dialog.setAttribute('aria-labelledby',title.id)
  const close=button('×',copy.close,()=>dialog.close(),'board-close')
  const heading=element('div')
  heading.append(title,element('p',shared?copy.public:copy.local))
  header.append(heading,close)
  const columns=element('div','','board-columns')
  const editor=element('section'),wall=element('section'),feed=element('div','','board-feed')
  const status=element('div','','board-status')
  status.setAttribute('role','status')
  const pad=sheet(),body=element('textarea')
  pad.tabIndex=0
  pad.setAttribute('aria-label',copy.sketch)
  pad.title=copy.sketch
  body.setAttribute('aria-label',copy.message)
  body.placeholder=copy.placeholder
  body.maxLength=100
  body.rows=2
  const publish=button(copy.pin,copy.pin,()=>void save(),'pin-note')
  const tools=element('div','','board-tools')
  const undo=button(copy.undo,copy.undo,()=>{art=history.pop()??art;render()})
  const clear=button(copy.clear,copy.clear,()=>{remember();art=blank;render()})
  tools.append(undo,clear)
  let art=blank,ink=1,paper=0,cursor=0,anchor=-1,saving=false
  const history:string[]=[]
  function remember(){
    history.push(art)
    if(history.length>32)history.shift()
  }
  function draft(){return {body:body.value.trim(),drawing:art,paper}}
  function render(){
    draw(pad,art,paper,pad.matches(':focus-visible')?cursor:-1)
    undo.disabled=!history.length
    clear.disabled=art===blank
    publish.disabled=saving||!validDraft(draft())
  }
  function palette(label:string,colors:string[],names:string[],selected:number,select:(i:number)=>void){
    const group=element('div','','palette')
    group.setAttribute('role','group')
    group.setAttribute('aria-label',label)
    group.append(element('strong',label))
    colors.forEach((color,i)=>{
      const swatch=button('',names[i]!,()=>{
        for(const b of group.querySelectorAll('button'))b.setAttribute('aria-pressed',String(b===swatch))
        select(i)
        render()
      })
      swatch.title=names[i]!
      swatch.style.setProperty('--pigment',color||'transparent')
      swatch.setAttribute('aria-pressed',String(selected===i))
      group.append(swatch)
    })
    return group
  }
  const inksUI=palette(copy.ink,inks,[copy.eraser,...copy.inks],ink,i=>ink=i)
  const paperUI=palette(copy.paper,papers,copy.colors,paper,i=>paper=i)
  const counter=element('small','0 / 100','note-count')
  body.addEventListener('input',()=>{counter.textContent=body.value.length+' / 100'})
  editor.append(paperUI,pad,inksUI,tools,body,counter,publish,status)
  wall.append(element('h3',copy.recent),feed)
  columns.append(editor,wall)
  dialog.append(header,columns)
  dialog.onclose=()=>{dialog.remove();reset();controls.querySelector<HTMLElement>('#seat-action')?.focus({preventScroll:true})}
  function stroke(e:PointerEvent){
    const r=pad.getBoundingClientRect()
    const x=Math.floor((e.clientX-r.left)*16/r.width),y=Math.floor((e.clientY-r.top)*10/r.height)
    if(x<0||y<0||x>=16||y>=10){anchor=-1;return}
    cursor=y*16+x
    art=paintLine(art,anchor<0?cursor:anchor,cursor,ink)
    anchor=cursor
    render()
  }
  pad.onpointerdown=e=>{
    if(!e.isPrimary||e.button!==0)return
    pad.setPointerCapture(e.pointerId)
    anchor=-1
    remember()
    stroke(e)
  }
  pad.onpointermove=e=>{if(pad.hasPointerCapture(e.pointerId))stroke(e)}
  pad.onkeydown=e=>{
    const x=cursor%16
    if(e.key==='ArrowLeft')cursor-=Number(x>0)
    else if(e.key==='ArrowRight')cursor+=Number(x<15)
    else if(e.key==='ArrowUp')cursor-=cursor>=16?16:0
    else if(e.key==='ArrowDown')cursor+=cursor<144?16:0
    else if(e.key===' '||e.key==='Enter'){
      remember()
      art=paintLine(art,cursor,cursor,ink)
    }else return
    e.preventDefault()
    render()
  }
  pad.onfocus=pad.onblur=body.oninput=render
  let current:typeof studio.workshop,notes:Note[]=[],revision=0
  let timer:number|undefined
  function now(){return shared?.board?.now()??Date.now()}
  function show(rows:Note[],empty=copy.empty){
    if(!rows.length||rows.map(n=>n.id).join()!==notes.map(n=>n.id).join()){
      notes=rows
      current?.paint(notes)
      feed.replaceChildren()
      if(!rows.length)feed.append(element('p',empty))
      for(const n of rows){
        const card=element('article')
        card.style.background=papers[n.paper]!
        if(n.drawing!==blank){
          const picture=sheet()
          draw(picture,n.drawing,n.paper)
          card.append(picture)
        }
        if(n.body)card.append(element('p',n.body))
        card.append(element('small',n.name))
        feed.append(card)
      }
    }
  }
  async function refresh(){
    const id=++revision
    try{
      const rows=shared?await shared.board?.list():JSON.parse(localStorage.getItem(key)??'[]')
      if(id!==revision)return
      if(!Array.isArray(rows))throw Error()
      const fresh=readNotes(rows,now())
      if(!shared&&rows.length!==fresh.length)localStorage.setItem(key,JSON.stringify(fresh))
      show(fresh)
    }catch{if(id===revision)show(readNotes(notes,now()),copy.retry)}
  }
  async function save(){
    const d=draft()
    if(saving||!validDraft(d))return
    saving=true
    status.textContent=copy.saving
    editor.inert=true
    render()
    try{
      const result=shared?await shared.board?.pin(d):{...d,id:String(Date.now()),created_at:new Date().toISOString(),name:copy.you}
      const [note]=readNotes([result],now())
      if(!note)throw Error()
      const rows=readNotes([note,...notes.filter(n=>n.id!==note.id)],now())
      if(!shared)localStorage.setItem(key,JSON.stringify(rows))
      revision++
      show(rows)
      feed.scrollTop=0
      body.value=''
      counter.textContent='0 / 100'
      art=blank
      history.length=0
      status.textContent=copy.saved
    }catch(err){
      const code=err instanceof Error?err.message:''
      status.textContent=code==='P0001'?copy.cooldown:code==='42501'?copy.move:copy.retry
    }finally{
      saving=false
      editor.inert=false
      render()
    }
  }
  function action(){
    if(current && current===studio.workshop&&!walk.move&&atBoard(studio.layout!.index,walk.root.position))return 'board' as const
  }
  function step(){
    if(current===studio.workshop)return
    window.clearInterval(timer)
    revision++
    current=studio.workshop
    if(!current)return
    current.display(projects)
    show([],copy.loading)
    void refresh()
    timer=window.setInterval(()=>{if(!document.hidden)void refresh()},12000)
  }
  function press(){
    if(!action())return
    reset()
    controls.append(dialog)
    dialog.showModal()
    dialog.scrollTop=0
    status.textContent=''
    render()
    void refresh()
  }
  return {step,action,press,get open(){return dialog.open},dispose(){
    window.clearInterval(timer)
    revision++
    dialog.remove()
  }}
}
