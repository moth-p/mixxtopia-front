import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import { install as installCrashTell } from './diagnostics/crashTell'
import './index.css'

// TEMPORARY — see src/diagnostics/crashTell.ts. Called before render so the
// previous view's verdict is settled by the time anything asks for it, and so
// the beat is running from the earliest moment the tab could be killed.
installCrashTell()

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)
