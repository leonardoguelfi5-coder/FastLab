import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import type { LucideIcon } from 'lucide-react'

const TASTO = 'relative flex min-h-[108px] flex-col items-start justify-between gap-2.5 rounded-3xl bg-carta-ombra p-4 text-left font-[700] text-grafite transition-transform active:scale-[.97] motion-reduce:active:scale-100'

type Props = { nome: string; icona: LucideIcon; children?: ReactNode } & ({ to: string } | { onClick: () => void })

/**
 * Un tasto grande della home. Con `to` apre una pagina; con `onClick` apre un pannello (più scelte). L'icona è solo
 * decorativa. `children` è il segno di un avviso, in alto a destra.
 */
export function Tasto({ nome, icona: Icona, children, ...azione }: Props) {
  const contenuto = (
    <>
      <Icona aria-hidden className="size-7 text-inchiostro" />
      <span>{nome}</span>
      {children}
    </>
  )
  return 'to' in azione
    ? <Link to={azione.to} className={TASTO}>{contenuto}</Link>
    : <button type="button" aria-haspopup="dialog" onClick={azione.onClick} className={TASTO}>{contenuto}</button>
}
