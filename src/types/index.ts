export interface Producto {
  id: number;
  empresa_id: number;
  codigo: string;
  nombre: string;
  precio: number;
  costo: number;
  stock_actual: number;
  aplica_iva: boolean;
  porcentaje_iva: '0' | '2' | '3' | '4';
  activo: boolean;
}

export interface Cliente {
  id: number;
  empresa_id: number;
  tipo_identificacion?: string;
  identificacion: string;
  razon_social: string;
  email?: string;
  telefono?: string;
  direccion?: string;
}

export interface DetalleVenta {
  producto_id: number;
  codigo: string;
  nombre: string;
  cantidad: number;
  precio_unitario: number;
  descuento: number;
  subtotal: number;
  iva: number;
  total: number;
  costo_unitario: number;
  porcentaje_iva: string;
}

export interface Venta {
  id?: number;
  uuid?: string;
  numero_venta: string;
  empresa_id: number;
  caja_id: number;
  usuario_id: number;
  cliente_id: number;
  fecha_venta: string;
  subtotal: number;
  descuento: number;
  iva: number;
  total: number;
  bodega_id?: number;
  establecimiento_id?: number;
  punto_emision_id?: number;
  genera_factura?: boolean;
  estado: 'COMPLETADA' | 'ANULADA';
  detalles: DetalleVenta[];
  pagos?: PagoVenta[];
}

export interface PagoVenta {
  metodo_pago: 'EFECTIVO' | 'TARJETA' | 'TRANSFERENCIA' | 'CHEQUE' | 'CREDITO';
  monto: number;
  referencia?: string;
}

export interface ConfigPOS {
  empresa_id: number;
  caja_id: number;
  usuario_id: number;
  bodega_id: number;
  establecimiento_id?: number;
  punto_emision_id?: number;
  servidor_url: string;
  token_auth?: string;
  modo_offline: boolean;
}
