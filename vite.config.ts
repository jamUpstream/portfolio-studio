import { defineConfig, loadEnv } from 'vite'
import { projectLink } from './src/data/cms.ts'
import { assetStoreLink, studioMetadata } from './src/data/metadata.ts'
import { previewProfile, profileCopy, travelCopy } from './src/data/content.ts'

const escape = (s:string) => s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')

// Render the supplied local profile without fetching or publishing a stale project list.
function offlineProfile(classic:string) {
  const {intro,groups,experience,email,github,contactCta,location} = previewProfile
  return `<p>${escape(intro)}</p>
    <nav><a href="${classic}#work">${travelCopy.work}</a></nav>
    <section><h2>${profileCopy.about}</h2>${groups.map(g=>
      `<h3>${escape(g.title)}</h3><p>${escape(g.skills.map(s=>s.name).join(' · '))}</p>`).join('')}</section>
    <section><h2>${profileCopy.experience}</h2>${experience.map(e=>
      `<article><small>${escape(e.period)}</small><h3>${escape(e.title)}</h3><p>${escape(e.description)}</p></article>`).join('')}</section>
    <section><h2>${escape(contactCta)}</h2><p>${escape(location)}</p>
    <footer><a href="mailto:${escape(email!)}">${escape(email!)}</a><a href="${escape(github!)}">GitHub</a></footer></section>`
}

export default defineConfig(({mode})=>{
  const fallback = 'https://jam-isdev.vercel.app/'
  const env = loadEnv(mode,process.cwd(),'VITE_')
  const url = projectLink(env.VITE_CLASSIC_URL)
  const classic = escape(url || fallback)
  const {title,description,canonical,image,imageAlt} = studioMetadata(env.VITE_SITE_URL, process.env.VERCEL_PROJECT_PRODUCTION_URL)
  const meta = `<title>${escape(title)}</title>
    <meta name="description" content="${escape(description)}">
    <meta name="author" content="James Tercenio">
    ${canonical ? `<link rel="canonical" href="${escape(canonical)}">
    <meta property="og:url" content="${escape(canonical)}">` : ''}
    <meta property="og:type" content="website">
    <meta property="og:title" content="${escape(title)}">
    <meta property="og:description" content="${escape(description)}">
    <meta property="og:image" content="${escape(image)}">
    <meta property="og:image:width" content="1200">
    <meta property="og:image:height" content="630">
    <meta property="og:image:alt" content="${escape(imageAlt)}">
    <meta name="twitter:card" content="summary_large_image">
    <meta name="twitter:title" content="${escape(title)}">
    <meta name="twitter:description" content="${escape(description)}">
    <meta name="twitter:image" content="${escape(image)}">
    <meta name="twitter:image:alt" content="${escape(imageAlt)}">`
  const store = assetStoreLink(env.VITE_ASSET_STORE_URL)
  return {define:{'import.meta.env.VITE_ASSET_STORE_URL':JSON.stringify(store ?? '')},plugins:[{
    name:'studio-static-profile',
    transformIndexHtml(html) {
      return html.replaceAll(fallback,()=>classic)
        .replace('<!-- studio-meta -->',()=>meta)
        .replace('<!-- offline-profile -->',()=>offlineProfile(classic))
    },
  }]}
})
