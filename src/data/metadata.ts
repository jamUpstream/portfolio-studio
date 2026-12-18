import { projectLink } from './cms.ts'
import { siteMeta } from './content.ts'

// Only an explicit HTTPS storefront can enable sales in a build.
export function assetStoreLink(input:unknown) {
  if (typeof input!=='string' || !/^https:\/\/[^/?#]/i.test(input) || /[\x00-\x1f\x7f]/.test(input)) return
  const url = projectLink(input)
  if (url && new URL(url).hostname.split('.').filter(Boolean).length>=2) return url
}

export function studioMetadata(site?:string, productionHost?:string) {
  const url = projectLink(site || (productionHost && 'https://'+productionHost))
  const origin = url ? new URL(url).origin : ''
  return { ...siteMeta, canonical:origin ? origin+'/' : '', image:origin+'/studio.jpg' }
}
