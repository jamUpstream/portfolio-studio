import type { DirectionalLight } from 'three'

export type Tier = 'low' | 'medium' | 'high'
export type Quality = 'auto' | Tier
type Device = { touch:boolean, cores?:number, memory?:number }
const caps = {low:1, medium:1.5, high:2}

function startingTier({touch,cores=4,memory=8}:Device):Tier {
  if (cores<=2 || memory<=2) return 'low'
  return touch || cores<=4 || memory<=4 ? 'medium' : 'high'
}

export function createQuality(device:Device, mode:Quality='auto') {
  const initial = startingTier(device)
  const minimumFps = device.touch ? 28 : 50
  let tier = mode==='auto' ? initial : mode
  let shadowTime = 0
  let frames = 0, seconds = 0, slowWindows = 0

  function reset() {
    shadowTime = frames = seconds = slowWindows = 0
  }

  return {
    get tier() { return tier },
    get mode() { return mode },
    ratio(dpr:number) { return Math.min(dpr,caps[tier]) },
    set(next:Quality) {
      reset()
      mode = next
      tier = next==='auto' ? initial : next
    },
    // Only the sun depth pass is rate limited. Keep fractional time on fast displays.
    shadowDue(dt:number) {
      if (tier==='low') return false
      const interval=tier==='high' ? 1/60 : 1/30
      if (dt<=0 || dt>=2*interval) {
        shadowTime=0
        return true
      }
      shadowTime+=dt
      if(shadowTime+1e-8<interval)return false
      shadowTime=Math.min(interval,Math.max(0,shadowTime-interval))
      return true
    },
    sample(dt:number) {
      if (mode!=='auto' || tier==='low') return false
      if (dt<=0) {
        reset()
        return false
      }
      // Require two consecutive slow windows so a room change cannot drop quality.
      seconds += dt
      frames++
      if (seconds<2) return false
      slowWindows = frames/seconds<minimumFps ? slowWindows+1 : 0
      frames = seconds = 0
      if (slowWindows<2) return false
      tier = tier==='high' ? 'medium' : 'low'
      reset()
      return true
    },
  }
}

export function applyShadows(renderer:{shadowMap:{enabled:boolean,needsUpdate:boolean}},
  sun:DirectionalLight, tier:Tier) {
  const { shadow } = sun
  const enabled = tier!=='low'
  const size = tier==='high' ? 2048 : 1024
  if (!enabled || shadow.mapSize.x!==size) {
    shadow.dispose()
    shadow.map = shadow.mapPass = null
  }
  if (enabled) shadow.mapSize.set(size,size)
  sun.castShadow = renderer.shadowMap.enabled = enabled
  shadow.autoUpdate = false
  shadow.needsUpdate = enabled
  renderer.shadowMap.needsUpdate = enabled
}
