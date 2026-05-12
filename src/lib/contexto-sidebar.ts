export type EstadoSidebar = {
  productoId?: string;
  tipoPieza?: string;
  numVariantes?: number;
  maxCaracteres?: number;
  contextoGeneral?: string;
};

export function construirContextoSidebar(estado: EstadoSidebar): string | null {
  const partes: string[] = [];

  if (estado.productoId) {
    partes.push(
      `Producto seleccionado: \`${estado.productoId}\`. Si vas a generar copy, llama a leer-producto antes.`
    );
  }
  if (estado.tipoPieza) {
    partes.push(`Tipo de pieza: ${estado.tipoPieza}.`);
  }
  if (estado.numVariantes && estado.numVariantes > 0) {
    partes.push(`Número de variantes a generar: ${estado.numVariantes}.`);
  }
  if (estado.maxCaracteres && estado.maxCaracteres > 0) {
    partes.push(`Máximo de caracteres por variante: ${estado.maxCaracteres}.`);
  }
  if (estado.contextoGeneral && estado.contextoGeneral.trim()) {
    partes.push(
      `Contexto adicional del usuario:\n${estado.contextoGeneral.trim()}`
    );
  }

  if (partes.length === 0) return null;
  return `# Contexto activo del usuario (sidebar)\n${partes.join('\n')}`;
}
