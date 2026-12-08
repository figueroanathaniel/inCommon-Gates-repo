import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router'
import './index.css'
import { DataProvider } from "@/providers/data"
import App from './App.tsx'

// Preview only: ?look=lacquer|ivory|indigo picks one of the proposed looks for this visit.
{
  const asked = new URLSearchParams(location.search).get('look')
  if (asked !== null) sessionStorage.setItem('academy.look', asked)
  const look = sessionStorage.getItem('academy.look')
  if (look && ['lacquer', 'ivory', 'indigo'].includes(look)) document.documentElement.dataset.look = look
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter basename={import.meta.env.BASE_URL.replace(/\/$/, "")}>
      <DataProvider>
        <App />
      </DataProvider>
    </BrowserRouter>
  </StrictMode>,
)
