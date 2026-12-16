import { useEffect } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { useTheme } from '../context/Theme';
import { configured, supabase } from '../lib/supabase';
import { useQuery } from '../lib/useQuery';
import type { Social } from '../types';

const links = [['/', 'Beranda'], ['/about', 'Tentang'], ['/projects', 'Proyek'], ['/guestbook', 'Guestbook'], ['/contact', 'Kontak']];

export default function Layout() {
  const { theme, toggle } = useTheme();
  const { pathname } = useLocation();
  const { data: socials } = useQuery<Social[]>(() => supabase.from('social_links').select('*').order('sort_order'), []);

  // Analitik dasar (FR-16) + scroll ke atas saat pindah halaman
  useEffect(() => {
    window.scrollTo(0, 0);
    if (!configured || pathname.startsWith('/admin')) return;
    supabase.from('page_views').insert({ path: pathname, referrer: document.referrer || null }).then(() => {});
  }, [pathname]);

  return (
    <>
      <a className="skip" href="#main">Lewati ke konten</a>
      <header className="bar">
        <Link to="/" className="brand" aria-label="NEXUS, ke beranda">NEXUS</Link>
        <nav aria-label="Navigasi utama">
          {links.map(([to, label]) => (
            <NavLink key={to} to={to} end={to === '/'}>{label}</NavLink>
          ))}
        </nav>
        <button className="icon-btn" onClick={toggle} aria-label={theme === 'dark' ? 'Ganti ke mode terang' : 'Ganti ke mode gelap'}>
          {theme === 'dark' ? '☀' : '☾'}
        </button>
      </header>
      {!configured && <p className="notice">Supabase belum dikonfigurasi. Salin .env.example menjadi .env.local dan isi nilainya.</p>}
      <main id="main"><Outlet /></main>
      <footer className="foot">
        <span>© {new Date().getFullYear()} NEXUS</span>
        <span className="socials">
          {(socials ?? []).map((s) => <a key={s.id} href={s.url} target="_blank" rel="noopener noreferrer">{s.platform}</a>)}
        </span>
      </footer>
    </>
  );
}
