import type { Producto } from './types';

export const tarjetaCredito: Producto = {
  meta: {
    id: 'tarjeta-credito',
    nombre: 'Tarjeta de Crédito',
    categoria: 'credito',
    activo: true,
  },
  contenido: `# Tarjeta de Crédito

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
`,
};
