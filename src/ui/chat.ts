import { chatCopy as copy, guideCopy } from '../data/content.ts'
import { createUnread, type Message } from '../player/chat.ts'
import type { Player } from '../player/presence.ts'
import { button, element } from './projectPanel.ts'
import './chat.css'

type Actions = {
  send:(body:string)=>Promise<void>
  older:()=>Promise<void>
  mute:(id:string)=>void
  reset:()=>void
}

const clock=new Intl.DateTimeFormat(undefined,{hour:'numeric',minute:'2-digit'})

function icon(path:string) {
  return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+path+'"/></svg>'
}

export function createChat(controls:HTMLElement, actions:Actions) {
  const toggle=button('',copy.open,()=>open(toggle))
  toggle.id='chat-toggle'
  toggle.innerHTML=icon('M5 4h14a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-8l-6 4v-4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2ZM8 9h8M8 13h5')
  const badge=element('span')
  badge.id='chat-count'
  badge.hidden=true
  badge.setAttribute('aria-hidden','true')
  toggle.append(badge)
  toggle.title=copy.open
  toggle.setAttribute('aria-expanded','false')
  const panel=element('section')
  panel.id='chat-panel'
  panel.hidden=true
  panel.setAttribute('aria-label',copy.title)
  toggle.setAttribute('aria-controls',panel.id)
  const header=element('header')
  const close=button('',copy.close,collapse)
  close.id='chat-close'
  close.innerHTML=icon('M6 6l12 12M18 6 6 18')
  const notice=element('p',copy.notice)
  notice.id='chat-notice'
  header.append(element('h2',copy.title),notice,close)

  const scroll=element('div','','chat-scroll')
  scroll.tabIndex=0
  const older=button(copy.older,copy.older,loadOlder)
  older.id='chat-older'
  older.hidden=true
  const empty=element('p',copy.empty,'chat-empty')
  const feed=element('div')
  feed.id='chat-feed'
  feed.setAttribute('role','log')
  feed.setAttribute('aria-label',copy.title)
  scroll.append(older,empty,feed)
  const jump=button('',copy.latest,()=>{
    scroll.focus({preventScroll:true})
    toLatest()
  })
  jump.id='chat-latest'
  jump.title=copy.latest
  jump.setAttribute('aria-controls',feed.id)
  jump.innerHTML=icon('M12 4v14M5 11l7 7 7-7')
  jump.hidden=true
  function atLatest() {
    return scroll.scrollHeight-scroll.scrollTop-scroll.clientHeight<24
  }
  function updateJump() {
    jump.hidden=atLatest()
  }
  function toLatest() {
    jump.hidden=true
    scroll.scrollTop=scroll.scrollHeight
  }
  scroll.onscroll=updateJump
  // A keyboard, rotation or validation message can resize the log without scrolling.
  // Only keep following new messages when the visitor was already at the bottom.
  const size=new ResizeObserver(()=>{
    if (panel.hidden) return
    if (jump.hidden) toLatest()
    else updateJump()
  })
  size.observe(scroll)

  const prompt=element('div','','chat-prompt')
  prompt.hidden=true
  const greet=button('',copy.hi,()=>post(true))
  greet.id='chat-greet'
  greet.setAttribute('aria-describedby',notice.id)
  const cancel=button('',copy.cancel,()=>{
    prompt.hidden=true
    input.focus({preventScroll:true})
  })
  cancel.innerHTML=close.innerHTML
  prompt.append(greet,cancel)
  const status=element('p','','chat-status')
  status.setAttribute('role','status')
  const form=element('form')
  const input=element('input')
  input.id='chat-input'
  input.placeholder=copy.placeholder
  input.autocomplete='off'
  input.enterKeyHint='send'
  input.setAttribute('aria-label',copy.placeholder)
  input.setAttribute('aria-describedby',notice.id)
  const send=element('button')
  send.id='chat-send'
  send.setAttribute('aria-label',copy.send)
  send.innerHTML=icon('M12 19V5M5 12l7-7 7 7')
  // Keep the keyboard open while the send request is in flight.
  send.onmousedown=e=>{ if (document.activeElement===input) e.preventDefault() }
  form.append(input,send)
  const composer=element('div','','chat-compose')
  composer.append(jump,form)
  panel.append(header,scroll,prompt,status,composer)
  controls.append(toggle,panel)

  let online=false,sending=false,error='',target='',greeting=''
  let origin:HTMLElement=toggle
  const counter=createUnread()
  // Mobile keyboards can shrink the visual viewport while fixed controls
  // are still positioned relative to the full page.
  const viewport=window.visualViewport
  function fitKeyboard() {
    if (!viewport || panel.hidden) return
    const lost=window.innerHeight-viewport.height
    panel.classList.toggle('keyboard',lost>72)
    panel.style.setProperty('--keyboard-gap',Math.max(0,lost-viewport.offsetTop)+'px')
    panel.style.setProperty('--keyboard-top',Math.max(0,viewport.offsetTop)+'px')
  }
  viewport?.addEventListener('resize',fitKeyboard)
  viewport?.addEventListener('scroll',fitKeyboard)
  function refresh() {
    const body=input.value.trim()
    const long=[...body].length>200
    send.disabled=!online || sending || long || !body
    greet.disabled=!online || sending
    const note=!online ? copy.offline : error || (long ? copy.tooLong : '')
    if (status.textContent!==note) status.textContent=note
  }
  function showCount(count:number) {
    badge.hidden=count===0
    badge.textContent=count>99 ? '99+' : count ? String(count) : ''
    toggle.title=count ? copy.unread(count) : copy.open
    toggle.setAttribute('aria-label',toggle.title)
  }
  function open(from:HTMLElement) {
    actions.reset()
    if (!panel.contains(from)) origin=from
    panel.hidden=false
    fitKeyboard()
    toggle.setAttribute('aria-expanded','true')
    counter.clear()
    showCount(0)
    refresh()
    toLatest()
    const readFirst=matchMedia('(any-pointer:coarse) and (orientation:landscape)').matches
    const focus=prompt.hidden ? (readFirst ? scroll : input) : greet
    focus.focus({preventScroll:true})
  }
  function collapse() {
    panel.hidden=prompt.hidden=true
    error=''
    toggle.setAttribute('aria-expanded','false')
    const back=origin.isConnected && origin.getClientRects().length ? origin : toggle
    back.focus({preventScroll:true})
  }
  panel.onkeydown=e=>{
    // The studio also listens for E, M and movement keys on the window.
    e.stopPropagation()
    if (e.key==='Escape' && !e.isComposing) collapse()
  }
  panel.addEventListener('focusin',actions.reset)
  form.onsubmit=e=>{
    e.preventDefault()
    if (!send.disabled) void post(false)
  }
  input.oninput=()=>{ error=''; refresh() }
  async function post(quick:boolean) {
    const body=quick ? greeting : input.value.trim()
    if (!online || sending || !body) return
    sending=true
    error=''
    refresh()
    try {
      await actions.send(body)
      if (!quick && input.value.trim()===body) input.value=''
      if (quick && greeting===body) prompt.hidden=true
      if (!panel.hidden) {
        toLatest()
        input.focus({preventScroll:true})
      }
    } catch (e) {
      error=e instanceof Error ? e.message : copy.failed
    } finally {
      sending=false
      refresh()
    }
  }
  async function loadOlder() {
    older.disabled=true
    older.textContent=copy.loading
    error=''
    try {
      await actions.older()
    } catch {
      error=copy.failed
    } finally {
      older.textContent=copy.older
      older.disabled=false
      refresh()
    }
  }

  function row(message:Message, self:boolean, muted:boolean) {
    const article=element('article','','chat-message')
    const {player_id,owner,body,created_at}=message
    const name=player_id===guideCopy.sender ? guideCopy.name : message.name
    const label=element('strong',name)
    const time=element('time',clock.format(new Date(created_at)))
    time.dateTime=created_at
    const line=element('div','','chat-author')
    line.append(label)
    if (player_id===guideCopy.sender) line.append(element('span',copy.automatic))
    else if (owner || self) line.append(element('span',self ? copy.you : copy.owner))
    line.append(time)
    const content=element('p',muted ? copy.muted : body)
    content.dir='auto'
    article.append(line,content)
    if (!self) {
      const title=(muted ? copy.unmute : copy.mute)+' '+name
      const mute=button('',title,()=>actions.mute(player_id),'chat-mute')
      mute.title=title
      mute.innerHTML=icon('M3 9h4l5-4v14l-5-4H3Z'+(muted ? 'M16 9l6 6m0-6-6 6' : 'M16 9q3 3 0 6M19 6q6 6 0 12'))
      article.append(mute)
    }
    return article
  }
  // Keep existing log entries in place for screen readers and keyboard focus.
  const rows=new Map<string,{node:HTMLElement,muted:boolean,self:boolean}>()
  function render(messages:readonly Message[], muted:ReadonlySet<string>, more:boolean, connected:boolean,selfId:string|undefined,history=false) {
    online=connected
    const pinned=atLatest()
    const previousHeight=scroll.scrollHeight
    const before=scroll.scrollTop
    const latest=messages.at(-1)
    if (connected && selfId) {
      const count=counter.update(messages,muted,selfId,history || !panel.hidden)
      showCount(count)
    } else if (!messages.length) {
      counter.clear()
      showCount(0)
    }
    if (muted.has(target)) prompt.hidden=true
    empty.hidden=!!latest || !connected
    older.hidden=!more
    const ids=new Set(messages.map(m=>m.id))
    for (const [id,item] of rows) if (!ids.has(id)) {
      item.node.remove()
      rows.delete(id)
    }
    let cursor=feed.firstElementChild
    for (const message of messages) {
      const {id,player_id}=message
      const item=rows.get(id)
      const quiet=muted.has(player_id),self=player_id===selfId
      if (!item || item.muted!==quiet || item.self!==self) {
        const node=row(message,self,quiet)
        const focused=item?.node.contains(document.activeElement)
        if (item) item.node.replaceWith(node)
        else feed.insertBefore(node,cursor)
        rows.set(id,{node,muted:quiet,self})
        if (focused) node.querySelector('button')?.focus({preventScroll:true})
        cursor=node.nextElementSibling
      } else cursor=item.node.nextElementSibling
    }
    refresh()
    if (!panel.hidden) {
      if (history) scroll.scrollTop=before+scroll.scrollHeight-previousHeight
      else if (pinned) toLatest()
      updateJump()
    }
  }
  return {
    render,
    greet(player:Player,back:boolean) {
      target=player.id
      greeting=copy.greeting(player.name,back)
      greet.textContent=(back ? copy.back : copy.hi)+' · '+player.name
      greet.setAttribute('aria-label',greet.textContent)
      prompt.hidden=false
      open(document.activeElement instanceof HTMLElement ? document.activeElement : toggle)
    },
    dispose() {
      size.disconnect()
      viewport?.removeEventListener('resize',fitKeyboard)
      viewport?.removeEventListener('scroll',fitKeyboard)
      toggle.remove()
      panel.remove()
    },
  }
}
