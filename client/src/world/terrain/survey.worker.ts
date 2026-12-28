import { surveyTile, type SurveyRequest, type SurveyResult } from "./survey.js"

let pending: SurveyRequest | undefined

function sendBatch() {
  if (!pending) return
  const { tiles, resolution, streaming } = pending
  // A message per tile can leave completed work queued behind the first frame.
  if (tiles.length) {
    const batch: SurveyResult[] = tiles.splice(0, streaming ? 3 : 16).map((tile) => ({ tile, survey: surveyTile(tile, resolution) }))
    self.postMessage(batch, {
      transfer: batch.flatMap(({ survey }) => Object.values(survey).map((a) => a.buffer)),
    })
  }
  // Yield between batches. A turn, border crossing or respawn can replace
  // the remaining survey without queuing a second island behind the first.
  if (tiles.length) setTimeout(sendBatch, 0)
  else pending = undefined
}

self.onmessage = ({ data }: MessageEvent<SurveyRequest>) => {
  const idle = !pending
  pending = data
  if (idle) sendBatch()
}
