import { Component, lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { configured, supabase } from '../lib/supabase';
import { useQuery } from '../lib/useQuery';
import { useMeta } from '../lib/meta';
import { hasWebGL, prefersReducedMotion } from '../lib/env';
import type { Profile, Social } from '../types';
import { byId, NAV_ORDER, SECTIONS, type SectionId } from './sections';
import { initAudio, isSoundOn, savedSoundPref, setSound, sfx } from './sfx';
import Popup from './Popup';
import * as C from '../sections/Content';

const World = lazy(() => import('./World'));

class Boundary extends Component<{ onFail: () => void; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch() { this.props.onFail(); }
  render() { return this.state.failed ? null : this.props.children; }
}

const SpeakerIcon = ({ on }: { on: boolean }) => (
  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M4 9v6h4l5 4V5L8 9H4z" />{on ? <path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12" /> : <path d="M17 9l5 6M22 9l-5 6" />}
  </svg>
);

export default function Hub() {
  const loc = useLocation(), navigate = useNavigate();
  const webgl = useMemo(hasWebGL, []);
  const reduced = useMemo(prefersReducedMotion, []);
  const [flat, setFlat] = useState(!webgl);
  const [entered, setEntered] = useState(false);
  const [sound, setSoundState] = useState(false);
  const [open, setOpen] = useState<SectionId | null>(null);
  const [navN, setNavN] = useState(0);
  const [target, setTarget] = useState<{ id: SectionId; n: number } | null>(null);

  const parts = loc.pathname.split('/').filter(Boolean);
  const section = SECTIONS.find((s) => s.path === parts[0])?.id ?? null;
  const slug = section === 'projects' ? parts[1] : undefined;
  const sectionRef = useRef(section); sectionRef.current = section;
  const navRef = useRef(navN); navRef.current = navN;

  const { data: profile } = useQuery<Profile>(() => supabase.from('profile').select('*').maybeSingle(), []);
  const { data: socials } = useQuery<Social[]>(() => supabase.from('social_links').select('*').order('sort_order'), []);
  useMeta(section ? byId(section).label : 'Portofolio', profile?.headline ?? 'Portofolio interaktif developer');

  useEffect(() => { document.documentElement.classList.add('hub-mode'); return () => document.documentElement.classList.remove('hub-mode'); }, []);
  useEffect(() => { // analitik dasar
    if (configured) supabase.from('page_views').insert({ path: loc.pathname, referrer: document.referrer || null }).then(() => {});
  }, [loc.pathname]);

  // Satu alur navigasi: URL berubah → robot berjalan → tiba → popup muncul.
  useEffect(() => {
    if (!entered) return;
    if (!section) { setOpen(null); return; }
    setOpen((o) => (o === section ? o : null));
    if (flat) { setOpen(section); return; }
    setTarget({ id: section, n: navN });
    sfx.whoosh();
  }, [section, navN, entered, flat]);

  const onArrive = useCallback((n: number) => {
    if (n !== navRef.current) return;
    sfx.arrive();
    if (sectionRef.current) setOpen(sectionRef.current);
  }, []);

  const go = (id: SectionId) => { navigate('/' + byId(id).path); setNavN((n) => n + 1); };
  const close = useCallback(() => { sfx.close(); navigate('/'); }, [navigate]);
  const enter = (withSound: boolean) => {
    initAudio(withSound); setSoundState(withSound); setEntered(true);
    if (withSound) { sfx.boot(); SECTIONS.forEach((_, i) => setTimeout(() => sfx.blip(i), 250 + i * 140)); }
  };
  const toggleSound = () => { const v = !isSoundOn(); initAudio(v); setSound(v); setSoundState(v); };
  useEffect(() => { if (open) sfx.open(); }, [open]);

  const p = profile ?? null, s = socials ?? [];
  const content = open && (
    open === 'home' ? <C.Home profile={p} socials={s} /> : open === 'about' ? <C.About profile={p} socials={s} /> :
    open === 'skills' ? <C.Skills /> : open === 'experience' ? <C.Experience /> : open === 'projects' ? <C.Projects slug={slug} /> :
    open === 'reviews' ? <C.Reviews /> : <C.Contact profile={p} socials={s} />
  );

  return (
    <div className="hub">
      <div className="stage">
        {!flat && (
          <Boundary onFail={() => setFlat(true)}>
            <Suspense fallback={<p className="stage-note">Memuat dunia 3D…</p>}>
              <World revealed={entered} active={open} animate={!reduced} targetId={target?.id ?? null} navN={target?.n ?? 0}
                onSelect={go} onArrive={onArrive} />
            </Suspense>
          </Boundary>
        )}
      </div>

      <header className="glass nav-pill">
        <Link to="/" className="brand" aria-label="NEXUS, tutup semua panel">NEXUS</Link>
        <nav aria-label="Navigasi utama">
          {NAV_ORDER.map((id) => (
            <a key={id} href={'/' + byId(id).path} aria-current={section === id ? 'page' : undefined}
              onClick={(e) => { e.preventDefault(); if (!entered) return; sfx.click(); go(id); }}>{byId(id).short}</a>
          ))}
        </nav>
        <button className="icon-btn" onClick={toggleSound} aria-label={sound ? 'Matikan suara' : 'Nyalakan suara'} aria-pressed={sound}><SpeakerIcon on={sound} /></button>
      </header>

      <div className="dock">
        {s.slice(0, 2).map((x) => <a key={x.id} className="circle" href={x.url} target="_blank" rel="noopener noreferrer" aria-label={x.platform} title={x.platform}>{x.platform.slice(0, 2)}</a>)}
        <button className="hire" onClick={() => { sfx.click(); go('contact'); }}>Hire me</button>
      </div>

      {flat && entered && !open && (
        <ul className="flat-menu">{NAV_ORDER.map((id) => <li key={id}><button className="btn ghost" onClick={() => go(id)}>{byId(id).label}</button></li>)}</ul>
      )}

      {open && <Popup key={open} title={byId(open).label} onClose={close}>{content}</Popup>}

      {!entered && (
        <div className="intro">
          <p className="eyebrow">Portofolio interaktif</p>
          <h1>{profile?.full_name || 'NEXUS'}</h1>
          <p className="lead">{profile?.headline}</p>
          <div className="actions">
            <button className="btn" onClick={() => enter(savedSoundPref())} autoFocus>Masuk</button>
            <button className="btn ghost" onClick={() => enter(false)}>Masuk tanpa suara</button>
          </div>
          {!configured && <p className="err">Supabase belum dikonfigurasi (.env.local).</p>}
        </div>
      )}
    </div>
  );
}
