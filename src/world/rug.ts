import {
  BufferGeometry, Color, DataTexture, Float32BufferAttribute, Group, LinearFilter,
  LinearMipmapLinearFilter, Mesh, MeshLambertMaterial, RepeatWrapping, SRGBColorSpace,
} from 'three'

// Repeat a small woven swatch at the same thread density for any room width.
function weave(): DataTexture {
  const size = 128
  const pixels = new Uint8Array(size * size * 4)
  let seed = 42
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
      const over = (x >> 2) % 2 === (y >> 2) % 2
      const groove = (over ? x : y) % 4 === 0
      const value = (groove ? 224 : 243) + (seed >>> 28) * .8
      const i = (y * size + x) * 4
      pixels[i] = pixels[i + 1] = pixels[i + 2] = value
      pixels[i + 3] = 255
    }
  }
  const texture = new DataTexture(pixels, size, size)
  texture.colorSpace = SRGBColorSpace
  texture.wrapS = texture.wrapT = RepeatWrapping
  texture.generateMipmaps = true
  texture.minFilter = LinearMipmapLinearFilter
  texture.magFilter = LinearFilter
  texture.needsUpdate = true
  return texture
}

export function createRug(width: number): Group {
  const half = width / 2
  const end = 3.3
  const felt = new Color(0xc7cbb6)
  const cream = new Color(0xf2e9d5)
  const positions: number[] = []
  const colors: number[] = []
  const uvs: number[] = []
  const indices: number[] = []

  // Adjacent patches share a plane without overlapping, even at the corners.
  function patch(x0: number, z0: number, x1: number, z1: number, color: Color) {
    const i = positions.length / 3
    positions.push(x0, .0015, z0, x0, .0015, z1, x1, .0015, z1, x1, .0015, z0)
    uvs.push(x0, z0, x0, z1, x1, z1, x1, z0)
    for (let j = 0; j < 4; j++) colors.push(color.r, color.g, color.b)
    indices.push(i, i + 1, i + 2, i, i + 2, i + 3)
  }

  function border(outer: number, inner: number, color: Color) {
    for (const side of [-1, 1]) {
      const a = side === 1 ? outer : inner
      const b = side === 1 ? inner : outer
      patch(-half + outer, side * (end - b), half - outer, side * (end - a), color)
      patch(side * (half - b), -end + inner, side * (half - a), end - inner, color)
    }
  }

  border(0, .015, new Color(0x697e67))
  border(.015, .11, new Color(0x879f8e))
  border(.11, .15, cream)
  border(.15, .27, felt)
  const x = half - .286
  const z = end - .286
  patch(-x, -z, x, z, felt)

  for (const side of [-1, 1]) {
    const edgeX = side * x + Math.min(0, side * .016)
    const edgeZ = side * z + Math.min(0, side * .016)
    const across = Math.round((width - .54) / .113)
    const step = (width - .54) / across
    for (let i = 0; i < across; i++) {
      const start = -half + .27 + i * step
      patch(start, edgeZ, start + .066, edgeZ + .016, cream)
      patch(start + .066, edgeZ, start + step, edgeZ + .016, felt)
    }
    for (let i = 0; i < 56; i++) {
      const start = -z + i * (2 * z / 56)
      patch(edgeX, start, edgeX + .016, start + .068, cream)
      patch(edgeX, start + .068, edgeX + .016, start + 2 * z / 56, felt)
    }

    const count = Math.round((width - .22) / .076)
    const tip = side > 0 ? end : -end - .12
    for (let i = 0; i < count; i++) {
      const center = (i - (count - 1) / 2) * .076
      patch(center - .019, tip, center + .019, tip + .12, cream)
    }
  }

  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geometry.setAttribute('color', new Float32BufferAttribute(colors, 3))
  geometry.setAttribute('uv', new Float32BufferAttribute(uvs, 2))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  const material = new MeshLambertMaterial({ vertexColors: true, map: weave() })
  const surface = new Mesh(geometry, material)
  surface.receiveShadow = true
  const rug = new Group()
  rug.name = 'Rug'
  rug.add(surface)
  return rug
}
