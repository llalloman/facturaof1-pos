import { useState, useEffect, useRef, useCallback } from 'react';
import { usePOSStore } from '../store/posStore';
import ProductList from '../components/ProductList';
import Cart from '../components/Cart';
import PaymentModal from '../components/PaymentModal';
import ClientSelector from '../components/ClientSelector';
import { toast } from '../store/toastStore';

export default function POSScreen() {
  const config = usePOSStore((state) => state.config);
  const items = usePOSStore((state) => state.items);
  const cliente = usePOSStore((state) => state.cliente);
  const agregarItem = usePOSStore((state) => state.agregarItem);
  const limpiarCarrito = usePOSStore((state) => state.limpiarCarrito);
  
  const [codigoBarras, setCodigoBarras] = useState('');
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [showClientSelector, setShowClientSelector] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  // ── Keyboard shortcuts ──
  const handleKeyDown = useCallback((e: KeyboardEvent) => {
    // Don't handle shortcuts when typing in an input/textarea (except F-keys)
    const target = e.target as HTMLElement;
    const isInput = target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT';

    switch (e.key) {
      case 'F1':
        // F1 — Focus barcode/search input
        e.preventDefault();
        inputRef.current?.focus();
        inputRef.current?.select();
        break;

      case 'F2':
      case 'F12':
        // F2 / F12 — Open payment modal
        e.preventDefault();
        if (items.length > 0 && cliente) {
          setShowPaymentModal(true);
        } else if (items.length === 0) {
          toast.warning('No hay productos en el carrito');
        } else {
          toast.warning('Debe seleccionar un cliente');
          setShowClientSelector(true);
        }
        break;

      case 'F4':
        // F4 — Select/change client
        e.preventDefault();
        setShowClientSelector(true);
        break;

      case 'F5':
        // F5 — New sale (clear cart)
        e.preventDefault();
        if (items.length > 0) {
          if (window.confirm('¿Desea limpiar la venta actual?')) {
            limpiarCarrito();
            toast.info('Venta limpiada');
          }
        }
        break;

      case 'Escape':
        // Escape — Close modals
        e.preventDefault();
        if (showPaymentModal) setShowPaymentModal(false);
        else if (showClientSelector) setShowClientSelector(false);
        else inputRef.current?.focus();
        break;

      case '+':
      case '=':
        // + — Increase last item quantity
        if (!isInput && items.length > 0) {
          e.preventDefault();
          const last = items[items.length - 1];
          usePOSStore.getState().actualizarCantidad(last.producto_id, last.cantidad + 1);
        }
        break;

      case '-':
        // − — Decrease last item quantity
        if (!isInput && items.length > 0) {
          e.preventDefault();
          const last = items[items.length - 1];
          usePOSStore.getState().actualizarCantidad(last.producto_id, last.cantidad - 1);
        }
        break;

      case 'Delete':
        // Delete — Remove last item
        if (!isInput && items.length > 0) {
          e.preventDefault();
          const last = items[items.length - 1];
          usePOSStore.getState().eliminarItem(last.producto_id);
        }
        break;
    }
  }, [items, cliente, showPaymentModal, showClientSelector, limpiarCarrito]);

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown]);

  useEffect(() => {
    // Enfocar el input al cargar
    inputRef.current?.focus();
  }, []);

  const handleCodigoBarras = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!codigoBarras.trim()) return;

    try {
      // Buscar producto por código
      const buscarPorCodigo = window.electron?.productos.buscarPorCodigo;
      if (!buscarPorCodigo) {
        toast.warning('El escáner de códigos está disponible en la aplicación de escritorio. Usa la lista de productos.');
        return;
      }
      const result = await buscarPorCodigo({
        codigo: codigoBarras,
        empresaId: config?.empresa_id,
      });

      if (result.success && result.producto) {
        agregarItem(result.producto, 1);
        setCodigoBarras('');
        inputRef.current?.focus();
      } else {
        toast.warning('Producto no encontrado');
      }
    } catch (error) {
      console.error('Error buscando producto:', error);
      toast.error('Error buscando el producto');
    }
  };

  const handleFinalizarVenta = () => {
    if (items.length === 0) {
      toast.warning('No hay productos en el carrito');
      return;
    }

    if (!cliente) {
      toast.warning('Debe seleccionar un cliente');
      setShowClientSelector(true);
      return;
    }

    setShowPaymentModal(true);
  };

  return (
    <div className="relative flex min-h-[calc(100vh-150px)] flex-col lg:h-[calc(100vh-150px)] lg:min-h-0 lg:flex-row lg:pb-8">
      {/* Panel izquierdo - Búsqueda y productos */}
      <div className="flex min-h-[420px] min-w-0 flex-1 flex-col space-y-4 p-4 lg:min-h-0">
        {/* Búsqueda por código de barras */}
        <form onSubmit={handleCodigoBarras} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <label htmlFor="codigo-barras" className="mb-2 block text-sm font-semibold text-slate-700">Buscar producto por código</label>
          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              id="codigo-barras"
              ref={inputRef}
              type="text"
              value={codigoBarras}
              onChange={(e) => setCodigoBarras(e.target.value)}
              placeholder="Escanea o ingresa código de barras..."
              className="min-w-0 flex-1 rounded-xl border border-slate-300 px-4 py-3 text-base outline-none focus:border-blue-600 focus:ring-4 focus:ring-blue-100"
              autoFocus
            />
            <button
              type="submit"
              className="rounded-xl bg-blue-700 px-6 py-3 font-semibold text-white transition-colors hover:bg-blue-800"
            >
              Buscar
            </button>
          </div>
        </form>

        {/* Lista de productos */}
        <div className="min-h-[300px] flex-1 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <ProductList />
        </div>
      </div>

      {/* Panel derecho - Carrito y totales */}
      <div className="flex min-h-[360px] w-full flex-col border-t border-slate-200 bg-white shadow-sm lg:min-h-0 lg:w-[400px] lg:border-l lg:border-t-0">
        {/* Cliente seleccionado */}
        <div className="p-4 border-b border-gray-200">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium text-gray-600">Cliente:</span>
            <button
              onClick={() => setShowClientSelector(true)}
              className="text-sm text-blue-600 hover:text-blue-700 font-medium"
            >
              {cliente ? 'Cambiar' : 'Seleccionar'}
            </button>
          </div>
          {cliente ? (
            <div className="text-sm">
              <p className="font-semibold text-gray-800">{cliente.razon_social}</p>
              <p className="text-gray-600">{cliente.identificacion}</p>
            </div>
          ) : (
            <p className="text-sm text-gray-500 italic">Ningún cliente seleccionado</p>
          )}
        </div>

        {/* Carrito */}
        <div className="min-h-[180px] flex-1 overflow-y-auto">
          <Cart />
        </div>

        {/* Botón finalizar venta */}
        <div className="p-4 border-t border-gray-200">
          <button
            onClick={handleFinalizarVenta}
            disabled={items.length === 0}
            className="w-full rounded-xl bg-emerald-700 px-6 py-4 text-lg font-bold text-white transition-colors hover:bg-emerald-800 disabled:cursor-not-allowed disabled:bg-slate-300"
          >
            Cobrar <span className="hidden sm:inline">(F2)</span>
          </button>
        </div>
      </div>

      {/* Barra de atajos de teclado */}
      <div className="flex flex-wrap gap-x-4 gap-y-1 bg-[#10243a] px-4 py-2 text-xs text-slate-200 lg:absolute lg:bottom-0 lg:left-0 lg:right-0">
        <span><kbd className="bg-gray-700 px-1 rounded">F1</kbd> Buscar</span>
        <span><kbd className="bg-gray-700 px-1 rounded">F2</kbd> Cobrar</span>
        <span><kbd className="bg-gray-700 px-1 rounded">F4</kbd> Cliente</span>
        <span><kbd className="bg-gray-700 px-1 rounded">F5</kbd> Nueva venta</span>
        <span><kbd className="bg-gray-700 px-1 rounded">+/-</kbd> Cantidad</span>
        <span><kbd className="bg-gray-700 px-1 rounded">Del</kbd> Eliminar</span>
        <span><kbd className="bg-gray-700 px-1 rounded">Esc</kbd> Cerrar</span>
      </div>

      {/* Modales */}
      {showPaymentModal && (
        <PaymentModal onClose={() => setShowPaymentModal(false)} />
      )}

      {showClientSelector && (
        <ClientSelector onClose={() => setShowClientSelector(false)} />
      )}
    </div>
  );
}
