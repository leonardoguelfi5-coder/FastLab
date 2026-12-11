import { useMemo, useRef, type ChangeEvent } from 'react'
import { useParams } from 'react-router-dom'
import { BarChart3, CalendarDays, FlaskConical, Leaf, MoreHorizontal, NotebookPen, Plus } from 'lucide-react'
import { useConfig, useMisureGiorno, useNote, useUltimeMisure } from '@/api/query'
import { AppShell } from '@/components/AppShell'
import { Caricamento } from '@/components/Caricamento'
import { ErroreConRiprova } from '@/components/ErroreConRiprova'
import { StatoCaricamentoFoto } from '@/components/foto/AggiungiFoto'
import { useCaricaFoto } from '@/components/foto/useCaricaFoto'
import { PannelliHome, type NomePannello } from '@/components/home/PannelliHome'
import { Tasto } from '@/components/home/Tasto'
import { senzaNoteInEliminazione } from '@/components/note/eliminaNotaConAnnulla'
import { chiaveSpuntaPromemoria } from '@/components/note/spuntaPromemoriaConAnnulla'
import { riepilogoGiro, statiPiante } from '@/domain/giro'
import { promemoriaDelGiorno } from '@/domain/note'
import { daSistemare } from '@/domain/statistiche'
import type { ConfigEsperimento } from '@/domain/tipi'
import { inEliminazione } from '@/lib/eliminaConAnnulla'
import { useLetturaInAnticipo } from '@/lib/letturaInAnticipo'
import { percorsoOggi, percorsoPiante } from '@/lib/percorsi'
import { SOLO_LETTURA } from '@/lib/ruoli'
import { useOggi } from '@/lib/useOggi'
import { usePannello } from '@/lib/usePannello'
import { usePermessi } from '@/lib/usePermessi'
import { useCampoStore } from '@/store/campo'

/** "56 piante · in corso", con il singolare dove serve. */
function riepilogo({ esperimento, piante }: ConfigEsperimento): string {
  const nPiante = piante.length === 1 ? '1 pianta' : `${piante.length} piante`
  return `${nPiante} · ${esperimento.stato === 'concluso' ? 'concluso' : 'in corso'}`
}

/**
 * Il giro in corso dello strumento scelto l'ultima volta, alla data di rilievo: "SPAD, 34 di 56". Compare solo con uno
 * strumento non archiviato dell'esperimento, almeno una pianta già toccata e il giro non finito; per il resto (nessuna
 * scelta, giro non cominciato o finito) il tasto ha solo il titolo. Gli stati si calcolano solo a misure arrivate (dopo
 * un primo successo; una rilettura fallita lascia quelle già lette): senza, non si può dire quali piante sono fatte. Un
 * errore di lettura qui non si mostra: non serve per aprire la misura, e la home non deve allarmare per un dettaglio.
 */
function useGiroInCorso(espId: string, config: ConfigEsperimento): string | null {
  const oggi = useOggi()
  const { strumentoId, dataRilievo } = useCampoStore(s => s.dati(espId, oggi))
  // Senza uno strumento scelto non c'è giro da mostrare: non si legge nulla (la home non paga una query per niente).
  const misure = useMisureGiorno(strumentoId ? espId : undefined, dataRilievo)
  const dati = misure.data

  return useMemo(() => {
    if (!dati) return null
    const strumento = config.strumenti.find(s => s.id === strumentoId && !s.archiviato)
    if (!strumento) return null
    const stati = statiPiante(strumento, config.parametri, dati, config.piante)
    const { fatte, totale } = riepilogoGiro(config.piante, stati)
    const cominciato = [...stati.values()].some(stato => stato !== 'da_fare')
    if (!cominciato || fatte >= totale) return null
    return `${strumento.nome}, ${fatte} di ${totale}`
  }, [dati, config, strumentoId])
}

/** Che cosa c'è da guardare in Oggi: quanti promemoria e quanti valori da sistemare. */
interface DaControllare { promemoria: number; valori: number }

/**
 * Quanto c'è da guardare in Oggi, per il numerino: i promemoria del giorno (`promemoriaDelGiorno`) e i valori di oggi da
 * controllare (`daSistemare`), contati con lo stesso `oggi` (`useOggi()`) delle righe della pagina Oggi, non con la
 * data di rilievo scelta. Ciò che non è arrivato (in arrivo, o non riuscito) vale zero: la home non mostra un numero
 * finto né allarma per un errore di lettura (la pagina Oggi, se serve, lo dice). I promemoria spuntati o le note
 * eliminate con l'"Annulla" ancora aperto non si contano. Con la data di rilievo di oggi le misure sono la stessa query
 * del tasto Nuova misura: una sola lettura.
 */
function useDaControllare(espId: string, config: ConfigEsperimento): DaControllare {
  const oggi = useOggi()
  const misure = useMisureGiorno(espId, oggi).data
  const note = useNote(espId).data
  const valori = useMemo(() => (misure ? daSistemare(config, misure, oggi).length : 0), [misure, config, oggi])
  // Senza memoria: dipende anche da ciò che è "in attesa" (fuori da React), e l'elenco è breve.
  const promemoria = note
    ? promemoriaDelGiorno(senzaNoteInEliminazione(note), oggi).filter(n => !inEliminazione(chiaveSpuntaPromemoria(n.id))).length
    : 0
  return { promemoria, valori }
}

/** La frase per chi non vede il numerino: "2 promemoria e 1 valore da controllare". */
function descriviDaControllare({ promemoria, valori }: DaControllare): string {
  const parti: string[] = []
  if (promemoria > 0) parti.push(`${promemoria} promemoria`)
  if (valori > 0) parti.push(valori === 1 ? '1 valore da controllare' : `${valori} valori da controllare`)
  return parti.join(' e ')
}

/**
 * Il numerino su Oggi: un segno in attenzione con il totale (promemoria più valori da sistemare), e a chi non lo vede
 * (lettori di schermo) la frase intera. Mai solo colore: c'è il numero.
 */
function NumerinoDaControllare({ da }: { da: DaControllare }) {
  return (
    <>
      <span aria-hidden className="absolute top-3 right-3 inline-flex h-6 min-w-6 items-center justify-center rounded-full bg-attenzione px-1.5 font-mono text-[12px] tabular-nums text-carta">{da.promemoria + da.valori}</span>
      {/* Lo spazio tiene staccata la frase da "Oggi" nel nome del link. */}
      {' '}
      <span className="sr-only">{descriviDaControllare(da)}</span>
    </>
  )
}

/** Il tasto grande: apre il pannello della misura e, con un giro a metà, dice a che punto è. */
function TastoMisura({ espId, config, onClick }: { espId: string; config: ConfigEsperimento; onClick: () => void }) {
  const giro = useGiroInCorso(espId, config)
  return (
    <button
      type="button"
      aria-haspopup="dialog"
      onClick={onClick}
      className="flex min-h-[104px] w-full items-center gap-3.5 rounded-[28px] bg-inchiostro px-5 py-4 text-left text-white transition-transform active:scale-[.97] active:bg-inchiostro-scuro motion-reduce:active:scale-100"
    >
      <Plus aria-hidden className="size-7 shrink-0" strokeWidth={2.5} />
      <span className="flex min-w-0 flex-col gap-0.5">
        <span className="text-headline">Nuova misura</span>
        {/* Lo spazio tiene staccato il giro dal titolo nel nome del tasto. */}
        {giro && <>{' '}<span className="font-mono text-label tabular-nums">{giro}</span></>}
      </span>
    </button>
  )
}

/** La home dell'esperimento a configurazione caricata: lo stato, i tasti grandi e i loro pannelli. */
function HomeCaricata({ espId, config }: { espId: string; config: ConfigEsperimento }) {
  const daControllare = useDaControllare(espId, config)
  // Le date delle ultime misure si leggono già qui: i pannelli le trovano pronte, anche senza rete.
  useUltimeMisure(espId)
  // Solo un lettore noto perde "Nuova misura": se il ruolo non si è potuto leggere il giro resta aperto (il database
  // rifiuta ciò che non è permesso).
  const { puoMisurare } = usePermessi(espId)
  const { aperto, apri, chiudi } = usePannello<NomePannello>()

  // La foto e il suo campo stanno qui e non nel pannello: chiudendosi lo smonterebbe, e la foto scelta andrebbe persa.
  const carica = useCaricaFoto(espId)
  const campoFoto = useRef<HTMLInputElement>(null)
  function scattata(evento: ChangeEvent<HTMLInputElement>) {
    const files = evento.target.files ? Array.from(evento.target.files) : []
    // Svuotato subito: scegliere di nuovo la stessa foto deve far partire ancora l'evento.
    evento.target.value = ''
    carica.aggiungi(files)
  }
  function scatta() {
    // Dentro il gesto del tocco: i telefoni aprono la fotocamera solo da qui.
    campoFoto.current?.click()
    chiudi()
  }

  return (
    <>
      <div className="flex flex-col gap-3">
        <p className="text-grafite-tenue">{riepilogo(config)}</p>
        {puoMisurare ? (
          <TastoMisura espId={espId} config={config} onClick={() => apri('misura')} />
        ) : (
          // Un lettore guarda soltanto: una riga, non un tasto.
          <p className="rounded-2xl border border-riga px-4 py-3 text-sm text-grafite-tenue">
            <span className="block text-title text-grafite">{SOLO_LETTURA}</span>
            Puoi guardare, esportare e duplicare l&apos;esperimento.
          </p>
        )}
        <div className="grid grid-cols-2 gap-2.5">
          <Tasto nome="Oggi" icona={CalendarDays} to={percorsoOggi(espId)}>
            {daControllare.promemoria + daControllare.valori > 0 && <NumerinoDaControllare da={daControllare} />}
          </Tasto>
          <Tasto nome="Piante" icona={Leaf} to={percorsoPiante(espId)} />
          <Tasto nome="Dati" icona={BarChart3} onClick={() => apri('dati')} />
          <Tasto nome="Diario e foto" icona={NotebookPen} onClick={() => apri('diario')} />
          <Tasto nome="Laboratorio" icona={FlaskConical} onClick={() => apri('laboratorio')} />
          <Tasto nome="Altro" icona={MoreHorizontal} onClick={() => apri('altro')} />
        </div>
      </div>
      <input ref={campoFoto} type="file" accept="image/*" capture="environment" hidden tabIndex={-1} onChange={scattata} />
      <StatoCaricamentoFoto carica={carica} />
      <PannelliHome
        espId={espId} config={config} puoMisurare={puoMisurare}
        aperto={aperto} onApri={apri} onChiudi={chiudi} onScatta={scatta}
      />
    </>
  )
}

/** Home di un esperimento: da qui si parte per una nuova misura o si apre una sezione. */
export function HomeEsperimento() {
  const { espId = '' } = useParams()
  const config = useConfig(espId)
  const dati = config.data
  // Con la rete si leggono in anticipo il giorno di rilievo e le piante (Piano E, Task E7): più tardi, senza rete, il giro
  // funziona anche sulle piante non aperte prima.
  const oggi = useOggi()
  const dataRilievo = useCampoStore(s => s.dati(espId, oggi).dataRilievo)
  useLetturaInAnticipo(espId, dati, dataRilievo)

  return (
    <AppShell titolo={dati?.esperimento.nome ?? 'Esperimento'} indietro="/">
      {dati === undefined ? (
        config.isError
          ? <ErroreConRiprova errore={config.error} onRiprova={() => void config.refetch()} />
          : <Caricamento />
      ) : (
        <HomeCaricata espId={espId} config={dati} />
      )}
    </AppShell>
  )
}
