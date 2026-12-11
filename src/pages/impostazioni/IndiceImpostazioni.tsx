import { useParams } from 'react-router-dom'
import { FlaskConical, Gauge, HardDrive, Settings2, Sprout, Table, Users, type LucideIcon } from 'lucide-react'
import { useConfig, useMembri, useSpazioProgetto } from '@/api/query'
import { AppShell } from '@/components/AppShell'
import { Caricamento } from '@/components/Caricamento'
import { ErroreConRiprova } from '@/components/ErroreConRiprova'
import { Tasto } from '@/components/home/Tasto'
import { megabyte } from '@/domain/spazio'
import type { ConfigEsperimento } from '@/domain/tipi'
import { percorsoHome, percorsoImpostazioni, type SezioneImpostazioni } from '@/lib/percorsi'

const conta = (n: number, una: string, tante: string) => `${n} ${n === 1 ? una : tante}`

/** I tasti dell'indice nell'ordine di lettura: ciò che si configura, poi lo spazio e le persone. */
const SEZIONI: { sezione: SezioneImpostazioni; nome: string; icona: LucideIcon }[] = [
  { sezione: 'generale', nome: 'Generale', icona: Settings2 },
  { sezione: 'trattamenti', nome: 'Trattamenti', icona: FlaskConical },
  { sezione: 'piante', nome: 'Piante', icona: Sprout },
  { sezione: 'strumenti', nome: 'Strumenti', icona: Gauge },
  { sezione: 'fenologia', nome: 'Tabella fenologica', icona: Table },
  { sezione: 'spazio', nome: 'Spazio', icona: HardDrive },
  { sezione: 'persone', nome: 'Persone', icona: Users },
]

/** Il riassunto di ciò che la pagina contiene, sotto il nome: `56 piante, 8 trattamenti`. `null` finché non si sa. */
function riassunti(config: ConfigEsperimento, spazio: string | null, persone: string | null): Record<SezioneImpostazioni, string | null> {
  const strumenti = config.strumenti.filter(s => s.tipo === 'strumento' && !s.archiviato)
  const fenologica = config.strumenti.find(s => s.tipo === 'fenologico')
  return {
    generale: `${config.esperimento.nome} · ${config.esperimento.stato === 'concluso' ? 'concluso' : 'in corso'}`,
    trattamenti: conta(config.trattamenti.length, 'trattamento', 'trattamenti'),
    piante: `${conta(config.piante.length, 'pianta', 'piante')}, ${conta(config.trattamenti.length, 'trattamento', 'trattamenti')}`,
    strumenti: conta(strumenti.length, 'strumento', 'strumenti'),
    fenologia: fenologica ? conta(fenologica.parametri.length, 'voce', 'voci') : 'non c\'è ancora',
    spazio,
    persone,
  }
}

/**
 * L'indice delle Impostazioni: un tasto per pagina, col riassunto di ciò che contiene sotto il nome. Il riassunto di
 * Spazio e di Persone arriva dal database: se non arriva il tasto resta senza, e la pagina lo dirà.
 */
export function Impostazioni() {
  const { espId = '' } = useParams()
  const config = useConfig(espId)
  const spazio = useSpazioProgetto(espId).data
  const membri = useMembri(espId).data
  const dati = config.data

  const testi = dati && riassunti(
    dati,
    spazio ? `database ${megabyte(spazio.database_byte)} MB, foto ${megabyte(spazio.foto_byte)} MB` : null,
    membri ? conta(membri.length, 'persona', 'persone') : null,
  )

  return (
    <AppShell titolo="Impostazioni" indietro={percorsoHome(espId)}>
      {dati === undefined || testi === undefined ? (
        config.isError
          ? <ErroreConRiprova errore={config.error} onRiprova={() => void config.refetch()} />
          : <Caricamento />
      ) : (
        <nav aria-label="Impostazioni" className="grid grid-cols-2 gap-3">
          {SEZIONI.map(({ sezione, nome, icona }) => (
            <Tasto key={sezione} nome={nome} icona={icona} to={percorsoImpostazioni(espId, sezione)}>
              {testi[sezione] !== null && (
                <span className="-mt-2 w-full text-sm font-normal text-grafite-tenue tabular-nums [overflow-wrap:anywhere]">{testi[sezione]}</span>
              )}
            </Tasto>
          ))}
        </nav>
      )}
    </AppShell>
  )
}
