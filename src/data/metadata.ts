import { projectLink } from './cms.ts'
import { siteMeta } from './content.ts'

export function studioMetadata(site?:string, productionHost?:string) {
  const url = projectLink(site || (productionHost && 'https://'+productionHost))
  const origin = url ? new URL(url).origin : ''
  return { ...siteMeta, canonical:origin ? origin+'/' : '', image:origin+'/studio.jpg' }
}
