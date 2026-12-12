// Pažymėjimas puslapiams, kurių funkcionalumą realizuos komandos nariai
export default function Realizuos({ kas }) {
  return (
    <div className="alert alert-info">
      <span className="icon">ℹ</span>
      <span>Funkciją realizuos: <strong>{kas}</strong></span>
    </div>
  );
}
