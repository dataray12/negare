import { createRoot } from 'react-dom/client'
import '@fontsource/aref-ruqaa/latin-400.css'
import '@fontsource/aref-ruqaa/latin-700.css'
import '@fontsource/el-messiri/latin-400.css'
import '@fontsource/el-messiri/latin-500.css'
import '@fontsource/el-messiri/latin-600.css'
import './style.css'
import App from './App'
import { hasWebGL } from './lib/quality'
import { startPlan } from './world/plan'

if (hasWebGL) startPlan() // beside everything else, from the first moment

createRoot(document.getElementById('root')).render(<App />)
