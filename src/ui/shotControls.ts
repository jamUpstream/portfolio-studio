import { element } from './projectPanel.ts'

export function slider(bar:HTMLElement,refresh:()=>void,text:string,min:number,max:number,value:number,step:number){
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
    readout.textContent=min<0 ? (n===0?'0':(n<0?'← ':'→ ')+Math.abs(n))+(min===-180?'°':'') : n+'%'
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
