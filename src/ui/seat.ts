import { seatCopy } from '../data/content.ts'
import { element } from './projectPanel.ts'
import './seat.css'

export function bindSeat(controls:HTMLElement, activate:()=>void) {
  const prompt = element('button')
  prompt.id = 'seat-action'
  prompt.hidden = true
  prompt.setAttribute('aria-keyshortcuts','E')
  prompt.setAttribute('aria-live','polite')
  const label = element('span')
  const shortcut = element('kbd','E')
  shortcut.setAttribute('aria-hidden','true')
  prompt.onclick = activate
  prompt.append(label,shortcut)
  controls.append(prompt)

  function key(event:KeyboardEvent) {
    if (event.code!=='KeyE' || event.defaultPrevented || event.repeat || event.isComposing ||
        event.shiftKey || event.ctrlKey || event.altKey || event.metaKey ||
        prompt.disabled || prompt.hidden || controls.hidden || document.hidden || document.querySelector('dialog[open]')) return
    const target = event.target
    if (target instanceof HTMLElement && (target.isContentEditable || target.matches('input,textarea,select'))) return
    event.preventDefault()
    activate()
  }
  window.addEventListener('keydown',key)

  let current: keyof typeof seatCopy|undefined
  return {
    update(action:keyof typeof seatCopy|undefined) {
      if (action===current) return
      current = action
      if (!action && document.activeElement===prompt) document.querySelector('canvas')?.focus({preventScroll:true})
      prompt.disabled = action==='stepBack' || action==='clearDoors' || action==='pending' || action==='occupied'
      shortcut.hidden = prompt.disabled
      prompt.hidden = !action
      if (action) label.textContent = seatCopy[action]
    },
    dispose() {
      window.removeEventListener('keydown',key)
      prompt.remove()
    },
  }
}
