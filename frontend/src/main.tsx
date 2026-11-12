import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import { SessaoNavegacao } from './hooks/SessaoNavegacao'
import './styles.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode><SessaoNavegacao><App /></SessaoNavegacao></StrictMode>,
)
