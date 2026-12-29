import { useContext } from "react"
import { ThemeContext } from "../context/theme.context"
import { MoonIcon, SunIcon } from "./Icons"

export const ThemeToggle = () => {
  const { darkmode, toggleDarkmodeHandler } = useContext(ThemeContext)
  return (
    <button
      type="button"
      className="theme-toggle"
      aria-pressed={darkmode}
      onClick={toggleDarkmodeHandler}
      title={darkmode ? "Switch to light theme" : "Switch to dark theme"}
    >
      {darkmode ? <MoonIcon /> : <SunIcon />}
      <span className="theme-toggle-text">Dark mode</span>
    </button>
  )
}
