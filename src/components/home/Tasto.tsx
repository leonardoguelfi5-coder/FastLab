import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import type { LucideIcon } from 'lucide-react'

export const TASTO = 'relative flex min-h-[108px] flex-col items-start justify-between gap-2.5 rounded-3xl bg-carta-ombra p-4 text-left font-[700] text-grafite transition-transform active:scale-[.97] motion-reduce:active:scale-100'

export interface Avviso {
  /** Con 0 non si mostra nulla. */
  quanti: number
  /** Lo stesso avviso a parole: il colore da solo non basta. */
  testo: string
}

type Props = { nome: string; icona: LucideIcon; children?: ReactNode; avviso?: Avviso } & ({ to: string; stato?: unknown } | { onClick: () => void })

/**
 * Un tasto grande della home. Con `to` apre una pagina; con `onClick` apre un pannello (più scelte). L'icona è solo
 * decorativa. `children` è il segno di un avviso, in alto a destra.
 */
export function Tasto({ nome, icona: Icona, children, avviso, ...azione }: Props) {
  const contenuto = (
    <>
      <Icona aria-hidden className="size-7 text-inchiostro" />
      <span>{nome}</span>
      {children}
      {avviso && avviso.quanti > 0 && (
        <>
          <span aria-hidden="true" className="absolute top-3 right-3 flex h-6 min-w-6 items-center justify-center rounded-full bg-attenzione px-1.5 text-sm font-[700] text-foglio tabular-nums">
            {avviso.quanti}
          </span>
          <span className="sr-only">{avviso.testo}</span>
        </>
      )}
    </>
  )
  return 'to' in azione
    ? <Link to={azione.to} state={azione.stato} className={TASTO}>{contenuto}</Link>
    : <button type="button" aria-haspopup="dialog" onClick={azione.onClick} className={TASTO}>{contenuto}</button>
}
