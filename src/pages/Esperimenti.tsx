import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Copy, Ellipsis } from 'lucide-react'
import type { RiepilogoEsperimento } from '@/api/esperimenti'
import { useEsperimenti } from '@/api/query'
import { AppShell } from '@/components/AppShell'
import { Caricamento } from '@/components/Caricamento'
import { BarraAzioni } from '@/components/BarraAzioni'
import { ErroreConRiprova } from '@/components/ErroreConRiprova'
import { VOCE_PANNELLO } from '@/components/ElencoVoci'
import { Pannello } from '@/components/Pannello'
import { usePannello } from '@/lib/usePannello'
import { buttonVariants } from '@/components/ui/button'
import { RUOLO_NOME } from '@/domain/ruoli'
import { formattaData, oggiLocale } from '@/lib/date'
import { cn } from '@/lib/utils'

/** "oggi", "ieri" o la data GG/MM/AAAA. Si confronta la data locale (mai UTC): a mezzanotte il giorno cambia per chi è in laboratorio. */
function quando(ultimaData: string, adesso: Date = new Date()): string {
  if (ultimaData === oggiLocale(adesso)) return 'oggi'
  const ieri = new Date(adesso.getFullYear(), adesso.getMonth(), adesso.getDate() - 1)
  if (ultimaData === oggiLocale(ieri)) return 'ieri'
  return formattaData(ultimaData)
}

function riepilogo(e: RiepilogoEsperimento): string {
  const piante = e.n_piante === 1 ? '1 pianta' : `${e.n_piante} piante`
  const trattamenti = e.n_trattamenti === 1 ? '1 trattamento' : `${e.n_trattamenti} trattamenti`
  return `${piante} · ${trattamenti} · ${e.stato === 'concluso' ? 'concluso' : 'in corso'}`
}

/** L'unica riga di stato sulla scheda: il resto sta nel pannello "Altre azioni". */
function stato(e: RiepilogoEsperimento): string {
  const piante = e.n_piante === 1 ? '1 pianta' : `${e.n_piante} piante`
  if (e.stato === 'concluso') return `Concluso · ${piante}`
  if (e.ultima_data === null) return `${piante} · mai misurato`
  return `Ultimo rilievo ${quando(e.ultima_data)} · ${e.piante_ultima_data}/${piante}`
}

function SchedaEsperimento({ esperimento, onAltro }: { esperimento: RiepilogoEsperimento; onAltro: () => void }) {
  return (
    <li className="flex items-stretch rounded-3xl bg-carta-ombra">
      <Link
        to={`/esperimenti/${encodeURIComponent(esperimento.id)}`}
        className="flex min-h-[88px] min-w-0 flex-1 flex-col justify-center gap-1 rounded-3xl py-4 pr-2 pl-5 transition-transform -outline-offset-2 active:scale-[.98] motion-reduce:active:scale-100"
      >
        <h2 className="text-title break-words text-grafite">{esperimento.nome}</h2>
        <p className="text-dato font-sans text-grafite-tenue tabular-nums">{stato(esperimento)}</p>
      </Link>
      <div className="flex shrink-0 items-center pr-2">
        <button
          type="button"
          aria-label={`Altre azioni per ${esperimento.nome}`}
          aria-haspopup="dialog"
          onClick={onAltro}
          className={buttonVariants({ variant: 'quiet', size: 'icon' })}
        >
          <Ellipsis aria-hidden className="size-6 text-grafite-tenue" />
        </button>
      </div>
    </li>
  )
}

/** Quello che non sta sulla scheda: quante piante e trattamenti, il ruolo se non si è proprietari, e "Duplica". */
function DettaglioEsperimento({ esperimento }: { esperimento: RiepilogoEsperimento }) {
  return (
    <div className="flex flex-col gap-3">
      <p className="text-grafite-tenue tabular-nums">{riepilogo(esperimento)}</p>
      {(esperimento.ruolo === 'rilevatore' || esperimento.ruolo === 'lettore') && (
        <p className="text-grafite-tenue">{RUOLO_NOME[esperimento.ruolo]}</p>
      )}
      <Link to={`/esperimenti/nuovo?da=${encodeURIComponent(esperimento.id)}`} replace className={VOCE_PANNELLO}>
        <Copy aria-hidden />
        <span className="flex-1">Duplica</span>
      </Link>
    </div>
  )
}

function NessunEsperimento() {
  return (
    <div className="flex flex-col gap-3 pt-6">
      <p className="text-title text-grafite">Non hai ancora esperimenti.</p>
      <p className="max-w-[65ch] text-grafite-tenue">Crea il primo da zero oppure parti dal modello Hydrochar.</p>
      <Link to="/esperimenti/nuovo" className={cn(buttonVariants({ size: 'lg' }), 'mt-3')}>Crea esperimento</Link>
      <Link
        to="/esperimenti/nuovo?modello=hydrochar"
        className={buttonVariants({ variant: 'outline' })}
      >
        Usa il modello Hydrochar
      </Link>
    </div>
  )
}

/** Home dopo l'accesso: gli esperimenti dell'utente, dal più recente. */
export function Esperimenti() {
  const esperimenti = useEsperimenti()
  const elenco = esperimenti.data
  const { aperto, apri, chiudi } = usePannello<string>()
  const scelto = elenco?.find(e => e.id === aperto)
  // Il contenuto dell'ultimo pannello resta mentre quello si richiude.
  const [ultimo, setUltimo] = useState(scelto)
  if (scelto && scelto !== ultimo) setUltimo(scelto)
  const dettaglio = scelto ?? ultimo

  return (
    <AppShell titolo="Esperimenti">
      {elenco === undefined ? (
        esperimenti.isError
          ? <ErroreConRiprova errore={esperimenti.error} onRiprova={() => void esperimenti.refetch()} />
          : <Caricamento />
      ) : elenco.length === 0 ? (
        <NessunEsperimento />
      ) : (
        <>
          <ul aria-label="Esperimenti" className="flex flex-col gap-3">
            {elenco.map(e => <SchedaEsperimento key={e.id} esperimento={e} onAltro={() => apri(e.id)} />)}
          </ul>
          {/* L'azione principale della schermata, in basso dove arriva il pollice. */}
          <BarraAzioni>
            <Link to="/esperimenti/nuovo" className={cn(buttonVariants({ size: 'lg' }), 'w-full')}>+ Nuovo esperimento</Link>
          </BarraAzioni>
        </>
      )}
      <Pannello aperto={scelto !== undefined} titolo={dettaglio?.nome ?? 'Esperimento'} onChiudi={chiudi}>
        {dettaglio && <DettaglioEsperimento esperimento={dettaglio} />}
      </Pannello>
    </AppShell>
  )
}
