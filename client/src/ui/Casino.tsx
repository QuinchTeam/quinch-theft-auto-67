import { useEffect, useState, type ReactNode } from "react"
import {
  baccaratTotal, betCooldownMs, slotPayout, stakes, type CasinoResult, type EconomyAction, type Side,
} from "../../../shared/economy.js"
import { PlayingCard, ReelIcon, SlotMachine } from "./ArcadeArt.js"
import { Coin } from "./ItemIcon.js"
import "./casino.css"

type Props = {
  coins: number
  heading: (coins: number) => ReactNode
  onAction: (action: EconomyAction) => void
  result?: CasinoResult
  notice: string
}

const payLines = [
  ["7", 3, "Triple seven"],
  ["bell", 3, "Three bells"],
  ["melon", 3, "Same fruit"],
  ["7", 2, "Two sevens"],
  ["cherry", 2, "Two cherries"],
  ["plum", 2, "Other pair"],
] as const

function PayTable() {
  return (
    <div className="pay-table">
      <h3>Returns <small>Stake included</small></h3>
      {payLines.map(([symbol, count, label]) => {
        const multiplier = slotPayout([symbol, symbol, count === 3 ? symbol : "lemon"])
        return (
          <div key={label}>
            <span>{Array.from({ length: count }, (_, i) => <ReelIcon symbol={symbol} key={i} />)}</span>
            {label}
            <b>×{multiplier}</b>
          </div>
        )
      })}
    </div>
  )
}

const sideNames = { player: "Player", banker: "Banker" }
const sides = ["player", "banker"] as const

function Baccarat({ result, dealing }: { result?: CasinoResult; dealing: boolean }) {
  return (
    <div className="baccarat-table" data-dealing={dealing || undefined}>
      {sides.map((side) => {
        const hand = result?.[side]
        const score = hand && !dealing ? baccaratTotal(hand) : undefined
        return (
          <div key={side} className="baccarat-hand" data-winner={!dealing && result?.winner === side || undefined}>
            <div>
              <strong>{sideNames[side]}</strong>
              <span aria-label={side + " total"}>{score ?? "?"}</span>
            </div>
            <div role="img" aria-label={score === undefined ? "Face down" : hand?.join(", ")}>
              {(hand ?? ["", ""]).map((card, index) => <PlayingCard card={card} key={index} />)}
            </div>
          </div>
        )
      })}
    </div>
  )
}

function outcome(result: CasinoResult) {
  const { game, winner, stake, payout } = result
  const net = payout - stake
  const title = game === "baccarat"
    ? winner && winner !== "tie" ? sideNames[winner] + " wins" : "Tie"
    : payout === 0 ? "No match" : payout === stake ? "Pair" : payout === 30 * stake ? "Jackpot!" : "Win ×" + payout / stake
  return title + " · " + (net === 0 ? "Stake returned" : (net > 0 ? "+" : "−") + Math.abs(net) + " Quinch Coins")
}

// The room settles the bet. Keep the old balance on display until the last
// reel stops or the last card lands, even when two results are identical.
export function Casino({ coins, heading, onAction, result, notice }: Props) {
  const [game, setGame] = useState<CasinoResult["game"]>("slots")
  const [stake, setStake] = useState<number>(stakes[0])
  const [side, setSide] = useState<Side>("player")
  const [round, setRound] = useState<{ balance: number; previous?: CasinoResult }>()
  const waiting = !!round && result === round.previous
  const playing = !!round && !waiting
  const error = waiting && !!notice
  const shown = !waiting && result?.game === game ? result : undefined
  const balance = round?.balance ?? coins
  const slots = game === "slots"
  const affordable = balance >= stake

  useEffect(() => {
    if (!round) return
    const delay = error ? 0 : waiting ? 8000 : betCooldownMs
    const timer = window.setTimeout(() => setRound(undefined), delay)
    return () => window.clearTimeout(timer)
  }, [round, waiting, error])

  function play() {
    if (round || !affordable) return
    setRound({ balance: coins, previous: result })
    onAction(slots ? { action: "bet", game, stake } : { action: "bet", game, stake, side })
  }

  return (
    <>
      {heading(balance)}
      <div className="arcade-tabs" role="group" aria-label="Casino games">
        <button disabled={!!round} aria-pressed={slots} onClick={() => setGame("slots")}>Lucky 777</button>
        <button disabled={!!round} aria-pressed={!slots} onClick={() => setGame("baccarat")}>Baccarat</button>
      </div>
      <div className="arcade-board" aria-busy={!!round}>
        {slots ? (
          <>
            <SlotMachine reels={shown?.reels} rolling={playing} />
            <PayTable />
          </>
        ) : (
          <>
            <Baccarat result={shown} dealing={playing} />
            <div className="baccarat-rules">
              <h3>Bet on a side</h3>
              <div className="bet-sides" role="group" aria-label="Bet on">
                {sides.map((choice) => (
                  <button
                    key={choice} disabled={!!round} aria-pressed={side === choice}
                    onClick={() => setSide(choice)}
                  >
                    {sideNames[choice]}
                  </button>
                ))}
              </div>
              <p>Closest to 9 wins. Aces count as 1. Tens and face cards count as 0. Keep only the last digit.</p>
              <p>Win <b>×2</b> · Ties return your stake.</p>
            </div>
          </>
        )}
      </div>
      <div
        className="round-result" role="status"
        data-win={!round && shown && shown.payout > shown.stake || undefined}
        data-loss={!round && shown?.payout === 0 || undefined}
      >
        {notice || (waiting ? "Placing bet…" : playing ? (slots ? "Spinning…" : "Dealing…")
          : shown ? outcome(shown) : balance < stakes[0] ? "Earn Quinch Coins by selling fish or defeating bosses."
          : slots ? "Match the reels to win." : "Choose Player or Banker before the deal.")}
      </div>
      <div className="arcade-controls">
        <div className="stake-picker" role="group" aria-label="Stake in Quinch Coins">
          <span>Stake</span>
          {stakes.map((amount) => (
            <button
              key={amount} disabled={!!round || amount > balance}
              aria-pressed={stake === amount} onClick={() => setStake(amount)}
            >
              {amount}
            </button>
          ))}
        </div>
        <button className="station-primary" onClick={play} disabled={!!round || !affordable}>
          {slots ? "Spin" : "Deal"} <Coin />{stake}
        </button>
      </div>
    </>
  )
}
