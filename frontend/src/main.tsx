import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import AcessoAplicacao from './components/acesso/AcessoAplicacao'
import { SessaoNavegacao } from './hooks/SessaoNavegacao'
import './styles.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode><SessaoNavegacao><AcessoAplicacao /></SessaoNavegacao></StrictMode>,
)

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    void navigator.serviceWorker.register('/sw.js')
  })
}
