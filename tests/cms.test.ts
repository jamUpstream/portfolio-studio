import assert from 'node:assert/strict'
import test from 'node:test'
import { loadProjects, normalizeProjects } from '../src/data/cms.ts'

const base = 'https://example.supabase.co'
const key = 'sb_publishable_test'
const id = (n: number) => '00000000-0000-4000-8000-' + String(n).padStart(12,'0')
const row = {
  id:id(1), published:true, sort_order:0, name:'Blip', tag:'Mobile app', year:'2026',
  pitch:'A *test* pitch.', overview_1:'First', overview_2:null, device:'phone',
  slug:'blip', browser_url:'https://example.com', screens:[],
}
const screen = {id:id(5), sort_order:0, image_path:'projects/a b/c#1.jpg', alt:'Home', caption:null}

test('CMS sorts both levels by order and UUID and keeps alt text, captions and encoded paths', () => {
  const data = normalizeProjects([
    {...row,id:id(2),device:'window'},
    {...row,screens:[{...screen,id:id(7),caption:'Second'},screen,{...screen,id:id(8),sort_order:-1}]},
    {...row,id:id(3),sort_order:-1,device:'browser'},
  ],base+'/')
  assert.equal(data.incomplete,false)
  assert.deepEqual(data.projects.map(p=>p.id),[id(3),id(1),id(2)])
  const p = data.projects[1]!
  assert.equal(p.link,'https://example.com/')
  assert.equal(p.caseStudy,'https://jam-isdev.vercel.app/work/blip')
  assert.equal(p.pitch,row.pitch)
  assert.deepEqual(p.overview,['First'])
  assert.deepEqual(p.screens.map(s=>s.caption),[undefined,undefined,'Second'])
  assert.equal(p.screens[0]!.url,base+'/storage/v1/object/public/project-media/projects/a%20b/c%231.jpg')
  assert.equal(p.screens[0]!.alt,'Home')
})

test('only published projects survive edits, reordering and unpublishing, without stale samples', () => {
  const other = {...row,id:id(2),sort_order:1}
  const before = normalizeProjects([row,other],base)
  const after = normalizeProjects([row,{...other,name:'Edited',sort_order:-1,screens:[screen]}],base)
  assert.equal(before.projects[0]?.id,row.id)
  assert.equal(after.projects[0]?.id,other.id)
  assert.equal(after.projects[0]?.name,'Edited')
  assert.equal(after.projects[0]?.screens.length,1)
  assert.deepEqual(normalizeProjects([{...other,published:false,screens:[screen]}],base),
    {projects:[],incomplete:false})
  assert.deepEqual(normalizeProjects([],base),{projects:[],incomplete:false})
})

test('malformed rows and duplicate UUIDs are skipped, without discarding valid desks', () => {
  assert.throws(()=>normalizeProjects({},base))
  const other = {...row,id:id(2)}
  for (const invalid of [null,{},row,{...other,id:'bad'}, {...other,published:'true'}, {...other,name:' '},
    {...other,tag:null}, {...other,year:2026}, {...other,device:'unknown'}, {...other,sort_order:'1'}]) {
    const out = normalizeProjects([row,invalid],base)
    assert.equal(out.incomplete,true)
    assert.deepEqual(out.projects.map(p=>p.id),[row.id])
  }
})

test('links and image paths cannot redirect to untrusted destinations or traverse the media bucket', () => {
  for (const browser_url of ['javascript:alert(1)','https://u:p@example.com','//example.com',
    'https://exa mple.com','https://\\host','bad',null]) {
    const p = normalizeProjects([{...row,browser_url,slug:'../admin',pitch:' '}],base).projects[0]!
    assert.equal(p.link,undefined)
    assert.equal(p.caseStudy,undefined)
    assert.equal(p.pitch,'Project details coming soon.')
  }
  for (const image_path of ['','/foo','../s.jpg','a/./s.jpg','a\\b','https://evil.example/img','\ud800']) {
    const out = normalizeProjects([{...row,screens:[{...screen,image_path}]}],base)
    assert.equal(out.incomplete,true)
    assert.deepEqual(out.projects[0]?.screens,[])
  }
})

test('CMS sends one public GET with ordered, limited columns and no browser credentials', async t => {
  const fetch = t.mock.method(globalThis,'fetch',async (input: URL, init: RequestInit) => {
    const request = new Request(input,init)
    assert.equal(request.method,'GET')
    assert.equal(request.credentials,'omit')
    assert.equal(request.cache,'no-store')
    assert.equal(request.headers.get('apikey'),key)
    assert.equal(request.headers.has('Authorization'),false)
    const url = new URL(request.url)
    assert.equal(url.origin+url.pathname,base+'/rest/v1/projects')
    assert.equal(url.searchParams.get('published'),'eq.true')
    assert.equal(url.searchParams.get('order'),'sort_order.asc,id.asc')
    assert.equal(url.searchParams.get('screens.order'),'sort_order.asc,id.asc')
    const select = url.searchParams.get('select')!
    assert.ok(!select.includes('*') && select.includes('screens:project_screens('))
    return Response.json([row])
  })
  const loaded = await loadProjects(base,key)
  assert.equal(loaded.projects[0]?.name,row.name)
  assert.equal(fetch.mock.callCount(),1)
})

test('configuration, HTTP, invalid JSON and network errors reject, retry may return an empty list', async t => {
  const fetch = t.mock.method(globalThis,'fetch',async () => new Response(null,{status:503}))
  await assert.rejects(loadProjects(base,''))
  await assert.rejects(loadProjects(base,'sb_secret_example'))
  await assert.rejects(loadProjects('',key))
  assert.equal(fetch.mock.callCount(),0)
  await assert.rejects(loadProjects(base,key))
  fetch.mock.mockImplementation(async ()=>new Response('<html>'))
  await assert.rejects(loadProjects(base,key))
  fetch.mock.mockImplementation(async ()=>{throw Error('offline')})
  await assert.rejects(loadProjects(base,key))
  fetch.mock.mockImplementation(async ()=>Response.json([]))
  assert.deepEqual(await loadProjects(base,key),{projects:[],incomplete:false})
})

test('timeout aborts the fetch', async t => {
  t.mock.method(globalThis,'fetch',(_input: URL, {signal}: RequestInit) =>
    new Promise<Response>((resolve,reject) => {
      const timer = setTimeout(()=>resolve(Response.json([])),300)
      signal!.addEventListener('abort',()=>{
        clearTimeout(timer)
        reject(signal!.reason)
      })
    }))
  await assert.rejects(loadProjects(base,key,5),{name:'TimeoutError'})
})
