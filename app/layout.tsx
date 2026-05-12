import './globals.css';

export const metadata = {
  title: 'Voz y Tono — Banco de Bogotá',
  description: 'Copywriter conversacional asistido por IA',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="es">
      <body>{children}</body>
    </html>
  );
}
