import { useEffect } from 'react';
import { Routes, Route, Navigate, NavLink } from 'react-router-dom';
import { usePOSStore } from './store/posStore';
import { syncService } from './services/syncService';
import POSScreen from './pages/POSScreen';
import ConfigScreen from './pages/ConfigScreen';
import VentasHistorial from './pages/VentasHistorial';
import ToastContainer from './components/ToastContainer';
import { apiService } from './services/apiService';

function App() {
  const config = usePOSStore((state) => state.config);
  const modoOffline = usePOSStore((state) => state.modoOffline);
  const sincronizando = usePOSStore((state) => state.sincronizando);
  const pendienteSync = usePOSStore((state) => state.pendienteSync);
  const deadLetterSync = usePOSStore((state) => state.deadLetterSync);

  const reintentarDeadLetter = async () => {
    if (!window.electron?.sync?.reintentarDeadLetter) return;
    const result = await window.electron.sync.reintentarDeadLetter();
    if (result?.success) {
      await syncService.sincronizarAhora();
    }
  };

  useEffect(() => {
    // Cargar configuración al iniciar
    const loadConfig = async () => {
      if (window.electron?.config?.get) {
        // En Electron
        const result = await window.electron.config.get('pos_config');
        if (result.value) {
          if (result.value.servidor_url) apiService.setBaseURL(result.value.servidor_url);
          apiService.setEmpresaId(result.value.empresa_id);
          usePOSStore.getState().setConfig(result.value);
        }
      } else {
        // En desarrollo web, cargar de localStorage
        const savedConfig = localStorage.getItem('pos_config');
        if (savedConfig) {
          const parsed = JSON.parse(savedConfig);
          if (parsed.servidor_url) apiService.setBaseURL(parsed.servidor_url);
          apiService.setEmpresaId(parsed.empresa_id);
          usePOSStore.getState().setConfig(parsed);
        }
      }
    };

    loadConfig();

    // Iniciar sincronización automática solo si hay electron
    if (window.electron) {
      syncService.startAutoSync();
    }

    return () => {
      if (window.electron) {
        syncService.stopAutoSync();
      }
    };
  }, []);

  // Si no hay configuración, mostrar pantalla de configuración
  if (!config) {
    return (
      <>
        <ConfigScreen />
        <ToastContainer />
      </>
    );
  }

  return (
    <>
    <div className="min-h-screen bg-[#f4f7fb]">
      {/* Barra de estado */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-[#10243a] px-4 py-3 text-white">
        <div className="flex items-center gap-4">
          <div><p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-sky-300">FacturaOF1 · Punto de venta</p><h1 className="text-lg font-semibold">Caja {config.caja_id}</h1></div>
          <span className="rounded-full border border-white/15 px-3 py-1 text-xs text-slate-200">Empresa #{config.empresa_id}</span>
        </div>
        
        <div className="flex items-center gap-4">
          {/* Indicador de sincronización */}
          {sincronizando && (
            <div className="flex items-center gap-2">
              <div className="animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full" />
              <span className="text-sm">Sincronizando...</span>
            </div>
          )}

          {/* Pendientes de sincronización */}
          {pendienteSync > 0 && (
            <div className="bg-yellow-500 px-3 py-1 rounded-full text-sm font-semibold">
              {pendienteSync} pendientes
            </div>
          )}
          {deadLetterSync > 0 && (
            <button
              type="button"
              className="bg-red-600 px-3 py-1 rounded-full text-sm font-semibold hover:bg-red-700"
              title="Requieren revisión o reintento manual"
              onClick={reintentarDeadLetter}
            >
              {deadLetterSync} errores · reintentar
            </button>
          )}

          {/* Modo offline/online */}
          <div className={`flex items-center gap-2 px-3 py-1 rounded-full ${
            modoOffline ? 'bg-red-500' : 'bg-green-500'
          }`}>
            <div className={`w-2 h-2 rounded-full ${
              modoOffline ? 'bg-white' : 'bg-white animate-pulse'
            }`} />
            <span className="text-sm font-semibold">
              {modoOffline ? 'OFFLINE' : 'ONLINE'}
            </span>
          </div>
        </div>
      </div>

      <nav aria-label="Navegación del punto de venta" className="flex flex-wrap gap-2 border-b border-slate-200 bg-white px-4 py-2 text-sm font-medium">
        {[{ to: '/', label: 'Nueva venta' }, { to: '/ventas', label: 'Historial' }, { to: '/config', label: 'Configuración' }].map((item) => <NavLink key={item.to} to={item.to} end className={({ isActive }) => `rounded-lg px-3 py-2 transition ${isActive ? 'bg-blue-50 text-blue-800' : 'text-slate-600 hover:bg-slate-50 hover:text-slate-950'}`}>{item.label}</NavLink>)}
      </nav>

      {/* Rutas */}
      <Routes>
        <Route path="/" element={<POSScreen />} />
        <Route path="/config" element={<ConfigScreen />} />
        <Route path="/ventas" element={<VentasHistorial />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </div>
    <ToastContainer />
    </>
  );
}

export default App;
