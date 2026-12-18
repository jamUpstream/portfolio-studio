import assert from 'node:assert/strict'
import { test } from 'node:test'
import { studioMetadata } from '../src/data/metadata.ts'

test('the Studio domain supplies the canonical and social image without a preview path', () => {
  const automatic = studioMetadata('', 'studio.example.org')
  assert.equal(automatic.canonical,'https://studio.example.org/')
  assert.equal(automatic.image,'https://studio.example.org/studio.jpg')
  const custom = studioMetadata('https://work.example.org/?read','studio.example.org')
  assert.equal(custom.canonical,'https://work.example.org/')
  assert.equal(custom.image,'https://work.example.org/studio.jpg')
})

test('local builds and invalid origins never advertise a guessed canonical', () => {
  for (const value of [undefined,'javascript:alert(1)','https://user:pass@site.test','//bad.test']) {
    const info = studioMetadata(value)
    assert.equal(info.canonical,'')
    assert.equal(info.image,'/studio.jpg')
  }
})
