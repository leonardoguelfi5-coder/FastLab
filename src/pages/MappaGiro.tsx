import { useMemo } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router-dom'
import { useConfig, useMisureGiorno } from '@/api/query'
import { AppShell } from '@/components/AppShell'
import { BannerData } from '@/components/BannerData'
import { BarraAzioni } from '@/components/BarraAzioni'
import type { ArrivoScheda } from '@/components/scheda/ModuloOggi'
import { Caricamento, RigaStato, SENZA_RETE_ESPERIMENTO } from '@/components/Caricamento'
import { ErroreConRiprova } from '@/components/ErroreConRiprova'
import { GrigliaPiante } from '@/components/giro/GrigliaPiante'
import { AvvisoGiro } from '@/components/scheda/AvvisoGiro'
import { Button } from '@/components/ui/button'
import { celleGriglia, prossimaDaMisurare, riepilogoGiro, statiPiante, type StatoPianta } from '@/domain/giro'
import type { ConfigEsperimento, Strumento } from '@/domain/tipi'
import { formattaData } from '@/lib/date'
import { useLetturaInAnticipo } from '@/lib/letturaInAnticipo'
import { percorsoFineGiro, percorsoMisuraPianta, percorsoNuovaMisura } from '@/lib/percorsi'
import { SOLO_LETTURA_MISURE } from '@/lib/ruoli'
import { useOggi } from '@/lib/useOggi'
import { usePermessi } from '@/lib/usePermessi'
import { useSenzaRete } from '@/lib/useSenzaRete'
import { useCampoStore } from '@/store/campo'

function MappaCaricata({ espId, config, strumento }: { espId: string; config: ConfigEsperimento; strumento: Strumento }) {
  const navigate = useNavigate()
  const oggi = useOggi()
  const { dataRilievo, ordineGiro } = useCampoStore(s => s.dati(espId, oggi))
  const misure = useMisureGiorno(espId, dataRilievo)
  const datiGiorno = misure.data
  const senzaRete = useSenzaRete()
  // Senza le misure del giorno gli stati non si inventano: niente griglia, ma il giro parte lo stesso dalla prima
  // (non mentre stanno ancora arrivando: tra un attimo la prima da fare potrebbe essere un'altra).
  const inArrivo = !datiGiorno && misure.isPending && !senzaRete
  const stati = useMemo(
    () => (datiGiorno ? statiPiante(strumento, config.parametri, datiGiorno, config.piante) : null),
    [datiGiorno, strumento, config],
  )
  const riepilogo = stati ? riepilogoGiro(config.piante, stati, ordineGiro) : null
  const prossima = prossimaDaMisurare(config.piante, stati ?? new Map<string, StatoPianta>(), null, ordineGiro)
  const arrivo: ArrivoScheda = { daMappa: true }
  const vaiA = (piantaId: string) => void navigate(percorsoMisuraPianta(espId, strumento.id, piantaId), { state: arrivo })
  const incomplete = riepilogo?.incomplete.length ?? 0

  return (
    <>
      <BannerData espId={espId} />
      {riepilogo && (
        <p className="font-mono text-dato tabular-nums text-grafite-tenue">
          {`${riepilogo.fatte} di ${riepilogo.totale} fatte`}
          {incomplete > 0 && ` · ${incomplete} ${incomplete === 1 ? 'incompleta' : 'incomplete'}`}
        </p>
      )}
      {stati ? (
        <GrigliaPiante celle={celleGriglia(config.piante, stati, null, ordineGiro)} onScegli={p => vaiA(p.id)} />
      ) : inArrivo ? (
        <Caricamento />
      ) : (
        <div className="flex flex-col items-start gap-2">
          <p className="text-grafite-tenue">
            {`Le misure ${dataRilievo === oggi ? 'di oggi' : `del ${formattaData(dataRilievo)}`} non sono ancora arrivate.`}
          </p>
          {misure.isError && <Button type="button" variant="outline" onClick={() => void misure.refetch()}>Riprova</Button>}
        </div>
      )}
      {!inArrivo && <BarraAzioni>
        {prossima ? (
          <Button size="lg" className="h-14 w-full" onClick={() => vaiA(prossima.id)}>
            {stati ? `Prima da fare: #${prossima.etichetta}` : `Parti dalla #${prossima.etichetta}`}
          </Button>
        ) : (
          <Button size="lg" className="h-14 w-full" onClick={() => void navigate(percorsoFineGiro(espId, strumento.id))}>
            Fine giro
          </Button>
        )}
      </BarraAzioni>}
    </>
  )
}

/** La mappa delle piante di un giro: a che punto è ognuna, e da dove partire. */
export function MappaGiro() {
  const { espId = '', strumentoId = '' } = useParams()
  const config = useConfig(espId)
  const dati = config.data
  const senzaRete = useSenzaRete()
  const oggi = useOggi()
  const dataRilievo = useCampoStore(s => s.dati(espId, oggi).dataRilievo)
  useLetturaInAnticipo(espId, dati, dataRilievo)
  const { puoMisurare } = usePermessi(espId)
  const strumento = dati?.strumenti.find(s => s.id === strumentoId)
  const navigate = useNavigate()
  const { key } = useLocation()

  return (
    <AppShell
      titolo={strumento?.nome ?? 'Misura'}
      indietro={percorsoNuovaMisura(espId)}
      // La freccia fa come il tasto indietro del telefono; aperta da un link (nessuna voce prima) va alla scelta.
      onUscita={(evento, destinazione) => {
        if (destinazione !== percorsoNuovaMisura(espId) || key === 'default') return
        evento.preventDefault()
        void navigate(-1)
      }}
    >
      {!puoMisurare ? (
        <p className="text-grafite-tenue">{SOLO_LETTURA_MISURE}</p>
      ) : dati === undefined ? (
        senzaRete
          ? <RigaStato testo={SENZA_RETE_ESPERIMENTO} />
          : config.isError
            ? <ErroreConRiprova errore={config.error} onRiprova={() => void config.refetch()} />
            : <Caricamento />
      ) : !strumento ? (
        <AvvisoGiro espId={espId} testo="Questo strumento non esiste in questo esperimento." />
      ) : strumento.archiviato ? (
        <AvvisoGiro espId={espId} testo={`Lo strumento «${strumento.nome}» è archiviato: non si misura più.`} />
      ) : (
        <MappaCaricata espId={espId} config={dati} strumento={strumento} />
      )}
    </AppShell>
  )
}
