import { listarProductos } from '@/lib/productos';
import { ChatPage } from './components/ChatPage';

export default function Home() {
  const productos = listarProductos();
  return <ChatPage productos={productos} />;
}
