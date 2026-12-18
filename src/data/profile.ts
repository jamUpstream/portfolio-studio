import { readLook } from '../player/look.ts'
import { projectLink } from './cms.ts'
import { fallbackProfile, type Profile } from './content.ts'

const settingsFields = 'hero_headline,hero_intro,about_heading,about_lead,about_background,'+
  'about_portrait_url,about_portrait_alt,location_text,experience_heading,contact_cta,email,github_url,studio_avatar'
const order = 'sort_order.asc,id.asc'
const text = (value:unknown) => typeof value === 'string' ? value.trim() : ''
// The address is inserted directly into a mailto link. Exclude URI parameters.
const mailbox = /^[\w'+-]+(?:\.[\w'+-]+)*@(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}$/i

export async function loadProfile(url:string, key:string, timeoutMs = 8000) {
  if (!url || !key?.startsWith('sb_publishable_')) return {profile:fallbackProfile,incomplete:true}
  let incomplete = false
  const profile:Profile = {...fallbackProfile, groups:[], experience:[]}

  function rows(input:unknown) {
    if (!Array.isArray(input)) {
      incomplete = true
      return []
    }
    return input.filter((item:unknown):item is Record<string,unknown> => {
      if (item && typeof item === 'object' && !Array.isArray(item)) return true
      incomplete = true
      return false
    })
  }

  // A failed section must not suppress successful reads from the other tables.
  async function read(table:string, params:Record<string,string>) {
    try {
      const endpoint = new URL('/rest/v1/'+table,url)
      endpoint.search = new URLSearchParams(params).toString()
      const result = await fetch(endpoint,{
        method:'GET', headers:{apikey:key}, credentials:'omit', cache:'no-store',
        redirect:'error', signal:AbortSignal.timeout(timeoutMs),
      })
      if (result.ok) return rows(await result.json())
    } catch {
      // Network, timeout or invalid JSON. The caller offers a fresh retry.
    }
    incomplete = true
    return []
  }

  const [settings, groups, experience] = await Promise.all([
    read('site_settings',{id:'eq.1',select:settingsFields}),
    read('skill_groups',{select:'title,skills(name,tag)',order,'skills.order':order}),
    read('experience',{select:'period,title,description',order}),
  ])
  const site = settings[0]
  if (settings.length !== 1 || !site) incomplete = true
  else {
    function required(value:unknown, fallback:string) {
      const result = text(value)
      if (!result) incomplete = true
      return result || fallback
    }
    const avatar=readLook(site.studio_avatar)
    if (avatar) profile.avatar=avatar
    profile.headline = required(site.hero_headline,profile.headline)
    profile.intro = required(site.hero_intro,profile.intro)
    profile.aboutHeading = text(site.about_heading) || profile.aboutHeading
    profile.aboutLead = required(site.about_lead,profile.aboutLead)
    profile.background = text(site.about_background) || profile.background
    profile.portrait = projectLink(site.about_portrait_url)
    profile.portraitAlt = text(site.about_portrait_alt) || profile.portraitAlt
    profile.location = required(site.location_text,profile.location)
    profile.experienceHeading = required(site.experience_heading,profile.experienceHeading)
    profile.contactCta = required(site.contact_cta,profile.contactCta)
    profile.github = projectLink(site.github_url)
    const email = text(site.email)
    profile.email = mailbox.test(email) ? email : undefined
    if (!profile.email) incomplete = true
  }
  for (const row of groups) {
    const title = text(row.title)
    if (!title) {
      incomplete = true
      continue
    }
    const skills:Profile['groups'][number]['skills'] = []
    for (const item of rows(row.skills)) {
      const name = text(item.name)
      if (name) skills.push({name,tag:text(item.tag) || undefined})
      else incomplete = true
    }
    profile.groups.push({title,skills})
  }
  for (const row of experience) {
    const period = text(row.period), title = text(row.title), description = text(row.description)
    if (period && title && description) profile.experience.push({period,title,description})
    else incomplete = true
  }
  return {profile,incomplete}
}
