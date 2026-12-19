import { djCopy as copy, partyCopy } from '../data/content.ts'
import { builtins, byDeck, canUpload, limit, remaining, type Playback, type Selection } from '../player/music.ts'
import type { connectMusic } from '../core/music.ts'
import type { installAudio } from './audio.ts'
import { button, element } from './projectPanel.ts'
import './dj.css'

async function duration(file:File) {
  if(!file.size || file.size>limit || !/\.mp3$/i.test(file.name))throw Error('invalid')
  const clip=new Audio()
  clip.preload='metadata'
  const url=URL.createObjectURL(file)
  try {
    await new Promise<void>((resolve,reject)=>{
      const timer=setTimeout(()=>reject(Error('invalid')),8000)
      clip.onloadedmetadata=()=>{clearTimeout(timer);resolve()}
      clip.onerror=()=>{clearTimeout(timer);reject(Error('invalid'))}
      clip.src=url
    })
    if(!canUpload(file.size,clip.duration))throw Error('invalid')
    return clip.duration
  } finally {
    clip.onloadedmetadata=clip.onerror=null
    clip.removeAttribute('src')
    clip.load()
    URL.revokeObjectURL(url)
  }
}

export function bindDJ(controls:HTMLElement,reset:()=>void,audio:ReturnType<typeof installAudio>,
  live:()=>{music?:ReturnType<typeof connectMusic>|undefined}|undefined) {
  const action=button('',copy.open,open)
  action.id='dj-action'
  action.hidden=true
  action.setAttribute('aria-haspopup','dialog')
  action.setAttribute('aria-keyshortcuts','E')
  action.append(element('span',copy.open),element('kbd','E'))
  const guide=element('p',copy.guide)
  controls.querySelector('#guide')!.append(guide)
  const dialog=element('dialog')
  dialog.id='dj'
  dialog.setAttribute('aria-labelledby','dj-title')
  const title=element('h2',copy.open)
  title.id='dj-title'
  const close=button('×',copy.close,()=>dialog.close(),'dj-close')
  const header=element('header')
  const label=element('div')
  label.append(element('small',partyCopy.name),title)
  header.append(element('i','','dj-disc'),label,close)
  const intro=element('p')
  const list=element('div','','dj-list')
  const records=builtins.map(track=>{
    const row=button('',copy[track],()=>void change({track}))
    row.dataset.track=track
    const details=element('span')
    const status=element('strong',copy.playing)
    details.append(element('b',copy[track]),element('small',copy.tempo[track]))
    row.append(details,status)
    list.append(row)
    return {row,status,track}
  })
  const guest=element('div','','dj-guest')
  const remove=button(copy.remove,copy.remove,()=>void change({track:'party'}))
  guest.append(element('b',copy.guest),remove)
  const upload=button('',copy.upload,()=>file.click(),'dj-upload')
  upload.append(element('b','↑  '+copy.upload),element('small',copy.limits))
  const file=element('input')
  file.hidden=true
  file.type='file'
  file.accept='.mp3,audio/mpeg'
  file.onchange=()=>{
    const value=file.files?.[0]
    file.value=''
    if(value)void change(value)
  }
  const status=element('p','','dj-status')
  status.setAttribute('role','status')
  const tip=element('small')
  list.append(upload)
  dialog.append(header,intro,list,guest,file,element('small',copy.rights+' '+copy.replace),tip,status)
  controls.append(action,dialog)

  let current:Playback|undefined,timer:ReturnType<typeof setTimeout>|undefined
  let busy=false,disposed=false,message=''
  function render() {
    const track=current?.song.track ?? 'party'
    const waiting=!!live() && !current
    intro.textContent=live()?copy.intro:copy.preview
    for(const item of records){
      const active=!waiting && item.track===track
      item.status.hidden=!active
      item.row.setAttribute('aria-pressed',String(active))
      item.row.disabled=busy || waiting || active
    }
    guest.hidden=track!=='upload'
    upload.disabled=remove.disabled=busy || waiting
    tip.textContent=audio.listening?'':copy.help
    status.textContent=busy?copy.sending:message || (waiting?copy.pending:'')
  }
  function receive(next?:Playback) {
    if(disposed)return
    clearTimeout(timer)
    if(next?.song.track==='upload'){
      const left=remaining(next.song,next.now())
      const fallback:Playback={now:next.now,song:{...next.song,track:'party'},load:unavailable}
      if(left>0) timer=setTimeout(()=>receive(fallback),left*1000)
      else next=fallback
    }
    current=next
    audio.select(next)
    message=''
    render()
  }
  async function unavailable():Promise<ArrayBuffer>{throw Error('expired')}
  async function change(value:File|Selection) {
    if(busy)return
    const revision=current?.song.revision??0
    busy=true
    render()
    try {
      const input:Selection=value instanceof File ? {track:'upload',file:value,duration:await duration(value)} : value
      if(disposed || action.hidden)return
      if(live()){
        const connection=live()?.music
        if(!connection)throw Error('offline')
        await connection.change(input,revision)
      } else {
        const song={track:input.track,revision:revision+1,start:Date.now(),duration:input.track==='upload'?input.duration:0}
        receive({song,now:Date.now,load:input.track==='upload'?()=>input.file.arrayBuffer():unavailable})
      }
    } catch(e) {
      const code=e instanceof Error?e.message:''
      message=code==='40001'?copy.stale:code==='PT429'?copy.wait:
        code==='invalid'||code==='22023'?copy.invalid:copy.failed
    } finally { busy=false;render() }
  }
  function open() {
    if(action.hidden || controls.hidden || document.querySelector('dialog[open],#chat-panel:not([hidden])'))return
    reset()
    message=''
    render()
    dialog.showModal()
  }
  function keydown(event:KeyboardEvent) {
    if(event.code!=='KeyE'||event.repeat||event.defaultPrevented||event.isComposing||event.altKey||
      event.ctrlKey||event.metaKey||event.shiftKey||action.hidden||
      (event.target instanceof HTMLElement && (event.target.isContentEditable||event.target.matches('input,textarea,select'))))return
    event.preventDefault()
    open()
  }
  dialog.onclose=()=>{reset();if(!action.hidden)action.focus({preventScroll:true})}
  window.addEventListener('keydown',keydown)
  return {receive,get open(){return dialog.open},close(){dialog.close()},
    update(room:number,position:{x:number,z:number}){
      const hide=!byDeck(room,position)
      if(action.hidden!==hide)action.hidden=hide
    },
    dispose(){
      disposed=true
      clearTimeout(timer)
      window.removeEventListener('keydown',keydown)
      guide.remove()
      action.remove()
      dialog.remove()
    }}
}
