import { placeholderPitch, type Project, type ProjectScreen } from './content.ts'

type Row = Record<string, unknown> & {id:string, sort_order:number}
type Result = {projects:Project[], incomplete:boolean}
const uuid = /^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i
const text = (value: unknown) => typeof value === 'string' ? value.trim() : ''

function orderedRow(value: unknown): value is Row {
  return typeof value === 'object' && value !== null &&
    'id' in value && typeof value.id === 'string' && uuid.test(value.id) &&
    'sort_order' in value && Number.isSafeInteger(value.sort_order)
}

// Match the main site's public projectLink check, not the CMS editor's shorthand.
export function projectLink(input: unknown) {
  if (typeof input !== 'string' || !/^https?:\/\//i.test(input) || /[\s\\]/.test(input)) return
  try {
    const url = new URL(input)
    if (!url.username && !url.password) return url.href
  } catch {
    return
  }
}

function mediaUrl(base: string, path: unknown) {
  if (typeof path !== 'string' || !path.trim() || path.includes('\\')) return
  const segments = path.split('/')
  if (segments.some(part => !part || part === '.' || part === '..')) return
  try {
    return base + '/storage/v1/object/public/project-media/' + segments.map(encodeURIComponent).join('/')
  } catch {
    // Malformed Unicode in an individual path should not hide the desk.
    return
  }
}

export function normalizeProjects(rows: unknown, url: string): Result {
  if (!Array.isArray(rows)) throw Error('Invalid project response')
  const base = new URL(url).origin
  const projects: Project[] = []
  let incomplete = false
  function ordered(values: unknown) {
    const result: Row[] = []
    const seen = new Set<string>()
    if (Array.isArray(values)) {
      for (const value of values) {
        if (!orderedRow(value) || seen.has(value.id)) {
          incomplete = true
          continue
        }
        seen.add(value.id)
        result.push(value)
      }
    } else incomplete = true
    return result.sort((a,b) => a.sort_order-b.sort_order || a.id.localeCompare(b.id))
  }

  for (const row of ordered(rows)) {
    if (row.published === false) continue
    const {id, device, slug} = row
    const name = text(row.name), year = text(row.year), tag = text(row.tag)
    if (row.published !== true || !name || !tag || !year ||
        (device !== 'phone' && device !== 'window' && device !== 'browser')) {
      incomplete = true
      continue
    }
    const screens: ProjectScreen[] = []
    for (const screen of ordered(row.screens)) {
      const url = mediaUrl(base,screen.image_path)
      if (!url) {
        incomplete = true
        continue
      }
      screens.push({url, alt:text(screen.alt) || name, caption:text(screen.caption) || undefined})
    }
    const caseStudy = typeof slug === 'string' && slug.length <= 80 && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)
      ? 'https://jam-isdev.vercel.app/work/'+slug : undefined
    projects.push({
      id, name, tag, device, year, screens, caseStudy, link:projectLink(row.browser_url),
      pitch:text(row.pitch) || placeholderPitch,
      overview:[text(row.overview_1),text(row.overview_2)].filter(Boolean),
    })
  }
  return {projects,incomplete}
}

export async function loadProjects(url: string, key: string, timeoutMs = 8000): Promise<Result> {
  if (!url || !key?.startsWith('sb_publishable_')) throw Error('Missing public CMS configuration')
  const endpoint = new URL('/rest/v1/projects',url)
  endpoint.searchParams.set('select',
    'id,name,slug,tag,year,pitch,overview_1,overview_2,device,browser_url,published,sort_order,'+
    'screens:project_screens(id,image_path,alt,caption,sort_order)')
  endpoint.searchParams.set('published','eq.true')
  endpoint.searchParams.set('order','sort_order.asc,id.asc')
  endpoint.searchParams.set('screens.order','sort_order.asc,id.asc')
  const response = await fetch(endpoint,{
    method:'GET', headers:{apikey:key}, credentials:'omit', cache:'no-store',
    redirect:'error', signal:AbortSignal.timeout(timeoutMs),
  })
  if (!response.ok) throw Error('Project request failed ('+response.status+')')
  return normalizeProjects(await response.json(),url)
}
