import { useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router-dom'
import { toast } from 'sonner'
import { useQueryClient } from '@tanstack/react-query'
import { salvaNota, segnaFatto } from '@/api/note'
import { chiavi, useConfig, useNote } from '@/api/query'
import { AppShell } from '@/components/AppShell'
import { BarraAzioni } from '@/components/BarraAzioni'
import { Conferma } from '@/components/Conferma'
import { ErroreConRiprova } from '@/components/ErroreConRiprova'
import { TestoErrore } from '@/components/TestoErrore'
import { Button } from '@/components/ui/button'
import { cancellaBozzaNota, leggiBozzaNota, notaAperta, scriviBozzaNota } from '@/components/note/bozzaNota'
import { EditorNota } from '@/components/note/EditorNota'
import { eliminaNotaConAnnulla, senzaNoteInEliminazione } from '@/components/note/eliminaNotaConAnnulla'
import { RigaNota } from '@/components/note/RigaNota'
import { spuntaNota } from '@/components/note/spuntaNota'
import { chiaveSpuntaPromemoria } from '@/components/note/spuntaPromemoriaConAnnulla'
import {
  conData, daRiaprire, firma, notaDaStato, problemiNota, statoDaNota, statoVuoto, type StatoNota,
} from '@/components/note/statoNota'
import type { ConfigEsperimento, Nota } from '@/domain/tipi'
import { oggiLocale } from '@/lib/date'
import { inEliminazione } from '@/lib/eliminaConAnnulla'
import { messaggioErrore } from '@/lib/errori'
import { nuovoId } from '@/lib/id'
import { leggiArrivoDiario, percorsoHome, type ArrivoDiario } from '@/lib/percorsi'
import { OPZIONI_ERRORE_TARDIVO } from '@/lib/toastErrore'
import { toastSalvato } from '@/lib/toastSalvato'
import { SOLO_LETTURA_NOTE } from '@/lib/ruoli'
import { useOggi } from '@/lib/useOggi'
import { usePermessi } from '@/lib/usePermessi'

/** La nota nell'editor: una nuova (`esistente` null) o la modifica di una già salvata. */
interface Modifica {
  /** L'id con cui la nota si salva. Per una nuova lo sceglie la pagina una volta sola: un nuovo tentativo è un upsert della stessa nota. */
  id: string
  esistente: Nota | null
  /** Com'era all'apertura: se lo stato è diverso, c'è qualcosa da perdere. */
  base: StatoNota
  stato: StatoNota
  /** Riparte da una bozza lasciata a metà. */
  ripresa: boolean
  /** Dove tornare dopo il salvataggio o l'annullamento (la scheda della pianta da cui si è partiti), o `null`: l'elenco del Diario. */
  ritorno: string | null
}

/** Lascia nella bozza solo ciò che esiste ancora: una pianta o un trattamento tolti nel frattempo farebbero fallire il salvataggio. */
function senzaIdSconosciuti(stato: StatoNota, config: ConfigEsperimento): StatoNota {
  const piante = new Set(config.piante.map(p => p.id))
  const trattamenti = new Set(config.trattamenti.map(t => t.id))
  return {
    ...stato,
    pianta_ids: stato.pianta_ids.filter(id => piante.has(id)),
    trattamento_ids: stato.trattamento_ids.filter(id => trattamenti.has(id)),
  }
}

/**
 * Lo stato con la casella "Ricordamelo quel giorno" coerente con il giorno di oggi: una data scelta ieri come
 * "domani" oggi non è più futura, e la casella (se non toccata a mano) deve mostrare ciò che si salverebbe.
 */
function coerenteConOggi(stato: StatoNota, esistente: Nota | null, oggi: string): StatoNota {
  return conData(stato, stato.data, oggi, esistente?.promemoria ?? false)
}

/**
 * Se l'ultima volta si è usciti dal Diario senza passare dall'app (gesto indietro, ricarica) con una nota a metà,
 * riparte da lì. Una nota che nel frattempo non c'è più (eliminata altrove) si riprende come nuova, con lo stesso id:
 * il testo scritto non va perso.
 */
function riprendi(espId: string, config: ConfigEsperimento, note: Nota[], oggi: string, ritorno: string | null): Modifica | null {
  const id = notaAperta(espId)
  if (id === null) return null
  const bozza = leggiBozzaNota(espId, id)
  if (!bozza) return null
  const esistente = note.find(n => n.id === id) ?? null
  return {
    id,
    esistente,
    base: esistente ? statoDaNota(esistente) : statoVuoto(oggi),
    stato: coerenteConOggi(senzaIdSconosciuti(bozza.stato, config), esistente, oggi),
    ripresa: true,
    ritorno,
  }
}

/**
 * Una nota nuova già collegata a una pianta («Aggiungi nota» dalla scheda). Il collegamento fa parte dello stato di
 * partenza (`base`), non è una modifica: finché non si scrive non c'è nulla da scartare né una bozza da ricordare.
 * Una pianta che non c'è più non apre nulla.
 */
function nuovaPerPianta(config: ConfigEsperimento, piantaId: string, oggi: string, ritorno: string | null): Modifica | null {
  if (!config.piante.some(p => p.id === piantaId)) return null
  const stato = statoVuoto(oggi, { collegamento: 'piante', pianta_ids: [piantaId] })
  return { id: nuovoId(), esistente: null, base: stato, stato, ripresa: false, ritorno }
}

/** Una nota nuova, ancora vuota: finché non si scrive non c'è nulla da scartare né una bozza da ricordare. */
function notaVuota(oggi: string): Modifica {
  const stato = statoVuoto(oggi)
  return { id: nuovoId(), esistente: null, base: stato, stato, ripresa: false, ritorno: null }
}

/** Il Diario dell'esperimento (spec §5.7): le note per data e, in pagina, l'editor per scriverne o ritoccarne una. */
export function Diario() {
  const { espId = '' } = useParams()
  const config = useConfig(espId)
  const note = useNote(espId)

  if (config.data === undefined || note.data === undefined) {
    return (
      <AppShell titolo="Diario" indietro={percorsoHome(espId)}>
        {config.isError
          ? <ErroreConRiprova errore={config.error} onRiprova={() => void config.refetch()} />
          : note.isError
            ? <ErroreConRiprova errore={note.error} onRiprova={() => void note.refetch()} />
            : <p role="status" className="text-grafite-tenue">Caricamento…</p>}
      </AppShell>
    )
  }
  return <DiarioCaricato key={espId} espId={espId} config={config.data} note={note.data} />
}

function DiarioCaricato({ espId, config, note }: { espId: string; config: ConfigEsperimento; note: Nota[] }) {
  const navigate = useNavigate()
  const posizione = useLocation()
  const queryClient = useQueryClient()
  const permessi = usePermessi(espId)
  // Come si è arrivati (da Oggi, o dalla scheda di una pianta): letto una volta, all'apertura della pagina.
  const [arrivo] = useState<ArrivoDiario>(() => leggiArrivoDiario(posizione.state, espId))
  // A mezzanotte la nota aperta riapplica la regola del promemoria con il giorno nuovo: la casella mostra ciò che si salva.
  const oggi = useOggi((_prima, dopo) => {
    if (!modifica) return
    const stato = coerenteConOggi(modifica.stato, modifica.esistente, dopo)
    if (stato.promemoria !== modifica.stato.promemoria) cambia(stato)
  })

  // Una bozza lasciata a metà ha la precedenza su tutto: «Aggiungi nota» non la scavalca, e non la sovrascrive.
  const [modifica, setModifica] = useState<Modifica | null>(() => {
    const ritorno = arrivo.ritorno ?? null
    return riprendi(espId, config, note, oggi, ritorno)
      ?? (arrivo.nuovaPerPianta ? nuovaPerPianta(config, arrivo.nuovaPerPianta, oggi, ritorno) : null)
      ?? (arrivo.nuova ? notaVuota(oggi) : null)
  })
  const [apertaId, setApertaId] = useState<string | null>(() => (arrivo.apriNota && note.some(n => n.id === arrivo.apriNota) ? arrivo.apriNota : null))
  const [occupato, setOccupato] = useState(false)
  const [errore, setErrore] = useState<string | null>(null)
  // `verso`: dove si stava andando (freccia o casa); `null` se si stava solo chiudendo l'editor.
  const [conferma, setConferma] = useState<{ verso: string | null } | null>(null)
  // Il doppio tocco si ferma subito, prima che il pulsante risulti disabilitato.
  const inCorso = useRef(false)
  // Quale nota è aperta e se la pagina c'è ancora: un salvataggio che finisce male dopo l'uscita lo deve sapere.
  const idAperto = useRef<string | null>(null)
  const montata = useRef(false)
  useEffect(() => { idAperto.current = modifica?.id ?? null }, [modifica?.id])
  useEffect(() => {
    montata.current = true
    return () => { montata.current = false }
  }, [])

  // La richiesta di una nota nuova si consuma: ricaricando la pagina (o tornandoci con "avanti") non deve riaprire da
  // sola un editor. Il ritorno resta, per una bozza ripresa; la nota aperta da Oggi viene portata in vista.
  useEffect(() => {
    if (arrivo.nuovaPerPianta || arrivo.nuova) {
      navigate(posizione.pathname, { replace: true, state: arrivo.ritorno ? { ritorno: arrivo.ritorno } satisfies ArrivoDiario : null })
    }
    if (arrivo.apriNota) document.getElementById(`nota-${arrivo.apriNota}`)?.scrollIntoView?.({ block: 'center' })
    // Solo all'apertura della pagina.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const modificato = modifica !== null && firma(modifica.stato) !== firma(modifica.base)
  const problemi = modifica === null ? [] : problemiNota(modifica.stato)

  // Chiudere o ricaricare la scheda con una nota non salvata: il browser chiede conferma.
  const daSalvare = useRef(false)
  useEffect(() => { daSalvare.current = modificato }, [modificato])
  useEffect(() => {
    const avvisa = (evento: BeforeUnloadEvent) => {
      if (!daSalvare.current) return
      evento.preventDefault()
      evento.returnValue = ''
    }
    window.addEventListener('beforeunload', avvisa)
    return () => window.removeEventListener('beforeunload', avvisa)
  }, [])

  function apriNuova() {
    setModifica(notaVuota(oggi))
    setErrore(null)
  }

  function apriModifica(nota: Nota) {
    const base = statoDaNota(nota)
    // Una bozza lasciata a metà su questa nota (uscita senza passare dall'app) ha la precedenza.
    const bozza = leggiBozzaNota(espId, nota.id)
    setModifica({
      id: nota.id, esistente: nota, base, ripresa: bozza !== null, ritorno: null,
      stato: bozza ? coerenteConOggi(senzaIdSconosciuti(bozza.stato, config), nota, oggi) : base,
    })
    setApertaId(null)
    setErrore(null)
  }

  /** Ogni modifica passa dalla bozza nel localStorage; tornata uguale all'originale, la bozza non serve più. */
  function cambia(stato: StatoNota) {
    // Durante il salvataggio non si tocca più nulla: una bozza riscritta dopo il salvataggio resterebbe orfana.
    if (!modifica || inCorso.current) return
    setModifica({ ...modifica, stato })
    if (firma(stato) === firma(modifica.base)) cancellaBozzaNota(espId, modifica.id)
    else scriviBozzaNota(espId, { id: modifica.id, esistente: modifica.esistente !== null, stato })
  }

  /** Dove si va lasciando l'editor: la scheda da cui si è partiti, o la home dell'esperimento. */
  const ritornoCorrente = modifica?.ritorno ?? null
  const uscita = ritornoCorrente ?? percorsoHome(espId)

  function chiudi() {
    if (modifica) cancellaBozzaNota(espId, modifica.id)
    setModifica(null)
    setErrore(null)
  }

  /** Finito con l'editor aperto dalla scheda (salvato o annullato): si torna lì. L'editor del Diario resta l'elenco. */
  function tornaAlRitorno(ritorno: string | null) {
    if (ritorno) navigate(ritorno, { replace: true })
  }

  async function salva() {
    if (!modifica || inCorso.current) return
    if (modifica.stato.testo.trim() === '' || problemiNota(modifica.stato).length > 0 || !modificato) return
    inCorso.current = true
    setOccupato(true)
    setErrore(null)
    const { id, esistente, ritorno } = modifica
    // Il giorno di adesso, non quello di quando si è aperto l'editor: a mezzanotte "futura" può non esserlo più.
    const adesso = oggiLocale()
    const nuova = notaDaStato(id, modifica.stato, esistente, adesso)
    // Il promemoria è stato segnato fatto da Oggi e il suo "Annulla" è ancora aperto: il salvataggio vero partirebbe
    // dopo e scavalcherebbe la riapertura, perdendola. Si ferma qui, con la bozza com'è.
    if (daRiaprire(esistente, nuova, adesso) && inEliminazione(chiaveSpuntaPromemoria(id))) {
      setErrore('Il promemoria è appena stato segnato fatto: tocca «Annulla» nel messaggio o riprova tra qualche secondo.')
      inCorso.current = false
      setOccupato(false)
      return
    }
    try {
      // Un promemoria già fatto, spostato in avanti, torna da fare: prima la spunta, poi la nota.
      if (daRiaprire(esistente, nuova, adesso)) await segnaFatto(espId, id, false)
      await salvaNota(espId, nuova)
    } catch (e) {
      if (!montata.current || idAperto.current !== id) {
        // Si è usciti (o si è passati ad altro) mentre il salvataggio era in viaggio: nessun editor dove mostrare
        // l'errore. La bozza si riscrive (l'uscita l'aveva tolta) e il toast resta finché non lo si chiude.
        scriviBozzaNota(espId, { id, esistente: esistente !== null, stato: modifica.stato })
        toast.error(`La nota non è stata salvata: ${messaggioErrore(e)} Riapri il Diario: la trovi come bozza.`, OPZIONI_ERRORE_TARDIVO)
      } else {
        setErrore(messaggioErrore(e))
      }
      // La bozza e l'editor restano come sono: si riprova con lo stesso id. L'elenco si rilegge comunque, la nota
      // potrebbe essere arrivata a metà.
      void queryClient.invalidateQueries({ queryKey: chiavi.note(espId) })
      inCorso.current = false
      setOccupato(false)
      return
    }
    cancellaBozzaNota(espId, id)
    // Si aspetta l'elenco riletto prima di tornarci: la nota salvata compare subito.
    await queryClient.invalidateQueries({ queryKey: chiavi.note(espId) })
    toastSalvato(esistente ? 'Nota aggiornata.' : 'Nota salvata.')
    setModifica(null)
    inCorso.current = false
    setOccupato(false)
    tornaAlRitorno(ritorno)
  }

  // Le note in attesa di eliminazione restano fuori anche se l'elenco viene riletto dal server nei 5 secondi.
  const visibili = senzaNoteInEliminazione(note)

  return (
    <AppShell
      titolo={modifica && permessi.puoMisurare ? (modifica.esistente ? 'Modifica nota' : 'Nuova nota') : 'Diario'}
      indietro={uscita}
      onUscita={(evento, destinazione) => {
        // Salvataggio in viaggio: né uscita né scarto, come per il pulsante Annulla. Scartare ora cancellerebbe la
        // bozza proprio mentre il salvataggio potrebbe fallire.
        if (inCorso.current) {
          evento.preventDefault()
          return
        }
        if (!modificato) return
        evento.preventDefault()
        setConferma({ verso: destinazione })
      }}
    >
      {modifica && permessi.puoMisurare ? (
        <>
          <EditorNota
            espId={espId}
            config={config}
            stato={modifica.stato}
            onCambia={cambia}
            oggi={oggi}
            eraPromemoria={modifica.esistente?.promemoria ?? false}
            notaSalvataId={modifica.esistente?.id ?? null}
            notaDi={modifica.esistente?.creato_da}
            nuova={modifica.esistente === null}
            ripresa={modifica.ripresa}
            problemi={problemi}
            disabilitato={occupato}
          />
          {errore && (
            <div role="alert">
              <TestoErrore className="text-base">{errore}</TestoErrore>
            </div>
          )}
          <BarraAzioni>
            <Button
              size="lg"
              disabled={!modificato || modifica.stato.testo.trim() === '' || problemi.length > 0 || occupato}
              onClick={() => void salva()}
            >
              {occupato ? 'Salvataggio…' : 'Salva'}
            </Button>
            <Button
              variant="outline"
              disabled={occupato}
              onClick={() => {
                if (modificato) return setConferma({ verso: null })
                chiudi()
                tornaAlRitorno(ritornoCorrente)
              }}
            >
              Annulla
            </Button>
          </BarraAzioni>
        </>
      ) : (
        <>
          {visibili.length === 0 ? (
            <div className="flex flex-col gap-2">
              <p className="text-title text-grafite">Nessuna nota.</p>
              <p className="max-w-[65ch] text-grafite-tenue">
                Il diario raccoglie le osservazioni dell&apos;esperimento. Con una data futura una nota diventa un promemoria:
                quel giorno compare in Oggi.
              </p>
            </div>
          ) : (
            <ul aria-label="Note del diario" className="-mx-4 flex flex-col border-t border-riga">
              {visibili.map(n => (
                <RigaNota
                  key={n.id}
                  nota={n}
                  config={config}
                  aperta={apertaId === n.id}
                  onApri={() => setApertaId(prima => (prima === n.id ? null : n.id))}
                  onModifica={() => apriModifica(n)}
                  onElimina={() => {
                    setApertaId(null)
                    eliminaNotaConAnnulla(queryClient, espId, n)
                  }}
                  onSpunta={() => void spuntaNota(queryClient, espId, n)}
                  puoCorreggere={permessi.puoCorreggere(n.creato_da)}
                />
              ))}
            </ul>
          )}
          {permessi.puoMisurare ? (
            <BarraAzioni>
              <Button size="lg" onClick={apriNuova}>+ Nuova nota</Button>
            </BarraAzioni>
          ) : (
            <p className="text-grafite-tenue">{SOLO_LETTURA_NOTE}</p>
          )}
        </>
      )}

      <Conferma
        aperta={conferma !== null}
        titolo="Scartare le modifiche non salvate?"
        testo="La nota che stai scrivendo andrà persa."
        annulla="Continua a modificare"
        conferma="Scarta"
        onAnnulla={() => setConferma(null)}
        onConferma={() => {
          const verso = conferma?.verso ?? null
          setConferma(null)
          chiudi()
          if (verso) navigate(verso)
          else tornaAlRitorno(ritornoCorrente)
        }}
      />
    </AppShell>
  )
}
