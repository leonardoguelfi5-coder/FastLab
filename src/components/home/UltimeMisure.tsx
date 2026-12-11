import { ChevronRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useUltimeMisure } from '@/api/query'
import { VOCE_PANNELLO } from '@/components/ElencoVoci'
import { IconaStrumento } from '@/components/IconaTonda'
import type { ConfigEsperimento } from '@/domain/tipi'
import { percorsoDataset } from '@/lib/percorsi'
import { useOggi } from '@/lib/useOggi'

/** "oggi", "ieri", "3 giorni fa": date AAAA-MM-GG confrontate a mezzogiorno, così l'ora legale non sposta i giorni. */
function quantoTempoFa(data: string, oggi: string): string {
  const giorni = Math.round((Date.parse(`${oggi}T12:00:00`) - Date.parse(`${data}T12:00:00`)) / 86400000)
  if (giorni <= 0) return 'oggi'
  if (giorni === 1) return 'ieri'
  return `${giorni} giorni fa`
}

/**
 * Ogni strumento attivo con la data della sua ultima misura, dalla più recente; quelli mai misurati in fondo. Toccando
 * uno strumento si apre il suo grafico. Finché le date non arrivano non si mostrano dati finti.
 */
export function UltimeMisure({ espId, config }: { espId: string; config: ConfigEsperimento }) {
  const oggi = useOggi()
  const letture = useUltimeMisure(espId)
  const ultime = letture.data
  const strumenti = config.strumenti.filter(s => !s.archiviato)

  if (strumenti.length === 0) return <p className="text-grafite-tenue">Questo esperimento non ha strumenti attivi.</p>
  if (!ultime) {
    return <p role="status" className="text-grafite-tenue">{letture.isPending ? 'Caricamento…' : 'Le date non sono arrivate.'}</p>
  }
  const ordinati = [...strumenti].sort((a, b) => (ultime.get(b.id) ?? '').localeCompare(ultime.get(a.id) ?? ''))

  return (
    <ul aria-label="Ultime misure" className="flex flex-col gap-2">
      {ordinati.map(s => {
        const data = ultime.get(s.id)
        return (
          <li key={s.id}>
            <Link to={percorsoDataset(espId, new URLSearchParams({ s: s.id }))} replace className={VOCE_PANNELLO}>
              <IconaStrumento emoji={s.icona} />
              <span className="flex min-w-0 flex-1 flex-col">
                <span>{s.nome}</span>
                <span className="font-mono text-label font-normal tabular-nums text-grafite-tenue">
                  {data ? `ultima ${data.slice(8, 10)}/${data.slice(5, 7)} · ${quantoTempoFa(data, oggi)}` : 'mai misurato'}
                </span>
              </span>
              <ChevronRight aria-hidden />
            </Link>
          </li>
        )
      })}
    </ul>
  )
}
