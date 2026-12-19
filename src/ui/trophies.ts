import { arcadeCopy, courtCopy, galleryCopy, golfCopy, type Profile } from '../data/content.ts'
import { trophyCopy as copy } from '../data/content.ts'
import { best, resultText, trophyRanks } from '../core/trophies.ts'
import type { sharedStudio } from '../world/shared.ts'
import { button, element } from './projectPanel.ts'
import './trophies.css'

type Display = 'records' | 'personal' | 'milestones'
type Totals = { visits?: number, hearts?: number }
type Board = ReturnType<typeof trophyRanks> | 'loading'
export type Plaques = {
  records:{title:string,name:string,value:string}[]
  personal:{title:string,value:string}[]
}

function personal() {
  return [...arcadeCopy.games, {title:courtCopy.activity}].map(({title},i)=>{
    const game=i===arcadeCopy.games.length?'basketball':i+1
    const score=best(game)
    return {title,value:score?resultText(game,score):'—'}
  })
}

function achievements(dialog:HTMLDialogElement) {
  const list=element('dl','','trophy-personal')
  for(const [i,{title,value}] of personal().entries()){
    const unit=i===4?' '+copy.strokes:i===5?' '+copy.streak:''
    const row=element('div')
    const empty=value==='—'
    row.append(element('dt',title),element('dd',empty?copy.practice:value+unit,empty?'unplayed':''))
    list.append(row)
  }
  dialog.append(element('p',copy.private),list)
}

function milestones(dialog:HTMLDialogElement,profile:Profile,totals:()=>Totals) {
  const stats=element('dl','','trophy-totals')
  const visits=element('dd'),hearts=element('dd')
  for(const [label,number] of [[copy.visits,visits],[copy.hearts,hearts]] as const){
    const item=element('div')
    item.append(element('dt',label),number)
    stats.append(item)
  }
  const history=element('ol','','trophy-timeline')
  for(const {period,title,description} of profile.experience){
    const row=element('li')
    row.append(element('small',period),element('h3',title))
    if(description)row.append(element('p',description))
    history.append(row)
  }
  dialog.append(stats,profile.experience.length?history:element('p',copy.noHistory))
  const count=(n?:number)=>n?.toLocaleString('en-US')??copy.missing
  let previous=''
  return ()=>{
    const data=totals()
    const key=data.visits+'-'+data.hearts
    if(previous===key)return
    previous=key
    visits.textContent=count(data.visits)
    hearts.textContent=count(data.hearts)
  }
}

export function bindTrophies(controls:HTMLElement,profile:Profile,shared:ReturnType<typeof sharedStudio>,
  reset:()=>void,totals:()=>Totals,paint:(plaques:Plaques)=>void) {
  let active:HTMLDialogElement|undefined
  let update:(()=>void)|undefined
  let version=0
  const boards=new Map<number,Board>()
  function publish(){
    const local=personal()
    const records=arcadeCopy.games.map(({title},i)=>{
      if(!shared){
        const value=local[i]!.value
        return {title,name:value==='—'?copy.practice:copy.best,value}
      }
      const ranks=boards.get(i+1)
      if(ranks==='loading')return {title,name:arcadeCopy.loading,value:'—'}
      const top=ranks?.[0]
      return {title,name:top?.name??(ranks?copy.first:copy.missing),value:top?resultText(i+1,top.score):'—'}
    })
    paint({records,personal:local})
    update?.()
  }
  async function load(game:number){
    const live=shared?.arcade
    if(!live || boards.get(game)==='loading')return
    const request=version
    boards.set(game,'loading')
    let ranks
    try { ranks=trophyRanks(game,await live.leaders(game)) } catch { /* Keep other games available. */ }
    if(request!==version)return
    boards.set(game,ranks)
    publish()
  }
  function refresh(){
    version++
    boards.clear()
    arcadeCopy.games.forEach((_,i)=>void load(i+1))
    publish()
  }
  function records(dialog:HTMLDialogElement,game:number){
    const games=element('select')
    games.setAttribute('aria-label',copy.game)
    for(const [i,{title}] of arcadeCopy.games.entries()){
      const option=element('option',title)
      option.value=String(i+1)
      games.append(option)
    }
    games.value=String(arcadeCopy.games[game-1]?game:1)
    const status=element('p','','trophy-status')
    status.setAttribute('role','status')
    const retry=button(copy.tryAgain,copy.tryAgain,()=>{void load(Number(games.value));show()},'trophy-retry')
    const table=element('table')
    table.setAttribute('aria-label',copy.top)
    const heading=table.createTHead().insertRow()
    const score=element('th')
    heading.append(element('th',copy.rank),element('th',copy.player),score)
    const body=table.createTBody()
    dialog.append(games,status,retry,table)
    function show(){
      const selected=Number(games.value),rows=boards.get(selected)
      score.textContent=selected===5?golfCopy.strokes:arcadeCopy.score
      retry.hidden=!shared || rows!==undefined
      status.textContent=rows==='loading'?arcadeCopy.loading:!rows?shared?copy.unavailable:copy.local:rows.length?'':copy.noScores
      table.hidden=!Array.isArray(rows) || !rows.length
      body.replaceChildren()
      if(Array.isArray(rows))for(const [i,row] of rows.entries()){
        body.insertRow().append(element('td',String(i+1).padStart(2,'0')),element('td',row.name),
          element('td',resultText(selected,row.score)))
      }
    }
    games.onchange=()=>{show();dialog.scrollTop=0}
    return show
  }
  function close(){
    active?.remove()
    active=undefined
    update=undefined
    controls.querySelector<HTMLElement>('#seat-action')?.focus({preventScroll:true})
  }
  function press(section:Display,game=1){
    if(active)return
    reset()
    const dialog=element('dialog')
    dialog.id='trophies'
    dialog.setAttribute('aria-labelledby','trophy-title')
    const header=element('header'),label=element('div'),title=element('h2',galleryCopy[section])
    title.id='trophy-title'
    label.append(element('small',galleryCopy.name),title)
    const dismiss=button('×',copy.close,()=>dialog.close(),'trophy-close')
    header.append(label,dismiss)
    dialog.append(header)
    if(section==='personal')achievements(dialog)
    else if(section==='milestones')update=milestones(dialog,profile,totals)
    else {
      // A fast arrival can precede the first live session.
      if(shared?.arcade && !boards.size)refresh()
      update=records(dialog,game)
    }
    active=dialog
    dialog.onclose=close
    controls.append(dialog)
    update?.()
    dialog.showModal()
    const focus=dialog.querySelector('select')??dismiss
    focus.focus({preventScroll:true})
  }
  return {
    refresh,press,
    updateTotals(){if(active?.querySelector('.trophy-totals'))update?.()},
    get open(){return !!active},
    dispose(){version++;if(active)close()},
  }
}
