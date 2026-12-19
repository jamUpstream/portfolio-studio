import { readScores } from '../player/arcade.ts'

type Game = number | 'basketball'
const session = new Map<Game, number>()
const key = (game:Game) => game==='basketball' ? 'studio.basketball.best' : 'studio.arcade.best.'+game

function valid(game:Game,score:number) {
  return Number.isSafeInteger(score) && score>0 && (game!==5 || score<=55) && (game!==4 || score<=300)
}

export function best(game:Game) {
  const current=session.get(game)??0
  try {
    const score=Number(localStorage.getItem(key(game)))
    if(valid(game,score) && score>current)return score
  } catch { /* Private browsing can block storage. */ }
  return current
}

export function saveBest(game:Game,score:number) {
  if(!valid(game,score) || score<=best(game))return
  session.set(game,score)
  try { localStorage.setItem(key(game),String(score)) } catch { /* Session only. */ }
}

// Golf stores descending scores so a shorter round ranks higher.
export function resultText(game:Game,score:number) {
  return game===5 ? valid(game,score) ? String(61-score) : '—' : String(score)
}

export function trophyRanks(game:number,rows:unknown) {
  if(!Array.isArray(rows))return
  // Keep the server's tie order. Separate sessions may share a display name.
  const ranks=readScores(rows).filter(row=>valid(game,row.score))
  return ranks.length || !rows.length ? ranks : undefined
}
