import { useSearchParams } from 'react-router-dom';
import Zon_vald from './Zon_vald.jsx';

// Zonos duomenų redagavimo langas (2.2.20) – pilno ekrano žemėlapis redagavimo režimu
export default function Zon_red() {
  const [params] = useSearchParams();
  const id = Number(params.get('id')) || null;
  return <Zon_vald pradinisRezimas={id ? 'redaguoti' : 'sarasas'} pradinisId={id} />;
}
