# Plataforma de Agentes con Mastra
## Arquitectura, User Stories y Plan de Implementación

> **Autor:** William | Banco de Bogotá – COE de Diseño Digital
> **Stack base:** Mastra (TypeScript) + Next.js + Gemini (intercambiable)
> **Alcance:** Sistema base reusable + Agente 1 (Voz y Tono) + Agente 2 (Usuarios Sintéticos) + patrón para N agentes
> **Prioridad crítica:** Optimización de tokens y performance

---

## 1. Contexto y Objetivos

### 1.1 Problema a resolver
El equipo de diseño necesita una plataforma interna donde diseñadores y stakeholders puedan crear, configurar y consumir agentes especializados sin depender de herramientas externas. Cada agente debe tener system prompt curado, contexto inyectable y parámetros configurables.

### 1.2 Objetivos
- **Reusabilidad:** un patrón común para crear N agentes sin reescribir lógica base.
- **Performance:** consumo por API debe ser ligero (latencia baja, tokens optimizados).
- **Escalabilidad:** soportar crecimiento de agentes, contextos y usuarios sin refactor.
- **Independencia de proveedor:** poder cambiar Gemini → Claude → otro sin tocar lógica de agentes.
- **Trazabilidad:** entender qué decisiones tomó cada agente y por qué.

### 1.3 No-objetivos del MVP
- Auth empresarial (SSO/RBAC) — se evalúa después.
- UI visual drag-and-drop tipo Flowise — no es prioridad.
- Multi-tenancy — un solo equipo lo usa inicialmente.
- Producción a escala bancaria — esto es herramienta interna del COE.

---

## 2. Arquitectura del Sistema

### 2.1 Vista en capas

```
┌──────────────────────────────────────────────────────────┐
│  CAPA DE PRESENTACIÓN                                    │
│  Next.js App Router · UI específica por agente           │
│  + Mastra Studio (dev local, prueba rápida)              │
└──────────────────────────────────────────────────────────┘
                          │
                          ▼
┌──────────────────────────────────────────────────────────┐
│  CAPA DE API                                             │
│  Server Adapters de Mastra (Next.js route handlers)      │
│  /api/agents/[agentId]/generate                          │
│  /api/agents/[agentId]/stream                            │
│  /api/agents/[agentId]/chat                              │
└──────────────────────────────────────────────────────────┘
                          │
                          ▼
┌──────────────────────────────────────────────────────────┐
│  CAPA DE AGENTES                                         │
│  BaseAgent (clase abstracta / patrón compartido)         │
│  ├── VozTonoAgent                                        │
│  ├── UsuarioSinteticoAgent                               │
│  └── ...futuros agentes                                  │
└──────────────────────────────────────────────────────────┘
                          │
                          ▼
┌──────────────────────────────────────────────────────────┐
│  CAPA DE INFRAESTRUCTURA MASTRA                          │
│  Model Router · Memory · Structured Output · Tracing     │
│  Evals · Prompt Cache · Tool Registry                    │
└──────────────────────────────────────────────────────────┘
                          │
                          ▼
┌──────────────────────────────────────────────────────────┐
│  PROVEEDORES DE MODELOS                                  │
│  Gemini · Claude · OpenAI · Ollama (futuro)              │
└──────────────────────────────────────────────────────────┘
```

### 2.2 Principios de diseño
1. **System prompt como recurso versionado:** archivos `.md` en `/prompts`, no strings en código.
2. **Contratos con Zod:** input y output de cada agente son schemas tipados.
3. **Contexto inyectable separado de instrucciones base:** facilita cacheo y mantenimiento.
4. **Composición sobre herencia:** los agentes comparten factory + utilidades, no clases pesadas.
5. **Observable desde el día uno:** todo agente reporta tokens, latencia, costo.

### 2.3 Estructura de carpetas propuesta

```
banco-agents/
├── src/
│   ├── mastra/
│   │   ├── index.ts                    # Instancia Mastra principal
│   │   ├── agents/
│   │   │   ├── base/
│   │   │   │   ├── createAgent.ts      # Factory reusable
│   │   │   │   ├── types.ts            # Tipos compartidos
│   │   │   │   └── promptBuilder.ts    # Builder de prompts con bloques cacheables
│   │   │   ├── voz-tono/
│   │   │   │   ├── agent.ts
│   │   │   │   ├── schema.ts           # Zod input/output
│   │   │   │   ├── system.md           # Manual de voz y tono
│   │   │   │   └── productos.ts        # Catálogo
│   │   │   └── usuario-sintetico/
│   │   │       ├── agent.ts
│   │   │       ├── schema.ts
│   │   │       ├── system.md
│   │   │       └── perfiles.ts         # Plantillas de personalidad
│   │   ├── memory/
│   │   │   └── config.ts               # Observational Memory config
│   │   └── tools/                      # Tools compartidos (vacío al inicio)
│   ├── app/                            # Next.js
│   │   ├── api/
│   │   │   └── agents/[id]/
│   │   └── (dashboard)/                # UI
│   └── lib/
│       ├── observability/              # Métricas custom
│       └── cost/                       # Cálculo de costos
├── .env.local
└── package.json
```

---

## 3. Stack y Decisiones Técnicas

| Decisión | Elección | Justificación |
|---|---|---|
| Framework de agentes | **Mastra 1.0+** | TS nativo, model router, memory built-in, tracing, integra Next.js |
| Lenguaje | TypeScript | Un solo stack (vs Python), tipado fuerte con Zod |
| Modelo inicial | **Gemini 2.5 Flash** | Costo bajo (~$0.075/MTok input), context caching nativo, soporta structured output |
| Modelo para razonamiento complejo (Agente 2) | **Gemini 2.5 Pro** o Claude Sonnet | Solo cuando se requiera; Agente 2 con personalidades complejas se beneficia |
| Validación de schemas | Zod | Estándar en ecosistema Mastra, schemas reutilizables como tipos TS |
| Memory (Agente 2 chat) | **Observational Memory** de Mastra | Compatible con prompt caching, comprime contexto, evita explosión de tokens |
| Persistencia | Postgres + pgvector (futuro) | Para conversaciones, productos, perfiles |
| Observabilidad | Mastra tracing + Langfuse | Trazas de cada llamada, costo por request |
| Deployment | Self-hosted en VPS Hostinger (Dokploy) | Ya tienes infra, evita lock-in |

### 3.1 Verificación honesta del stack
- **Mastra es joven (1.0 enero 2026)**: riesgo de breaking changes mitigado con codemods automatizados.
- **Gemini context caching**: requiere mínimo de 32,768 tokens en el bloque cacheado. Para system prompts cortos esto no aplica; se considera Anthropic prompt caching (mínimo 1,024 tokens) si se cambia de modelo.
- **Observational Memory funciona mejor con caching**: el agente 2 sí se beneficia, el agente 1 (single-turn) no la usa.

---

## 4. Patrón Base Reusable: `createAgent()`

### 4.1 Filosofía
En vez de una clase abstracta `BaseAgent`, se usa una **factory function** que recibe configuración y devuelve un agente Mastra listo. Esto es más TS-idiomático y composable.

### 4.2 Firma propuesta

```typescript
type AgentConfig<TInput, TOutput> = {
  id: string;
  name: string;
  description: string;

  // Capas del prompt (separadas para cacheo)
  staticSystemPrompt: string;     // Cacheable: manual, reglas generales
  dynamicContextBuilder: (input: TInput) => string;  // No cacheable

  // Schemas
  inputSchema: ZodSchema<TInput>;
  outputSchema: ZodSchema<TOutput>;

  // Modelo (intercambiable)
  model: ModelConfig;             // ej: { provider: 'google', model: 'gemini-2.5-flash' }

  // Optimización
  enablePromptCaching: boolean;
  maxSteps?: number;
  maxTokens?: number;

  // Memory (opcional, solo para agentes conversacionales)
  memoryConfig?: MemoryConfig;

  // Tools (opcional)
  tools?: Tool[];
};

function createAgent<TInput, TOutput>(
  config: AgentConfig<TInput, TOutput>
): MastraAgent;
```

### 4.3 Beneficios del patrón
- Cada agente nuevo = un archivo de config + un `.md` + un schema.
- Cambio de modelo = una línea en config.
- Cambio de manual = editar el `.md`, no tocar código.
- Tests pueden mockear el modelo manteniendo la lógica del agente.

---

## 5. Estrategia de Optimización de Tokens (CRÍTICO)

### 5.1 Principios fundamentales

| # | Principio | Impacto estimado |
|---|---|---|
| 1 | Separar prompt estático del dinámico | Habilita caching (-75% a -90% en tokens repetidos) |
| 2 | Structured output con Zod | Elimina ejemplos verbosos en prompt (-20% tokens) |
| 3 | Manual de voz como bloque cacheable | Evita reenviar el manual completo en cada request |
| 4 | Modelo correcto para cada tarea | Flash para Agente 1, Pro solo para Agente 2 complejo |
| 5 | maxSteps acotado | Evita loops costosos en agentes con tools |
| 6 | Observational Memory en Agente 2 | Comprime contexto largo manteniendo cacheabilidad |
| 7 | Output token budget | Limitar `maxTokens` de salida (output cuesta 4-10x más que input) |
| 8 | Streaming a UI | Mejor UX percibida sin reducir costo, pero reduce timeout en gateway |
| 9 | Validación pre-LLM | Rechazar inputs inválidos antes de gastar tokens |
| 10 | Telemetría de costo por request | Detectar regresiones de costo en cada deploy |

### 5.2 Arquitectura de prompt cacheable

El system prompt se construye en bloques con orden estratégico:

```
┌─────────────────────────────────────────────┐
│  BLOQUE 1: ROL Y REGLAS GENERALES          │ ← Estático
│  (idéntico para todas las peticiones)       │   CACHEABLE
├─────────────────────────────────────────────┤
│  BLOQUE 2: MANUAL DE VOZ Y TONO            │ ← Estático
│  (contenido completo del .md)               │   CACHEABLE
├─────────────────────────────────────────────┤
│  BLOQUE 3: CATÁLOGO DE PRODUCTOS            │ ← Estático
│  (todos los productos con descripción)      │   CACHEABLE
├─────────────────────────────────────────────┤
│  BLOQUE 4: FORMATO DE SALIDA                │ ← Estático
│  (descripción del schema esperado)          │   CACHEABLE
├═════════════════════════════════════════════┤
│  BLOQUE 5: CONTEXTO DINÁMICO                │ ← Dinámico
│  (producto seleccionado, campaña, etc.)     │   NO cacheable
├─────────────────────────────────────────────┤
│  BLOQUE 6: INSTRUCCIONES ESPECÍFICAS        │ ← Dinámico
│  (variantes, caracteres, tipo pieza)        │   NO cacheable
└─────────────────────────────────────────────┘
```

**Regla de oro:** todo lo estático va arriba, todo lo dinámico va abajo. Si rompes este orden, pierdes el cache hit en cada request.

### 5.3 Configuración de caching por proveedor

**Anthropic (Claude):**
```typescript
{
  role: "system",
  content: bloqueEstatico,
  providerOptions: {
    anthropic: { cacheControl: { type: "ephemeral" } }
  }
}
```
Mínimo: 1,024 tokens en el bloque para activar cache.

**Gemini:**
```typescript
const cache = await ai.caches.create({
  model: "gemini-2.5-flash",
  contents: [{ role: "user", parts: [{ text: bloqueEstatico }] }],
  ttl: "300s"
});
```
Mínimo: 32,768 tokens. Si el manual + catálogo + reglas no llegan a ese volumen, **no usar context caching de Gemini**, optimizar por otras vías.

### 5.4 Recomendación pragmática para el Agente 1

Como el manual de voz y tono difícilmente supera 32k tokens solo, la estrategia es:

1. **Empezar sin context caching de Gemini.** Optimizar por structured output y prompt corto.
2. Si se migra a Claude, activar Anthropic prompt caching (umbral más bajo).
3. Si el catálogo de productos crece mucho, considerar pasar a RAG selectivo (recuperar solo el producto relevante en runtime).

### 5.5 Métricas a monitorear

| Métrica | Umbral aceptable | Acción si se supera |
|---|---|---|
| Tokens input por request | < 5,000 | Revisar bloques estáticos, comprimir |
| Tokens output por request | < 1,500 | Acotar `maxTokens`, ajustar instrucciones |
| Latencia p50 | < 3s | Cambiar a modelo más rápido (Flash-Lite) |
| Latencia p95 | < 8s | Revisar steps, tools, retries |
| Costo por request | < $0.005 USD | Auditar prompts, considerar batch API |
| Cache hit rate | > 70% (cuando aplique) | Revisar orden de bloques |

---

## 6. User Stories — Sistema Base

### EPIC-0: Plataforma de agentes reusable

**US-0.1: Como desarrollador, quiero un factory `createAgent()` para crear agentes con configuración declarativa**

Criterios de aceptación:
- [ ] Existe función `createAgent<TInput, TOutput>(config)` exportada desde `src/mastra/agents/base/`.
- [ ] Recibe schemas de Zod para input y output.
- [ ] Recibe `staticSystemPrompt` y `dynamicContextBuilder` por separado.
- [ ] Devuelve un agente Mastra registrable en la instancia principal.
- [ ] Tiene tests unitarios que validan: registro correcto, schemas aplicados, errores capturados.

**US-0.2: Como desarrollador, quiero un `PromptBuilder` que construya prompts cacheables**

Criterios de aceptación:
- [ ] Recibe array de bloques con flag `cacheable: boolean`.
- [ ] Ordena bloques estáticos antes que dinámicos automáticamente.
- [ ] Aplica `cacheControl` según proveedor configurado.
- [ ] Calcula y expone el tamaño en tokens estimados de cada bloque.
- [ ] Lanza warning si un bloque estático cambia entre requests.

**US-0.3: Como desarrollador, quiero exponer cada agente como endpoint REST automáticamente**

Criterios de aceptación:
- [ ] Existe `app/api/agents/[id]/generate/route.ts` que recibe input validado por Zod.
- [ ] Existe variante `/stream` que devuelve SSE.
- [ ] Devuelve error 400 con detalle si el input no pasa schema.
- [ ] Devuelve error 500 con `requestId` rastreable si el modelo falla.
- [ ] Incluye headers de costo y tokens usados en cada response.

**US-0.4: Como diseñador, quiero usar Mastra Studio localmente para probar agentes sin escribir código**

Criterios de aceptación:
- [ ] `npm run dev` levanta Studio en `localhost:4111`.
- [ ] Cada agente registrado aparece en Studio con su descripción.
- [ ] Puedo enviar inputs desde Studio y ver respuestas con métricas de tokens.
- [ ] Puedo ver el system prompt completo construido para cada request.

**US-0.5: Como product owner, quiero ver métricas de uso y costo de cada agente**

Criterios de aceptación:
- [ ] Cada request genera un log estructurado con: agentId, tokensInput, tokensOutput, latencia, costoEstimado, modelo.
- [ ] Los logs se pueden exportar a CSV o JSON.
- [ ] Existe dashboard mínimo (ruta `/dashboard/usage`) con totales del último día/semana/mes.

---

## 7. User Stories — Agente 1: Voz y Tono

### EPIC-1: Generación de copy según manual de Banco de Bogotá

**US-1.1: Como diseñador, quiero seleccionar un producto del banco desde un dropdown**

Criterios de aceptación:
- [ ] El dropdown carga productos desde `productos.ts` (5+ productos iniciales).
- [ ] Cada producto tiene: id, nombre, descripción corta, audiencia objetivo, tono específico.
- [ ] Puedo buscar por nombre dentro del dropdown.
- [ ] Hay opción "Producto personalizado" que despliega campos libres.

**US-1.2: Como diseñador, quiero agregar contexto de campaña con texto libre**

Criterios de aceptación:
- [ ] Campo textarea de máximo 500 caracteres.
- [ ] Indica al usuario qué tipo de info incluir (qué es la pieza, dónde se ubica, audiencia específica).
- [ ] Campo opcional `componenteDS` (select con componentes del Design System).
- [ ] Valida que se haya completado al menos uno de los dos campos.

**US-1.3: Como diseñador, quiero configurar parámetros de generación**

Criterios de aceptación:
- [ ] Select de tipo de pieza: titular, body, CTA, mensaje de error, etiqueta, otro.
- [ ] Slider de número de variantes: 1 a 5.
- [ ] Input numérico de máximo de caracteres por variante (50 a 500).
- [ ] Textarea opcional de instrucciones extra.

**US-1.4: Como diseñador, quiero recibir múltiples variantes con justificación**

Criterios de aceptación:
- [ ] El agente devuelve exactamente el número de variantes solicitado.
- [ ] Cada variante respeta el límite de caracteres (si lo excede, se reintenta o se advierte).
- [ ] Cada variante incluye justificación breve (máx 100 chars) de qué reglas del manual aplicó.
- [ ] Cada variante incluye su conteo de caracteres real.
- [ ] Si hay advertencias (acortado, sin alternativa válida), se muestran al usuario.

**US-1.5: Como diseñador, quiero copiar/exportar las variantes generadas**

Criterios de aceptación:
- [ ] Botón "Copiar" individual por variante.
- [ ] Botón "Exportar a CSV" con todas las variantes y su metadata.
- [ ] Las variantes se preservan en historial local (no se pierden al recargar).

**US-1.6: Como product owner, quiero que el agente respete el manual de voz y tono del banco**

Criterios de aceptación:
- [ ] El system prompt incluye el contenido completo del `.md` del manual.
- [ ] El agente usa tratamiento "tú" por defecto (configurable).
- [ ] El agente respeta máximo 20 palabras por oración.
- [ ] El agente prefiere voz activa.
- [ ] Suite de tests con 10+ casos reales validados por el equipo.

---

## 8. User Stories — Agente 2: Usuarios Sintéticos

### EPIC-2: Simulación de usuarios con personalidad y factores condicionantes

**US-2.1: Como diseñador, quiero crear o seleccionar una personalidad base de usuario sintético**

Criterios de aceptación:
- [ ] Existen plantillas predefinidas (joven profesional, adulto mayor, emprendedor, etc.).
- [ ] Cada plantilla tiene: demografía, ocupación, valores, sesgos cognitivos.
- [ ] Puedo crear personalidad custom con los mismos campos.
- [ ] Cada campo tiene un peso (0–100) que indica qué tan influyente es en sus decisiones.

**US-2.2: Como diseñador, quiero configurar factores externos que modifican la opinión del usuario**

Criterios de aceptación:
- [ ] Categorías de factores: económico, político, social, tecnológico, personal.
- [ ] Cada factor tiene: descripción, intensidad (-100 a +100), tipo (positivo/negativo).
- [ ] Puedo combinar múltiples factores activos al mismo tiempo.
- [ ] Hay biblioteca de factores precargados (inflación alta, dólar estable, elecciones, etc.).

**US-2.3: Como diseñador, quiero inyectar información real del momento**

Criterios de aceptación:
- [ ] Campo textarea para pegar info contextual (ej. "tasa de cambio actual: $4,200").
- [ ] El agente debe ponderar esta info según los pesos definidos en la personalidad.
- [ ] Se puede importar info desde una URL (opcional, futuro).

**US-2.4: Como diseñador, quiero plantear preguntas o escenarios al usuario sintético**

Criterios de aceptación:
- [ ] Campo textarea para la pregunta inicial.
- [ ] Opción de cargar un guion de prueba (varias preguntas en secuencia).
- [ ] El agente responde como lo haría el perfil simulado, no como un asistente neutral.

**US-2.5: Como diseñador, quiero chatear con el usuario sintético para profundizar respuestas**

Criterios de aceptación:
- [ ] Interfaz de chat conversacional.
- [ ] El agente mantiene coherencia con la personalidad a lo largo de la conversación.
- [ ] El agente usa memory (Observational Memory) para no olvidar contexto previo.
- [ ] Puedo hacer repreguntas tipo "¿por qué dices eso?" y obtener profundización.

**US-2.6: Como diseñador, quiero entender por qué el usuario sintético tomó cada decisión**

Criterios de aceptación:
- [ ] Cada respuesta del agente incluye (en metadata, no en el texto visible al usuario):
  - Factores de personalidad que pesaron más.
  - Factores externos que influyeron.
  - Información real considerada.
  - Nivel de certeza de la respuesta.
- [ ] Existe vista "Explicación" que muestra esta metadata.
- [ ] Al final de la sesión hay reporte resumen con patrones de decisión.

**US-2.7: Como product owner, quiero exportar las sesiones para análisis posterior**

Criterios de aceptación:
- [ ] Exporto JSON estructurado con: personalidad, factores, conversación completa, explicaciones.
- [ ] Puedo comparar dos sesiones con diferente personalidad/factores y misma pregunta.

---

## 9. Plan de Implementación

### Fase 0 — Setup (medio día)
- [ ] Crear repo con `npm create mastra@latest banco-agents`.
- [ ] Configurar proveedor Gemini, variable de entorno, primer test de generación.
- [ ] Conectar repo a GitHub, configurar Dokploy para deploy automático.
- [ ] Verificar Mastra Studio funciona en `localhost:4111`.

### Fase 1 — Sistema Base (2-3 días)
Resuelve EPIC-0.
- [ ] Implementar `createAgent()` factory (US-0.1).
- [ ] Implementar `PromptBuilder` con bloques cacheables (US-0.2).
- [ ] Definir tipos compartidos (`AgentConfig`, `ModelConfig`, etc.).
- [ ] Implementar endpoints REST genéricos (US-0.3).
- [ ] Configurar tracing con costo y tokens.
- [ ] Tests unitarios del sistema base.

**Entregable:** se puede crear un "Hello Agent" trivial en menos de 50 líneas de código.

### Fase 2 — Agente 1: Voz y Tono (2-3 días)
Resuelve EPIC-1.
- [ ] Convertir el manual `.md` a formato óptimo para LLM (US-1.6).
- [ ] Definir schemas Zod de input y output (US-1.4).
- [ ] Crear catálogo inicial de productos (US-1.1).
- [ ] Configurar el agente usando `createAgent()`.
- [ ] Iterar el system prompt con casos reales (5-10 ciclos).
- [ ] Construir UI Next.js mínima (US-1.2, US-1.3, US-1.4, US-1.5).
- [ ] Validar con 10 casos reales del banco junto al equipo.

**Entregable:** Agente 1 funcional, accesible por UI y por API, con costo medible.

### Fase 3 — Optimización Agente 1 (1 día)
- [ ] Medir tokens promedio actuales.
- [ ] Reorganizar bloques estáticos vs dinámicos.
- [ ] Activar prompt caching si el proveedor lo permite con el volumen actual.
- [ ] Recortar instrucciones redundantes del system prompt.
- [ ] Comparar costo antes/después y documentar.

**Entregable:** reducción medible de costo o latencia. Si no hay margen, documentar por qué.

### Fase 4 — Agente 2: Usuarios Sintéticos (4-5 días)
Resuelve EPIC-2.
- [ ] Definir schemas de personalidad, factores y conversación.
- [ ] Crear biblioteca inicial de personalidades y factores.
- [ ] Configurar Observational Memory para conversación.
- [ ] Configurar structured output con campo de "razonamiento" oculto.
- [ ] Implementar agente con `createAgent()` + memory.
- [ ] UI de configuración de perfil y factores.
- [ ] UI de chat con vista "Explicación".
- [ ] Exportación de sesiones.

**Entregable:** Agente 2 funcional con chat coherente y trazabilidad de decisiones.

### Fase 5 — Hardening y plantilla para futuros agentes (2 días)
- [ ] Documentar el patrón en `CONTRIBUTING.md`: "Cómo crear un nuevo agente en 30 min".
- [ ] Crear template `agent-template/` con archivos mínimos pre-armados.
- [ ] Suite de evals con Mastra para los dos agentes.
- [ ] Dashboard básico de uso y costo (US-0.5).
- [ ] Deploy a VPS, configurar dominio interno.

**Entregable:** cualquier desarrollador del equipo puede agregar un agente nuevo siguiendo el template.

### Estimado total
- **Fase 0–3 (Agente 1 productivo):** ~1 semana de trabajo enfocado.
- **Fase 4–5 (Agente 2 + plataforma madura):** ~2 semanas adicionales.
- **Total realista:** 3 semanas, asumiendo dedicación parcial y sin bloqueos del manual de voz.

---

## 10. Métricas de Performance y Observabilidad

### 10.1 KPIs técnicos

| KPI | Meta MVP | Meta producción |
|---|---|---|
| Latencia p50 generación | < 3s | < 2s |
| Latencia p95 generación | < 8s | < 5s |
| Cache hit rate (cuando aplique) | > 60% | > 80% |
| Costo promedio Agente 1 | < $0.005 / request | < $0.002 / request |
| Costo promedio Agente 2 | < $0.02 / sesión | < $0.01 / sesión |
| Tasa de error 5xx | < 1% | < 0.1% |

### 10.2 KPIs de producto

| KPI | Cómo medirlo |
|---|---|
| Adopción del Agente 1 | # de requests semanales por # de diseñadores activos |
| Calidad percibida | Encuesta post-uso (escala 1-5) cada 20 generaciones |
| Tiempo ahorrado vs proceso manual | Cronómetro: tiempo de generar 5 variantes con/sin agente |
| Variantes usadas en producción | % de outputs que terminan en una pieza real |

### 10.3 Stack de observabilidad recomendado
- **Logs estructurados:** built-in Mastra.
- **Tracing:** Langfuse self-hosted (gratis, alinea con tu infra).
- **Alertas:** webhook simple a Slack/email si costo diario excede umbral.
- **Métricas custom:** middleware en el route handler que escribe a Postgres.

---

## 11. Riesgos y Mitigaciones

| Riesgo | Probabilidad | Impacto | Mitigación |
|---|---|---|---|
| Mastra introduce breaking changes | Media | Medio | Codemods automatizados existen; mantener una versión retrasada 1 minor |
| Gemini cambia precios o restringe API | Baja | Alto | Model router permite migrar a Claude/OpenAI en 1 línea |
| System prompt del Agente 1 no logra calidad esperada | Media | Alto | Iteración con 10+ casos reales en fase 2; eval suite obligatoria |
| Costo crece más rápido que adopción | Media | Medio | Dashboard de costo desde fase 1; alertas configuradas |
| Agente 2 pierde coherencia en chats largos | Alta | Medio | Observational Memory + tests de regresión de personalidad |
| El equipo del banco no adopta la herramienta | Media | Alto | UX simple desde MVP; sesiones de onboarding; medir uso real |
| Restricción legal o de seguridad del banco | Baja | Alto | Validar uso de modelos externos con InfoSec antes de fase 4 |
| Manual de voz y tono cambia | Baja | Bajo | Es solo un `.md`, edición trivial; versionado en git |

---

## 12. Decisiones Pendientes (Antes de Empezar)

Lista de cosas a confirmar contigo antes de la Fase 0:

1. **¿El manual de voz y tono está aprobado en su versión actual?** Si va a cambiar, esperar antes de optimizar.
2. **¿InfoSec del banco aprueba uso de Gemini API para esta herramienta?** Aunque sea interna del equipo de diseño, mejor validar.
3. **¿Quién consume el endpoint?** ¿Solo la UI de Next.js o también otros equipos del banco vía API?
4. **¿Hay presupuesto asignado de API o se gestiona como side cost del COE?**
5. **¿Hay tooling de observabilidad ya disponible en el banco que debamos integrar?**

---

## 13. Patrón para Crear el Agente N+1 (Plantilla mental)

Cuando quieras crear un tercer agente (por ejemplo, "Generador de FAQs"), el proceso debe ser:

1. **Carpeta nueva:** `src/mastra/agents/faq-generator/`.
2. **Tres archivos:**
   - `system.md` — instrucciones base y reglas.
   - `schema.ts` — input y output Zod.
   - `agent.ts` — config via `createAgent()`.
3. **Registrar en `src/mastra/index.ts`.**
4. **UI opcional en `app/(dashboard)/faq-generator/`.**

Tiempo estimado: 30-60 minutos para un agente simple con system prompt ya validado.

---

## 14. Anexos

### 14.1 Comandos clave de Mastra
```bash
npm create mastra@latest banco-agents     # Crear proyecto
npm run dev                                # Levantar dev server + Studio
npx mastra build                           # Build para producción
npx mastra eval run                        # Correr suite de evals
```

### 14.2 Referencias verificadas
- Mastra docs: https://mastra.ai/docs
- Mastra 1.0 release notes (enero 2026)
- Observational Memory: https://mastra.ai/docs/memory/observational-memory
- Gemini context caching pricing (marzo 2026)
- Anthropic prompt caching (mínimo 1,024 tokens, descuento 90%)

### 14.3 Glosario rápido
- **Agente:** modelo + instrucciones + opcionalmente tools/memory.
- **System prompt:** instrucciones base persistentes del agente.
- **Structured output:** forzar al modelo a devolver JSON con schema.
- **Context caching / Prompt caching:** reutilizar tokens del prompt entre requests para reducir costo.
- **Observational Memory:** sistema de Mastra que comprime conversaciones largas en observaciones.
- **Model router:** capa de Mastra que abstrae el proveedor de LLM.
- **Eval:** test automático de calidad de un agente.

---

*Documento vivo. Actualizar al cierre de cada fase con métricas reales y aprendizajes.*
