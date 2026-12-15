import { useState, type ReactNode } from 'react'
import { Camera, Images } from 'lucide-react'
import { VOCE_PANNELLO } from '@/components/ElencoVoci'
import { Pannello } from '@/components/Pannello'

export type NomePannelloPianta = 'valori' | 'storia' | 'dati' | 'foto'

const TITOLI: Record<NomePannelloPianta, string> = { valori: 'Ultimi valori', storia: 'Storia', dati: 'Dati pianta', foto: 'Foto' }

interface Props {
  aperto: NomePannelloPianta | null
  onChiudi: () => void
  /** Un lettore non aggiunge foto: quel pannello non si apre, nemmeno dalla cronologia. */
  puoMisurare: boolean
  valori: () => ReactNode
  storia: () => ReactNode
  dati: () => ReactNode
  onScatta: () => void
  onGalleria: () => void
}

/** I pannelli della scheda pianta: uno solo alla volta, nello stesso `Pannello`. */
export function PannelliPianta({ aperto, onChiudi, puoMisurare, valori, storia, dati, onScatta, onGalleria }: Props) {
  // Il contenuto dell'ultimo pannello resta mentre quello si richiude.
  const [ultimo, setUltimo] = useState<NomePannelloPianta>(aperto ?? 'valori')
  if (aperto && aperto !== ultimo) setUltimo(aperto)
  const nome = aperto ?? ultimo

  const contenuti: Record<NomePannelloPianta, () => ReactNode> = {
    valori,
    storia,
    dati,
    foto: () => (
      <div className="flex flex-col gap-2">
        <button type="button" className={VOCE_PANNELLO} onClick={onScatta}>
          <Camera aria-hidden />
          <span className="flex-1">Scatta</span>
        </button>
        <button type="button" className={VOCE_PANNELLO} onClick={onGalleria}>
          <Images aria-hidden />
          <span className="flex-1">Dalla galleria</span>
        </button>
      </div>
    ),
  }

  const visibile = aperto !== null && (aperto !== 'foto' || puoMisurare)
  return (
    <Pannello aperto={visibile} titolo={TITOLI[nome]} onChiudi={onChiudi}>
      {contenuti[nome]()}
    </Pannello>
  )
}
