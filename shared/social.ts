export const chatHistory = 60
export const chatLength = 180
export const idleTimeoutMs = 5 * 60_000
export const idleWarningMs = 30_000
export const idleCloseCode = 4101

export type ChatKind = "message" | "joined" | "left" | "kicked" | "kill" | "boss"
