import { CanvasTexture, MeshBasicMaterial, type Mesh } from 'three'

// Keep the cover's alpha mask, including its rounded corners. Fit the whole
// screenshot on a dark backing without stretching very tall phone captures.
function fitScreen(cover: CanvasTexture, image: HTMLImageElement) {
  const source = cover.image
  const canvas = document.createElement('canvas')
  const scale = Math.min(1,512/Math.max(source.width,source.height))
  const width = canvas.width = Math.round(source.width*scale)
  const height = canvas.height = Math.round(source.height*scale)
  const ctx = canvas.getContext('2d')
  if (!ctx || !image.naturalWidth || !image.naturalHeight) return
  ctx.drawImage(source,0,0,width,height)
  ctx.globalCompositeOperation = 'source-atop'
  ctx.fillStyle = '#302e27'
  ctx.fillRect(0,0,width,height)
  const fit = Math.min(width/image.naturalWidth,height/image.naturalHeight)
  const w = image.naturalWidth*fit, h = image.naturalHeight*fit
  ctx.drawImage(image,(width-w)/2,(height-h)/2,w,h)
  const map = new CanvasTexture(canvas)
  map.colorSpace = cover.colorSpace
  map.anisotropy = cover.anisotropy
  return map
}

/** Request a screenshot on approach. The caller releases it on departure. */
export function showScreen(screen: Mesh, url: string): () => void {
  const material = screen.material
  if (!url || !(material instanceof MeshBasicMaterial) || !(material.map instanceof CanvasTexture)) {
    return () => {}
  }
  const cover = material.map
  const image = new Image()
  let active = true
  let photo: CanvasTexture | undefined

  function detachImage() {
    image.onload = image.onerror = null
    image.removeAttribute('src')
  }
  const release = () => {
    if (!active) return
    active = false
    screen.geometry.removeEventListener('dispose',release)
    detachImage()
    if (material.map === photo) material.map = cover
    photo?.dispose()
  }
  // disposeModels removes geometry before disposing the material's current map.
  // Restoring the original here lets that same teardown release the cover too.
  screen.geometry.addEventListener('dispose',release)
  image.crossOrigin = 'anonymous'
  image.decoding = 'async'
  image.onerror = release
  image.onload = () => {
    if (!active || material.map !== cover) return
    photo = fitScreen(cover,image)
    if (photo) material.map = photo
    detachImage()
  }
  image.src = url
  return release
}
