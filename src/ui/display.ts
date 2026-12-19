import { displayCopy as copy, landscapes, landscapeChoice, type Landscape } from '../data/content.ts'
import { applyShadows, createQuality } from '../core/quality.ts'
import type { DirectionalLight, WebGLRenderer } from 'three'

// Storage can be unavailable in private windows. Keep the controls usable there.
function preference(key:string, value?:string) {
  try {
    if (value===undefined) return localStorage.getItem('studio.'+key)
    localStorage.setItem('studio.'+key,value)
  } catch { return null }
}

export function lighting() {
  const button = document.querySelector<HTMLButtonElement>('#theme')!
  let dark = preference('theme')==='dark'
  let update: ((night:boolean, transition:boolean)=>void) | undefined
  function paint() {
    document.documentElement.dataset.theme = dark ? 'dark' : 'light'
    document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')!.content = dark ? '#222522' : '#f7f6f2'
    button.title = dark ? copy.day : copy.night
    button.setAttribute('aria-label',button.title)
    update?.(dark,true)
  }
  paint()
  button.hidden = false
  button.onclick = () => {
    dark = !dark
    preference('theme',dark ? 'dark' : 'light')
    paint()
  }
  return (destination:HTMLElement, setNight?:typeof update) => {
    destination.append(button)
    update = setNight
    update?.(dark,false)
  }
}

export function windowView(select:(id:Landscape)=>void) {
  const saved=landscapeChoice(preference('landscape'))
  const field=document.createElement('fieldset')
  field.id='landscape'
  const legend=document.createElement('legend')
  legend.textContent=copy.scenery
  const options=document.createElement('div')
  field.append(legend,options)
  for(const id of Object.keys(landscapes) as Landscape[]){
    const option=document.createElement('label')
    const radio=document.createElement('input')
    radio.type='radio'
    radio.name='landscape'
    radio.value=id
    radio.checked=id===saved
    radio.onchange=()=>{
      preference('landscape',id)
      select(id)
    }
    const thumbnail=document.createElement('span')
    thumbnail.className=id
    option.append(radio,thumbnail,landscapes[id])
    options.append(option)
  }
  document.querySelector('#landscape')?.remove()
  document.querySelector('#quality')!.before(field)
  select(saved)
}

export function graphics(renderer:WebGLRenderer, sun:DirectionalLight, resize:()=>void) {
  const saved = preference('quality')
  const quality = createQuality({
    cores:navigator.hardwareConcurrency,
    memory:(navigator as Navigator & {deviceMemory?:number}).deviceMemory,
    touch:matchMedia('(pointer: coarse)').matches,
  },saved==='low'||saved==='medium'||saved==='high' ? saved : 'auto')
  const group = document.querySelector<HTMLElement>('#quality')!
  const legend = document.createElement('legend')
  const options = document.createElement('div')
  const current = document.createElement('span')
  legend.append(copy.quality,current)
  group.replaceChildren(legend,options)
  const help = document.querySelector<HTMLButtonElement>('#help')!
  help.title = copy.controls
  help.setAttribute('aria-label',copy.controls)

  function apply() {
    applyShadows(renderer,sun,quality.tier)
    current.textContent = quality.mode==='auto' ? copy.auto+' · '+copy[quality.tier] : ''
    resize()
  }
  for (const mode of ['auto','low','medium','high'] as const) {
    const label = document.createElement('label')
    const choice = document.createElement('input')
    choice.type = 'radio'
    choice.name = 'quality'
    choice.value = mode
    choice.checked = mode===quality.mode
    choice.onchange = ()=>{
      preference('quality',mode)
      quality.set(mode)
      apply()
    }
    label.append(choice,copy[mode])
    options.append(label)
  }
  return { ratio:quality.ratio, apply, sample(dt:number) {
    if (quality.sample(dt)) apply()
    if (quality.shadowDue(dt)) sun.shadow.needsUpdate=true
  } }
}
