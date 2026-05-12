import type { Producto } from './types';
import { cdt } from './cdt';
import { tarjetaCredito } from './tarjeta-credito';
import { cuentaAhorros } from './cuenta-ahorros';

export const PRODUCTOS: Record<string, Producto> = {
  [cdt.meta.id]: cdt,
  [tarjetaCredito.meta.id]: tarjetaCredito,
  [cuentaAhorros.meta.id]: cuentaAhorros,
};

export type { Producto, ProductoMeta } from './types';
