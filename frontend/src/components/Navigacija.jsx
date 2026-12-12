import { useNavigate } from 'react-router-dom';

// Grįžimas į ankstesnį langą (kaip prototipe): jei istorijoje yra ankstesnis šios sistemos langas – atgal,
// kitaip pereinama į nurodytą langą.
export function useGrizti() {
  const navigate = useNavigate();
  return (atsarginis) => {
    if (window.history.state?.idx > 0) navigate(-1);
    else navigate(atsarginis, { replace: true });
  };
}

// „Grįžti“ / „Atšaukti“ nuoroda
export function BackLink({ to, className = 'btn btn-secondary btn-sm', children = 'Grįžti' }) {
  const grizti = useGrizti();
  return (
    <a className={className} href={to} onClick={(e) => { e.preventDefault(); grizti(to); }}>
      {children}
    </a>
  );
}
