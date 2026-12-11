import { useParams } from 'react-router-dom'
import { AppShell } from '@/components/AppShell'
import { ElencoVoci } from '@/components/ElencoVoci'
import { percorsoHome } from '@/lib/percorsi'
import { vociAltro } from '@/lib/voci'

/** Altro: le stesse voci del pannello della home. */
export function Altro() {
  const { espId = '' } = useParams()

  return (
    <AppShell titolo="Altro" indietro={percorsoHome(espId)} nav={espId}>
      <ElencoVoci voci={vociAltro(espId)} etichetta="Configurazione" />
    </AppShell>
  )
}
