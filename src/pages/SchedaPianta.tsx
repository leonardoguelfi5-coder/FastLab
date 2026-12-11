import { useMemo, useRef, type ChangeEvent, type RefObject } from 'react'
import { Camera, ClipboardList, History, Info, NotebookPen } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import type { UseQueryResult } from '@tanstack/react-query'
import { useConfig, useMisurePianta } from '@/api/query'
import { AppShell } from '@/components/AppShell'
import { Caricamento, RigaStato, SENZA_RETE_ESPERIMENTO, SENZA_RETE_PIANTA } from '@/components/Caricamento'
import { ErroreConRiprova } from '@/components/ErroreConRiprova'
import { StatoCaricamentoFoto } from '@/components/foto/AggiungiFoto'
import { useCaricaFoto } from '@/components/foto/useCaricaFoto'
import { Tasto } from '@/components/home/Tasto'
import { AvvisiMancanti, useAvvisiMancanti } from '@/components/scheda/AvvisiMancanti'
import { DatiPianta } from '@/components/scheda/DatiPianta'
import { MisuraQuestaPianta } from '@/components/scheda/MisuraQuestaPianta'
import { PannelliPianta, type NomePannelloPianta } from '@/components/scheda/PannelliPianta'
import { StoriaPianta } from '@/components/scheda/StoriaPianta'
import { UltimiValori } from '@/components/scheda/UltimiValori'
import { Badge } from '@/components/ui/badge'
import type { ConfigEsperimento, Misura } from '@/domain/tipi'
import { SOLO_LETTURA_MISURE } from '@/lib/ruoli'
import { percorsoDiario, percorsoImpostazioni, percorsoPianta, percorsoPiante, type ArrivoDiario } from '@/lib/percorsi'
import { formattaGiornoMese } from '@/lib/date'
import { useOggi } from '@/lib/useOggi'
import { usePannello } from '@/lib/usePannello'
import { usePermessi } from '@/lib/usePermessi'
import { useSenzaRete } from '@/lib/useSenzaRete'

interface SchedaCaricataProps {
  espId: string
  config: ConfigEsperimento
  piantaId: string
  oggi: string
  misure: UseQueryResult<Misura[]>
}

/** La scheda a configurazione caricata: numero e trattamento, "Misura", poi i tasti; tutto il resto nei pannelli. */
function SchedaCaricata({ espId, config, piantaId, oggi, misure }: SchedaCaricataProps) {
  const senzaRete = useSenzaRete()
  const permessi = usePermessi(espId)
  const { aperto, apri, chiudi } = usePannello<NomePannelloPianta>()
  const carica = useCaricaFoto(espId, { piantaId })
  const campoScatto = useRef<HTMLInputElement>(null)
  const campoGalleria = useRef<HTMLInputElement>(null)
  const avvisi = useAvvisiMancanti(espId, config, misure.data, oggi)
  // L'ultima data e quanti giorni hanno una misura: senza le misure, nessun numero sui tasti.
  const giorni = useMemo(() => [...new Set((misure.data ?? []).map(m => m.data_rilievo))].sort(), [misure.data])
  const pianta = config.piante.find(p => p.id === piantaId)
  if (!pianta) return <p className="text-grafite">Questa pianta non esiste in questo esperimento.</p>

  const trattamento = config.trattamenti.find(t => t.id === pianta.trattamento_id)
  const strumentiAttivi = config.strumenti.filter(s => !s.archiviato).sort((a, b) => a.ordine - b.ordine)
  const ultima = giorni.at(-1)

  // Senza rete (Piano E, Task E7) una pianta che non è nella copia sul telefono non arriverà: lo si dice.
  const inAttesa = senzaRete
    ? <RigaStato testo={SENZA_RETE_PIANTA} />
    : misure.isError
      ? <ErroreConRiprova errore={misure.error} onRiprova={() => void misure.refetch()} />
      : <Caricamento />

  function scelte(evento: ChangeEvent<HTMLInputElement>) {
    const files = evento.target.files ? Array.from(evento.target.files) : []
    evento.target.value = ''
    carica.aggiungi(files)
  }

  /** Dentro il tocco: i telefoni aprono fotocamera e galleria solo da qui. Il campo sta fuori dal pannello. */
  function apriFile(campo: RefObject<HTMLInputElement | null>) {
    campo.current?.click()
    chiudi()
  }

  return (
    <>
      {/* Il numero della pianta è l'unico testo grande della schermata (DESIGN.md, "regola del grande unico"). */}
      <div className="flex items-end justify-between gap-3">
        <h2 className="flex min-w-0 flex-col">
          <span className="text-label text-grafite-tenue">Pianta</span>{' '}
          <span className="truncate font-mono text-numero text-grafite tabular-nums">{`#${pianta.etichetta}`}</span>
        </h2>
        {trattamento && (
          <p className="mb-1 shrink-0">
            <span className="sr-only">Trattamento: </span>
            <Badge variant="secondary" className="h-7 px-2.5 text-sm">{trattamento.etichetta}</Badge>
          </p>
        )}
      </div>

      {!permessi.puoMisurare ? (
        // Un lettore guarda: al posto dell'azione una frase (Piano E, Task E10). Un ruolo ignoto non arriva qui.
        <p className="text-grafite-tenue">{SOLO_LETTURA_MISURE}</p>
      ) : strumentiAttivi.length === 0 ? (
        <div className="flex flex-col items-start gap-2">
          <p className="text-grafite-tenue">Questo esperimento non ha strumenti attivi.</p>
          {permessi.soloProprietario ? (
            <p className="text-grafite-tenue">Chiedi al proprietario di aggiungerne uno.</p>
          ) : (
            <Link
              to={percorsoImpostazioni(espId, 'strumenti')}
              className="inline-flex min-h-11 items-center font-medium text-inchiostro underline decoration-1 underline-offset-4"
            >
              Aggiungine uno dalle Impostazioni
            </Link>
          )}
        </div>
      ) : (
        <MisuraQuestaPianta espId={espId} piantaId={pianta.id} strumenti={strumentiAttivi} />
      )}

      <div className="grid grid-cols-2 gap-3">
        <Tasto
          nome="Ultimi valori"
          icona={ClipboardList}
          avviso={{ quanti: avvisi.length, testo: avvisi.length === 1 ? '1 dato mancante' : `${avvisi.length} dati mancanti` }}
          onClick={() => apri('valori')}
        >
          {ultima && <span className="text-sm font-normal text-grafite-tenue">{formattaGiornoMese(ultima)}</span>}
        </Tasto>
        <Tasto nome="Storia" icona={History} onClick={() => apri('storia')}>
          {giorni.length > 0 && (
            <span className="text-sm font-normal text-grafite-tenue">{giorni.length === 1 ? '1 giorno di misure' : `${giorni.length} giorni di misure`}</span>
          )}
        </Tasto>
        <Tasto nome="Dati pianta" icona={Info} onClick={() => apri('dati')} />
        {permessi.puoMisurare && (
          <>
            {/* Porta all'editor del Diario già collegato a questa pianta; a nota salvata o annullata si torna qui. */}
            <Tasto
              nome="Nota"
              icona={NotebookPen}
              to={percorsoDiario(espId)}
              stato={{ nuovaPerPianta: pianta.id, ritorno: percorsoPianta(espId, pianta.id) } satisfies ArrivoDiario}
            />
            <Tasto nome="Foto" icona={Camera} onClick={() => apri('foto')} />
          </>
        )}
      </div>

      {permessi.puoMisurare && (
        <>
          <input ref={campoScatto} type="file" accept="image/*" capture="environment" hidden tabIndex={-1} onChange={scelte} />
          <input ref={campoGalleria} type="file" accept="image/*" multiple hidden tabIndex={-1} onChange={scelte} />
          {/* Solo l'aggiunta: le foto della pianta stanno nella Storia. */}
          <StatoCaricamentoFoto carica={carica} />
        </>
      )}

      <PannelliPianta
        aperto={aperto}
        onChiudi={chiudi}
        puoMisurare={permessi.puoMisurare}
        valori={() => (misure.data === undefined ? inAttesa : (
          <div className="flex flex-col gap-4">
            <UltimiValori espId={espId} config={config} pianta={pianta} misure={misure.data} oggi={oggi} />
            <AvvisiMancanti espId={espId} config={config} misure={misure.data} oggi={oggi} />
          </div>
        ))}
        storia={() => (misure.data === undefined ? inAttesa : <StoriaPianta espId={espId} config={config} pianta={pianta} misure={misure.data} />)}
        // Non dipende dalle misure: si vede subito.
        dati={() => <DatiPianta config={config} pianta={pianta} />}
        onScatta={() => apriFile(campoScatto)}
        onGalleria={() => apriFile(campoGalleria)}
      />
    </>
  )
}

/**
 * Scheda della pianta, aperta dall'elenco delle piante: numero e trattamento, "Misura" e i tasti Ultimi valori, Storia,
 * Dati pianta, Nota e Foto. Non si misura qui: "Misura" porta alla misura con lo strumento scelto. Vale anche per gli esperimenti conclusi: i dati restano
 * modificabili dalla storia.
 */
export function SchedaPianta() {
  const { espId = '', piantaId = '' } = useParams()
  const config = useConfig(espId)
  // Si carica insieme alla configurazione, non dopo.
  const misure = useMisurePianta(piantaId)
  // "Da quanto" conta dal giorno di calendario di oggi (ora locale), che cambia a mezzanotte.
  const oggi = useOggi()
  const senzaRete = useSenzaRete()

  const dati = config.data
  return (
    <AppShell titolo={dati?.esperimento.nome ?? 'Esperimento'} indietro={percorsoPiante(espId)}>
      {dati === undefined ? (
        senzaRete
          ? <RigaStato testo={SENZA_RETE_ESPERIMENTO} />
          : config.isError
            ? <ErroreConRiprova errore={config.error} onRiprova={() => void config.refetch()} />
            : <Caricamento />
      ) : (
        <SchedaCaricata key={piantaId} espId={espId} config={dati} piantaId={piantaId} oggi={oggi} misure={misure} />
      )}
    </AppShell>
  )
}
