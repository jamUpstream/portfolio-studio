export type ProjectScreen = {url: string, alt: string, caption?: string}
export const placeholderPitch = 'Project details coming soon.'

export type Project = {
  id: string
  name: string
  device: 'phone' | 'browser' | 'window'
  year: string
  tag: string
  pitch: string
  overview: string[]
  screens: ProjectScreen[]
  link?: string
  caseStudy?: string
}

export const projectCopy = {
  title: 'Project', view:'View project', link:'Open project link', study:'Read case study',
  missing:'Link unavailable', back:'Back to studio', close:'Close', retry:'Retry',
  next:'Next screenshot', previous:'Previous screenshot', enlarge:'Open screenshot',
  guide:'Walk up to a desk or select a project label. Press E or choose View project. Escape closes the panel.',
  loading:'Opening the studio…', failed:'Projects are unavailable.', partial:'Some project details could not load.',
  email:'jamtercenio1223@gmail.com', classic:'Classic view',
}

export const trophyCopy = {
  close:'Close display',
  game:'Choose a game',
  rank:'Rank',
  player:'Visitor',
  top:'Top 20',
  noScores:'No scores yet. Play a round to set the first record.',
  local:'Shared records are unavailable in local play.',
  unavailable:'Records unavailable',
  tryAgain:'Try again',
  first:'Set a record',
  best:'Your best',
  practice:'Give it a try',
  private:'Your best results in this browser. Only you can see this shelf.',
  strokes:'strokes',
  streak:'in a row',
  visits:'Total visits',
  hearts:'Portfolio heart clicks',
  missing:'Unavailable',
  noHistory:'The timeline is currently unavailable.',
} as const

export const trophyId=1008
export const galleryCopy={
  name:'Trophy Room',activity:'Records & milestones',enter:'Enter Trophy Room',back:'Return to Mini Golf Garden',
  records:'Hall of Fame',personal:'Your achievements',milestones:'Studio milestones',
  visits:'Visits',hearts:'Heart clicks',local:'Games played',
} as const
export const golfId=1007
export const golfCopy={
  name:'Mini Golf Garden',activity:'Six holes · Par 17',enter:'Enter Mini Golf Garden',back:'Return to Bowling Alley',
  title:'Mini Golf',action:'Play golf',close:'Leave mini golf',hole:'Hole',par:'Par',strokes:'Strokes',putt:'Putt',
  hint:'Play all six holes from this tee. Tap the green to aim or use ← and →. Set power with the slider or ↑ and ↓. Tap Putt or press Space. Fewest strokes wins. Each hole has a ten-stroke limit.',
  holes:['Twin Palms','Dogleg','Crosswind','Stepping Stones','Tide Gates','Crescent Bay'],
  ace:'Hole in one!',sunk:'In the cup',limit:'Stroke limit',next:'Next hole',results:'See results',ranks:'Fewest strokes',
  rolling:'Rolling…',aim:'Aim',power:'Power',best:'Best round',tee:'Tee',finished:'Round complete',
}
export const bowlingId=1006
export const bowlingCopy={
  name:'Bowling Alley',activity:'Ten-pin bowling',enter:'Enter Bowling Alley',back:'Return to Cinema Room',
  title:'Bowling',action:'Bowl',close:'Leave bowling',frame:'Frame',aim:'Aim',power:'Power',roll:'Roll',
  gutter:'Gutter ball',strike:'Strike!',spare:'Spare!',standing:'standing',rolling:'Rolling…',
  hint:'Knock down ten pins per frame. Use ← / → to aim, ↑ / ↓ for power, then press Space or tap Roll. A strike adds your next two throws as a bonus. A spare adds one.',
  lane:'Lane 01',sign:'BOWLING',pins:'Pins down'
}
export const cinemaId=1005
export const cinemaCopy={
  name:'Cinema Room',activity:'Night Flight',enter:'Enter Cinema Room',back:'Return to Arcade Room',
  watch:'Watch film',play:'Play',pause:'Pause',close:'Back to room',
  description:'A golden paper plane leaves a studio window, glides over an island at dusk and returns home under the stars.'
}
export const arcadeId=1004
export const arcadeGameCopy = {left:'Move left', right:'Move right', drop:'Drop block', card:'Card', matched:'Matched', hidden:'Hidden', timer:'Time', symbols:['Heart','Star','Gem','Leaf','Moon','Bolt']}
export const arcadeCopy={
  name:'Arcade Room',activity:'Three mini-games',enter:'Enter Arcade Room',back:'Return to Creative Workshop',sign:'ARCADE',
  start:'Start game',replay:'Play again',score:'Score',best:'Personal best',record:'New personal best',over:'Game over',
  retry:'Game unavailable. Check your connection and try again.',close:'Close arcade',ranks:'Top scores',empty:'Be the first to score.',loading:'Loading…',
  local:'Local play · scores stay on this device.',offline:'Leaderboard unavailable. Playing locally.',error:'Score saved locally only.',
  games:[
    {title:'Pixel Rush',hint:'Dodge the falling blocks with ← →, A / D or the arrow buttons. Survive for 10 points per second.'},
    {title:'Stack Attack',hint:'Tap or press Space to drop a block. Only the overlap stays. Stack as many layers as you can.'},
    {title:'Memory Match',hint:'Find six matching pairs in 60 seconds. Earn 100 per pair and a time bonus for clearing the board.'},
    {title:bowlingCopy.title,hint:bowlingCopy.hint},
    {title:golfCopy.title,hint:golfCopy.hint}
  ]
}
export const workshopId=1003
export const workshopCopy={
  name:'Creative Workshop',activity:'Sketches & notes',enter:'Enter Creative Workshop',back:'Return to Rooftop Café',
  action:'Open board',title:'Workshop board',paper:'Paper',ink:'Ink',eraser:'Eraser',undo:'Undo',clear:'Clear',
  colors:['Butter','Mint','Blush','Sky'],inks:['Charcoal','Pine','Coral','Blue'],
  sketch:'Sketch here. Use arrow keys to move and Space to paint.',message:'Short note',placeholder:'Leave a little note…',
  public:'Public for 24 hours. Keep personal details private.',local:'On this device for 24 hours.',
  pin:'Pin note',saving:'Pinning…',saved:'Pinned!',empty:'No notes yet. Pin the first one.',
  retry:'Board unavailable. Try again shortly.',cooldown:'Wait 30 seconds between notes.',close:'Close board',
  move:'Stand closer to the board and try again.',recent:'Latest pins',compose:'New note',sketchLabel:'Pixel sketch',you:'You',loading:'Loading notes…',
}
export const cafeId = 1002
export const cafeCopy = {
  name:'Rooftop Café', activity:'Coffee & conversation', enter:'Enter Rooftop Café', back:'Return to Half Court',
  counter:'Coffee bar', serve:'Take a coffee', returnCup:'Return cup', tip:'Take a seat to sip your coffee.',
}
export const courtId = 1001
export const courtCopy = {
  name:'Half Court', activity:'Basketball', enter:'Enter Half Court', back:'Return to Party Room',
  spot:'Stand on a circle to shoot', timing:'Shoot in the green zone', made:'Basket!', early:'Too early', late:'Too late',
  streak:'Streak', best:'Best', release:'On its way…',
}
export const partyId = 1000
export const partyCopy = {name:'Party Room',activity:'Music & dancing',back:'Return to Studio 01',enter:'Enter Party Room'}
export const studioLabel = (number: number) => number===trophyId+1 ? galleryCopy.name : number===golfId+1 ? golfCopy.name : number===bowlingId+1 ? bowlingCopy.name : number===cinemaId+1 ? cinemaCopy.name : number===arcadeId+1 ? arcadeCopy.name : number===workshopId+1 ? workshopCopy.name : number===cafeId+1 ? cafeCopy.name : number===courtId+1 ? courtCopy.name : number===partyId+1 ? partyCopy.name : 'Studio ' + String(number).padStart(2, '0')

export const landscapes={hills:'Sage Hills',coast:'Island Coast',city:'City Lights'} as const
export type Landscape=keyof typeof landscapes
export function landscapeChoice(value:unknown):Landscape {
  return value==='coast' || value==='city' ? value : 'hills'
}

export const displayCopy = {
  scenery:'Window view',
  reader:'Opening the portfolio…', day:'Day lighting', night:'Night lighting',
  controls:'Controls and graphics', quality:'Graphics quality',
  auto:'Auto', low:'Low', medium:'Medium', high:'High',
}

export type Records = {
  projects:Project[]
  profile:Profile
  incomplete:boolean
  failed?:boolean
  profileIncomplete?:boolean
}

export const travelCopy = {
  work:'Projects', entry:'Entrance', lounge:'Visits & hearts', title:'Stations', subtitle:'Fast travel',
  home:'Return to entrance', map:'Open Stations', north:'N', current:'You are here',
  buyAssets:'Buy Blender assets', newTab:'Opens in a new tab',
  read:'Read on this page', guide:'Press M for Stations, then choose a destination. Select James Tercenio to return to the entrance.',
}

export const liveCopy = {
  greet:(name:string)=>`Say hi to ${name}`,
  owner:'Live • James', you:'You', arrived:(name:string,room:number)=>`${name} joined ${studioLabel(room+1)}`,
  expired:'Owner link expired. Join again from Site content.',
  offline:'Playing solo. Reconnecting…', full:'Studio full. Playing solo for now.',
}
export const heartCopy = {
  portfolio:'the portfolio', give:'Leave a heart for ', more:'Give another heart to ', loading:'Loading hearts…',
  unavailable:'Hearts unavailable · Retry', retry:'Couldn’t save · Retry',
  preview:'Local preview', count:'Hearts', title:'Appreciation',
}

export const visitCopy = {
  label:'Total visits', unavailable:'Unavailable', loading:'Loading…',
}
export const guideCopy = {
  sender:'00000000-0000-4000-8000-000000000001',
  pause:'Stop following me',
  paused:'I’ll give you some space!',
  resume:'Follow me again',resumed:'I’ll follow you again!',waiting:'You’re back in the rotation!',
  retry:'Couldn’t change following. Try again.',
  name:"Jam's Guide",greeting:'Welcome to the studio!',automatic:'Automatic greeting',
}
export const chatCopy = {
  latest:'Back to latest',
  automatic:'Automated',
  title:'Studio chat', open:'Chat', close:'Close chat',
  unread:(n:number)=>`Chat, ${n} unread message${n===1?'':'s'}`,
  notice:'Public across all rooms for 24 hours.', empty:'No messages yet. Say hello!',
  offline:'Chat is reconnecting…', older:'Load earlier messages', loading:'Loading…',
  failed:'Unable to load messages. Try again.', placeholder:'Write a message…', send:'Send message',
  mute:'Mute', unmute:'Unmute', muted:'Messages muted', you:'You', owner:'Owner',
  hi:'Say hi', back:'Say hi back', cancel:'Cancel greeting', tooLong:'Keep messages to 200 characters.',
  rate:'Wait two seconds between messages.', retry:'Couldn’t confirm delivery. Try sending again.',
  greeting:(name:string,back:boolean)=>back ? `Hi back, ${name}!` : `Hi, ${name}!`,
}

export const seatCopy = {
  watch:cinemaCopy.watch,bowl:bowlingCopy.action,golf:golfCopy.action,
  records:galleryCopy.records,personal:galleryCopy.personal,milestones:galleryCopy.milestones,
  rush:'Play Pixel Rush',stack:'Play Stack Attack',memory:'Play Memory Match',
  board:workshopCopy.action,coffee:cafeCopy.serve,returnCup:cafeCopy.returnCup,
  aim:'Aim',shoot:'Shoot',
  openDoors:'Open terrace doors',closeDoors:'Close terrace doors',clearDoors:'Move clear to close',stepBack:'Step back to open',
  sit:'Sit',stand:'Stand',pending:'Reserving…',occupied:'Occupied'}

export const roomCopy = {
  section: 'Studio navigation', lounge:'Studio lounge', welcome:'Welcome',
  previous: 'Previous studio',
  next: 'Next studio',
  guide: 'The terrace is behind you in Studio 01. Walk up to the double doors and press E or tap the prompt. Walk into a numbered green door to change studios, or use the arrows at the top. At a bench, press E or tap Sit. Move or choose Stand to get up. Use the left door in Studio 01 or Stations to visit the Party Room. Press Q or tap Dance to pick a move. Walk or choose Stop to end it. Go left from the Party Room for Half Court. On a circle, press E or tap Aim, then Shoot in the green zone. Walking cancels aiming. Your best streak stays on this device. Go left from Half Court for Rooftop Café. Press E or tap at the coffee bar to take a cup, then sit in a chair to sip it. Go left again for Creative Workshop. At the board, press E or tap to pin a note or sketch. Go left to reach the Arcade Room. Walk up to a cabinet and press E or tap Play. Continue left to Cinema Room. Take a seat or use Watch film for a clear view. Walk left once more to the Bowling Alley. Press E or tap Bowl at the lane. Continue left to Mini Golf Garden and press E or tap Play golf at any tee. Continue west to the Trophy Room. Press E or tap by a display to view records, personal bests or studio milestones.',
  range: (first: number, last: number) => first===last
    ? 'Project ' + String(first).padStart(2,'0')
    : 'Projects ' + String(first).padStart(2,'0') + '–' + String(last).padStart(2,'0'),
}

export const welcome = {
  name: 'James Tercenio',
  role: 'Product builder',
  headline: 'I turn rough, messy ideas into software.',
  initials: 'JT',
  periods: ['2020–2024', '2024–2026'],
  tray: 'MAIL',
}

export const siteMeta = {
  title: welcome.name+' — Portfolio Studio',
  description: welcome.headline+' Walk through my 3D studio to explore my mobile and web apps, experience and skills.',
  imageAlt:'James Tercenio’s 3D studio with five project desks, a visitor and a view of the hills.',
}

export type Profile = {
  avatar?:import('../player/look.ts').Look
  headline:string
  intro:string
  aboutHeading:string
  aboutLead:string
  background:string
  portrait?:string
  portraitAlt:string
  location:string
  contactCta:string
  email?:string
  github?:string
  experienceHeading:string
  experience:{period:string,title:string,description:string}[]
  groups:{title:string,skills:{name:string,tag?:string}[]}[]
}

export const profileCopy = {
  about:'About', experience:'Experience', contact:'Contact', send:'Send an email',
  github:'GitHub', empty:'No entries available.', partial:'Some studio details are unavailable.',
  guide:'Choose About, a date or Contact, or approach the side tables and press E.',
}

export const fallbackProfile: Profile = {
  headline:welcome.headline,
  intro:'James Tercenio designs and builds mobile and web apps from first sketch to working product.',
  aboutHeading:welcome.name, aboutLead:'', background:'', portraitAlt:'Portrait of James Tercenio',
  location:'Philippines', contactCta:"Let's make something.", email:projectCopy.email,
  github:'https://github.com/jamUpstream', experienceHeading:profileCopy.experience,
  experience:[], groups:[],
}

export const previewProfile: Profile = {
  ...fallbackProfile,
  groups: [
    {title:'Build',skills:['React/Next.js','React Native/Expo','TypeScript','mockups-first design']},
    {title:'Backend & data',skills:['Supabase','PostgreSQL','Google Apps Script','APIs and webhooks','Airtable']},
    {title:'Automation',skills:['Zapier/Make.com','n8n','GoHighLevel','SOP documentation']},
  ].map(({title,skills})=>({title,skills:skills.map(name=>({name}))})),
  experience: [
    {period:'2024–2026',title:'Virtual Assistant (Assistant to Lead VA)',description:'Business operations, admin support, automated workflows with Zapier, GoHighLevel, Google Apps Script.'},
    {period:'2020–2024',title:'BS Information Technology',description:'Pangasinan State University.'},
  ],
}

// Ordered preview fixtures for the furnished room. They are never a CMS error fallback.
const sample = { year:'2026', tag:'Mobile app', pitch:placeholderPitch, overview:[], screens:[] }
export const projects: Project[] = [
  { ...sample, id:'blip', name:'Blip', device:'phone' },
  { ...sample, id:'coinfess', name:'Coinfess', device:'phone' },
  { ...sample, id:'keysmash', name:'KEYSMASH', device:'browser', tag:'Web app' },
  { ...sample, id:'yapper', name:'Yapper', device:'phone' },
  { ...sample, id:'zest', name:'Zest', device:'phone' },
]

export const danceCopy = {
  title:'Dance', stop:'Stop', close:'Close',
  moves:['Groove','Disco','Shuffle','Wave','Twist','Bounce','Robot','Spin'],
} as const

export const soundCopy = {on:'Turn sound on',off:'Mute sound',music:'Music',effects:'Sound effects',title:'Sound',unavailable:'Sound unavailable'}

export const djCopy = {
  open:'DJ booth', close:'Close DJ booth', playing:'Playing', upload:'Upload MP3', remove:'Remove song',
  studio:'Studio hours', party:'After hours', guest:'Guest track', intro:'Pick a song for everyone in this room.',
  house:'Neon tide', island:'Mango sunset', arcade:'Pixel rush',
  tempo:{studio:'Laid-back keys · 80 BPM',party:'Funk · 112 BPM',house:'House · 124 BPM',
    island:'Tropical · 100 BPM',arcade:'Chiptune · 136 BPM'},
  rights:'Only share music you have permission to play.',
  limits:'MP3 · up to 5 MiB and 6 minutes',
  help:'Use the speaker to hear music on this device.',
  preview:'Local preview. Only you will hear changes.',
  pending:'Connecting to the booth…', sending:'Changing the music…', expired:'The song has finished.',
  invalid:'Choose a playable MP3 up to 5 MiB and 6 minutes.',
  failed:'Couldn’t change the music. Stay near the decks and try again.',
  stale:'Someone changed the song. Check what’s playing and try again.',
  wait:'Please wait 15 seconds between uploads.',
  replace:'Uploads are deleted when replaced, removed or finished.',
  guide:'At the Party Room turntables, press E or tap DJ booth to change the music.',
}
