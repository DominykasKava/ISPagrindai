import { useSearchParams } from 'react-router-dom';
import ZonosDuomenuForma from '../../components/ZonosDuomenuForma.jsx';

// Zonos duomenų redagavimo langas (2.2.20): atidaromas iš zonų valdymo lango užbaigus ribų redagavimą
export default function Zon_red() {
  const [params] = useSearchParams();
  const id = Number(params.get('id')) || null;
  return <ZonosDuomenuForma key={id} rezimas="redaguoti" id={id} />;
}
