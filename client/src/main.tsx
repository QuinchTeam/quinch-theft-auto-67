import { createRoot } from "react-dom/client"
import "@fontsource/cinzel/latin-600.css"
import "@fontsource-variable/manrope"
import "./ui/style.css"
import { App } from "./App.js"

createRoot(document.getElementById("root")!).render(<App />)
