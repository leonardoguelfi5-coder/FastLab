import { Droplets, Library, Scale, Settings, type LucideIcon } from 'lucide-react'
import { percorsoCatalogo, percorsoImpostazioni, percorsoPesatura, percorsoTaratura } from '@/lib/percorsi'

/** Una voce di menu: la stessa nel pannello della home e nella sua pagina. L'icona è solo decorativa. */
export interface VoceMenu { nome: string; icona: LucideIcon; to: string }

/** Gli strumenti di laboratorio. Ne compaiono solo di già costruiti: uno nuovo si aggiunge qui. */
export const vociLaboratorio = (espId: string): VoceMenu[] => [
  { nome: 'Pesatura', icona: Scale, to: percorsoPesatura(espId) },
  { nome: 'Taratura e stress idrico', icona: Droplets, to: percorsoTaratura(espId) },
]

/** Ciò che serve di rado: una sezione nuova si aggiunge qui. */
export const vociAltro = (espId: string): VoceMenu[] => [
  { nome: 'Impostazioni', icona: Settings, to: percorsoImpostazioni(espId) },
  { nome: 'Catalogo strumenti', icona: Library, to: percorsoCatalogo },
]
