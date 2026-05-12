import { createTool } from '@mastra/core/tools';
import { z } from 'zod';
import { listarProductos } from '../../lib/productos';

export const listarProductosTool = createTool({
  id: 'listar-productos',
  description: `Lista los productos del banco disponibles para generar copy. Úsala cuando el usuario pregunte qué productos hay, o cuando necesites ayudarle a elegir uno.`,
  inputSchema: z.object({}),
  outputSchema: z.object({
    productos: z.array(
      z.object({
        id: z.string(),
        nombre: z.string(),
        categoria: z.string(),
      })
    ),
  }),
  execute: async () => {
    return {
      productos: listarProductos().map(({ id, nombre, categoria }) => ({
        id,
        nombre,
        categoria,
      })),
    };
  },
});
