import type { Play } from './audio.ts'

export const partyTempo={house:124,island:100,arcade:136} as const
type Track=keyof typeof partyTempo

// MIDI bass note, then the upper chord in playing order.
const Fsm=[42,57,61,64,68], Dmaj=[38,57,61,64,66], A=[33,52,59,61,64]
const E=[40,56,59,61,64], Bm=[35,54,57,62,66], Cs7=[37,56,59,61,65]
const Csm=[37,56,59,61,64], G=[31,55,59,62,64], Dfs=[42,57,62,64,66]
const Em=[40,55,59,62,64], C=[36,55,59,60,64], D=[38,54,57,62,64]
const Am=[33,52,57,60,64], Dm=[38,53,57,62,65], F=[41,53,57,60,65]
const E7=[40,52,56,59,62]
const harmony={
  house: [Fsm,Dmaj,A,E,  Fsm,Dmaj,Bm,Cs7, Dmaj,E,Csm,Fsm, Bm,Dmaj,E,Cs7],
  island:[G,Dfs,Em,C,    G,Dfs,C,D,       Bm,Em,Am,D,     G,Em,Am,D],
  arcade:[Am,Em,F,Dm,    G,C,Dm,E7,       F,G,Am,E7,      F,Dm,E7,E7],
}

// Each pair is a sixteenth-note offset and a MIDI pitch. Rests leave room
// for the chord changes, percussion fills and the pickup into bar one.
const tune={
  house:[
    [0,73,3,76,6,80,10,78], [1,73,6,69,13,73], [0,76,3,73,6,71,10,69], [6,68,11,71,14,73],
    [0,73,3,76,6,80,10,81], [1,78,6,76,13,73], [0,74,6,71,11,69], [2,68,6,65,14,68],
    [0,69,8,73], [0,71,10,68], [0,68,4,71,8,73,12,76], [0,78,6,76,10,73],
    [0,74,3,78,6,81,10,78], [1,76,6,73,13,69], [0,71,3,73,6,76,10,80], [1,77,6,73,12,68,14,71],
  ],
  island:[
    [0,71,3,74,5,76,8,74,14,71], [1,69,6,66,11,69], [0,67,3,71,5,74,8,76,11,79], [3,76,6,72,12,71],
    [0,71,3,74,5,76,8,74,14,79], [1,78,6,76,11,74], [0,72,3,76,8,79,11,76], [3,74,6,69,12,66],
    [2,66,5,69,10,71], [0,74,6,71,11,67], [2,64,5,67,10,69], [3,69,6,74,12,78],
    [0,79,3,74,5,76,8,74,14,71], [1,67,6,64,11,67], [0,69,3,72,5,76,8,79,11,76], [0,74,6,69,10,66,14,69],
  ],
  arcade:[
    [0,76,2,72,4,69,7,72,10,76,12,81], [0,79,4,76,8,71,10,74,12,76],
    [0,77,2,72,4,69,7,72,10,77,12,81], [0,81,3,77,6,74,10,69],
    [0,79,2,74,4,71,7,74,10,79,12,83], [0,84,4,79,8,76,10,72,12,67],
    [0,69,2,74,4,77,7,81,10,77,12,74], [0,76,4,71,8,68,12,71,14,76],
    [0,69,6,72,12,77], [0,79,6,74,12,71], [0,72,6,76,12,81], [0,80,4,76,8,71,12,68],
    [0,69,2,72,4,77,7,81,10,84,12,81], [0,77,3,74,6,69,10,72,12,74],
    [0,71,2,68,4,64,7,68,10,71,12,76], [0,80,4,76,8,71,10,74,12,76,14,80],
  ],
}

export function partyScore(id:Track,step:number,play:Play) {
  const bar=Math.floor(step/16)%16, i=step%16
  const chord=harmony[id][bar]!, root=chord[0]!, keys=chord.slice(1)
  const fill=bar%4===3
  if (id==='house') {
    // Pull the drums out for two bars before the beat returns.
    const drop=bar===8 || bar===9
    if (drop) {
      if (!i) {
        play('bass',root,2.9,.115)
        for (const key of keys) play('keys',key,3.25,.045)
      }
      if (bar===9 && i>=10) play('brush',0,.18,(i-9)*.014)
    } else {
      if (i%4===0) play('kick',36,.52,.21)
      if (i%4===2) {
        play('bass',root+(i===14 && fill?12:0),.46,.15)
        play('hat',0,i===14?.38:.22,.063)
      }
      if (i===4 || i===12) play('brush',0,.34,.108)
      if (i===3 || i===10 || (bar%2 && i===14)) {
        for (const key of keys) play('keys',key,i===10?.74:.39,.044)
      }
    }
  } else if (id==='island') {
    if (i===0 || i===6 || i===11) play('kick',36,.38,.165)
    if (i===4 || i===12 || (fill && i===15)) play('brush',0,.16,i===15?.047:.105)
    if (i%2===0 || i===7) play('hat',0,.13,i%4?.042:.018)
    if (!i || i===6 || i===11) play('bass',root+(i===6?12:0),i===11?.97:.82,.13)
    if (i===2 || i===5 || i===10 || i===14) {
      for (const key of keys) play('keys',key,.27,.036)
    }
    if (bar>=8 && i===8) play('lead',keys[2]!+12,1.22,.04)
  } else {
    if (i===0 || i===8 || i===(bar%2?11:6)) play('kick',36,.32,.17)
    if (i===4 || i===12 || (fill && i===14)) play('brush',0,.23,.097)
    if (i%4===2) play('hat',0,.16,.04)
    if (i%2===0) play('bass',root+(i%4?12:0),.36,.11)
    // Alternate the pulse lead with a quiet, running chord arpeggio.
    if (i%2 || (bar>=8 && bar<12)) play('square',keys[i%2?(i>>1)%4:0]!,.19,.033)
  }
  const phrase=tune[id][bar]!
  for (let j=0;j<phrase.length;j+=2) {
    if (phrase[j]!==i) continue
    const gap=(phrase[j+2]??16)-i
    const key=phrase[j+1]!
    if (id==='house') play('lead',key,Math.min(gap*.24,1.6),.073)
    else if (id==='island') play('pluck',key,Math.min(gap*.24,.78),.09)
    else play('square',key,Math.min(gap*.21,.95),.062)
  }
}
