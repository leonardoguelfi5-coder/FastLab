import { useId } from 'react'
import { TASTO } from '@/components/home/Tasto'
import { IconaStrumento } from '@/components/IconaTonda'
import type { Strumento } from '@/domain/tipi'
import { cn } from '@/lib/utils'

/**
 * Uno strumento in Oggi, come tasto grande: icona, nome e il progresso (o da quanto non si misura). Un tocco avvia la
 * misura. La riga del progresso c'è sempre, anche vuota: il tasto non cambia altezza quando i dati arrivano.
 */
export function TastoStrumento({ strumento, testo, onScegli }: { strumento: Strumento; testo: string; onScegli: () => void }) {
  const idTesto = useId()
  return (
    // Il nome del pulsante è quello dello strumento; il progresso (nascosto al nome) ne è la descrizione.
    <button type="button" onClick={onScegli} aria-describedby={idTesto} className={cn(TASTO, 'w-full')}>
      <IconaStrumento emoji={strumento.icona} />
      <span className="flex w-full min-w-0 flex-col">
        <span className="break-words">{strumento.nome}</span>
        <span id={idTesto} aria-hidden className="min-h-[1.3em] text-sm font-normal text-grafite-tenue tabular-nums">{testo}</span>
      </span>
    </button>
  )
}
