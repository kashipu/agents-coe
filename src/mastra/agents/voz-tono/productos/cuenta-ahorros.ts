import type { Producto } from './types';

export const cuentaAhorros: Producto = {
  meta: {
    id: 'cuenta-ahorros',
    nombre: 'Cuenta de Ahorros',
    categoria: 'ahorro',
    activo: true,
  },
  contenido: `# Cuenta de Ahorros

## Descripción
Cuenta para el manejo diario del dinero con rendimientos y acceso
inmediato a través de canales digitales.

## Audiencia objetivo
Cualquier persona que necesite gestionar sus ingresos del día a día
y empezar a ahorrar de forma simple.

## Tono específico
Cercano, motivador, sin paternalismo. Hablar del ahorro como hábito
alcanzable, no como sacrificio.

## Mensajes clave
- Tu dinero disponible cuando lo necesites
- Sin cuotas de manejo (cuando aplique)
- Empieza con lo que tengas

## Cosas a evitar
- Lenguaje que sugiera que ahorrar es solo para quien "tiene plata"
- Promesas de rendimientos altos
- Tecnicismos bancarios

## Términos del glosario que aplican
- Saldo disponible
- Retención en la fuente
- Rendimientos
`,
};
