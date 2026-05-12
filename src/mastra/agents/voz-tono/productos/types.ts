export type ProductoMeta = {
  id: string;
  nombre: string;
  categoria: string;
  activo: boolean;
};

export type Producto = {
  meta: ProductoMeta;
  contenido: string;
};
