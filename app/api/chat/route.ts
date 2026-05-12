import { NextRequest } from 'next/server';
import { vozTonoAgent } from '@/mastra/agents/voz-tono/agent';
import {
  construirContextoSidebar,
  type EstadoSidebar,
} from '@/lib/contexto-sidebar';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type ChatBody = {
  mensaje: string;
  estadoSidebar?: EstadoSidebar;
  threadId?: string;
};

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as ChatBody;
    const { mensaje, estadoSidebar, threadId } = body;

    if (!mensaje || typeof mensaje !== 'string') {
      return Response.json({ error: 'mensaje requerido' }, { status: 400 });
    }

    const contextoMsg = estadoSidebar
      ? construirContextoSidebar(estadoSidebar)
      : null;

    const messages: Array<{ role: 'user' | 'system'; content: string }> = [];
    if (contextoMsg) {
      messages.push({ role: 'system', content: contextoMsg });
    }
    messages.push({ role: 'user', content: mensaje });

    const result = await vozTonoAgent.generate(messages, {
      memory: threadId
        ? { thread: threadId, resource: 'web-user' }
        : undefined,
    });

    return Response.json({ texto: result.text });
  } catch (e) {
    const err = e instanceof Error ? e.message : 'Error interno';
    console.error('[/api/chat] error:', e);
    return Response.json({ error: err }, { status: 500 });
  }
}
