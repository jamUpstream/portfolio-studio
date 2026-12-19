import { readPlayer, type Player } from './presence.ts'

export function createRoster() {
  const players = new Map<string,Player>()
  return {
    receive(value:unknown) {
      const player = readPlayer(value)
      if (!player) return
      const prior = players.get(player.id)
      // Cabinet updates do not advance the movement heartbeat.
      if (!prior || Date.parse(player.updated_at)>Date.parse(prior.updated_at) ||
          (prior.updated_at===player.updated_at && prior.arcade!==player.arcade)) players.set(player.id,player)
    },
    remove(id:string) { players.delete(id) },
    expire(serverTime:number) {
      for(const [id,player] of players) {
        if (serverTime-Date.parse(player.updated_at)>=30000) players.delete(id)
      }
    },
    list(self:string) { return Array.from(players.values()).filter(p=>p.id!==self) },
  }
}
