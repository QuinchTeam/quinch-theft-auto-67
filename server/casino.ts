import { baccaratTotal, reelSymbols, slotPayout, type CasinoResult, type Side } from "../shared/economy.js"

export function spin(stake: number, random = Math.random): CasinoResult {
  const reels = Array.from({ length: 3 }, () => reelSymbols[Math.floor(random() * reelSymbols.length)])
  return { game: "slots", stake, reels, payout: stake * slotPayout(reels) }
}

const deck = ["S", "H", "D", "C"].flatMap((suit) =>
  ["A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"].map((rank) => rank + suit),
)

function bankerDraws(total: number, third?: number) {
  if (third === undefined) return total <= 5
  if (total < 3) return true
  if (total === 3) return third !== 8
  if (total === 4) return third >= 2 && third <= 7
  if (total === 5) return third >= 4 && third <= 7
  return total === 6 && (third === 6 || third === 7)
}

// Each round starts with a fresh deck. Both sides pay even money and ties push.
export function deal(stake: number, side: Side, random = Math.random): CasinoResult {
  const cards = deck.slice()
  const draw = () => cards.splice(Math.floor(random() * cards.length), 1)[0]
  const player = [draw()]
  const banker = [draw()]
  player.push(draw())
  banker.push(draw())
  const p = baccaratTotal(player), b = baccaratTotal(banker)
  if (p < 8 && b < 8) {
    if (p <= 5) player.push(draw())
    if (bankerDraws(b, player.length === 3 ? baccaratTotal([player[2]]) : undefined)) banker.push(draw())
  }
  const difference = baccaratTotal(player) - baccaratTotal(banker)
  const winner = difference === 0 ? "tie" : difference > 0 ? "player" : "banker"
  const payout = winner === "tie" ? stake : winner === side ? 2 * stake : 0
  return { game: "baccarat", side, player, banker, winner, stake, payout }
}
