import { element } from './projectPanel.ts'

// Reuse the arcade score and close button. The strip belongs to this round.
export function mountScore(dialog:HTMLElement,strip:HTMLElement){
  dialog.querySelector('.game-score')!.before(strip)
  const badge=element('i','','sport-mark')
  badge.setAttribute('aria-hidden','true')
  const golf=dialog.dataset.game==='5'
  badge.innerHTML='<svg viewBox="0 0 36 36" fill="none">'+(golf?
    '<ellipse cx="18" cy="27" rx="15" ry="5" fill="#6ed8a4"/><ellipse cx="15" cy="26" rx="5" ry="2" fill="#0c463e"/>'+
    '<path d="M15 26V4" stroke="#fff6dd" stroke-width="2.2" stroke-linecap="round"/><path fill="#ffba62" d="M16 4l15 6-15 6z"/><circle cx="26" cy="24" r="3.4" fill="#fffef5"/>':
    '<path fill="#fff5db" d="M11 31c-5-7-3-12 0-17 2-4-2-6 0-10 1-3 6-3 7 0 2 4-2 6 0 10 3 5 5 10 0 17z"/>'+
    '<path stroke="#ed6c58" stroke-width="2" d="M11.4 11h6.2M10.5 15h8"/><circle cx="24" cy="23" r="10" fill="#75e3ce" stroke="#103238" stroke-width="2"/>'+
    '<path d="M20 21h.1m3-3h.1m1.7 4h.1" stroke="#143136" stroke-width="2.6" stroke-linecap="round"/>')+'</svg>'
  strip.prepend(badge)
}

export function slider(bar:HTMLElement,refresh:()=>void,text:string,min:number,max:number,value:number,step:number){
  const label=element('label','',min<0?'shot-aim':'shot-power')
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
    readout.textContent=min<0 ? (n===0?'0':(n<0?'← ':'→ ')+Math.abs(n))+(min===-180?'°':'') : n+'%'
    input.setAttribute('aria-valuetext',min<0?n+(min===-180?'°':''):readout.textContent)
    label.style.setProperty('--value',100*(n-min)/(max-min)+'%')
    refresh()
  }
  update()
  input.oninput=update
  name.append(readout)
  label.append(name,input)
  bar.append(label)
  return input
}

export function shotKeys(dialog:HTMLElement,aim:HTMLInputElement,power:HTMLInputElement,launch:()=>void){
  return (e:KeyboardEvent)=>{
    if(e.altKey || e.ctrlKey || e.metaKey || e.isComposing || e.target===dialog.querySelector('.arcade-close'))return
    if(e.code==='Space' || e.code==='Enter'){
      e.preventDefault()
      if(!e.repeat)launch()
      return
    }
    if(!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','KeyW','KeyA','KeyS','KeyD'].includes(e.code))return
    e.preventDefault()
    if(aim.disabled)return
    const input=['ArrowLeft','ArrowRight','KeyA','KeyD'].includes(e.code)?aim:power
    if(['ArrowRight','ArrowUp','KeyW','KeyD'].includes(e.code))input.stepUp()
    else input.stepDown()
    input.dispatchEvent(new Event('input'))
  }
}
