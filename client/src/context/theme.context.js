import React, { useEffect, useState } from "react"
import { readStorage, writeStorage } from "../utils/storage"

const ThemeContext = React.createContext()
const THEME_KEY = "darkmode"

// A saved choice wins; otherwise follow the operating system, defaulting to dark.
function initialDarkmode() {
  const stored = readStorage(THEME_KEY)
  if (stored === "true") return true
  if (stored === "false") return false
  return !window.matchMedia?.("(prefers-color-scheme: light)").matches
}

const ThemeProviderWrapper = (props) => {
  const [darkmode, setDarkmode] = useState(initialDarkmode)

  const toggleDarkmodeHandler = () => {
    writeStorage(THEME_KEY, String(!darkmode))
    setDarkmode(!darkmode)
  }

  useEffect(() => {
    document.body.classList.toggle("darkmode", darkmode)
  }, [darkmode])

  return (
    <ThemeContext.Provider value={{ darkmode, toggleDarkmodeHandler }}>
      {props.children}
    </ThemeContext.Provider>
  )
}

export { ThemeProviderWrapper, ThemeContext }
