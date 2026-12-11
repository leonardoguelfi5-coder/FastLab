import { useNavigate } from 'react-router-dom'
import type { RigaStrumento } from '@/domain/giro'
import { percorsoFineGiro, percorsoMappaGiro, percorsoMisuraPianta } from '@/lib/percorsi'
import { useCampoStore } from '@/store/campo'

interface Opzioni { replace?: boolean }

/**
 * Fa partire la misura di uno strumento, ricordandolo come ultimo scelto (la home ne mostra il giro in corso):
 * `avvia` apre la mappa delle piante, `riprendi` va dritto alla prima pianta da misurare. Se non ne restano, tutte e
 * due portano alla fine del giro. Comune a "Nuova misura" e a Oggi.
 */
export function useAvviaMisura(espId: string) {
  const navigate = useNavigate()
  const setStrumento = useCampoStore(s => s.setStrumento)

  const parti = ({ strumento, prossima }: RigaStrumento, verso: (piantaId: string) => string, opzioni?: Opzioni) => {
    setStrumento(espId, strumento.id)
    void navigate(prossima ? verso(prossima.id) : percorsoFineGiro(espId, strumento.id), opzioni)
  }

  return {
    avvia: (riga: RigaStrumento, opzioni?: Opzioni) => parti(riga, () => percorsoMappaGiro(espId, riga.strumento.id), opzioni),
    riprendi: (riga: RigaStrumento, opzioni?: Opzioni) =>
      parti(riga, piantaId => percorsoMisuraPianta(espId, riga.strumento.id, piantaId), opzioni),
  }
}
