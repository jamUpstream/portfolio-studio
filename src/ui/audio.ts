import { createAudio, type Cue } from '../core/audio.ts'
import { soundCopy as copy } from '../data/content.ts'
import { button, element } from './projectPanel.ts'
import './audio.css'

const key='studio.audio.v1'
const defaults={music:40,effects:55}

export function installAudio() {
  const player=createAudio()
  const gesture=new AbortController()
  const levels={...defaults}
  let party=false, arcade=false, enabled=false, restore=false, unavailable=false
  try {
    const saved=JSON.parse(localStorage.getItem(key) ?? 'null')
    if (saved) {
      for (const field of ['music','effects'] as const) {
        const n=saved[field]
        if (Number.isInteger(n) && n>=0 && n<=100) levels[field]=n
      }
      restore=saved.enabled===true
    }
  } catch { /* Private browsing or a damaged preference. */ }

  const speaker=button('',copy.on,()=>toggle(!enabled))
  speaker.id='sound'
  speaker.innerHTML=`<svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M3 9h4l5-4v14l-5-4H3z"/>
    <path class="waves" d="M15.5 9a5 5 0 0 1 0 6M18.5 6a9 9 0 0 1 0 12"/>
    <path class="mute" d="m16 10 5 5m0-5-5 5"/>
  </svg>`
  document.querySelector('#controls')!.append(speaker)

  const settings=element('fieldset')
  settings.id='sound-settings'
  const legend=element('legend',copy.title)
  const status=element('span')
  status.setAttribute('role','status')
  legend.append(status)
  settings.append(legend)
  document.querySelector('#quality')!.after(settings)
  const music=slider('music')
  const effects=slider('effects')

  function slider(field:keyof typeof levels) {
    const label=element('label',copy[field])
    const input=element('input')
    input.type='range'
    input.id=field+'-level'
    const value=element('span')
    value.setAttribute('aria-hidden','true')
    function paint() {
      input.value=String(levels[field])
      value.textContent=input.value+'%'
      input.setAttribute('aria-valuetext',value.textContent)
    }
    paint()
    if (field==='effects') input.onchange=()=>player.cue('open')
    input.oninput=()=>{
      levels[field]=input.valueAsNumber
      paint()
      toggle(!!(levels.music || levels.effects))
    }
    label.append(input,value)
    settings.append(label)
    return paint
  }

  function mix(inParty:boolean,inArcade=arcade) {
    party=inParty
    arcade=inArcade
    player.mix(enabled?levels.music/100:0,enabled?levels.effects/100:0,party,arcade)
  }
  function render() {
    speaker.title=unavailable?copy.unavailable:enabled?copy.off:copy.on
    speaker.setAttribute('aria-label',speaker.title)
    speaker.setAttribute('aria-pressed',String(enabled))
    status.textContent=unavailable?copy.unavailable:''
    mix(party)
  }
  function save() {
    try {localStorage.setItem(key,JSON.stringify({...levels,enabled}))} catch { /* Session only. */ }
  }
  function toggle(on:boolean) {
    gesture.abort()
    if (on && !levels.music && !levels.effects) {
      Object.assign(levels,defaults)
      music()
      effects()
    }
    const unlock=on && !enabled
    enabled=on
    unavailable=false
    render()
    save()
    if (unlock) void player.enable().then(ok=>{
      if (!ok && enabled) {
        enabled=false
        unavailable=true
        render()
        save()
      }
    })
  }
  render()
  // Returning listeners still need a real interaction before audio can start.
  if (restore) {
    function resume(event:PointerEvent|KeyboardEvent) {
      if (!event.isTrusted || document.hidden || speaker.closest('[hidden]')) return
      if (event.target instanceof Element && event.target.closest('#sound,#sound-settings')) return
      if (event instanceof KeyboardEvent && (event.key==='Tab' || event.repeat || event.altKey || event.ctrlKey || event.metaKey)) return
      toggle(true)
    }
    const options={signal:gesture.signal,capture:true}
    window.addEventListener('pointerup',resume,options)
    window.addEventListener('keydown',resume,options)
  }
  return {mix,select:player.select,get listening(){return enabled && levels.music>0},silence:()=>player.mix(0,0,party),cue:(id:Cue)=>player.cue(id),dispose(){
    enabled=false
    gesture.abort()
    speaker.remove()
    settings.remove()
    player.dispose()
  }}
}
