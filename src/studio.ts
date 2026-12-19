import { PCFShadowMap, WebGLRenderer } from 'three'
import { createVisitor } from './player/visitor.ts'
import { nearTrophy } from './player/trophy.ts'
import { readTicket } from './player/presence.ts'
import { sharedStudio } from './world/shared.ts'
import { guestLook } from './player/look.ts'
import { avatars } from './ui/avatar.ts'
import { bindInput } from './core/input.ts'
import { startVisits } from './core/visits.ts'
import { startLoop } from './core/loop.ts'
import { bindDJ } from './ui/dj.ts'
import { installAudio } from './ui/audio.ts'
import { bindDance } from './ui/dance.ts'
import { bindHearts } from './ui/hearts.ts'
import { bindProjects } from './ui/projects.ts'
import { button, element } from './ui/projectPanel.ts'
import { bindWorkshop } from './ui/workshop.ts'
import { bindCafe } from './ui/cafe.ts'
import { bindSeat } from './ui/seat.ts'
import { bindStations } from './ui/stations.ts'
import { bindNavigation } from './ui/navigation.ts'
import { graphics, windowView, type lighting } from './ui/display.ts'
import { projectCopy, profileCopy, type Records } from './data/content.ts'
import { bindRooms } from './ui/rooms.ts'
import { createRooms } from './world/layout.ts'
import { createWalk } from './player/walk.ts'
import { createStudio, disposeModels, frameStudio } from './world/studio.ts'

export function startStudio(canvas: HTMLCanvasElement, context: WebGL2RenderingContext,
  {projects:records,incomplete,failed,profile,profileIncomplete}: Records,
  showReading:()=>void, theme:ReturnType<typeof lighting>, ticketHash:string) {
  const fallback = document.querySelector<HTMLElement>('#fallback')!
  const skip = document.querySelector<HTMLAnchorElement>('#skip-studio')!
  const renderer = new WebGLRenderer({ canvas, context, antialias: true })
  renderer.shadowMap.type = PCFShadowMap
  const rooms = createRooms(records)
  const studio = createStudio(rooms[0]!,profile)
  const { scene, camera } = studio
  const guest = guestLook()
  const walk = createWalk(studio,rooms,guest)
  const controls = document.querySelector<HTMLElement>('#controls')!
  const hint = document.querySelector<HTMLElement>('#hint')!
  const guide = document.querySelector('dialog')!
  const help = document.querySelector<HTMLButtonElement>('#help')!
  const input = bindInput(canvas, document.querySelector<HTMLButtonElement>('#stick')!)
  const audio = installAudio()
  let audibleRoom=studio.layout!, seated=0, stride=0, kicking=false
  function feedback(event:Event) {
    if (!(event.target instanceof Element)) return
    if (event.target.closest('.heart-action')) audio.cue('heart')
    else if (event.target.closest('[aria-haspopup="dialog"],#help')) audio.cue('open')
  }
  document.addEventListener('click',feedback,true)
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)')
  // Retry reloads this history entry. A fresh navigation still gets its own landing.
  if (!history.state?.studioRetry) walk.startLanding()
  // Keep stationary labels clear of the rising edge of each screen.
  let placing = false
  function syncLabels() {
    if (placing === walk.placing) return
    placing = walk.placing
    controls.classList.toggle('placing',placing)
  }
  const quality = graphics(renderer,studio.sun,resize)
  windowView(studio.setScenery)
  const roomNav = rooms.length > 1 && bindRooms(controls,rooms[0]!,index => {
    input.reset()
    hint.hidden = true
    walk.visit(index)
  })
  const hearts=bindHearts(canvas,studio,records,input.reset,()=>shared?.pressGuide())
  const info = bindProjects(controls,scene,camera,records.length,input.reset,hearts.control)
  const deck=bindDJ(controls,input.reset,audio,()=>shared)
  const shared:ReturnType<typeof sharedStudio>=sharedStudio(studio,walk,controls,look=>createVisitor(look),guest,input.reset,readTicket(ticketHash),{
    receive:value=>visits?.receive(value),refresh:()=>visits?.refresh(),
  },hearts,deck.receive)
  const wardrobe = avatars(controls,look=>createVisitor(look).root,guest,profile.avatar,shared?.change ?? walk.dress,input.reset)
  const dance=bindDance(controls,input.reset,id=>{
    hint.hidden=true
    walk.dance(id)
    if(walk.move) audio.cue('dance')
  })
  const stations = bindStations(controls,profile,camera,input.reset,wardrobe.showOwner)
  let cinema:ReturnType<typeof import('./ui/cinema.ts').bindCinema>|undefined
  function prepareCinema(){
    if(cinema)return
    void import('./ui/cinema.ts').then(({bindCinema})=>{
      if(studio.layout?.cinema)cinema??=bindCinema(controls,input.reset)
    })
  }
  let arcade:ReturnType<typeof import('./ui/arcade.ts').bindArcade>|undefined
  function prepareArcade(){
    if(arcade)return
    void import('./ui/arcade.ts').then(({bindArcade})=>{
      arcade??=bindArcade(controls,studio,walk,shared,renderer,input.reset,ok=>audio.cue(ok?'heart':'ball'))
    })
  }
  const workshop=bindWorkshop(controls,studio,walk,records,shared,input.reset)
  const cafe=bindCafe(controls,studio,walk)
  let court:ReturnType<typeof import('./ui/court.ts').bindCourt>|undefined
  function prepareCourt(){
    if(court)return
    void import('./ui/court.ts').then(({bindCourt})=>{
      if(studio.layout?.court)court??=bindCourt(controls,studio,walk,made=>audio.cue(made?'heart':'ball'))
    })
  }
  let currentGallery:typeof studio.gallery
  let trophies:ReturnType<typeof import('./ui/trophies.ts').bindTrophies>|undefined
  function prepareTrophies(room:typeof audibleRoom){
    trophies?.dispose()
    trophies=undefined
    if(!room.trophy)return
    void import('./ui/trophies.ts').then(({bindTrophies})=>{
      if(studio.layout!==room || canvas.hidden)return
      trophies=bindTrophies(controls,profile,shared,input.reset,()=>studio.totals,plaques=>studio.gallery?.paint(plaques))
      trophies.refresh()
    })
  }
  const display=()=>trophies && studio.gallery && nearTrophy(studio.layout!,walk.root.position)
  const action=()=>info.selected ? undefined :
    display()?.section ?? arcade?.action() ?? workshop.action() ?? cafe.action() ?? court?.action() ?? studio.gate?.action(walk.root.position) ?? shared?.unavailable ?? walk.seatAction ?? (studio.cinema && cinema ? 'watch' : undefined)
  const seat = bindSeat(controls,()=>{
    if (info.selected) return
    input.reset()
    const target=display()
    if(target){trophies?.press(target.section,target.game); audio.cue('open')}
    else if(action()==='watch')cinema?.open()
    else if(arcade?.action()){arcade.press(); audio.cue('open')}
    else if(workshop.action()){workshop.press(); audio.cue('open')}
    else if(cafe.action()){cafe.press(); audio.cue('open')}
    else if(court?.action())court.press(reducedMotion.matches)
    else if(studio.gate?.action(walk.root.position)){
      if(studio.gate.toggle(walk.root.position))audio.cue('door')
    } else if (!shared?.request()) walk.toggleSeat()
    seat.update(action())
  })
  const navigation = bindNavigation(controls,rooms,input.reset,stop=>{
    hint.hidden = true
    walk.travel(stop)
    syncLabels()
    const layout = studio.layout!
    // A menu reopened before the next frame must already show the new stop.
    navigation.update(layout,walk.root,stop.id)
    if (roomNav) roomNav.update(layout)
    info.update(layout,walk.root.position,false,true)
    stations.update(layout,walk.root.position,info.selected)
    seat.update(action())
    if (stop.kind==='project') info.focus()
    else if (stop.kind==='entry' || stop.kind==='lounge' || stop.kind==='party' || stop.kind==='court' || stop.kind==='cafe' || stop.kind==='workshop' || stop.kind==='arcade' || stop.kind==='cinema' || stop.kind==='bowling' || stop.kind==='golf' || stop.kind==='trophy') canvas.focus({preventScroll:true})
    else stations.focus()
  },hearts.control)
  const notice = element('aside')
  if (incomplete || failed || profileIncomplete) {
    notice.id = 'cms-notice'
    notice.setAttribute('role','alert')
    const email = element('a',profile.email)
    if (profile.email) email.href = 'mailto:'+profile.email
    const classic = element('a',projectCopy.classic)
    classic.href = document.querySelector<HTMLAnchorElement>('#classic')!.href
    if (failed || incomplete) notice.append(element('p',failed ? projectCopy.failed : projectCopy.partial))
    if (profileIncomplete) notice.append(element('p',profileCopy.partial))
    notice.append(button(projectCopy.retry,projectCopy.retry,()=>{
      history.replaceState({...history.state,studioRetry:true},'')
      location.reload()
    }),classic)
    if (profile.email) notice.append(email)
    controls.append(notice)
  }
  function openGuide() {
    input.reset()
    guide.showModal()
  }
  help.addEventListener('click', openGuide)
  guide.addEventListener('close', input.reset)

  function resize() {
    if (canvas.hidden) return
    const width = Math.max(1, canvas.clientWidth)
    const height = Math.max(1, canvas.clientHeight)
    const ratio = quality.ratio(window.devicePixelRatio)
    if (renderer.getPixelRatio() !== ratio) renderer.setPixelRatio(ratio)
    renderer.setSize(width, height, false)
    frameStudio(camera, width, height)
    if (guide.open) renderer.render(scene,camera)
  }

  function reveal() {
    theme(controls,studio.setNight)
    audio.mix(studio.layout!.party,studio.layout!.arcade)
    fallback.hidden = true
    skip.hidden = false
    controls.hidden = false
    canvas.hidden = false
    quality.apply()
    studio.animate(0,reducedMotion.matches)
    walk.step(0,0,0,0,0,reducedMotion.matches)
    syncLabels()
    renderer.render(scene,camera)
  }
  function unavailable() {
    input.reset()
    trophies?.dispose()
    trophies=undefined
    currentGallery=undefined
    deck.close()
    dance.close()
    hearts.close()
    info.close()
    stations.close()
    guide.close()
    navigation.close()
    audio.silence()
    controls.hidden = true
    skip.hidden = true
    canvas.hidden = true
    showReading()
  }
  reveal()
  const visits=startVisits(total=>{
    studio.setVisits(total)
    navigation.setVisits(total)
  })
  if (history.state?.studioRetry) history.replaceState({...history.state,studioRetry:false},'')
  const observer = new ResizeObserver(resize)
  observer.observe(canvas)
  window.addEventListener('resize', resize)
  window.addEventListener('resize', input.reset)
  canvas.addEventListener('webglcontextlost', unavailable)
  canvas.addEventListener('webglcontextrestored', reveal)
  const stop = startLoop(dt => {
    if(cinema?.active){cinema.draw(); return}
    dance.update(walk.move,!walk.seatSide && shared?.unavailable!=='pending')
    if(trophies?.open){trophies.updateTotals(); return}
    if (canvas.hidden || arcade?.open || workshop.open || deck.open || dance.open || hearts.open || wardrobe.open || navigation.open || guide.open || info.open || stations.open) return
    if(currentGallery!==studio.gallery){
      currentGallery=studio.gallery
      prepareTrophies(studio.layout!)
    }
    quality.sample(dt)
    studio.animate(dt,reducedMotion.matches)
    const { right, forward, lookX, lookY } = input.read()
    if (!hint.hidden && (right || forward)) hint.hidden = true
    const sensitivity = 4 / Math.min(1000, canvas.clientWidth)
    const {x,z}=walk.root.position
    walk.step(dt, right, forward, -lookX*sensitivity, lookY*sensitivity*.42, reducedMotion.matches)
    if (audibleRoom!==studio.layout) {
      audibleRoom=studio.layout!
      if(audibleRoom.cinema)prepareCinema()
      if(audibleRoom.arcade || audibleRoom.bowling || audibleRoom.golf)prepareArcade()
      if(audibleRoom.court)prepareCourt()
      audio.mix(audibleRoom.party,audibleRoom.arcade)
      audio.cue('door')
      stride=0
    } else if (seated!==walk.seatSide) audio.cue(walk.seatSide?'sit':'stand')
    else if (!seated && (right || forward)) {
      stride+=Math.hypot(walk.root.position.x-x,walk.root.position.z-z)
      if(stride>=.83) {
        stride%=.83
        audio.cue('step')
      }
    }
    seated=walk.seatSide
    const contact=walk.kicking
    if(contact && !kicking) audio.cue('ball')
    kicking=contact
    cinema?.update(studio.cinema,!!walk.seatSide)
    workshop.step()
    cafe.step(dt,reducedMotion.matches)
    court?.step(dt,!!(right || forward),reducedMotion.matches)
    deck.update(studio.layout!.index,walk.root.position)
    if (placing) syncLabels()
    if (roomNav) roomNav.update(studio.layout!)
    info.update(studio.layout!,walk.root.position,!!(right || forward || lookX || lookY))
    stations.update(studio.layout!,walk.root.position,info.selected)
    shared?.step(dt,reducedMotion.matches,!!(right || forward))
    seat.update(action())
    navigation.update(studio.layout!,walk.root,info.nearbyId ?? stations.nearbyId)
    renderer.render(scene, camera)
  })

  import.meta.hot?.dispose(() => {
    stop()
    input.dispose()
    document.removeEventListener('click',feedback,true)
    deck.dispose()
    audio.dispose()
    help.removeEventListener('click', openGuide)
    guide.removeEventListener('close', input.reset)
    window.removeEventListener('resize', input.reset)
    observer.disconnect()
    window.removeEventListener('resize', resize)
    canvas.removeEventListener('webglcontextlost', unavailable)
    canvas.removeEventListener('webglcontextrestored', reveal)
    if (roomNav) roomNav.dispose()
    notice.remove()
    navigation.dispose()
    info.dispose()
    visits?.dispose()
    dance.dispose()
    hearts.dispose()
    shared?.dispose()
    cinema?.dispose()
    trophies?.dispose()
    arcade?.dispose()
    workshop.dispose()
    cafe.dispose()
    court?.dispose()
    seat.dispose()
    stations.dispose()
    wardrobe.dispose()
    scene.remove(studio.outlook)
    disposeModels(studio.outlook)
    disposeModels(scene)
    studio.sun.shadow.dispose()
    renderer.dispose()
  })
}
