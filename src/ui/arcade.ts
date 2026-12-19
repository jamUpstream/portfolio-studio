import type { WebGLRenderer } from 'three'
import { golfCopy, bowlingCopy, arcadeCopy as copy } from '../data/content.ts'
import { golfStart,nearCabinet,readScores } from '../player/arcade.ts'
import type { createStudio } from '../world/studio.ts'
import type { sharedStudio } from '../world/shared.ts'
import type { createWalk } from '../player/walk.ts'
import { button,element } from './projectPanel.ts'
import './arcade.css'
import './bowling.css'

const actions=['rush','stack','memory','bowl','golf'] as const
const localBests=new Map<number,number>()
const key=(id:number)=>'studio.arcade.best.'+id
function best(id:number){
  const current=localBests.get(id)??0
  try{
    const n=Number(localStorage.getItem(key(id)))
    if(Number.isSafeInteger(n) && n>current)return n
  }catch{/* Storage can be disabled. */}
  return current
}

export function bindArcade(controls:HTMLElement,studio:ReturnType<typeof createStudio>,walk:ReturnType<typeof createWalk>,
  shared:ReturnType<typeof sharedStudio>,renderer:WebGLRenderer,reset:()=>void,sound:(ok:boolean)=>void){
  let active:(()=>void)|undefined
  const nearby=()=>walk.move || (studio.layout?.golf && !studio.golf) || (studio.layout?.bowling && !studio.bowling)?0:nearCabinet(studio.layout!.index,walk.root.position)
  function press(){
    const game=nearby(),data=copy.games[game-1]
    if(active || !data)return
    reset()
    const live=shared?.arcade
    const golf=game===5
    const tee=golf ? golfStart(walk.root.position) : -1
    // Convert stored descending scores back to strokes everywhere visitors see them.
    const display=(n:number)=>golf ? n ? String(61-n) : '—' : String(n)
    const personal=()=>(golf?golfCopy.best:copy.best)+' · '+display(best(game))
    const dialog=element('dialog')
    dialog.id='arcade'
    dialog.dataset.game=String(game)
    dialog.setAttribute('aria-labelledby','game-title')
    const title=element('h2',data.title)
    title.id='game-title'
    const header=element('header')
    const close=button('×',golf?golfCopy.close:game===4?bowlingCopy.close:copy.close,()=>dialog.close(),'arcade-close')
    const badge=element('span',golf?golfCopy.tee+' '+(tee+1):game===4?bowlingCopy.lane:'0'+game,'game-number')
    const counter=element('span','','game-score')
    const points=element('strong','0')
    counter.append((golf?golfCopy.strokes:copy.score)+' ',points)
    header.append(badge,title,counter,close)
    const menu=element('div','','arcade-menu')
    const intro=element('section')
    const summary=element('strong','','game-summary')
    const bestLabel=element('span',personal(),'game-best')
    const start=button(copy.start,copy.start,()=>void begin(),'arcade-start')
    const status=element('p',live?'':shared?copy.offline:copy.local,'game-status')
    status.setAttribute('role','status')
    const instructions=element('p',data.hint)
    intro.append(summary,instructions,bestLabel,start,status)
    const leaderboard=element('section','','game-ranks')
    const list=element('ol')
    leaderboard.append(element('h3',golf?golfCopy.ranks:copy.ranks),list)
    menu.append(intro)
    if(live)menu.append(leaderboard)
    const host=element('div','','game-host')
    host.hidden=true
    dialog.append(header,menu,host)
    let stop:(()=>void)|undefined
    let round=false,version=0
    async function refresh(){
      if(!live)return
      const expected=version
      list.textContent=copy.loading
      try{
        const ranks=readScores(await live.leaders(game))
        if(version!==expected)return
        list.textContent=ranks.length?'':copy.empty
        for(const [i,row] of ranks.entries()){
          const li=element('li')
          li.append(element('small',String(i+1).padStart(2,'0')),element('span',row.name),element('b',display(row.score)))
          list.append(li)
        }
      }catch{if(version===expected)list.textContent=copy.offline}
    }
    function abandon(){
      if(round)void live?.round(0).catch(()=>{})
      round=false
    }
    async function finish(score:number){
      const expected=version
      stop=undefined
      const record=score>best(game)
      if(record){
        localBests.set(game,score)
        try{localStorage.setItem(key(game),String(score))}catch{/* In-memory fallback. */}
      }
      summary.textContent=record?copy.record:golf?golfCopy.finished:copy.over
      if(golf)instructions.textContent=golfCopy.activity+' · '+golfCopy.strokes+' '+display(score)
      bestLabel.textContent=personal()
      start.textContent=copy.replay
      start.setAttribute('aria-label',copy.replay)
      menu.hidden=false
      host.hidden=true
      dialog.scrollTop=0
      if(live && round){
        round=false
        status.textContent=copy.loading
        try{
          await live.round(game,score)
          status.textContent=''
        }catch{
          status.textContent=copy.error
          void live.round(0).catch(()=>{})
        }
      }
      if(version!==expected)return
      void refresh()
      start.disabled=false
      start.focus({preventScroll:true})
    }
    async function begin(){
      if(start.disabled)return
      start.disabled=true
      const expected=++version
      start.textContent=copy.loading
      const module=await (golf?import('./golf.ts'):game===4?import('./bowling.ts'):import('./arcadeGames.ts')).catch(()=>undefined)
      if(version!==expected)return
      if(!module || golf && !studio.golf || game===4 && !studio.bowling){
        status.textContent=copy.retry
        start.textContent=copy.start
        start.disabled=false
        return
      }
      if(live){
        round=true
        try{await live.round(game);status.textContent=''}
        catch{abandon();status.textContent=copy.offline}
      }
      if(version!==expected)return
      menu.hidden=true
      host.hidden=false
      dialog.scrollTop=0
      const update=(n:number)=>{points.textContent=String(n)}
      const done=(n:number)=>void finish(n)
      stop='playGolf' in module
        ? module.playGolf(host,studio.golf!,renderer,tee,update,done,sound)
        : 'playBowling' in module
        ? module.playBowling(host,studio.bowling!,renderer,update,done,sound)
        : module.playGame(host,game,update,done,sound)
    }
    function cleanup(){
      if(active!==cleanup)return
      version++
      stop?.()
      abandon()
      active=undefined
      dialog.remove()
      reset()
      controls.querySelector<HTMLElement>('#seat-action')?.focus({preventScroll:true})
    }
    active=cleanup
    dialog.onclose=cleanup
    controls.append(dialog)
    dialog.showModal()
    start.focus({preventScroll:true})
    void refresh()
  }
  return {action:()=>actions[nearby()-1],press,get open(){return !!active},dispose(){active?.()}}
}
