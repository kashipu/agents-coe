import { Agent } from '@mastra/core/agent';
import { Memory } from '@mastra/memory';
import { leerProductoTool } from '../../tools/leer-producto';
import { listarProductosTool } from '../../tools/listar-productos';
import { SYSTEM_PROMPT } from './system-prompt';

export const vozTonoAgent = new Agent({
  id: 'voz-tono-agent',
  name: 'Voz y Tono Agent',
  description:
    'Copywriter conversacional que aplica el manual de voz y tono de Banco de Bogotá',
  instructions: SYSTEM_PROMPT,
  model: 'google/gemini-2.5-flash',
  tools: { leerProductoTool, listarProductosTool },
  memory: new Memory({
    options: {
      lastMessages: 20,
    },
  }),
});
