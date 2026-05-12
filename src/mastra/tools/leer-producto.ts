import { createTool } from '@mastra/core/tools';
import { z } from 'zod';
import { leerProductoCompleto } from '../../lib/productos';

export const leerProductoTool = createTool({
  id: 'leer-producto',
  description: `Lee la ficha completa de un producto del banco. Úsala cuando necesites conocer la audiencia, tono específico, mensajes clave o restricciones del producto sobre el cual estás generando copy.`,
  inputSchema: z.object({
    productoId: z.string().describe('ID del producto a leer (ej: cdt, tarjeta-credito)'),
  }),
  outputSchema: z.object({
    encontrado: z.boolean(),
    contenido: z.string().optional(),
  }),
  execute: async (inputData) => {
    const contenido = leerProductoCompleto(inputData.productoId);
    if (!contenido) {
      return { encontrado: false };
    }
    return { encontrado: true, contenido };
  },
});
