import { useState } from 'react';
import { usePOSStore } from '../store/posStore';
import type { ConfigPOS } from '../types';
import { toast } from '../store/toastStore';
import { apiService } from '../services/apiService';

export default function ConfigScreen() {
  const setConfig = usePOSStore((state) => state.setConfig);
  const currentConfig = usePOSStore((state) => state.config);
  
  const [formData, setFormData] = useState<ConfigPOS>(() => currentConfig ?? {
    empresa_id: 0,
    caja_id: 0,
    usuario_id: 0,
    bodega_id: 0,
    establecimiento_id: undefined,
    punto_emision_id: undefined,
    servidor_url: 'http://localhost:8000',
    modo_offline: false,
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if ([formData.empresa_id, formData.caja_id, formData.usuario_id, formData.bodega_id]
      .some((value) => !Number.isInteger(value) || value <= 0)) {
      toast.error('Empresa, caja, usuario y bodega deben tener IDs válidos.');
      return;
    }
    if (Boolean(formData.establecimiento_id) !== Boolean(formData.punto_emision_id)) {
      toast.error('Establecimiento y punto de emisión deben configurarse juntos.');
      return;
    }
    
    // Guardar configuración
    if (window.electron?.config?.set) {
      await window.electron.config.set('pos_config', formData);
    } else {
      // En desarrollo web, guardar en localStorage
      localStorage.setItem('pos_config', JSON.stringify(formData));
    }
    setConfig(formData);
    apiService.setBaseURL(formData.servidor_url);
    apiService.setEmpresaId(formData.empresa_id);
    toast.success('Configuración guardada correctamente');
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value, type, checked } = e.target;
    const isOptionalFiscalId = name === 'establecimiento_id' || name === 'punto_emision_id';
    setFormData((prev) => ({
      ...prev,
      [name]: type === 'checkbox'
        ? checked
        : type === 'number'
          ? (value === '' ? (isOptionalFiscalId ? undefined : 0) : parseInt(value, 10))
          : value,
    }));
  };

  const idFields = [
    { name: 'empresa_id', label: 'Empresa', required: true },
    { name: 'caja_id', label: 'Caja', required: true },
    { name: 'usuario_id', label: 'Usuario', required: true },
    { name: 'bodega_id', label: 'Bodega', required: true },
    { name: 'establecimiento_id', label: 'Establecimiento', required: false },
    { name: 'punto_emision_id', label: 'Punto de emisión', required: false },
  ] as const;

  return (
    <main className="min-h-screen bg-[#f4f7fb] px-4 py-8 text-slate-900 sm:py-12">
      <div className="mx-auto max-w-3xl">
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-blue-700">FacturaOF1 · Punto de venta</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight">Configuración de caja</h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">Ingresa los identificadores asignados a esta caja. Los datos fiscales se configuran juntos cuando se emiten comprobantes desde el POS.</p>

        <form onSubmit={handleSubmit} className="mt-7 space-y-5">
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
            <h2 className="text-lg font-semibold">Caja y emisión</h2>
            <p className="mt-1 text-sm text-slate-500">Los cuatro primeros identificadores son obligatorios.</p>
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              {idFields.map((field) => (
                <div key={field.name}>
                  <label htmlFor={field.name} className="mb-1.5 block text-sm font-medium text-slate-700">ID de {field.label}{field.required ? ' *' : ' (opcional)'}</label>
                  <input id={field.name} type="number" name={field.name} value={formData[field.name] ?? ''} onChange={handleChange} required={field.required} min="1" className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-blue-600 focus:ring-4 focus:ring-blue-100" />
                </div>
              ))}
            </div>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
            <h2 className="text-lg font-semibold">Conexión</h2>
            <p className="mt-1 text-sm text-slate-500">La URL debe apuntar al servidor de FacturaOF1 asignado a esta instalación.</p>
            <label htmlFor="servidor_url" className="mb-1.5 mt-5 block text-sm font-medium text-slate-700">URL del servidor</label>
            <input id="servidor_url" type="url" name="servidor_url" value={formData.servidor_url} onChange={handleChange} placeholder="https://..." required className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-blue-600 focus:ring-4 focus:ring-blue-100" />
            <label className="mt-5 flex cursor-pointer items-start gap-3 rounded-xl bg-slate-50 p-4">
              <input type="checkbox" name="modo_offline" checked={formData.modo_offline} onChange={handleChange} className="mt-0.5 h-4 w-4 rounded border-slate-300 text-blue-600" />
              <span><span className="block text-sm font-semibold text-slate-800">Iniciar en modo offline</span><span className="mt-1 block text-xs leading-5 text-slate-500">Las ventas se guardarán localmente para sincronizarlas cuando vuelva la conexión.</span></span>
            </label>
          </section>

          <div className="sticky bottom-0 z-10 flex justify-end border-t border-slate-200 bg-[#f4f7fb]/95 py-3 backdrop-blur"><button type="submit" className="w-full rounded-xl bg-blue-700 px-6 py-3 text-sm font-semibold text-white shadow-sm hover:bg-blue-800 sm:w-auto">Guardar configuración</button></div>
        </form>
      </div>
    </main>
  );
}
