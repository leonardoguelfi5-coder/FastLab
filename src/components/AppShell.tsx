import { useEffect, useRef, useState, type MouseEvent, type ReactNode } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import { ArrowLeft, BookOpen, CircleUser, House, LogOut, RefreshCw, UserPlus } from 'lucide-react'
import { toast } from 'sonner'
import { esci, useSessione } from '@/api/auth'
import { useSonoAdmin } from '@/api/query'
import { IndicatoreCoda } from '@/components/coda/IndicatoreCoda'

import { Conferma } from '@/components/Conferma'
import { RigaSenzaRete } from '@/components/RigaSenzaRete'
import { applicaAggiornamento, useAggiornamentoPronto } from '@/lib/aggiornamento'
import { useVociCoda } from '@/lib/coda/useCoda'
import { messaggioErrore } from '@/lib/errori'
import { percorsoCatalogo, percorsoHome } from '@/lib/percorsi'
import { buttonVariants } from '@/components/ui/button'
import { cn } from '@/lib/utils'

interface AppShellProps {
  titolo: string
  /** Percorso a cui porta la freccia indietro (es. `/` o `/esperimenti/ID`); senza, la freccia non c'è. */
  indietro?: string
  /**
   * Chiamato al tocco della freccia indietro e del tasto casa, con il percorso verso cui porterebbero: con
   * `evento.preventDefault()` la pagina resta (es. per chiedere conferma).
   */
  onUscita?: (evento: MouseEvent<HTMLAnchorElement>, destinazione: string) => void
  /** Pulsanti della pagina, a destra del titolo e prima del menu. */
  azioni?: ReactNode
  children: ReactNode
}

const VOCE_MENU = 'flex h-11 w-full items-center gap-2.5 rounded-sm px-3 text-left text-base text-grafite transition-colors hover:bg-carta-ombra active:bg-carta-ombra [&_svg]:size-5 [&_svg]:shrink-0 [&_svg]:text-grafite-tenue'

/**
 * La domanda prima di uscire con misure ancora sul telefono. Quelle da inviare partono da sole al prossimo accesso;
 * quelle rifiutate dal server no (vanno corrette o scartate): lo si dice a parte.
 */
function testoUscita(daInviare: number, rifiutate: number): string {
  const frasi: string[] = []
  if (daInviare === 1) frasi.push('C\'è 1 misura da inviare: partirà al tuo prossimo accesso su questo telefono.')
  else if (daInviare > 1) frasi.push(`Ci sono ${daInviare} misure da inviare: partiranno al tuo prossimo accesso su questo telefono.`)
  if (rifiutate === 1) {
    frasi.push('C\'è 1 misura non inviata: il server l\'ha rifiutata e non partirà da sola. Resta su questo telefono e la ritrovi al tuo prossimo accesso.')
  } else if (rifiutate > 1) {
    frasi.push(`Ci sono ${rifiutate} misure non inviate: il server le ha rifiutate e non partiranno da sole. Restano su questo telefono e le ritrovi al tuo prossimo accesso.`)
  }
  return frasi.join(' ')
}

/** Oltre questa lunghezza il titolo va su due righe: scritto più piccolo, le due righe stanno nei 56px della testata. */
const TITOLO_LUNGO = 16

/**
 * Intestazione e menu dell'utente comuni a tutte le pagine dopo l'accesso. La barra in alto è alta 56px
 * (fondo carta, linea riga sotto) e resta ferma mentre si scorre; il contenuto sta in una colonna centrale.
 * Se la pagina ha una BarraAzioni, sotto il contenuto resta lo spazio per non esserne coperto.
 */
export function AppShell({ titolo, indietro, onUscita, azioni, children }: AppShellProps) {
  const { sessione } = useSessione()
  // Dentro un esperimento (la rotta ha il suo id), e non già sulla sua home, c'è il tasto casa.
  const { espId } = useParams()
  const { pathname } = useLocation()
  const casa = espId && pathname !== percorsoHome(espId) ? percorsoHome(espId) : null
  const { data: amministratore } = useSonoAdmin()
  const voci = useVociCoda()
  const inCoda = voci.length
  const rifiutate = voci.filter(v => v.stato === 'rifiutata').length
  const [confermaUscita, setConfermaUscita] = useState(false)
  // Una versione nuova dell'app aspetta (Piano E, Task E7): si attiva solo da qui o alla prossima apertura.
  const aggiornamentoPronto = useAggiornamentoPronto()
  const [confermaAggiornamento, setConfermaAggiornamento] = useState(false)

  const [aperto, setAperto] = useState(false)
  const radiceMenu = useRef<HTMLDivElement>(null)
  const pulsanteMenu = useRef<HTMLButtonElement>(null)

  // Il menu si chiude con Escape (riportando il focus sul pulsante) o toccando fuori.
  useEffect(() => {
    if (!aperto) return

    const fuori = (evento: PointerEvent) => {
      if (!radiceMenu.current?.contains(evento.target as Node)) setAperto(false)
    }
    const tasto = (evento: KeyboardEvent) => {
      if (evento.key !== 'Escape') return
      setAperto(false)
      pulsanteMenu.current?.focus()
    }

    document.addEventListener('pointerdown', fuori)
    document.addEventListener('keydown', tasto)
    return () => {
      document.removeEventListener('pointerdown', fuori)
      document.removeEventListener('keydown', tasto)
    }
  }, [aperto])

  // Dopo l'uscita ci pensano gli altri pezzi, come per ogni altra fine di sessione:
  // RequireAuth rimanda a /accedi e svuotaCacheAlCambioUtente (main.tsx) svuota la cache.
  // Con misure ancora in coda si chiede prima: restano su questo telefono e partono al prossimo accesso dello stesso
  // utente (la coda è per utente: chi accede dopo non le vede e non le invia).
  function chiediUscita() {
    setAperto(false)
    if (inCoda > 0) setConfermaUscita(true)
    else void uscire()
  }

  // Con modifiche non salvate (un modulo aperto, una foto in viaggio, un'eliminazione con "Annulla") si chiede prima.
  function aggiorna() {
    setAperto(false)
    if (applicaAggiornamento() === 'modifiche') setConfermaAggiornamento(true)
  }

  async function uscire() {
    setAperto(false)
    setConfermaUscita(false)
    try {
      await esci()
    } catch (e) {
      toast.error(messaggioErrore(e))
    }
  }

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-20 border-b border-riga bg-carta pt-[env(safe-area-inset-top)]">
        <div className="mx-auto flex h-14 max-w-lg items-center gap-1 px-2">
          {indietro && (
            <Link
              to={indietro}
              onClick={onUscita && (evento => onUscita(evento, indietro))}
              aria-label="Indietro"
              className={buttonVariants({ variant: 'quiet', size: 'icon' })}
            >
              <ArrowLeft className="size-6" />
            </Link>
          )}
          {/* Due righe al massimo: con la casa e la coda in testata un nome lungo si legge ancora. */}
          <h1 className={cn('line-clamp-2 min-w-0 flex-1 break-words text-grafite', titolo.length > TITOLO_LUNGO ? 'text-title leading-tight' : 'text-headline leading-[1.1]', !indietro && 'pl-2')}>{titolo}</h1>
          <IndicatoreCoda />
          {azioni}
          {casa && (
            <Link
              to={casa}
              onClick={onUscita && (evento => onUscita(evento, casa))}
              aria-label="Home dell'esperimento"
              className={buttonVariants({ variant: 'quiet', size: 'icon' })}
            >
              <House className="size-6" />
            </Link>
          )}
          <div ref={radiceMenu} className="relative">
            <button
              ref={pulsanteMenu}
              type="button"
              aria-label="Menu"
              aria-expanded={aperto}
              aria-controls="menu-utente"
              onClick={() => setAperto(v => !v)}
              className={buttonVariants({ variant: 'quiet', size: 'icon' })}
            >
              <CircleUser className="size-6" />
            </button>
            {aperto && (
              <div
                id="menu-utente"
                className="absolute top-full right-0 z-30 mt-1.5 w-64 rounded-md border border-riga bg-foglio p-1 text-grafite shadow-galleggiante"
              >
                <p className="mb-1 truncate border-b border-riga px-3 pt-2 pb-2.5 text-sm text-grafite-tenue">{sessione?.user.email}</p>
                <Link to={percorsoCatalogo} onClick={() => setAperto(false)} className={VOCE_MENU}>
                  <BookOpen aria-hidden />
                  Catalogo strumenti
                </Link>
                {amministratore === true && (
                  <Link to="/admin/inviti" onClick={() => setAperto(false)} className={VOCE_MENU}>
                    <UserPlus aria-hidden />
                    Inviti
                  </Link>
                )}
                {aggiornamentoPronto && (
                  <button type="button" onClick={aggiorna} className={VOCE_MENU}>
                    <RefreshCw aria-hidden />
                    Nuova versione · Aggiorna
                  </button>
                )}
                <button type="button" onClick={chiediUscita} className={VOCE_MENU}>
                  <LogOut aria-hidden />
                  Esci
                </button>
              </div>
            )}
          </div>
        </div>
        <RigaSenzaRete />
      </header>
      <main className="mx-auto flex w-full max-w-lg flex-1 flex-col gap-6 px-4 pt-6 pb-[calc(var(--altezza-barra-azioni,0px)+2.5rem)]">
        {children}
      </main>
      <Conferma
        aperta={confermaUscita}
        titolo="Uscire con misure da inviare?"
        testo={testoUscita(inCoda - rifiutate, rifiutate)}
        annulla="Resta"
        conferma="Esci comunque"
        onAnnulla={() => setConfermaUscita(false)}
        onConferma={() => void uscire()}
      />
      <Conferma
        aperta={confermaAggiornamento}
        titolo="Aggiornare con modifiche non salvate?"
        testo="Ci sono modifiche non salvate: aggiornando l'app andranno perse."
        annulla="Continua a modificare"
        conferma="Aggiorna comunque"
        onAnnulla={() => setConfermaAggiornamento(false)}
        onConferma={() => {
          setConfermaAggiornamento(false)
          applicaAggiornamento({ scartaModifiche: true })
        }}
      />
    </div>
  )
}
