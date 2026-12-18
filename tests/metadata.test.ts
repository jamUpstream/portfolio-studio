import assert from 'node:assert/strict'
import { test } from 'node:test'
import { assetStoreLink, studioMetadata } from '../src/data/metadata.ts'

test('asset sales remain hidden without an explicit public HTTPS product link', () => {
  for (const input of [undefined,null,'',false,'  ','studio.test/kit','/kit','//shop.test',
    'javascript:alert(1)','http://shop.test/kit','https:///shop.test','https://localhost/kit',
    'https://user:pass@shop.test','https://shop.test:bad','https://shop.test/a b',
    'https://shop.test/\\kit','https://shop.test/kit\n','https://not-a-url']) {
    assert.equal(assetStoreLink(input),undefined,String(input))
  }
})

test('asset links retain the storefront path, tracking query and fragment', () => {
  const url='https://shop.example.com/studio-kit?variant=full&ref=studio#details'
  assert.equal(assetStoreLink(url),url)
  assert.equal(assetStoreLink('HTTPS://STORE.EXAMPLE.ORG/kit'),'https://store.example.org/kit')
})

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
