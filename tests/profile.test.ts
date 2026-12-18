import assert from 'node:assert/strict'
import test, { type TestContext } from 'node:test'
import { loadProfile } from '../src/data/profile.ts'
import { fallbackProfile } from '../src/data/content.ts'

const base = 'https://example.supabase.co', key = 'sb_publishable_test'
const settings = {
  hero_headline:'A *headline*', hero_intro:'Introduction', about_heading:'Bio',
  about_lead:'My *approach*', about_background:'Background', location_text:'Philippines',
  experience_heading:'Timeline', contact_cta:'Say *hi*', email:'jam+test@example.com',
  github_url:'https://github.com/example', about_portrait_alt:'Portrait',
  about_portrait_url:base+'/storage/v1/object/public/project-media/about/portrait.webp',
}
const experience = [{title:'First', period:'2024–2026', description:'Work'}]
const group = {title:'Build',skills:[{name:'React',tag:'Web'},{name:'TypeScript',tag:null}]}

function mockReads(t:TestContext, overrides:Record<string,unknown> = {}) {
  const data:Record<string,unknown> = {site_settings:[settings],experience,skill_groups:[group],...overrides}
  const requests:Request[] = []
  t.mock.method(globalThis,'fetch',async (endpoint:URL, init:RequestInit) => {
    requests.push(new Request(endpoint,init))
    const value = data[endpoint.pathname.split('/').pop()!]
    return value instanceof Response ? value : Response.json(value)
  })
  return requests
}

test('reads limited public fields in CMS order and preserves emphasis, tags and portrait', async t => {
  const requests = mockReads(t)
  const {profile,incomplete} = await loadProfile(base,key)
  assert.equal(incomplete,false)
  assert.equal(requests.length,3)
  for (const request of requests) {
    const {origin,pathname,searchParams} = new URL(request.url)
    assert.equal(origin,base)
    assert.equal(request.method,'GET')
    assert.equal(request.cache,'no-store')
    assert.equal(request.credentials,'omit')
    assert.equal(request.headers.get('apikey'),key)
    assert.equal(request.headers.has('Authorization'),false)
    const fields = searchParams.get('select')
    assert.ok(fields && !fields.includes('*'))
    if (pathname === '/rest/v1/site_settings') assert.equal(searchParams.get('id'),'eq.1')
    else assert.equal(searchParams.get('order'),'sort_order.asc,id.asc')
    if (pathname === '/rest/v1/skill_groups') {
      assert.ok(fields.includes('skills(name,tag)'))
      assert.equal(searchParams.get('skills.order'),'sort_order.asc,id.asc')
    }
  }
  assert.deepEqual(profile,{
    headline:settings.hero_headline, intro:settings.hero_intro, aboutHeading:settings.about_heading,
    aboutLead:settings.about_lead, background:settings.about_background, location:settings.location_text,
    contactCta:settings.contact_cta, email:settings.email, github:settings.github_url,
    portrait:settings.about_portrait_url, portraitAlt:settings.about_portrait_alt,
    experienceHeading:settings.experience_heading, experience,
    groups:[{title:group.title,skills:[group.skills[0],{name:'TypeScript',tag:undefined}]}],
  })
})

test('missing optional links, alt text and empty lists do not restore fixtures', async t => {
  mockReads(t,{site_settings:[{...settings,github_url:null,about_portrait_url:'',about_portrait_alt:null}],
    experience:[],skill_groups:[]})
  const {profile,incomplete} = await loadProfile(base,key)
  assert.equal(incomplete,false)
  assert.equal(profile.github,undefined)
  assert.equal(profile.portrait,undefined)
  assert.equal(profile.portraitAlt,fallbackProfile.portraitAlt)
  assert.deepEqual(profile.groups,[])
  assert.deepEqual(profile.experience,[])
})

test('malformed records and unsafe destinations do not hide valid skills and experience', async t => {
  mockReads(t,{site_settings:[{...settings,github_url:'https://user@example.com',
    email:'jam@example.com?bcc=other@example.com',about_portrait_url:'javascript:alert(1)'}],
    experience:[null,{title:42},...experience],
    skill_groups:[{}, {...group,skills:[{name:' '},group.skills[0]]}]})
  const {profile,incomplete} = await loadProfile(base,key)
  assert.equal(incomplete,true)
  assert.equal(profile.email,undefined)
  assert.equal(profile.github,undefined)
  assert.equal(profile.portrait,undefined)
  assert.deepEqual(profile.experience,experience)
  assert.deepEqual(profile.groups,[{title:group.title,skills:[group.skills[0]]}])
})

test('a missing settings row and failed skills still allow timeline reads', async t => {
  mockReads(t,{site_settings:[],skill_groups:new Response(null,{status:503})})
  assert.deepEqual(await loadProfile(base,key),{profile:{...fallbackProfile,experience},incomplete:true})
})

test('rejects private credentials before sending a request and handles total failure', async t => {
  const requests = mockReads(t,{site_settings:null,experience:new Response('broken'),skill_groups:null})
  const unavailable = {profile:fallbackProfile,incomplete:true}
  assert.deepEqual(await loadProfile(base,'sb_secret_example'),unavailable)
  assert.deepEqual(await loadProfile('',key),unavailable)
  assert.equal(requests.length,0)
  assert.deepEqual(await loadProfile(base,key),unavailable)
})

test('a timed-out experience read leaves the remaining sections usable', async t => {
  t.mock.method(globalThis,'fetch',async (url:URL, {signal}:RequestInit) => {
    if (url.pathname.endsWith('/experience')) {
      return new Promise<Response>((resolve,reject) => {
        const timer = setTimeout(()=>resolve(Response.json(experience)),300)
        signal!.addEventListener('abort',()=>{
          clearTimeout(timer)
          reject(signal!.reason)
        })
      })
    }
    return Response.json(url.pathname.endsWith('/site_settings') ? [settings] : [group])
  })
  const {profile,incomplete} = await loadProfile(base,key,5)
  assert.equal(incomplete,true)
  assert.deepEqual(profile.experience,[])
  assert.equal(profile.groups[0]?.title,group.title)
  assert.equal(profile.headline,settings.hero_headline)
})


test('the public James look accepts valid wardrobe choices and ignores malformed data',async t=>{
  const {defaultLook} = await import('../src/player/look.ts')
  const row = {...settings,studio_avatar:{...defaultLook,shirt:6}}
  const requests=mockReads(t,{site_settings:[row]})
  const first=await loadProfile(base,key)
  assert.deepEqual(first.profile.avatar,row.studio_avatar)
  assert.ok(requests.some(r=>r.url.includes('studio_avatar')))
  row.studio_avatar.hat=90
  const second=await loadProfile(base,key)
  assert.equal(second.profile.avatar,undefined)
  assert.equal(second.incomplete,false)
})
