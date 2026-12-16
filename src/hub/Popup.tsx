import { useEffect, useRef, type ReactNode } from 'react';

/** Panel kaca yang muncul setelah robot tiba. Non-modal: stasiun 3D & navbar tetap bisa diklik. */
export default function Popup({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    ref.current?.focus();
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', key);
    return () => { window.removeEventListener('keydown', key); prev?.focus?.(); };
  }, [onClose]);
  return (
    <div className="popup-wrap">
      <section className="popup" role="dialog" aria-labelledby="pop-title" tabIndex={-1} ref={ref}>
        <header><h2 id="pop-title">{title}</h2><button className="x" onClick={onClose} aria-label="Tutup">×</button></header>
        <div className="popup-body">{children}</div>
      </section>
    </div>
  );
}
