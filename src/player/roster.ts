import { readPlayer, type Player } from './presence.ts'

export function createRoster() {
  const players = new Map<string,Player>()
  let duringRead:Set<string>|undefined
  function merge(player:Player) {
    const prior = players.get(player.id)
    // Cabinet updates do not advance the movement heartbeat.
    if (!prior || Date.parse(player.updated_at)>Date.parse(prior.updated_at) ||
        (prior.updated_at===player.updated_at && prior.arcade!==player.arcade)) players.set(player.id,player)
  }
  return {
    receive(value:unknown) {
      const player = readPlayer(value)
      if (!player) return
      duringRead?.add(player.id)
      merge(player)
    },
    remove(id:string) {
      duringRead?.add(id)
      players.delete(id)
    },
    // Only protect the visitors whose live events raced this HTTP read.
    // In a busy room an unrelated update must not prevent repairing missed leaves.
    async refresh(load:()=>Promise<unknown[]|undefined>) {
      const changed = duringRead = new Set<string>()
      try {
        const rows=await load()
        if (!rows || duringRead!==changed) return false
        const missing=new Set(players.keys())
        for (const row of rows) {
          const player=readPlayer(row)
          if (!player || changed.has(player.id)) continue
          missing.delete(player.id)
          merge(player)
        }
        for (const id of missing) if (!changed.has(id)) players.delete(id)
        return true
      } finally {
        if (duringRead===changed) duringRead=undefined
      }
    },
    expire(serverTime:number) {
      for(const [id,player] of players) {
        if (serverTime-Date.parse(player.updated_at)>=30000) players.delete(id)
      }
    },
    list(self:string) { return Array.from(players.values()).filter(p=>p.id!==self) },
  }
}
