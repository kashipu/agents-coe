import {
  PRODUCTOS,
  type ProductoMeta,
} from '../mastra/agents/voz-tono/productos';

export type { ProductoMeta };

export function listarProductos(): ProductoMeta[] {
  return Object.values(PRODUCTOS)
    .filter((p) => p.meta.activo !== false)
    .map((p) => p.meta);
}

export function leerProductoCompleto(id: string): string | null {
  const producto = PRODUCTOS[id];
  return producto ? producto.contenido : null;
}
