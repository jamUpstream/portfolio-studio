// All clocks use active play time in seconds. Coordinates are in a 320 × 240 field.
export class PixelRush {
  lane = 2
  done = false
  elapsed = 0
  rocks = [{ lane: 2, y: -20 }]
  private next = .9
  get score() { return Math.floor(this.elapsed * 10 + 1e-9) }

  move(direction: number) {
    if (this.done) return
    this.lane = Math.max(0, Math.min(4, this.lane + direction))
    this.check()
  }

  private check() {
    this.done = this.rocks.some(rock => rock.lane === this.lane && rock.y >= 150 && rock.y <= 190)
  }

  tick(seconds: number) {
    // Split long frames so an obstacle can't skip the player.
    while (!this.done && seconds > 0) {
      const dt = Math.min(1 / 60, seconds)
      this.elapsed += dt
      seconds -= dt
      for (const rock of this.rocks) rock.y += dt * Math.min(230, 100 + 3 * this.elapsed)
      if (this.rocks[0] && this.rocks[0].y > 258) this.rocks.shift()
      if (this.elapsed >= this.next) {
        this.rocks.push({ lane: Math.floor(Math.random() * 5), y: -20 })
        this.next += Math.max(.28, .9 - this.elapsed * .018)
      }
      this.check()
    }
  }
}

export class StackAttack {
  layers = [{ x: 110, width: 100 }]
  done = false
  score = 0
  private elapsed = 0
  get top() { return this.layers[this.layers.length - 1]! }
  get x() {
    const limit = 320 - this.top.width
    const distance = this.elapsed * Math.min(290, 130 + this.score * 9)
    const x = limit - Math.abs(distance % (2 * limit) - limit)
    return Math.round(this.score % 2 ? limit - x : x)
  }

  tick(seconds: number) {
    if (!this.done) this.elapsed += seconds
  }

  drop() {
    if (this.done || this.elapsed < .15) return
    const offset = this.x - this.top.x
    if (Math.abs(offset) >= this.top.width) {
      this.done = true
      return
    }
    // Reward well-timed taps with a clean edge.
    const trim = Math.abs(offset) < 4 ? 0 : Math.abs(offset)
    const width = this.top.width - trim
    this.layers.push({ x: this.top.x + (offset > 0 ? trim : 0), width })
    if (this.layers.length > 9) this.layers.shift()
    this.elapsed = 0
    this.score++
  }
}

export class MemoryMatch {
  readonly deck = Array.from({ length: 12 }, (_, i) => i % 6)
  readonly matched = new Set<number>()
  remaining = 60
  private open: number[] = []
  private hideIn = 0
  get done() { return this.remaining === 0 || this.matched.size === 12 }
  get score() {
    return this.matched.size * 50 + (this.matched.size === 12 ? Math.ceil(this.remaining) * 10 : 0)
  }

  constructor() {
    for (let i = this.deck.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1))
      const value = this.deck[i]!
      this.deck[i] = this.deck[j]!
      this.deck[j] = value
    }
  }

  visible(index: number) { return this.matched.has(index) || this.open.includes(index) }

  flip(index: number) {
    if (this.done || this.deck[index] === undefined || this.hideIn || this.visible(index)) return
    this.open.push(index)
    if (this.open.length < 2) return
    if (this.deck[this.open[0]!] === this.deck[index]) {
      for (const card of this.open) this.matched.add(card)
      this.open = []
    } else {
      this.hideIn = .7
    }
  }

  tick(seconds: number) {
    if (this.done) return
    this.remaining = Math.max(0, this.remaining - seconds)
    if (this.hideIn) {
      this.hideIn = Math.max(0, this.hideIn - seconds)
      if (!this.hideIn) this.open = []
    }
  }
}
