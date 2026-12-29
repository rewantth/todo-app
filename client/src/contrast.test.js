import fs from "fs"
import path from "path"

const css = fs.readFileSync(path.join(__dirname, "styles/index.css"), "utf8")

const tokens = (selector) => {
  const block = css.split(`\n${selector}{`)[1].split("}")[0]
  return Object.fromEntries([...block.matchAll(/--([\w-]+):\s*(#[0-9a-f]{6})/gi)].map((m) => [m[1], m[2]]))
}

const luminance = (hex) => {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const channel = parseInt(hex.slice(i, i + 2), 16) / 255
    return channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

const ratio = (a, b) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (hi + 0.05) / (lo + 0.05)
}

// [foreground, background, minimum]: 4.5 for text, 3 for borders and focus rings
const PAIRS = [
  ["text", "surface", 4.5], ["text", "bg", 4.5], ["text", "field", 4.5],
  ["muted", "surface", 4.5], ["muted", "bg", 4.5], ["muted", "field", 4.5],
  ["link", "bg", 4.5], ["link", "surface", 4.5],
  ["danger", "surface", 4.5], ["danger", "bg", 4.5],
  ["on-accent", "accent", 4.5],
  ["gradient-from", "bg", 4.5], ["gradient-to", "bg", 4.5],
  ["border", "surface", 3], ["border", "bg", 3],
  ["focus", "surface", 3], ["focus", "bg", 3],
]

describe.each([":root", ".darkmode"])("%s colours", (selector) => {
  test.each(PAIRS)("%s on %s is at least %s:1", (fg, bg, minimum) => {
    const theme = tokens(selector)
    expect(ratio(theme[fg], theme[bg])).toBeGreaterThanOrEqual(minimum)
  })
})
