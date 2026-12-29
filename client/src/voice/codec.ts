// µ-law keeps quiet consonants audible with one byte per sample.
const scale = 127 / Math.log(256)

export function encodeSample(value: number) {
  const magnitude = Math.round(scale * Math.log1p(255 * Math.min(1, Math.abs(value))))
  return value < 0 ? 128 + magnitude : magnitude
}

export function decodeSample(code: number) {
  return (code < 128 ? 1 : -1) * Math.expm1((code & 127) / scale) / 255
}
