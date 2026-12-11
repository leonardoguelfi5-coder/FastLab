import { useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { BarChart3, Camera, ChevronRight, Clock, FileDown, Images, NotebookPen, Plus, type LucideIcon } from 'lucide-react'
import { ElencoVoci, VOCE_PANNELLO } from '@/components/ElencoVoci'
import { ScegliStrumento } from '@/components/giro/ScegliStrumento'
import { Pannello } from '@/components/Pannello'
import type { ConfigEsperimento } from '@/domain/tipi'
import { percorsoDataset, percorsoDiario, percorsoEsporta, percorsoGalleria, type ArrivoDiario } from '@/lib/percorsi'
import { vociAltro, vociLaboratorio } from '@/lib/voci'
import { UltimeMisure } from './UltimeMisure'

export type NomePannello = 'misura' | 'dati' | 'ultime' | 'diario' | 'laboratorio' | 'altro'

const TITOLI: Record<NomePannello, string> = {
  misura: 'Nuova misura', dati: 'Dati', ultime: 'Ultime misure', diario: 'Diario e foto', laboratorio: 'Laboratorio', altro: 'Altro',
}

function Dentro({ icona: Icona, nome }: { icona: LucideIcon; nome: string }) {
  return (
    <>
      <Icona aria-hidden />
      <span className="flex-1">{nome}</span>
      <ChevronRight aria-hidden />
    </>
  )
}

/** Una voce che porta a una pagina. Sostituisce la voce di cronologia del pannello. */
function Pagina({ to, icona, nome, stato }: { to: string; icona: LucideIcon; nome: string; stato?: unknown }) {
  return <Link to={to} state={stato} replace className={VOCE_PANNELLO}><Dentro icona={icona} nome={nome} /></Link>
}

/** Una voce che fa qualcosa senza lasciare la pagina. */
function Azione({ onClick, icona, nome }: { onClick: () => void; icona: LucideIcon; nome: string }) {
  return <button type="button" onClick={onClick} className={VOCE_PANNELLO}><Dentro icona={icona} nome={nome} /></button>
}

interface Props {
  espId: string
  config: ConfigEsperimento
  puoMisurare: boolean
  aperto: NomePannello | null
  onApri: (nome: NomePannello) => void
  onChiudi: () => void
  onScatta: () => void
}

/** Il contenuto dei pannelli della home: uno solo alla volta, nello stesso `Pannello`. */
export function PannelliHome({ espId, config, puoMisurare, aperto, onApri, onChiudi, onScatta }: Props) {
  // Il contenuto dell'ultimo pannello resta mentre quello si richiude.
  const [ultimo, setUltimo] = useState<NomePannello>(aperto ?? 'misura')
  if (aperto && aperto !== ultimo) setUltimo(aperto)
  const nome = aperto ?? ultimo

  const contenuti: Record<NomePannello, () => ReactNode> = {
    misura: () => <ScegliStrumento espId={espId} config={config} sostituisci />,
    dati: () => (
      <div className="flex flex-col gap-2">
        <Pagina to={percorsoDataset(espId)} icona={BarChart3} nome="Grafici" />
        <Azione onClick={() => onApri('ultime')} icona={Clock} nome="Ultime misure" />
        <Pagina to={percorsoEsporta(espId)} icona={FileDown} nome="Esporta Excel" />
      </div>
    ),
    ultime: () => <UltimeMisure espId={espId} config={config} />,
    diario: () => (
      <div className="flex flex-col gap-2">
        {puoMisurare && (
          <>
            <Pagina to={percorsoDiario(espId)} stato={{ nuova: true } satisfies ArrivoDiario} icona={Plus} nome="Nuova nota" />
            <Azione onClick={onScatta} icona={Camera} nome="Scatta una foto" />
          </>
        )}
        <Pagina to={percorsoDiario(espId)} icona={NotebookPen} nome="Diario" />
        <Pagina to={percorsoGalleria(espId)} icona={Images} nome="Galleria" />
      </div>
    ),
    laboratorio: () => <ElencoVoci voci={vociLaboratorio(espId)} etichetta="Strumenti di laboratorio" sostituisci />,
    altro: () => <ElencoVoci voci={vociAltro(espId)} etichetta="Configurazione" sostituisci />,
  }

  // Un lettore non misura: il pannello della misura per lui non si apre, nemmeno dalla cronologia.
  const visibile = aperto !== null && (aperto !== 'misura' || puoMisurare)
  return (
    <Pannello aperto={visibile} titolo={TITOLI[nome]} onChiudi={onChiudi}>
      {contenuti[nome]()}
    </Pannello>
  )
}
