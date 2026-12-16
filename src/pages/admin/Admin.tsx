import { useEffect, useState, type FormEvent } from 'react';
import type { Session } from '@supabase/supabase-js';
import { configured, supabase } from '../../lib/supabase';
import { useMeta } from '../../lib/meta';
import Crud, { type Field } from './Crud';
import { Guestbook, Inbox } from './Lists';
import Stats from './Stats';

const slugify = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

const projectFields: Field[] = [
  { key: 'title', label: 'Judul', type: 'text', required: true },
  { key: 'slug', label: 'Slug URL (kosongkan = otomatis)', type: 'text' },
  { key: 'summary', label: 'Ringkasan', type: 'text' },
  { key: 'description', label: 'Deskripsi', type: 'textarea' },
  { key: 'category', label: 'Kategori', type: 'text', required: true },
  { key: 'tech', label: 'Teknologi (pisahkan koma)', type: 'tags' },
  { key: 'github_url', label: 'Link GitHub', type: 'text' },
  { key: 'demo_url', label: 'Link demo', type: 'text' },
  { key: 'cover_url', label: 'Gambar sampul', type: 'image' },
  { key: 'sort_order', label: 'Urutan', type: 'number' },
  { key: 'featured', label: 'Tampilkan di beranda', type: 'bool' },
  { key: 'published', label: 'Terbit', type: 'bool' },
];
const profileFields: Field[] = [
  { key: 'full_name', label: 'Nama lengkap', type: 'text', required: true },
  { key: 'headline', label: 'Headline', type: 'text' },
  { key: 'bio', label: 'Bio', type: 'textarea' },
  { key: 'email', label: 'Email', type: 'text' },
  { key: 'location', label: 'Lokasi', type: 'text' },
  { key: 'avatar_url', label: 'Foto profil', type: 'image' },
  { key: 'cv_url', label: 'File CV (PDF)', type: 'image' },
];
const skillFields: Field[] = [
  { key: 'category', label: 'Kategori', type: 'text', required: true },
  { key: 'name', label: 'Nama skill', type: 'text', required: true },
  { key: 'level', label: 'Level (1–5)', type: 'number' },
  { key: 'sort_order', label: 'Urutan', type: 'number' },
];
const entryFields: Field[] = [
  { key: 'kind', label: 'Jenis', type: 'select', options: ['education', 'experience', 'certificate'], required: true },
  { key: 'title', label: 'Judul', type: 'text', required: true },
  { key: 'org', label: 'Institusi / perusahaan', type: 'text' },
  { key: 'period', label: 'Periode', type: 'text' },
  { key: 'description', label: 'Deskripsi', type: 'textarea' },
  { key: 'sort_order', label: 'Urutan', type: 'number' },
];
const socialFields: Field[] = [
  { key: 'platform', label: 'Platform', type: 'text', required: true },
  { key: 'url', label: 'URL', type: 'text', required: true },
  { key: 'sort_order', label: 'Urutan', type: 'number' },
];

const TABS = ['Statistik', 'Proyek', 'Pesan', 'Guestbook', 'Profil', 'Skill', 'Riwayat', 'Sosial'] as const;

function Login() {
  const [err, setErr] = useState('');
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const { error } = await supabase.auth.signInWithPassword({ email: String(f.get('email')), password: String(f.get('password')) });
    if (error) setErr('Email atau kata sandi salah.');
  }
  return (
    <div className="wrap narrow">
      <h1>Masuk admin</h1>
      <form onSubmit={submit} className="form">
        <label>Email<input name="email" type="email" required autoComplete="username" /></label>
        <label>Kata sandi<input name="password" type="password" required autoComplete="current-password" /></label>
        <button className="btn">Masuk</button>
        {err && <p role="alert" className="err">{err}</p>}
      </form>
    </div>
  );
}

export default function Admin() {
  useMeta('Admin', '', { noindex: true });
  const [session, setSession] = useState<Session | null>(null);
  const [ready, setReady] = useState(false);
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);
  const [tab, setTab] = useState<(typeof TABS)[number]>('Statistik');

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => { setSession(data.session); setReady(true); });
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => data.subscription.unsubscribe();
  }, []);
  useEffect(() => {
    if (!session) { setIsAdmin(null); return; }
    supabase.rpc('is_admin').then(({ data }) => setIsAdmin(data === true));
  }, [session]);

  if (!configured) return <p className="wrap">Supabase belum dikonfigurasi.</p>;
  if (!ready) return <p className="wrap">Memuat…</p>;
  if (!session) return <Login />;
  if (isAdmin === null) return <p className="wrap">Memeriksa akses…</p>;
  if (!isAdmin) return (
    <div className="wrap"><h1>Akses ditolak</h1><p>Akun ini belum terdaftar sebagai admin.</p>
      <button className="btn ghost" onClick={() => supabase.auth.signOut()}>Keluar</button></div>
  );

  return (
    <div className="wrap">
      <div className="admin-head"><h1>Dashboard</h1><button className="btn ghost" onClick={() => supabase.auth.signOut()}>Keluar</button></div>
      <div role="tablist" className="tabs">
        {TABS.map((t) => <button key={t} role="tab" aria-selected={tab === t} onClick={() => setTab(t)}>{t}</button>)}
      </div>
      <div role="tabpanel">
        {tab === 'Statistik' && <Stats />}
        {tab === 'Proyek' && <Crud table="projects" fields={projectFields} titleKey="title" defaults={{ category: 'Web', published: true, sort_order: 0, tech: [] }}
          beforeSave={(p) => ({ ...p, slug: slugify(String(p.slug || p.title)) })} />}
        {tab === 'Pesan' && <Inbox />}
        {tab === 'Guestbook' && <Guestbook />}
        {tab === 'Profil' && <Crud table="profile" fields={profileFields} titleKey="full_name" order="id" canCreate={false} canDelete={false} />}
        {tab === 'Skill' && <Crud table="skills" fields={skillFields} titleKey="name" order="sort_order" defaults={{ level: 3, sort_order: 0 }} />}
        {tab === 'Riwayat' && <Crud table="entries" fields={entryFields} titleKey="title" order="sort_order" defaults={{ kind: 'experience', sort_order: 0 }} />}
        {tab === 'Sosial' && <Crud table="social_links" fields={socialFields} titleKey="platform" order="sort_order" defaults={{ sort_order: 0 }} />}
      </div>
    </div>
  );
}
