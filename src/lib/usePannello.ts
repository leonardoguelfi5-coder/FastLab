import { useEffect, useRef } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'

/**
 * Quale pannello è aperto, ricordato nella cronologia (`location.state.pannello`): il gesto indietro del telefono
 * chiude il pannello invece di lasciare la pagina. Aprire aggiunge una voce; passare da un pannello a un altro la
 * sostituisce, così un solo "indietro" torna sempre alla pagina. I link dentro un pannello usano `replace`: tornando
 * dalla pagina aperta si trova la pagina senza pannello.
 */
export function usePannello<N extends string>(): { aperto: N | null; apri: (nome: N) => void; chiudi: () => void } {
  const navigate = useNavigate()
  const { pathname, search, state, key } = useLocation()
  const aperto = (state as { pannello?: N } | null)?.pannello ?? null
  // Il ritorno indietro non è immediato: un secondo "Chiudi" nel frattempo uscirebbe dalla pagina.
  const inChiusura = useRef(false)
  useEffect(() => { inChiusura.current = false }, [key])

  return {
    aperto,
    apri: nome => navigate(pathname + search, { replace: aperto !== null, state: { pannello: nome } }),
    chiudi: () => {
      if (aperto === null || inChiusura.current) return
      inChiusura.current = true
      void navigate(-1)
    },
  }
}
