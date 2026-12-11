import { ChevronRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import type { VoceMenu } from '@/lib/voci'

/** L'aspetto di una voce grande: per i link di `ElencoVoci` e per le voci dei pannelli che sono pulsanti. */
export const VOCE_PANNELLO = 'flex min-h-[60px] w-full items-center gap-3 rounded-2xl bg-carta-ombra px-4 py-3 text-left font-[600] text-grafite transition-transform active:scale-[.98] motion-reduce:active:scale-100 [&_svg]:size-5 [&_svg]:shrink-0 [&>svg:first-child]:text-inchiostro [&>svg:last-child]:text-grafite-tenue'

/** Le voci una sotto l'altra. In un pannello `sostituisci`: tornando indietro non si ritrova il pannello aperto. */
export function ElencoVoci({ voci, etichetta, sostituisci }: { voci: VoceMenu[]; etichetta: string; sostituisci?: boolean }) {
  return (
    <nav aria-label={etichetta} className="flex flex-col gap-2">
      {voci.map(({ nome, icona: Icona, to }) => (
        <Link key={nome} to={to} replace={sostituisci} className={VOCE_PANNELLO}>
          <Icona aria-hidden />
          <span className="flex-1">{nome}</span>
          <ChevronRight aria-hidden />
        </Link>
      ))}
    </nav>
  )
}
