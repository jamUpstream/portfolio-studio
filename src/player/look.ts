export const colors = [0x78977e,0xf5e9d3,0x343943,0xb05e43,0x507ca3,0xd69a37,0xd68d96,0x815e89]
export const skinTones = [0xffdec7,0xeec197,0xd69a75,0xb67750,0x875439,0x573526]
export const hairColors = [0x42302a,0x241f24,0x794933,0xce985d,0xbab5ab,0xa34f32]

const sizes = {hair:3, hat:3, top:3, glasses:2, bag:2, skin:skinTones.length, hairColor:hairColors.length,
  hatColor:colors.length, shirt:colors.length, pants:colors.length, shoes:colors.length}
export type Look = Record<keyof typeof sizes,number>
export const defaultLook:Look = {hair:0,hat:1,top:0,glasses:0,bag:1,skin:2,hairColor:0,hatColor:0,shirt:1,pants:2,shoes:1}
const keys = Object.keys(sizes) as (keyof Look)[]

export function readLook(value:unknown):Look|undefined {
  if (!value || typeof value!=='object' || Array.isArray(value) || Object.keys(value).length!==keys.length) return
  const look = {...defaultLook}
  for (const key of keys) {
    const n = (value as Look)[key]
    if (!Object.hasOwn(value,key) || !Number.isInteger(n) || n<0 || n>=sizes[key]) return
    look[key]=n
  }
  return look
}

export function randomLook():Look {
  const look = {...defaultLook}
  for (const key of keys) look[key]=Math.floor(Math.random()*sizes[key])
  return look
}

// Unedited guests keep a roll through Retry and reload. Only Save persists it across visits.
const key = 'studio.guest.v1'
type Store = Pick<Storage,'getItem'|'setItem'>
function read(store:Store|undefined, kind:'localStorage'|'sessionStorage') {
  try { return readLook(JSON.parse((store ?? window[kind]).getItem(key) ?? 'null')) } catch { return }
}
export function guestLook(local?:Store,session?:Store):Look {
  const existing = read(local,'localStorage') ?? read(session,'sessionStorage')
  if (existing) return existing
  const look = randomLook()
  try { (session ?? window.sessionStorage).setItem(key,JSON.stringify(look)) } catch { /* memory only */ }
  return look
}

export function saveGuest(look:Look,local?:Store,session?:Store) {
  const data = JSON.stringify(look)
  try { (local ?? window.localStorage).setItem(key,data) } catch { return false }
  try { (session ?? window.sessionStorage).setItem(key,data) } catch { /* optional tab cache */ }
  return true
}
