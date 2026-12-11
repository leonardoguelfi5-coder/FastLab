import { useParams } from 'react-router-dom'
import { useConfig } from '@/api/query'
import { AppShell } from '@/components/AppShell'
import { Caricamento } from '@/components/Caricamento'
import { ErroreConRiprova } from '@/components/ErroreConRiprova'
import { ScegliStrumento } from '@/components/giro/ScegliStrumento'
import { useLetturaInAnticipo } from '@/lib/letturaInAnticipo'
import { percorsoHome } from '@/lib/percorsi'
import { SOLO_LETTURA_MISURE } from '@/lib/ruoli'
import { useOggi } from '@/lib/useOggi'
import { usePermessi } from '@/lib/usePermessi'
import { useCampoStore } from '@/store/campo'

/** "Nuova misura": si sceglie lo strumento del giro, con a che punto è oggi, e si apre la mappa delle piante. */
export function SceltaStrumento() {
  const { espId = '' } = useParams()
  const config = useConfig(espId)
  const dati = config.data
  // Con la rete si leggono in anticipo il giorno di rilievo e le piante (Piano E, Task E7): più tardi, senza rete, il giro
  // funziona anche sulle piante non aperte prima.
  const oggi = useOggi()
  const dataRilievo = useCampoStore(s => s.dati(espId, oggi).dataRilievo)
  useLetturaInAnticipo(espId, dati, dataRilievo)

  const { puoMisurare } = usePermessi(espId)

  return (
    <AppShell titolo="Nuova misura" indietro={percorsoHome(espId)}>
      {!puoMisurare ? (
        <p className="text-grafite-tenue">{SOLO_LETTURA_MISURE}</p>
      ) : dati === undefined ? (
        config.isError
          ? <ErroreConRiprova errore={config.error} onRiprova={() => void config.refetch()} />
          : <Caricamento />
      ) : (
        <ScegliStrumento espId={espId} config={dati} />
      )}
    </AppShell>
  )
}
