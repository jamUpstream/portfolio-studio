import { profileCopy, projectCopy, travelCopy, welcome, type Records, type Project } from '../data/content.ts'
import { button, element, markup } from '../ui/projectPanel.ts'
import './reading.css'

function link(label: string, href: string, project?: string) {
  const a = element('a',label)
  if (project) a.setAttribute('aria-label',label+' · '+project)
  a.href = href
  return a
}

function paragraph(text: string) {
  const p = element('p')
  markup(p,text)
  return p
}

function projectEntry(project: Project, index: number) {
  const article = element('article')
  article.dataset.projectId = project.id
  const name = element('h3',project.name)
  name.id = 'read-project-'+(index+1)
  article.setAttribute('aria-labelledby',name.id)
  const number = element('span',String(index+1).padStart(2,'0'))
  number.setAttribute('aria-hidden','true')
  name.prepend(number)
  article.append(name,element('small',project.tag+' · '+project.year),
    paragraph(project.pitch),...project.overview.map(paragraph))
  const links = element('footer')
  if (project.link) links.append(link(projectCopy.link,project.link,project.name))
  else links.append(element('small',projectCopy.missing))
  if (project.caseStudy) links.append(link(projectCopy.study,project.caseStudy,project.name))
  article.append(links)
  return article
}

export function renderReading(root: HTMLElement, data: Records) {
  const {profile,projects,failed,incomplete,profileIncomplete} = data
  root.replaceChildren(paragraph(profile.intro))
  const nav = element('nav')
  nav.setAttribute('aria-label',travelCopy.read)
  root.append(nav)
  function section(id: string, label: string, title = label) {
    const block = element('section')
    const h2 = element('h2')
    h2.id = 'read-'+id
    h2.tabIndex = -1
    markup(h2,title)
    block.setAttribute('aria-labelledby',h2.id)
    block.append(h2)
    nav.append(link(label,'#'+h2.id))
    root.append(block)
    return block
  }

  const work = section('projects',travelCopy.work)
  if (failed || incomplete || profileIncomplete) {
    const notice = element('aside')
    notice.setAttribute('role','alert')
    if (failed || incomplete) notice.append(element('p',failed ? projectCopy.failed : projectCopy.partial))
    if (profileIncomplete) notice.append(element('p',profileCopy.partial))
    notice.append(button(projectCopy.retry,projectCopy.retry,()=>location.reload()))
    if (failed) work.append(notice)
    else nav.before(notice)
  }
  if (!failed && !incomplete && !projects.length) work.append(element('p',profileCopy.empty))
  if (!failed) work.append(...projects.map(projectEntry))

  const about = section('about',profileCopy.about,profile.aboutHeading)
  if (profile.portrait) {
    const portrait = element('img')
    portrait.alt = profile.portraitAlt || welcome.name
    portrait.width = 112
    portrait.height = 140
    portrait.loading = 'lazy'
    portrait.decoding = 'async'
    portrait.referrerPolicy = 'no-referrer'
    portrait.onerror = ()=>portrait.remove()
    portrait.src = profile.portrait
    about.append(portrait)
  }
  if (profile.background) about.append(paragraph(profile.background))
  if (profile.aboutLead) about.append(paragraph(profile.aboutLead))
  const groups = element('div','','reading-skills')
  for (const {title,skills} of profile.groups) {
    const group = element('div')
    const list = element('ul')
    list.setAttribute('role','list')
    for (const {name,tag} of skills) {
      const item = element('li',name)
      if (tag) item.append(element('small',tag))
      list.append(item)
    }
    group.append(element('h3',title),list)
    groups.append(group)
  }
  if (profile.groups.length) about.append(groups)

  const history = section('experience',profileCopy.experience,profile.experienceHeading)
  if (!profile.experience.length) history.append(element('p',profileCopy.empty))
  for (const {period,title,description} of profile.experience) {
    const entry = element('article')
    entry.append(element('small',period),element('h3',title),paragraph(description))
    history.append(entry)
  }

  const contact = section('contact',profileCopy.contact,profile.contactCta)
  if (profile.location) contact.append(element('p',profile.location))
  const actions = element('footer')
  if (profile.email) {
    contact.append(element('p',profile.email))
    actions.append(link(profileCopy.send,'mailto:'+profile.email))
  }
  if (profile.github) actions.append(link(profileCopy.github,profile.github))
  contact.append(actions)
}
