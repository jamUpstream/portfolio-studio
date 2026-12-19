import { trophyId, galleryCopy, golfCopy, golfId, bowlingCopy, bowlingId, cinemaCopy, cinemaId, arcadeCopy, arcadeId, workshopCopy, workshopId, cafeCopy, cafeId, courtCopy, courtId, partyCopy, partyId, profileCopy, travelCopy } from '../data/content.ts'
import { golfTees } from './arcade.ts'
import type { Layout } from '../world/layout.ts'

export type Destination = {
  id:string
  label:string
  room:number
  kind:'entry'|'project'|'about'|'experience'|'contact'|'lounge'|'party'|'court'|'cafe'|'workshop'|'arcade'|'cinema'|'bowling'|'golf'|'trophy'
  x:number
  z:number
  yaw:number
  number?:number
}

export const entry = {x:0,z:2.58,yaw:0}

// Arrow travel and Stations must land on the same path outside the solid green.
export const golfEntry = {...golfTees[0]!,yaw:0}

export function destinations(rooms:readonly Layout[]): Destination[] {
  const main = rooms[0]
  if (!main) return []
  const stops: Destination[] = [
    {id:'entry',kind:'entry',label:travelCopy.entry,room:0,...entry},
  ]
  for (const room of rooms) {
    for (const {project,approach,number} of room.desks) {
      stops.push({id:project.id,kind:'project',label:project.name,room:room.index,number,...approach,yaw:0})
    }
  }
  const {about,timeline} = main
  stops.push(
    {id:'about',kind:'about',label:profileCopy.about,room:0,...about.approach,yaw:.94},
    // Approach the first frame from the aisle. The entrance side activates the letter tray.
    {id:'experience',kind:'experience',label:profileCopy.experience,room:0,
      x:timeline.x-.57,z:timeline.z-1.39,yaw:-Math.PI+.39},
    {id:'contact',kind:'contact',label:profileCopy.contact,room:0,...timeline.approach,yaw:-.94},
  )
  const stand=rooms[1]?.counter
  if(stand) stops.push({id:'lounge',kind:'lounge',label:travelCopy.lounge,room:1,
    x:0,z:stand.z>0?1.08:.36,yaw:stand.yaw})
  stops.push({id:'party',kind:'party',label:partyCopy.name,room:partyId,x:0,z:2.1,yaw:0})
  stops.push({id:'court',kind:'court',label:courtCopy.name,room:courtId,x:0,z:1.7,yaw:0})
  stops.push({id:'cafe',kind:'cafe',label:cafeCopy.name,room:cafeId,x:0,z:2.28,yaw:0})
  stops.push({id:'workshop',kind:'workshop',label:workshopCopy.name,room:workshopId,x:0,z:2.28,yaw:0})
  stops.push({id:'arcade',kind:'arcade',label:arcadeCopy.name,room:arcadeId,x:0,z:2.28,yaw:0})
  stops.push({id:'cinema',kind:'cinema',label:cinemaCopy.name,room:cinemaId,x:0,z:2.28,yaw:0})
  stops.push({id:'bowling',kind:'bowling',label:bowlingCopy.name,room:bowlingId,x:0,z:2.68,yaw:0})
  stops.push({id:'golf',kind:'golf',label:golfCopy.name,room:golfId,...golfEntry})
  stops.push({id:'trophy',kind:'trophy',label:galleryCopy.name,room:trophyId,...entry})
  return stops
}
