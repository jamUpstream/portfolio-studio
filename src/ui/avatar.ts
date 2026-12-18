import { DirectionalLight, HemisphereLight, OrthographicCamera, Scene, WebGLRenderer, type Group } from 'three'
import { defaultLook, saveGuest, type Look } from '../player/look.ts'
import { disposeModels } from '../world/studio.ts'
import { button, element } from './projectPanel.ts'
import { openWardrobe } from './wardrobe.ts'
import './avatar.css'

type Model = (look:Look)=>Group

// A separate on-demand renderer lets the studio pause while an outfit is being tried on.
function preview(host:HTMLElement, model:Model) {
  const scene = new Scene()
  const camera = new OrthographicCamera(-1,1,1,-1,.1,20)
  camera.position.set(0,1.24,-5)
  camera.lookAt(0,.84,0)
  const key = new DirectionalLight(0xfff4e2,1.95)
  key.position.set(3,5,-4)
  scene.add(key,new HemisphereLight(0xfffaf2,0xffe6d7,1.97))
  const renderer = new WebGLRenderer({antialias:true,alpha:true})
  renderer.setPixelRatio(Math.min(devicePixelRatio,2))
  const canvas = renderer.domElement
  canvas.setAttribute('aria-hidden','true')
  host.append(canvas)
  let figure:Group|undefined
  let yaw = -.32
  function render() {
    if (!figure) return
    figure.rotation.y = yaw
    renderer.render(scene,camera)
  }
  const observer = new ResizeObserver(()=>{
    const {clientWidth:w,clientHeight:h}=host
    if (!w || !h) return
    renderer.setSize(w,h,false)
    camera.top = Math.max(1.03,.61*h/w)
    camera.bottom = -camera.top
    camera.right = camera.top*w/h
    camera.left = -camera.right
    camera.updateProjectionMatrix()
    render()
  })
  observer.observe(host)
  let last = 0
  host.onpointerdown = e=>{
    if (!e.isPrimary) return
    host.setPointerCapture(e.pointerId)
    last=e.clientX
  }
  host.onpointermove = e=>{
    if (!host.hasPointerCapture(e.pointerId)) return
    yaw += (e.clientX-last)*.019
    last=e.clientX
    render()
  }
  host.onkeydown = e=>{
    if (e.key!=='ArrowLeft' && e.key!=='ArrowRight') return
    e.preventDefault()
    yaw += e.key==='ArrowLeft' ? -.35 : .35
    render()
  }
  return {
    show(look:Look) {
      if (figure) { scene.remove(figure); disposeModels(figure) }
      figure=model(look)
      scene.add(figure)
      render()
    },
    dispose() {
      observer.disconnect()
      disposeModels(scene)
      renderer.dispose()
      renderer.forceContextLoss()
      canvas.remove()
    },
  }
}

// Only the authenticated main CMS can publish. The iframe never receives a session or write key.
function editorOrigin() {
  if (window.parent===window || new URLSearchParams(location.search).get('owner-editor')!=='1') return
  const allowed = location.hostname==='127.0.0.1' ? 'http://127.0.0.1:3197' : 'https://jam-isdev.vercel.app'
  if (document.referrer && new URL(document.referrer).origin===allowed) return allowed
}

function publish(origin:string,look:Look):Promise<boolean> {
  return new Promise(resolve=>{
    const timeout = window.setTimeout(()=>finish(false),15000)
    function finish(ok:boolean) {
      clearTimeout(timeout)
      window.removeEventListener('message',receive)
      resolve(ok)
    }
    function receive(e:MessageEvent) {
      if (e.source===window.parent && e.origin===origin && e.data?.type==='studio-avatar-saved')
        finish(e.data.ok===true)
    }
    window.addEventListener('message',receive)
    window.parent.postMessage({type:'studio-avatar-save',look},origin)
  })
}

export function avatars(controls:HTMLElement, model:Model, guest:Look, owner=defaultLook,
  dress:(look:Look)=>void, reset:()=>void) {
  const origin=editorOrigin()
  const trigger=button('','Customize avatar',edit)
  trigger.id='customize'
  trigger.setAttribute('aria-haspopup','dialog')
  trigger.title='Customize avatar'
  trigger.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m8.5 3-6 3.5L4.8 11 7 10v10h10V10l2.2 1 2.3-4.5-6-3.5a3.5 3.5 0 0 1-7 0Z"/></svg>'
  controls.append(trigger)
  let editing=false
  function edit() {
    if (editing || document.querySelector('dialog[open]')) return
    editing=true
    reset()
    openWardrobe({
      look:origin ? owner : guest, owner:!!origin, preview:host=>preview(host,model),
      async save(look) {
        if (origin) return publish(origin,look)
        if (!saveGuest(look)) return false
        guest=look
        dress(look)
        return true
      },
      close() {
        editing=false
        reset()
        if (origin) window.parent.postMessage({type:'studio-avatar-close'},origin)
        else trigger.focus({preventScroll:true})
      },
    })
  }
  if (origin) edit()
  function showOwner(panel:HTMLDialogElement) {
    const card=element('div','','owner-look')
    const host=element('div')
    host.tabIndex=0
    host.setAttribute('role','group')
    host.setAttribute('aria-label','James’s avatar. Use left and right arrows to rotate.')
    const label=element('strong','James’s avatar')
    label.append(element('small','Drag to rotate'))
    card.append(host,label)
    panel.querySelector('.profile-bio')!.after(card)
    const stage=preview(host,model)
    stage.show(owner)
    panel.addEventListener('close',()=>stage.dispose(),{once:true})
  }
  return {showOwner,get open(){return editing},dispose(){trigger.remove();document.querySelector<HTMLDialogElement>('#wardrobe')?.close()}}
}
