import { Routes, Route, Navigate } from 'react-router-dom';
import LoginPage from './pages/LoginPage';
import MenuAdminPage from './pages/MenuAdminPage';
import GestionUsuariosPage from './pages/GestionUsuariosPage';
import GestionProductosPage from './pages/GestionProductosPage';
import MenuAlmacenistaPage from './pages/MenuAlmacenistaPage';
import DashboardPage from './pages/DashboardPage';
import RutaProtegida from './components/RutaProtegida';
import GestionProveedoresPage from './pages/GestionProveedoresPage';
import GestionUbicacionesPage from './pages/GestionUbicacionesPage';
import GenerarQRPage from './pages/GenerarQRPage';
import EscannerPage from './pages/EscannerPage';
import ReportarDanoPage from './pages/ReportarDanoPage';
import MisReportesPage from './pages/MisReportesPage';
import UbicacionesAlmacenistaPage from './pages/UbicacionesAlmacenistaPage';
import SalidasPage from './pages/SalidasPage';
import InformeIAPage from './pages/InformeIAPage';
import NotFoundPage from './pages/NotFoundPage';
import AvisoSesion from './components/AvisoSesion';

function App() {
  return (
    <>
    <AvisoSesion />
    <Routes>
  <Route path="/" element={<Navigate to="/login" />} />
  <Route path="/login" element={<LoginPage />} />

  {/* Todo lo que está aquí dentro es solo para admin */}
  <Route element={<RutaProtegida rolPermitido="admin" />}>
    <Route path="/admin" element={<MenuAdminPage />} />
    <Route path="/usuarios" element={<GestionUsuariosPage />} />
    <Route path="/productos" element={<GestionProductosPage />} />
    <Route path="/proveedores" element={<GestionProveedoresPage />} />
    <Route path="/ubicaciones" element={<GestionUbicacionesPage />} />
    <Route path="/dashboard" element={<DashboardPage />} />
    <Route path="/ia" element={<InformeIAPage />} />
    <Route path="/qr" element={<GenerarQRPage />} />
    <Route path="/reportes" element={<MisReportesPage />} /> 
  </Route>

  {/* Todo lo que está aquí dentro es solo para almacenista */}
  <Route element={<RutaProtegida rolPermitido="almacenista" />}>
    <Route path="/almacenista" element={<MenuAlmacenistaPage />} />
    <Route path="/escanear" element={<EscannerPage />} />
    <Route path="/reportar" element={<ReportarDanoPage />} />
    <Route path="/mis-reportes" element={<MisReportesPage />} />
    <Route path="/ubicacion" element={<UbicacionesAlmacenistaPage />} />
    <Route path="/salidas" element={<SalidasPage />} />
  </Route>

  {/* Cualquier dirección que no coincida con las de arriba */}
  <Route path="*" element={<NotFoundPage />} />
</Routes>
    </>
  );
}

export default App;