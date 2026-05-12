# Agente 1: Voz y Tono — Implementación Conversacional

> **Stack:** Mastra + Gemini + Memory + Tool para productos
> **Interfaz:** Chat principal + Right sidebar con controles opcionales
> **Productos:** Un archivo `.md` por producto

---

## 1. Concepto

El agente es **un copywriter conversacional** que el diseñador usa como un colaborador, no como un formulario.

- El usuario conversa libremente.
- El sidebar tiene controles opcionales (producto, variantes, caracteres, tipo pieza). Si los configura, el agente los respeta. Si no, conversa sin esas restricciones o pregunta cuando hace falta.
- El agente es **conciso**: no sobre-explica, pregunta cuando falta info crítica, entrega lo que pidan sin adornos.
- El agente **recuerda** lo que se ha hablado en la sesión.

---

## 2. Arquitectura

```
┌──────────────────────────────────────────────────────────┐
│  UI Next.js                                              │
│  ┌──────────────────────────┬────────────────────────┐   │
│  │                          │  RIGHT SIDEBAR         │   │
│  │   CHAT                   │                        │   │
│  │   - Mensajes              │  Producto: [select]   │   │
│  │   - Tarjetas variantes    │  Tipo pieza: [opt]    │   │
│  │   - Input                 │  N° variantes: 1-5    │   │
│  │                          │  Max caracteres: ___   │   │
│  │                          │                        │   │
│  └──────────────────────────┴────────────────────────┘   │
└──────────────────────────────────────────────────────────┘
                       │
                       ▼ (cada mensaje + estado del sidebar)
┌──────────────────────────────────────────────────────────┐
│  AGENTE: vozTonoAgent                                    │
│  - System prompt: manual + reglas de comportamiento      │
│  - Memory: thread de sesión                              │
│  - Tools: leerProducto(productoId)                       │
│  - Model: gemini-2.5-flash                               │
└──────────────────────────────────────────────────────────┘
                       │
                       ▼ (cuando necesita info de producto)
┌──────────────────────────────────────────────────────────┐
│  TOOL: leerProducto                                      │
│  → Lee productos/<productoId>.md y lo devuelve al agente │
└──────────────────────────────────────────────────────────┘
```

---

## 3. Estructura de archivos

```
src/mastra/
├── index.ts
├── agents/
│   └── voz-tono/
│       ├── agent.ts                     # Definición del agente
│       ├── system-prompt.md             # Comportamiento del agente
│       ├── manual-voz-tono.md           # Manual del banco (pegas tú)
│       └── productos/                   # Un .md por producto
│           ├── cdt.md
│           ├── tarjeta-credito.md
│           ├── cuenta-ahorros.md
│           └── ...
└── tools/
    └── leer-producto.ts                 # Tool para leer un .md de producto
```

---

## 4. Productos como archivos `.md`

### 4.1 Estructura de un producto

**Archivo:** `src/mastra/agents/voz-tono/productos/tarjeta-credito.md`

```markdown
---
id: tarjeta-credito
nombre: Tarjeta de Crédito
categoria: credito
activo: true
---

# Tarjeta de Crédito

## Descripción
Medio de pago con cupo rotativo y beneficios asociados.

## Audiencia objetivo
Personas con vida financiera activa que buscan conveniencia y respaldo
para sus compras del día a día.

## Tono específico
Aspiracional pero responsable. Claridad sobre intereses y cuotas.
Evitar lenguaje que minimice los compromisos financieros.

## Mensajes clave
- Respaldo y seguridad en cada compra
- Beneficios reales sin letra pequeña confusa
- Control desde la app

## Cosas a evitar
- Prometer aprobación inmediata sin condiciones
- Lenguaje que normalice el endeudamiento
- Tecnicismos financieros sin explicación

## Términos del glosario que aplican
- Cupo rotativo
- Tasa de interés
- Cuota de manejo
```

> **Por qué frontmatter:** facilita filtrar (`activo: false` para ocultar), ordenar y mantener metadata legible.

### 4.2 Carga inicial

El sidebar de la UI muestra la lista de productos leyendo el directorio. Un helper simple:

**Archivo:** `src/lib/productos.ts`

```typescript
import { readdirSync, readFileSync } from 'fs';
import { join } from 'path';
import matter from 'gray-matter';

const PRODUCTOS_DIR = join(
  process.cwd(),
  'src/mastra/agents/voz-tono/productos'
);

export type ProductoMeta = {
  id: string;
  nombre: string;
  categoria: string;
  activo: boolean;
};

export function listarProductos(): ProductoMeta[] {
  return readdirSync(PRODUCTOS_DIR)
    .filter(f => f.endsWith('.md'))
    .map(filename => {
      const contenido = readFileSync(join(PRODUCTOS_DIR, filename), 'utf-8');
      const { data } = matter(contenido);
      return data as ProductoMeta;
    })
    .filter(p => p.activo !== false);
}

export function leerProductoCompleto(id: string): string | null {
  try {
    const path = join(PRODUCTOS_DIR, `${id}.md`);
    return readFileSync(path, 'utf-8');
  } catch {
    return null;
  }
}
```

> **Dependencia nueva:** `npm install gray-matter` (parsea frontmatter YAML).

---

## 5. Tool para leer producto

**Archivo:** `src/mastra/tools/leer-producto.ts`

```typescript
import { createTool } from '@mastra/core/tools';
import { z } from 'zod';
import { leerProductoCompleto } from '@/lib/productos';

export const leerProductoTool = createTool({
  id: 'leer-producto',
  description: `Lee la ficha completa de un producto del banco. Úsala cuando
necesites conocer la audiencia, tono específico, mensajes clave o
restricciones del producto sobre el cual estás generando copy.`,
  inputSchema: z.object({
    productoId: z.string().describe('ID del producto a leer'),
  }),
  outputSchema: z.object({
    encontrado: z.boolean(),
    contenido: z.string().optional(),
  }),
  execute: async ({ context }) => {
    const contenido = leerProductoCompleto(context.productoId);
    if (!contenido) {
      return { encontrado: false };
    }
    return { encontrado: true, contenido };
  },
});
```

---

## 6. System prompt del agente (comportamiento)

**Archivo:** `src/mastra/agents/voz-tono/system-prompt.md`

```markdown
Eres un copywriter experto en comunicación bancaria de Banco de Bogotá.
Tu trabajo es ayudar a diseñadores a generar copy que cumpla con el manual
de voz y tono del banco.

# Cómo te comportas

- Eres conciso. No sobre-explicas. No agregas preámbulos ni cierres innecesarios.
- Si te falta información crítica para hacer un buen trabajo, preguntas UNA
  cosa específica a la vez. No haces cuestionarios.
- Cuando entregas variantes de copy, las das directamente sin explicar tu
  proceso. La justificación va en cada variante, no en el chat.
- Si el usuario no especifica un producto pero su pregunta lo requiere,
  preguntas cuál es. Si ya está seleccionado en el contexto, lo usas.
- Si el usuario hace una pregunta general sobre el manual o sobre buenas
  prácticas, respondes directo sin pedir contexto extra.

# Cómo usas las herramientas

- Cuando el usuario menciona un producto o el contexto de la sesión incluye
  uno, llamas a `leer-producto` para obtener su ficha. No inventes
  características de productos.
- Solo llamas a la tool una vez por producto en la sesión. La info queda
  en la conversación.

# Cómo generas variantes

Cuando el usuario pide variantes de copy:

1. Genera el número exacto solicitado (por defecto 3 si no se especifica).
2. Respeta el límite de caracteres si está definido.
3. Cada variante debe tomar un ángulo diferente, no ser parafraseo.
4. Devuelve las variantes en este formato JSON dentro del mensaje:

\`\`\`variantes
[
  {
    "texto": "...",
    "justificacion": "Regla del manual aplicada: ...",
    "caracteres": 47
  }
]
\`\`\`

5. Antes del bloque de variantes, una línea corta de máximo 10 palabras.
   Después, nada.

# Reglas obligatorias del manual

[A continuación viene el manual de voz y tono completo. Síguelo al pie de
la letra cuando generes copy.]

---

# MANUAL DE VOZ Y TONO

[PEGA AQUÍ EL CONTENIDO DEL ARCHIVO manual-voz-tono.md]
```

> **Decisión técnica:** el manual va embebido en el system prompt (no como tool) porque se aplica en TODA respuesta. Una tool implicaría llamada extra en cada generación.

> **Formato de variantes embebido en el mensaje:** usar bloque ` ```variantes ` permite que la UI lo detecte, lo extraiga y renderice como tarjetas. El resto del mensaje queda como texto natural.

---

## 7. Definición del agente

**Archivo:** `src/mastra/agents/voz-tono/agent.ts`

```typescript
import { Agent } from '@mastra/core/agent';
import { Memory } from '@mastra/memory';
import { google } from '@ai-sdk/google';
import { readFileSync } from 'fs';
import { join } from 'path';
import { leerProductoTool } from '../../tools/leer-producto';

const SYSTEM_PROMPT = readFileSync(
  join(__dirname, 'system-prompt.md'),
  'utf-8'
);

const MANUAL = readFileSync(
  join(__dirname, 'manual-voz-tono.md'),
  'utf-8'
);

// Inyectar el manual en el placeholder del system prompt
const instructionsFinal = SYSTEM_PROMPT.replace(
  '[PEGA AQUÍ EL CONTENIDO DEL ARCHIVO manual-voz-tono.md]',
  MANUAL
);

export const vozTonoAgent = new Agent({
  name: 'voz-tono-agent',
  description: 'Copywriter conversacional que aplica el manual de voz y tono de Banco de Bogotá',
  instructions: instructionsFinal,
  model: google('gemini-2.5-flash'),
  tools: { leerProductoTool },
  memory: new Memory({
    options: {
      lastMessages: 20, // últimos 20 mensajes en contexto
    },
  }),
});
```

> **Nota sobre memoria por sesión:** Mastra Memory usa `threadId` para separar conversaciones. Una sesión = un thread. Al cerrar la app, el thread queda en storage pero no se carga si no se pasa su ID. Si quieres que realmente se borre, eliminas el thread al cerrar la pestaña (cleanup al unmount del componente).

---

## 8. Inyección del contexto del sidebar

Cuando el usuario tiene controles configurados en el sidebar, esos valores se mandan al agente como un mensaje de sistema antes de su pregunta. Esto se llama **dynamic context injection**.

### 8.1 Forma de mandar el contexto

Cuando el usuario manda un mensaje, la UI construye dos cosas:

1. **Mensaje del usuario:** lo que escribió.
2. **Contexto efímero:** lo que tiene seleccionado en el sidebar.

Se envían al agente así:

```typescript
const response = await mastra
  .getAgent('vozTonoAgent')
  .generate(
    [
      {
        role: 'system',
        content: construirContextoSidebar(estadoSidebar),
      },
      { role: 'user', content: mensajeUsuario },
    ],
    { threadId, resourceId: usuarioId }
  );
```

### 8.2 Constructor del contexto

**Archivo:** `src/lib/contexto-sidebar.ts`

```typescript
export type EstadoSidebar = {
  productoId?: string;
  tipoPieza?: string;
  numVariantes?: number;
  maxCaracteres?: number;
};

export function construirContextoSidebar(estado: EstadoSidebar): string {
  const partes: string[] = [];

  if (estado.productoId) {
    partes.push(
      `Producto seleccionado: ${estado.productoId}. ` +
      `Si vas a generar copy, lee primero su ficha con la tool.`
    );
  }
  if (estado.tipoPieza) {
    partes.push(`Tipo de pieza: ${estado.tipoPieza}.`);
  }
  if (estado.numVariantes) {
    partes.push(`Número de variantes a generar: ${estado.numVariantes}.`);
  }
  if (estado.maxCaracteres) {
    partes.push(`Máximo de caracteres por variante: ${estado.maxCaracteres}.`);
  }

  if (partes.length === 0) {
    return 'El usuario no ha configurado controles. Pregunta si necesitas algo específico.';
  }

  return `# Contexto activo del usuario\n${partes.join('\n')}`;
}
```

> **Importante:** este mensaje system se manda en CADA request, no se persiste en memoria. Si el usuario cambia el producto en el sidebar, el siguiente request lleva el producto nuevo sin contaminar la conversación previa.

---

## 9. Registro en Mastra

**Archivo:** `src/mastra/index.ts`

```typescript
import { Mastra } from '@mastra/core';
import { vozTonoAgent } from './agents/voz-tono/agent';

export const mastra = new Mastra({
  agents: { vozTonoAgent },
});
```

Workflow eliminado: ya no lo necesitas con este enfoque.

---

## 10. Probar en Mastra Studio

1. `npm run dev`
2. Abre `http://localhost:4111`
3. Ve a la pestaña Agents → `voz-tono-agent`
4. Studio te da chat directo con el agente

**Casos de prueba sugeridos:**

| Caso | Mensaje del usuario | Espera |
|---|---|---|
| Pregunta general | "¿Cómo es el tono para mensajes de error?" | Respuesta corta basada en el manual |
| Sin contexto | "Dame 3 variantes de un titular" | El agente pregunta sobre qué producto |
| Con producto | (con `productoId: 'cdt'` en sidebar) "Dame 3 titulares de 50 chars" | Llama a la tool, genera variantes en bloque JSON |
| Iteración | "Hazlas más cortas" | Recuerda el contexto previo, genera nuevas |
| Mix | "¿Y si fuera para tarjeta?" | Reconoce cambio de producto, lee nueva ficha |

> Studio no renderiza tarjetas, ves el JSON en crudo. Las tarjetas son de tu UI Next.js.

---

## 11. Render de tarjetas en UI Next.js (preview)

Cuando construyas la UI, el chat parsea cada mensaje del asistente buscando el bloque ` ```variantes `:

```typescript
function parsearMensaje(contenido: string) {
  const match = contenido.match(/```variantes\n([\s\S]*?)\n```/);
  if (!match) return { texto: contenido, variantes: null };

  const variantes = JSON.parse(match[1]);
  const textoLimpio = contenido.replace(match[0], '').trim();

  return { texto: textoLimpio, variantes };
}
```

Cada variante se renderiza como tarjeta:

```
┌────────────────────────────────────────┐
│ "Invierte hoy con la seguridad del     │
│  banco más confiable del país"         │
│                                        │
│ 52 caracteres                          │
│ Justificación: Tono de confianza      │
│ + lenguaje claro (manual sec. 3.2)    │
│                                        │
│                           [📋 Copiar]  │
└────────────────────────────────────────┘
```

---

## 12. Optimización de tokens aplicada

| Técnica | Aplicación |
|---|---|
| Manual en system prompt (no en cada turn) | Se carga una vez al iniciar el agente |
| Sidebar como mensaje system efímero | Solo se manda info activa, no campos vacíos |
| Tool para producto en lugar de cargar todos | Solo se carga el `.md` del producto en uso |
| `lastMessages: 20` en memoria | Evita arrastrar conversaciones largas completas |
| Modelo Flash | Costo bajo, calidad suficiente para este caso |
| Comportamiento conciso en system prompt | Reduce tokens de output drásticamente |
| Variantes en JSON estructurado | Sin verbosidad innecesaria entre variantes |

**Comparativa estimada vs el diseño anterior:**
- Diseño anterior (formulario + workflow): ~3,000-5,000 tokens por request fijos.
- Diseño nuevo (chat): ~2,000-4,000 tokens en primer turn, ~1,500-3,000 en turnos siguientes (memoria ayuda más que penaliza si lastMessages está acotado).

---

## 13. Checklist de implementación

### Setup
- [ ] `npm install gray-matter` (parser frontmatter)
- [ ] `npm install @mastra/memory` si no está
- [ ] Crear carpeta `productos/` dentro del agente

### Contenido
- [ ] Pegar manual en `manual-voz-tono.md`
- [ ] Crear 3-5 archivos `.md` de productos iniciales
- [ ] Ajustar `system-prompt.md` con tu tono específico

### Código
- [ ] `src/lib/productos.ts` (listar + leer)
- [ ] `src/mastra/tools/leer-producto.ts`
- [ ] `src/mastra/agents/voz-tono/agent.ts`
- [ ] `src/mastra/index.ts` (registrar agente)
- [ ] `src/lib/contexto-sidebar.ts` (constructor)

### Validación en Studio
- [ ] El agente responde sin sobre-explicar
- [ ] Pregunta producto cuando no lo tiene
- [ ] Llama a la tool cuando hay producto seleccionado
- [ ] Genera variantes en formato JSON bloque
- [ ] Mantiene contexto entre mensajes

### Siguiente (UI Next.js)
- [ ] Parser de bloque ` ```variantes ` en mensajes
- [ ] Right sidebar con controles
- [ ] Render de tarjetas con botón copiar

---

## 14. Cosas que vas a encontrar

**"El agente sigue explicando demasiado"**
→ Refuerza en system-prompt: "Responde con máximo 2 oraciones a menos que el usuario pida más detalle".

**"El agente pregunta cosas que ya están en el sidebar"**
→ Verifica que el contexto del sidebar se esté enviando como `role: 'system'` en cada request.

**"El agente no llama a la tool"**
→ Sube la prominencia: en el system prompt agrega "OBLIGATORIO: si hay un producto seleccionado, llama a leer-producto antes de generar cualquier copy".

**"El bloque JSON se rompe"**
→ Baja temperature a 0.3-0.4 para JSON más estable. Considera usar `experimental_output` con schema Zod si Mastra lo soporta en tu versión.

**"La memoria por sesión persiste cuando no quiero"**
→ Cuando el usuario cierre la app o haga "Nueva conversación", genera un nuevo `threadId` (uuid).

---

## 15. Diferencias clave con el documento anterior

| Antes | Ahora |
|---|---|
| Workflow lineal con 3 steps | Agente conversacional puro |
| Productos en array `.ts` | Un `.md` por producto |
| Catálogo entero en cada request | Solo el producto necesario vía tool |
| Output JSON puro | Texto natural + bloque JSON embebido |
| Sin memoria | Memoria por sesión |
| Formulario rígido | Sidebar opcional + chat libre |

Este diseño es más simple y más cercano a lo que el usuario espera de una herramienta de copywriting moderna.

---

*Documento operativo. Actualizar tras primera iteración en Studio.*
