const movement = new Set([
  'KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowLeft', 'ArrowDown', 'ArrowRight',
])

export function bindInput(canvas: HTMLCanvasElement, stick: HTMLButtonElement) {
  const listeners = new AbortController()
  const options = { signal: listeners.signal }
  const keys = new Set<string>()
  const knob = stick.firstElementChild as HTMLElement
  let thumb: number | undefined
  let stickBox: DOMRect
  let drag: number | undefined
  let stickX = 0, stickY = 0
  let lastX = 0, lastY = 0
  let lookX = 0, lookY = 0

  const inactive = () => canvas.hidden || document.hidden
  window.addEventListener('keydown', event => {
    if (inactive() || event.defaultPrevented || event.isComposing || !movement.has(event.code)) return
    if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return
    const focus = document.activeElement as HTMLElement | null
    if (focus && (focus.closest('dialog[open]') || focus.isContentEditable || /^(INPUT|SELECT|TEXTAREA)$/.test(focus.tagName))) return
    event.preventDefault()
    if (!event.repeat) keys.add(event.code)
  }, options)
  window.addEventListener('keyup', event => keys.delete(event.code), options)

  function updateStick(event: PointerEvent) {
    if (event.pointerId !== thumb) return
    const { left, top, width, height } = stickBox
    const radius = width / 4
    const dx = event.clientX - left - width / 2
    const dy = event.clientY - top - height / 2
    const length = Math.hypot(dx, dy)
    const strength = Math.min(1, Math.max(0, (length / radius - .12) / .88))
    stickX = strength ? dx / length * strength : 0
    stickY = strength ? -dy / length * strength : 0
    const scale = radius / Math.max(radius, length)
    knob.style.transform = `translate(${dx * scale}px, ${dy * scale}px)`
  }
  stick.addEventListener('pointerdown', event => {
    if (inactive() || event.button !== 0 || thumb !== undefined) return
    // The stick is fixed and the studio resets gestures on resize.
    stickBox = stick.getBoundingClientRect()
    if (!stickBox.width || !stickBox.height) return
    stick.setPointerCapture(event.pointerId)
    thumb = event.pointerId
    updateStick(event)
  }, options)
  stick.addEventListener('pointermove', updateStick, options)

  canvas.addEventListener('pointerdown', event => {
    if (inactive() || event.button !== 0 || drag !== undefined) return
    const { left, width } = canvas.getBoundingClientRect()
    if (event.pointerType === 'touch' && event.clientX < left + width / 2) return
    canvas.setPointerCapture(event.pointerId)
    drag = event.pointerId
    lastX = event.clientX
    lastY = event.clientY
  }, options)
  canvas.addEventListener('pointermove', event => {
    if (event.pointerId !== drag) return
    lookX += event.clientX - lastX
    lookY += event.clientY - lastY
    lastX = event.clientX
    lastY = event.clientY
  }, options)

  function centerStick() {
    thumb = undefined
    stickX = stickY = 0
    knob.style.transform = ''
  }
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) {
    stick.addEventListener(type, event => {
      if (thumb === event.pointerId) centerStick()
    }, options)
    canvas.addEventListener(type, event => {
      if (drag !== event.pointerId) return
      drag = undefined
      // Normal release keeps the final swipe until the next frame.
      if (type !== 'pointerup') lookX = lookY = 0
    }, options)
  }

  function reset() {
    keys.clear()
    if (drag !== undefined && canvas.hasPointerCapture(drag)) canvas.releasePointerCapture(drag)
    if (thumb !== undefined && stick.hasPointerCapture(thumb)) stick.releasePointerCapture(thumb)
    drag = undefined
    lookX = lookY = 0
    centerStick()
  }
  window.addEventListener('blur', reset, options)
  document.addEventListener('visibilitychange', reset, options)

  const held = (letter: string, arrow: string) => Number(keys.has(letter) || keys.has(arrow))
  return {
    read() {
      const right = held('KeyD', 'ArrowRight') - held('KeyA', 'ArrowLeft') || stickX
      const forward = held('KeyW', 'ArrowUp') - held('KeyS', 'ArrowDown') || stickY
      const input = { right, forward, lookX, lookY }
      lookX = lookY = 0
      return input
    },
    reset,
    dispose() {
      listeners.abort()
      reset()
    },
  }
}
