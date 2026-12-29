import { dayMs } from "./time.js"

export const chatHistory = 60
export const chatLength = 180
// Leave enough time to watch a full sunrise-to-sunrise cycle from one spot.
export const idleTimeoutMs = dayMs + 60_000
export const idleWarningMs = 30_000
export const idleCloseCode = 4101

export type ChatKind = "message" | "joined" | "left" | "kicked" | "kill" | "boss"
