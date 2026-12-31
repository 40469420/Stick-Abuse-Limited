import React from 'react'
import {createRoot} from 'react-dom/client'
import {installWebApi} from './api'
import App from '../renderer/App'
import '../renderer/styles.css'
import '../renderer/workspace.css'
import '../renderer/curve-editor.css'
import '../renderer/tuning.css'
import '../renderer/finish.css'
installWebApi()
createRoot(document.getElementById('root')!).render(<React.StrictMode><App/></React.StrictMode>)
