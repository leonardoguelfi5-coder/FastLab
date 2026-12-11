import { useParams } from 'react-router-dom'
import { AppShell } from '@/components/AppShell'
import { ElencoVoci } from '@/components/ElencoVoci'
import { percorsoHome } from '@/lib/percorsi'
import { vociLaboratorio } from '@/lib/voci'

/** Il Laboratorio: le stesse voci del pannello della home. */
export function Laboratorio() {
  const { espId = '' } = useParams()

  return (
    <AppShell titolo="Laboratorio" indietro={percorsoHome(espId)} nav={espId}>
      <ElencoVoci voci={vociLaboratorio(espId)} etichetta="Strumenti di laboratorio" />
    </AppShell>
  )
}
