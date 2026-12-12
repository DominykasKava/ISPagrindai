import { useEffect } from 'react';

// Modalinis dialogas kaip atskiras maršrutas (kaip prototipe):
// fone iframe'e rodomas langas, iš kurio dialogas iškviestas.
export default function DialogPage({ fonas, children }) {
  useEffect(() => {
    document.body.classList.add('dialog-page');
    return () => document.body.classList.remove('dialog-page');
  }, []);

  return (
    <>
      <iframe className="dialog-bg" src={fonas} tabIndex={-1} aria-hidden="true" inert title="Fonas" />
      <div className="dialog-overlay">{children}</div>
    </>
  );
}
