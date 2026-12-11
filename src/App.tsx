import { BrowserRouter, Navigate, Outlet, Route, Routes } from 'react-router-dom'
import { RequireAuth } from '@/components/RequireAuth'
import { Accedi } from '@/pages/Accedi'
import { AdminInviti } from '@/pages/AdminInviti'
import { Catalogo } from '@/pages/Catalogo'
import { Dataset } from '@/pages/Dataset'
import { Diario } from '@/pages/Diario'
import { ElencoPiante } from '@/pages/ElencoPiante'
import { Esperimenti } from '@/pages/Esperimenti'
import { Esporta } from '@/pages/Esporta'
import { FineGiro } from '@/pages/FineGiro'
import { Foto } from '@/pages/Foto'
import { Altro } from '@/pages/Altro'
import { Laboratorio } from '@/pages/Laboratorio'
import { NuovaSessione } from '@/pages/pesatura/NuovaSessione'
import { Pesata } from '@/pages/pesatura/Pesata'
import { Pesatura } from '@/pages/pesatura/Pesatura'
import { Sessione } from '@/pages/pesatura/Sessione'
import { SessioneTaratura } from '@/pages/taratura/SessioneTaratura'
import { Taratura } from '@/pages/taratura/Taratura'
import { HomeEsperimento } from '@/pages/HomeEsperimento'
import { Impostazioni } from '@/pages/impostazioni/IndiceImpostazioni'
import { ImpostazioniSezione } from '@/pages/impostazioni/PaginaSezione'
import { MappaGiro } from '@/pages/MappaGiro'
import { MisuraPianta } from '@/pages/MisuraPianta'
import { ModificaMisura } from '@/pages/ModificaMisura'
import { NuovoEsperimento } from '@/pages/NuovoEsperimento'
import { Oggi } from '@/pages/Oggi'
import { Registrati } from '@/pages/Registrati'
import { SceltaStrumento } from '@/pages/SceltaStrumento'
import { SchedaPianta } from '@/pages/SchedaPianta'

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/accedi" element={<Accedi />} />
      <Route path="/registrati" element={<Registrati />} />

      <Route element={<RequireAuth><Outlet /></RequireAuth>}>
        <Route path="/" element={<Esperimenti />} />
        <Route path="/catalogo" element={<Catalogo />} />
        <Route path="/esperimenti/nuovo" element={<NuovoEsperimento />} />
        <Route path="/esperimenti/:espId" element={<HomeEsperimento />} />
        <Route path="/esperimenti/:espId/misura" element={<SceltaStrumento />} />
        <Route path="/esperimenti/:espId/misura/:strumentoId" element={<MappaGiro />} />
        {/* "fine" è un segmento fisso: vince sempre su `:piantaId` (e gli id delle piante sono uuid). */}
        <Route path="/esperimenti/:espId/misura/:strumentoId/fine" element={<FineGiro />} />
        <Route path="/esperimenti/:espId/misura/:strumentoId/:piantaId" element={<MisuraPianta />} />
        <Route path="/esperimenti/:espId/piante" element={<ElencoPiante />} />
        <Route path="/esperimenti/:espId/piante/:piantaId" element={<SchedaPianta />} />
        <Route path="/esperimenti/:espId/misure/:misuraId" element={<ModificaMisura />} />
        <Route path="/esperimenti/:espId/impostazioni" element={<Impostazioni />} />
        <Route path="/esperimenti/:espId/impostazioni/:sezione" element={<ImpostazioniSezione />} />
        <Route path="/esperimenti/:espId/oggi" element={<Oggi />} />
        <Route path="/esperimenti/:espId/dataset" element={<Dataset />} />
        <Route path="/esperimenti/:espId/esporta" element={<Esporta />} />
        <Route path="/esperimenti/:espId/diario" element={<Diario />} />
        <Route path="/esperimenti/:espId/foto" element={<Foto />} />
        <Route path="/esperimenti/:espId/altro" element={<Altro />} />
        <Route path="/esperimenti/:espId/laboratorio" element={<Laboratorio />} />
        {/* La Taratura (i vasi) prima della Pesatura; anche qui "nuova" è un segmento fisso, prima di `:sessioneId`. */}
        <Route path="/esperimenti/:espId/laboratorio/taratura" element={<Taratura />} />
        <Route path="/esperimenti/:espId/laboratorio/taratura/nuova" element={<NuovaSessione sezione="taratura" />} />
        <Route path="/esperimenti/:espId/laboratorio/taratura/:sessioneId/pesa/:fase" element={<Pesata />} />
        <Route path="/esperimenti/:espId/laboratorio/taratura/:sessioneId" element={<SessioneTaratura />} />
        <Route path="/esperimenti/:espId/laboratorio/pesatura" element={<Pesatura />} />
        {/* Anche "nuova" è un segmento fisso: va dichiarato prima di `:sessioneId`. */}
        <Route path="/esperimenti/:espId/laboratorio/pesatura/nuova" element={<NuovaSessione />} />
        <Route path="/esperimenti/:espId/laboratorio/pesatura/:sessioneId/pesa/:fase" element={<Pesata />} />
        <Route path="/esperimenti/:espId/laboratorio/pesatura/:sessioneId" element={<Sessione />} />
        <Route path="/admin/inviti" element={<AdminInviti />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <AppRoutes />
    </BrowserRouter>
  )
}
