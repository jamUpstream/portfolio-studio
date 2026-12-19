import { loadProjects } from './data/cms.ts'
import { loadProfile } from './data/profile.ts'
import { projects, projectCopy, previewProfile, displayCopy, type Records } from './data/content.ts'
import { lighting } from './ui/display.ts'
import { markup } from './ui/projectPanel.ts'
import { renderReading } from './classic/reading.ts'
import './ui/controls.css'
import './ui/display.css'
import './ui/dark.css'

async function getRecords(): Promise<Records> {
  if (import.meta.env.DEV) {
    const preview = new URLSearchParams(location.search).get('preview')
    if (preview && /^([0-9]|[1-4][0-9]|50)$/.test(preview)) {
      return {projects:Array.from({length:Number(preview)}, (_,i) => ({
        ...projects[i%projects.length]!, id:'preview-'+i,
      })), incomplete:false, profile:previewProfile}
    }
  }
  const {VITE_SUPABASE_URL:url, VITE_SUPABASE_PUBLISHABLE_KEY:key} = import.meta.env
  // A standalone clone has no CMS. Never substitute samples for a failed live request.
  if (!url && !key) return {projects,profile:previewProfile,incomplete:false}
  const [work, {profile,incomplete}] = await Promise.all([
    loadProjects(url,key).catch(()=>({projects:[],incomplete:false,failed:true})),
    loadProfile(url,key),
  ])
  return {...work,profile,profileIncomplete:incomplete}
}

// Remove the one-time owner handoff before loading the world or navigating away.
const ticketHash=location.hash.startsWith('#studio-ticket=') ? location.hash : ''
if (ticketHash) history.replaceState(history.state,'',location.pathname+location.search)
const canvas = document.querySelector('canvas')!
const fallback = document.querySelector<HTMLElement>('#fallback')!
const reading = document.querySelector<HTMLElement>('#reading')!
const loading = document.querySelector<HTMLElement>('#loading')!
const back = document.querySelector<HTMLAnchorElement>('#back-to-studio')!
const readOnly = new URLSearchParams(location.search).has('read')
const theme = lighting()
const context = !readOnly && canvas.getContext('webgl2', { antialias:true, alpha:false })
const bar = loading.querySelector('progress')!
bar.max = context ? 5 : 3
loading.querySelector('strong')!.textContent = context ? projectCopy.loading : displayCopy.reader
loading.hidden = false
function advance() {
  bar.value++
  loading.querySelector('span')!.textContent = Math.round(100*bar.position)+'%'
}
advance() // HTML and controls ready
const interactive = context && import('./studio.ts').catch(()=>null).finally(advance)
const font = context && document.fonts.load('600 32px Schibsted').catch(()=>[]).finally(advance)
const data = await getRecords().finally(advance)

function showReading() {
  const title = fallback.querySelector('h1')!
  title.replaceChildren()
  markup(title,data.profile.headline)
  renderReading(reading,data)
  theme(fallback.querySelector('header')!)
  back.hidden = !readOnly
  loading.hidden = true
  fallback.hidden = false
  if (location.hash.startsWith('#read-')) document.getElementById(location.hash.slice(1))?.focus()
}

const [studio] = await Promise.all([interactive,font])
if (context && studio && !context.isContextLost()) {
  studio.startStudio(canvas,context,data,showReading,theme,ticketHash)
} else showReading()
advance()
loading.hidden = true
