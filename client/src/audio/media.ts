// Vite fingerprints each recording. This table contains URLs only.
const urls = import.meta.glob<string>("./media/*.mp3", { query: "?url", import: "default", eager: true })
export const mediaURL = (id: string) => urls["./media/" + id + ".mp3"]
