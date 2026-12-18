import { profileCopy as copy, projectCopy, welcome, type Profile } from '../data/content.ts'
import { button, element, markup } from './projectPanel.ts'
import './profile.css'

function portrait(profile: Profile) {
  const frame = element('div','','profile-portrait')
  const initials = element('span',welcome.initials)
  initials.setAttribute('role','img')
  initials.setAttribute('aria-label',welcome.name)
  frame.append(initials)
  if (!profile.portrait) return frame
  const image = element('img')
  image.alt = profile.portraitAlt || welcome.name
  image.referrerPolicy = 'no-referrer'
  image.onerror = () => image.replaceWith(initials)
  frame.replaceChildren(image)
  image.src = profile.portrait
  return frame
}

function about(dialog: HTMLDialogElement, profile: Profile) {
  const bio = element('div','','profile-bio')
  bio.append(portrait(profile))
  if (profile.intro) bio.append(element('p',profile.intro,'profile-intro'))
  if (profile.background) bio.append(element('p',profile.background))
  if (profile.aboutLead) {
    const lead = element('p')
    markup(lead,profile.aboutLead)
    bio.append(lead)
  }
  dialog.append(bio)
  const shelves = element('div','','profile-shelves')
  for (const group of profile.groups) {
    const shelf = element('div')
    const list = element('ul')
    list.setAttribute('role','list')
    for (const {name,tag} of group.skills) {
      const skill = element('li',name)
      if (tag) skill.append(element('small',tag))
      list.append(skill)
    }
    shelf.append(element('h3',group.title),list)
    shelves.append(shelf)
  }
  if (profile.groups.length) dialog.append(shelves)
}

function timeline(dialog: HTMLDialogElement, profile: Profile, index: number) {
  if (!profile.experience.length) {
    dialog.append(element('p',copy.empty))
    return
  }
  const list = element('ol','','profile-timeline')
  list.setAttribute('role','list')
  profile.experience.forEach(({period,title,description},i) => {
    const item = element('li')
    item.append(element('strong',period),element('h3',title))
    if (description) item.append(element('p',description))
    if (i===index) {
      item.tabIndex = -1
      item.setAttribute('aria-current','true')
      // The caller opens the native dialog immediately after construction.
      queueMicrotask(() => {
        if (!dialog.open) return
        item.focus({preventScroll:true})
        item.scrollIntoView({block:'nearest'})
      })
    }
    list.append(item)
  })
  dialog.append(list)
}

function contact(dialog: HTMLDialogElement, {location,email,github}: Profile) {
  if (location) dialog.append(element('p',location))
  if (email) {
    const send = element('a',copy.send,'profile-email')
    send.href = 'mailto:'+email
    dialog.append(element('p',email,'profile-address'),send)
  }
  if (github) {
    const link = element('a',copy.github)
    link.href = github
    link.target = '_blank'
    link.rel = 'noopener noreferrer'
    dialog.append(link)
  }
}

export function createProfilePanel(profile: Profile, kind: 'about'|'experience'|'contact',
  index: number, onClose: () => void) {
  const dialog = element('dialog','','profile-'+kind)
  dialog.id = 'profile-panel'
  dialog.onclose = onClose
  const close = () => dialog.close()
  const header = element('header')
  const label = element('span',copy[kind],'project-count')
  label.id = 'profile-kind'
  header.append(label,button('×',projectCopy.close,close,'dismiss'))
  const heading = element('h2')
  heading.id = 'profile-title'
  const titles = {about:profile.aboutHeading, experience:profile.experienceHeading, contact:profile.contactCta}
  markup(heading,titles[kind] || copy[kind])
  if (heading.textContent===copy[kind]) {
    label.textContent = welcome.name
    dialog.setAttribute('aria-labelledby','profile-title')
  } else dialog.setAttribute('aria-labelledby','profile-kind profile-title')
  dialog.append(header,heading)
  if (kind==='about') about(dialog,profile)
  else if (kind==='experience') timeline(dialog,profile,index)
  else contact(dialog,profile)
  dialog.append(button(projectCopy.back,projectCopy.back,close,'back'))
  return dialog
}
