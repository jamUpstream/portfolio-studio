import {
  DataTexture, Group, LinearFilter, LinearMipmapLinearFilter, Mesh,
  MeshLambertMaterial, PlaneGeometry, SRGBColorSpace,
} from 'three'

// Bake the staggered oak planks into one texture. Mipmaps soften thin joins at a distance.
function oakBoards(metres: number, depth: number): DataTexture {
  const boardWidth = 256
  const boardHeight = 28
  const width = Math.round(metres * 64)
  const height = boardHeight * Math.round(depth * 21/9)
  const pixels = new Uint8Array(width * height * 4)

  for (let y = 0; y < height; y++) {
    const row = Math.floor(y / boardHeight)
    const offset = (row * 93 + 32) % boardWidth
    const across = y % boardHeight
    for (let x = 0; x < width; x++) {
      const along = (x + offset) % boardWidth
      const board = row * 4 + Math.floor((x + offset) / boardWidth)
      const tone = ((board * 37 + row * 17) % 23) - 11
      const grain = 2 * Math.sin(across * 2.5 + board + Math.sin(along * .05 + row))
      const edge = Math.min(x, width - 1 - x, y, height - 1 - y)
      const contact = 1 - .22 * Math.max(0, 1 - edge / 28) ** 2
      const seam = across === 0 || along === 0 ? .89 : 1
      const shade = contact * seam
      const i = (y * width + x) * 4
      pixels[i] = (210 + tone + grain) * shade
      pixels[i + 1] = (174 + tone + grain) * shade
      pixels[i + 2] = (138 + tone + grain) * shade
      pixels[i + 3] = 255
    }
  }

  const texture = new DataTexture(pixels, width, height)
  texture.colorSpace = SRGBColorSpace
  texture.generateMipmaps = true
  texture.minFilter = LinearMipmapLinearFilter
  texture.magFilter = LinearFilter
  texture.needsUpdate = true
  return texture
}

export function createFloor(width = 12, threshold = 0): Group {
  const floor = new Group()
  floor.name = 'Floor'
  const surface = new Mesh(
    new PlaneGeometry(width, 9+threshold),
    new MeshLambertMaterial({ map: oakBoards(width,9+threshold) }),
  )
  surface.position.z = threshold/2
  surface.rotation.x = -Math.PI / 2
  surface.receiveShadow = true
  floor.add(surface)
  return floor
}
