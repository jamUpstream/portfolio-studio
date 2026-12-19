import { arcadeGameCopy as copy } from '../data/content.ts'
import { MemoryMatch, PixelRush, StackAttack } from '../player/arcadeGames.ts'
import { button, element } from './projectPanel.ts'
import './arcadeGames.css'

type Context = CanvasRenderingContext2D

function rect(c: Context, color: string, x: number, y: number, width: number, height: number) {
  c.fillStyle = color
  c.fillRect(Math.round(x), Math.round(y), width, height)
}

// Each row is a bitmask, starting at the top of the sprite.
function sprite(c: Context, color: string, rows: number[], x: number, y: number, size: number) {
  rows.forEach((bits, row) => {
    for (let i = 0; bits; bits >>= 1, i++) {
      if (bits & 1) rect(c, color, x + (7 - i) * size, y + row * size, size, size)
    }
  })
}

function night(c: Context, scroll: number) {
  rect(c, '#101425', 0, 0, 320, 240)
  for (let i = 0; i < 64; i++) {
    const x = (i * 73) % 320, y = (i * i * 17 + i * 11 + scroll) % 240
    rect(c, '#556389', x, y, 1, 2)
    if (i % 8 === 0) {
      rect(c, '#8191c0', x - 2, y, 5, 1)
      rect(c, '#8191c0', x, y - 2, 1, 5)
    }
  }
}

function highway(c: Context, game: PixelRush, reduce: boolean) {
  const scroll = reduce ? 0 : game.elapsed * 50
  night(c, scroll)
  for (let i = 0; i <= 5; i++) {
    const x = 20 + i * 56
    if (i === 0 || i === 5) {
      rect(c, '#243752', x - 3, 0, 7, 240)
      rect(c, '#53989f', x, 0, 1, 240)
    } else {
      for (let j = -1; j < 12; j++) rect(c, '#283856', x, j * 20 + scroll % 20, 1, 8)
    }
  }
  const x = 32 + game.lane * 56
  rect(c, '#54fee112', x - 11, 0, 54, 240)
  rect(c, '#87ddfa', x + 12, 182, 8, 12 + Math.round(scroll % 5))
  rect(c, '#fff5a7', x + 14, 182, 4, 8)
  sprite(c, '#77f3d0', [24,24,60,60,126,255,255,195], x, 154, 4)
  sprite(c, '#f7ffed', [24,24,36,36,66,129,24], x, 154, 4)
  sprite(c, '#1a364a', [0,0,24,24,60,0,0,66], x, 154, 4)
  for (const rock of game.rocks) {
    const x = 32 + rock.lane * 56, y = rock.y - 16
    sprite(c, '#dc526e', [60,126,255,255,255,255,126,60], x, y, 4)
    sprite(c, '#ff9b64', [60,126,255,255,255,126,60], x, y, 4)
    sprite(c, '#fff4be', [0,36,24,24,36], x, y + 4, 4)
  }
}

function tower(c: Context, game: StackAttack) {
  night(c, 0)
  // Stepped sunset over a miniature skyline.
  for (let i = 0; i < 8; i++) {
    rect(c, 'rgba(233,92,137,' + (i * .045) + ')', 0, 63 + i * 13, 320, 13)
  }
  rect(c, '#5e294f', 0, 167, 320, 73)
  sprite(c, '#f7b282', [60,126,255,255,255,255,126,60], 247, 78, 5)
  for (let j = 0; j < 4; j++) rect(c, '#643454', 247, 98 + 6 * j, 40, j + 1)
  for (let i = 0; i < 20; i++) {
    const y = 100 + (i * 37) % 95
    rect(c, '#262640', i * 17, y, 16, 240 - y)
    for (let j = y + 6; j < 228; j += 11) {
      rect(c, (i + j) % 3 ? '#3b3959' : '#94607c', i * 17 + 4, j, 3, 4)
    }
  }
  const colors = ['#ff806a','#ffa569','#ffc66f','#fa918d','#ef7dad']
  const block = (x: number, y: number, width: number, index: number) => {
    rect(c, colors[index % colors.length]!, x, y, width, 17)
    rect(c, '#ffedbf', x, y, width, 2)
    rect(c, '#77224373', x, y + 13, width, 4)
    for (let i = 6; i < width - 3; i += 9) rect(c, '#7b2a494a', x + i, y + 6, 3, 4)
  }
  const height = game.layers.length
  const y = 212 - height * 18
  rect(c, '#ffb98932', game.top.x, 0, game.top.width, y + 18)
  game.layers.forEach(({x, width}, i) => block(x, 212 - i * 18, width, game.score - height + 1 + i))
  block(game.x, y - 24, game.top.width, game.score + 1)
  rect(c, '#ae5973', 0, 230, 320, 2)
  rect(c, '#522f4d', 0, 232, 320, 8)
}

const faces = [
  [0,102,255,255,126,60,24,0],
  [24,24,255,126,60,126,102,0],
  [60,102,195,255,102,60,24,0],
  [0,15,63,123,119,111,94,128],
  [28,56,112,112,121,63,30,0],
  [14,28,56,126,28,24,48,32],
  [60,102,102,12,24,0,24,0],
]
const inks = ['#ff7b99','#ffdb68','#64def4','#78e598','#e1acff','#ff9a5c','#d3beff']

function cards(field: HTMLElement, game: MemoryMatch, flip: (index: number) => void) {
  const grid = element('div', '', 'arcade-deck'), clock = element('div', '', 'match-clock')
  grid.append(clock)
  field.append(grid)
  const controls = game.deck.map((icon, i) => {
    const card = button('', '', () => flip(i))
    const art = element('canvas')
    art.width = art.height = 8
    card.append(art)
    grid.append(card)
    const c = art.getContext('2d')!
    let previous = -1
    return () => {
      const state = game.matched.has(i) ? 2 : game.visible(i) ? 1 : 0
      if (state === previous) return
      previous = state
      const face = state ? icon : 6
      card.className = state === 2 ? 'paired' : state ? 'revealed' : ''
      card.setAttribute('aria-disabled', String(state === 2))
      card.setAttribute('aria-label', [copy.card, i + 1, state ? copy.symbols[icon] : copy.hidden,
        state === 2 ? copy.matched : ''].join(' ').trim())
      c.clearRect(0, 0, 8, 8)
      sprite(c, inks[face]!, faces[face]!, 0, 0, 1)
    }
  })
  return () => {
    const seconds = Math.ceil(game.remaining)
    const label = copy.timer + '  ' + (seconds === 60 ? '1:00' : '0:' + String(seconds).padStart(2, '0'))
    if (label !== clock.textContent) clock.textContent = label
    controls.forEach(draw => draw())
  }
}

export function playGame(host: HTMLElement, game: number, score: (n: number) => void,
  finish: (n: number) => void, sound: (success: boolean) => void): () => void {
  const field = element('div', '', 'arcade-field')
  host.append(field)
  const model = game === 1 ? new PixelRush() : game === 2 ? new StackAttack() : new MemoryMatch()
  let draw: () => void
  if (model instanceof MemoryMatch) {
    draw = cards(field, model, act)
  } else {
    const canvas = element('canvas')
    canvas.width = 320
    canvas.height = 240
    field.append(canvas)
    const c = canvas.getContext('2d')!
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
    if (model instanceof PixelRush) {
      draw = () => highway(c, model, reduced)
      for (const dir of [-1, 1]) {
        const key = button('', dir < 0 ? copy.left : copy.right, () => act(dir), 'lane-key')
        key.append(element('span', dir < 0 ? '◀' : '▶'))
        field.append(key)
      }
    } else {
      draw = () => tower(c, model)
      field.append(button('', copy.drop, () => act(0)))
    }
  }

  let frame = 0, previous = performance.now(), current = -1, stopped = false
  const resetClock = () => { previous = performance.now() }
  document.addEventListener('visibilitychange', resetClock)

  function stop() {
    stopped = true
    cancelAnimationFrame(frame)
    document.removeEventListener('visibilitychange', resetClock)
    field.onkeydown = null
    field.remove()
  }

  function render() {
    if (model.score !== current) {
      current = model.score
      score(current)
    }
    if (model.done) {
      stop()
      sound(model instanceof MemoryMatch && model.matched.size === 12)
      finish(current)
    } else draw()
  }

  function tick() {
    const now = performance.now()
    model.tick((now - previous) / 1000)
    previous = now
  }

  function act(input: number) {
    if (stopped || document.hidden) return
    // Resolve a tap at its own timestamp, even between slow animation frames.
    tick()
    const before = model.score
    if (model instanceof PixelRush) model.move(input)
    else if (model instanceof StackAttack) model.drop()
    else model.flip(input)
    if (model.score > before && !model.done) sound(true)
    render()
  }

  const keys = Array.from(field.querySelectorAll('button'))
  field.onkeydown = event => {
    const key = event.key.toLowerCase()
    const dx = key === 'arrowleft' || key === 'a' ? -1 : key === 'arrowright' || key === 'd' ? 1 : 0
    const dy = key === 'arrowup' ? -4 : key === 'arrowdown' ? 4 : 0
    if (event.altKey || event.ctrlKey || event.metaKey) return
    if (model instanceof MemoryMatch && (dx || dy)) {
      event.preventDefault()
      const index = keys.findIndex(k => k === document.activeElement)
      keys[(index + dx + dy + keys.length) % keys.length]?.focus({ preventScroll: true })
    } else if ((model instanceof PixelRush && dx) || (model instanceof StackAttack && key === ' ')) {
      event.preventDefault()
      if (!event.repeat) act(dx)
    }
  }

  function loop() {
    if (stopped) return
    if (!document.hidden) {
      tick()
      render()
    }
    if (!stopped) frame = requestAnimationFrame(loop)
  }
  keys[0]?.focus({ preventScroll: true })
  loop()
  return stop
}
