import { Group } from 'three'
import { joinery } from './desks.ts'
import { cabinetXs } from '../player/arcade.ts'

export function arcadeArt(){
  const kit=new Group()
  const ink=0x252238, trim=0x484161, wood=0xc88852, cream=0xffe8bc
  const lights=joinery()
  for(const [i,x] of cabinetXs.entries()){
    const {box,finish}=joinery()
    const accent=[0x54e7bf,0xff795e,0xbca1ff][i]!
    box(x,1.54,-3.04,1.76,3.04,1.26,ink,.07)
    box(x,.57,-2.96,1.72,1.08,1.36,trim,.04)
    box(x,1.84,-2.39,1.54,1.16,.145,trim,.065)
    box(x,2.795,-2.65,1.79,.52,.89,ink,.045)
    box(x,1.066,-2.48,1.76,.18,.53,accent,.045)
    box(x,.59,-2.262,.55,.52,.05,ink,.035)
    for(const s of [-1,1]){
      box(x+s*.875,1.57,-2.99,.09,3.08,1.39,wood,.035)
      lights.box(x+s*.82,1.85,-2.33,.036,1.26,.036,accent)
      lights.box(x+s*.13,.63,-2.225,.15,.22,.035,0xff5949,.012)
      box(x+s*.13,.65,-2.20,.03,.10,.018,ink)
      box(x+s*.87,.18,-2.245,.08,.18,.05,ink)
      for(let j=0;j<5;j++)box(x+s*(.35+j*.088),2.46,-2.4,.055,.08,.032,cream)
    }
    for(let j=0;j<3;j++)box(x,.14+j*.065,-2.27,1.7,.036,.04,j===1?cream:accent)
    box(x-.46,1.216,-2.31,.046,.2,.046,cream)
    box(x-.46,1.32,-2.31,.143,.143,.143,0xff524e,.065)
    for(let j=0;j<3;j++)box(x+.16+j*.186,1.183,-2.305,.135,.07,.135,[cream,ink,0xff524e][j]!,.032)
    const cabinet=finish()
    cabinet.name=['Rush','Stack','Memory'][i]!
    kit.add(cabinet)
  }
  const {box,finish}=joinery()
  for(const s of [-1,1]){
    const x=s*4.35
    box(x,.8,3.22,1.5,1.58,1.08,wood,.07)
    box(x,.8,2.66,1.36,1.44,.1,ink,.045)
    for(const side of [-1,1]){
      for(const [y,r] of [[.52,.57],[1.17,.37]] as const){
        box(x+side*.32,y,2.59,r,r,.1,trim,r*.49)
        box(x+side*.32,y,2.535,r*.58,r*.58,.06,ink,.1)
      }
    }
    for(let i=0;i<12;i++)lights.box(x-.61+i*.11,1.47,2.59,.065,.09,.06,i<9?0x71eacc:0xff886b)
    box(x,1.63,3.22,1.47,.12,1.03,ink,.036)
    box(x,1.73,3.22,.82,.08,.82,trim,.04)
    box(x,1.78,3.22,.19,.04,.19,cream)
  }
  const decor=finish(), neon=lights.finish()
  decor.name='Decor'
  neon.name='Neon'
  kit.add(decor,neon)
  return kit
}
