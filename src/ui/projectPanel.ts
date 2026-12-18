import { projectCopy as copy, type Project } from '../data/content.ts'
import type { Layout } from '../world/layout.ts'

export type Desk = Layout['desks'][number]
const two = (n: number) => String(n).padStart(2,'0')

export function element<K extends keyof HTMLElementTagNameMap>(tag: K, text = '', style = '') {
  const node = document.createElement(tag)
  node.className = style
  node.textContent = text
  return node
}

export function button(text: string, label: string, action: () => void, style = '') {
  const control = element('button',text,style)
  control.setAttribute('aria-label',label)
  control.onclick = action
  return control
}

export function link(text: string, url: string) {
  const a = element('a',text)
  a.href = url
  a.target = '_blank'
  a.rel = 'noopener noreferrer'
  return a
}

export function markup(p: HTMLElement, text: string) {
  // Preserve the portfolio's paired asterisks without interpreting CMS HTML.
  text.split(/\*([^*]+)\*/g).forEach((part,i) => p.append(i%2 ? element('em',part) : part))
}

function paragraph(text: string) {
  const p = element('p')
  markup(p,text)
  return p
}

function heading(desk: Desk, total: number, close: () => void) {
  const {name,tag,year} = desk.project
  const head = element('header')
  const count = copy.title+' '+two(desk.number)+' / '+two(total)
  head.append(element('span',count,'project-count'),button('×',copy.close,close,'dismiss'),
    element('h2',name),element('p',tag+' · '+year))
  return head
}

function links(project: Project) {
  const footer = element('footer')
  if (project.link) footer.append(link(copy.link,project.link))
  else footer.append(element('small',copy.missing))
  if (project.caseStudy) footer.append(link(copy.study,project.caseStudy))
  return footer
}

export function renderCard(card: HTMLElement, desk: Desk, total: number, close: () => void, open: () => void) {
  const head = heading(desk,total,close)
  const title = head.querySelector('h2')!
  title.id = 'project-card-title'
  card.setAttribute('aria-labelledby',title.id)
  const view = button(copy.view,copy.view,open,'view-project')
  view.setAttribute('aria-describedby',title.id)
  view.setAttribute('aria-keyshortcuts','E')
  view.setAttribute('aria-haspopup','dialog')
  view.append(element('kbd','E'),element('span','→'))
  card.replaceChildren(head,paragraph(desk.project.pitch),links(desk.project),view)
  return view
}

function gallery({project,number}: Desk) {
  const figure = element('figure')
  const stage = element('div','','screen-stage')
  const caption = element('span')
  caption.setAttribute('aria-live','polite')
  caption.setAttribute('aria-atomic','true')
  const shots = project.screens
  let index = 0
  function show(i: number) {
    index = i
    const shot = shots[i]
    const cover = element('span',two(number),'screen-cover '+project.device)
    stage.replaceChildren(cover)
    if (!shot) return
    const image = element('img')
    image.alt = shot.alt
    const full = link('',shot.url)
    full.setAttribute('aria-label',copy.enlarge+' · '+shot.alt)
    full.append(image)
    image.onerror = () => full.replaceWith(cover)
    stage.replaceChildren(full)
    caption.textContent = [shots.length>1 ? two(i+1)+' / '+two(shots.length) : '',shot.caption].filter(Boolean).join(' · ')
    image.src = shot.url
  }
  figure.append(stage)
  if (shots.length) {
    const bar = element('figcaption')
    if (shots.length>1) {
      bar.className = 'screen-controls'
      bar.append(button('←',copy.previous,()=>show((index+shots.length-1)%shots.length)),
        caption,button('→',copy.next,()=>show((index+1)%shots.length)))
    } else bar.append(caption)
    figure.append(bar)
  }
  show(0)
  return figure
}

export function openPanel(desk: Desk, total: number, returnTo: HTMLElement, reset: () => void) {
  const dialog = element('dialog')
  dialog.id = 'project-panel'
  const close = () => dialog.close()
  const head = heading(desk,total,close)
  head.querySelector('h2')!.id = 'project-title'
  dialog.setAttribute('aria-labelledby','project-title')
  const {pitch,overview} = desk.project
  const body = element('div','','project-story')
  body.append(...[pitch,...overview].map(paragraph),links(desk.project))
  dialog.append(head,gallery(desk),body,button(copy.back,copy.back,close,'back'))
  dialog.onclose = () => {
    reset()
    dialog.remove()
    returnTo.focus()
  }
  document.body.append(dialog)
  dialog.showModal()
  return dialog
}
