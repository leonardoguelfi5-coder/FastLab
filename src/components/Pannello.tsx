import type { ReactNode } from 'react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog'

interface PannelloProps {
  aperto: boolean
  titolo: string
  /** "Chiudi", un tocco fuori o Esc. */
  onChiudi: () => void
  children: ReactNode
}

/**
 * Il pannello che sale dal basso, uno solo per tutta l'app: titolo, contenuto e "Chiudi" in fondo, a portata di
 * pollice. Il focus entra nel pannello e alla chiusura torna al tasto che l'ha aperto.
 */
export function Pannello({ aperto, titolo, onChiudi, children }: PannelloProps) {
  return (
    <Dialog open={aperto} onOpenChange={ancora => { if (!ancora) onChiudi() }}>
      <DialogContent posizione="basso" showCloseButton={false} className="gap-3">
        <DialogTitle>{titolo}</DialogTitle>
        {children}
        <Button type="button" variant="ghost" size="lg" className="w-full" onClick={onChiudi}>Chiudi</Button>
      </DialogContent>
    </Dialog>
  )
}
