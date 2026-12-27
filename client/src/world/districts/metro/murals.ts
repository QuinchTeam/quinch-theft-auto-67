// Three neighbourhood paintings share the commercial sign atlas. They
// are lit like painted masonry, with chips revealing the wall underneath.
export const pictures = ["Tabing-dagat", "Dapithapon", "Gumamela"]

export function mural(c: CanvasRenderingContext2D, style: number) {
  function rect(colour: string, x: number, y: number, w: number, h: number) {
    c.fillStyle = colour
    c.fillRect(x, y, w, h)
  }
  function disc(colour: string, x: number, y: number, r: number) {
    c.fillStyle = colour
    c.beginPath()
    c.arc(x, y, r, 0, Math.PI * 2)
    c.fill()
  }
  function shape(colour: string, ...points: number[]) {
    c.fillStyle = colour
    c.beginPath()
    c.moveTo(points[0], points[1])
    for (let i = 2; i < points.length; i += 2) c.lineTo(points[i], points[i + 1])
    c.closePath()
    c.fill()
  }
  if (style === 2) {
    rect("#15504d", 0, 0, 256, 96)
    for (let i = 0; i < 15; i++) {
      c.save()
      c.translate(12 + i * 17, i % 2 ? 96 : 0)
      c.rotate((i % 2 ? 0.21 : 2.71) + Math.sin(i) * 0.57)
      const long = 37 + ((i * 13) % 42)
      shape(i % 3 ? "#38865b" : "#90af48", -9, 0, -12, -0.65 * long, 0, -long, 13, -0.45 * long, 5, 0)
      rect("#d8d36f", 0, -long * 0.86, 1, long * 0.86)
      c.restore()
    }
    for (const [x, y, r] of [
      [57, 33, 13],
      [201, 47, 17],
      [119, 74, 19],
      [137, 18, 9],
    ]) {
      c.save()
      c.translate(x, y)
      for (let i = 0; i < 5; i++) {
        c.rotate(Math.PI * 0.4)
        disc(i % 2 ? "#ee6239" : "#d73732", 0, r * 1.06, r)
        rect("#ff973a", -0.7, 0, 1.4, r * 1.65)
      }
      disc("#8c262d", 0, 0, r * 0.64)
      disc("#f4c34a", 6, -4, r * 0.42)
      c.restore()
    }
    return
  }
  const dusk = style === 1
  const ink = dusk ? "#422f4b" : "#135067"
  rect(dusk ? "#bd5166" : "#f3c97e", 0, 0, 256, 96)
  disc(dusk ? "#ffb068" : "#da4a37", dusk ? 162 : 63, 46, 36)
  for (let i = 0; i < 7; i++) rect(dusk ? "#bd5166" : "#f3c97e", 0, 30 + 6 * i, 256, 1 + Math.floor(i * 0.56))
  for (let i = 0; i < 23; i++) {
    const y = ((i * 17) % 26) + 36
    rect(dusk ? "#7f4164" : "#cc7646", i * 12, y, 13, 70 - y)
    rect(dusk ? "#7f4164" : "#cc7646", i * 12 + 3, y - 5, 7, 7)
  }
  if (dusk) {
    for (const [x, y] of [
      [7, 13],
      [54, 36],
      [119, 47],
      [237, 9],
      [215, 29],
    ]) {
      rect(ink, x, y, 18, 70 - y)
      rect(ink, x + 5, y - 4, 10, 8)
      for (let i = y + 4; i < 62; i += 5) rect("#eea15b", x + 3, i, 11, 1)
    }
    rect(ink, 0, 54, 256, 5)
    for (let x = 15; x < 256; x += 45) rect(ink, x, 54, 5, 16)
    rect("#f7e9bd", 87, 42, 111, 12)
    for (let x = 89; x < 193; x += 9) rect(ink, x, 44, 7, 6)
    rect("#eb542e", 87, 51, 111, 2)
  } else {
    rect(ink, 157, 11, 3, 64)
    shape("#fcf0d2", 155, 13, 155, 67, 86, 60)
    shape("#e77629", 162, 21, 162, 67, 195, 61)
  }
  rect(ink, 0, 66, 256, 30)
  for (let i = 0; i < 47; i++) {
    rect(i % 4 ? "#379b9f" : "#ffad60", (i * 23) % 249, 69 + ((i * 7) % 26), ((i * 17) % 31) + 2, 2)
  }
  if (!dusk) shape("#0b2d45", 79, 64, 216, 64, 184, 76, 106, 76)
}
