import { useMemo, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { useQuery } from '../lib/useQuery';
import ProjectCard from '../components/ProjectCard';
import type { Entry, GuestEntry, Profile, Project, Skill, Social } from '../types';

type P = { profile: Profile | null; socials: Social[] };
const cv = (p: Profile | null) => p?.cv_url || '/cv.pdf';

export function Home({ profile }: P) {
  return (
    <div>
      <p className="eyebrow">Halo, saya</p>
      <h3 className="big">{profile?.full_name || 'Developer'}</h3>
      <p className="lead">{profile?.headline}</p>
      <p>{profile?.bio}</p>
      <div className="actions">
        <Link className="btn" to="/projects">Lihat proyek</Link>
        <Link className="btn ghost" to="/contact">Hire me</Link>
        <a className="btn ghost" href={cv(profile)} download>Unduh CV</a>
      </div>
    </div>
  );
}

export function About({ profile, socials }: P) {
  return (
    <div className="split">
      <div>
        <p className="lead">{profile?.bio}</p>
        {profile?.location && <p>{profile.location}</p>}
        <div className="actions">
          <a className="btn" href={cv(profile)} download>Unduh CV (PDF)</a>
          {socials.map((s) => <a key={s.id} className="btn ghost" href={s.url} target="_blank" rel="noopener noreferrer">{s.platform}</a>)}
        </div>
      </div>
      <div className="photo">
        {profile?.avatar_url ? <img src={profile.avatar_url} alt={`Foto ${profile.full_name}`} width={220} height={280} /> : <span>photo</span>}
      </div>
    </div>
  );
}

export function Skills() {
  const { data } = useQuery<Skill[]>(() => supabase.from('skills').select('*').order('sort_order'), []);
  const byCat = (data ?? []).reduce<Record<string, Skill[]>>((a, s) => ((a[s.category] ??= []).push(s), a), {});
  return (
    <div className="grid">
      {Object.entries(byCat).map(([cat, list]) => (
        <section key={cat} className="panel" aria-label={cat}>
          <h3>{cat}</h3>
          <ul className="skills">
            {list.map((s) => <li key={s.id}><span>{s.name}</span><meter min={0} max={5} value={s.level} aria-label={`Tingkat ${s.name}: ${s.level} dari 5`} /></li>)}
          </ul>
        </section>
      ))}
      {data && !data.length && <p>Belum ada skill.</p>}
    </div>
  );
}

const KIND = { experience: 'Pengalaman', education: 'Pendidikan', certificate: 'Sertifikat' } as const;
export function Experience() {
  const { data } = useQuery<Entry[]>(() => supabase.from('entries').select('*').order('sort_order'), []);
  return (
    <div>
      {(Object.keys(KIND) as (keyof typeof KIND)[]).map((k) => {
        const list = (data ?? []).filter((e) => e.kind === k);
        return list.length ? (
          <section key={k}>
            <h3>{KIND[k]}</h3>
            <ol className="timeline">{list.map((e) => <li key={e.id}><strong>{e.title}</strong> — {e.org}<br /><small>{e.period}</small><p>{e.description}</p></li>)}</ol>
          </section>
        ) : null;
      })}
    </div>
  );
}

export function Projects({ slug }: { slug?: string }) {
  const navigate = useNavigate();
  const { data, loading, error } = useQuery<Project[]>(
    () => supabase.from('projects').select('*').eq('published', true).order('sort_order').order('created_at', { ascending: false }), []);
  const [q, setQ] = useState('');
  const [cat, setCat] = useState('Semua');
  const cats = useMemo(() => ['Semua', ...new Set((data ?? []).map((p) => p.category))], [data]);

  if (slug) {
    const p = (data ?? []).find((x) => x.slug === slug);
    if (loading) return <p>Memuat…</p>;
    if (!p) return <div><p>Proyek tidak ditemukan.</p><button className="btn ghost" onClick={() => navigate('/projects')}>← Semua proyek</button></div>;
    return (
      <article>
        <button className="btn ghost" onClick={() => navigate('/projects')}>← Semua proyek</button>
        <h3 className="big">{p.title}</h3>
        <p className="lead">{p.summary}</p>
        {p.cover_url && <img className="cover" src={p.cover_url} alt={`Tampilan proyek ${p.title}`} width={1280} height={720} />}
        <p className="pre">{p.description}</p>
        <ul className="chips">{p.tech.map((t) => <li key={t}>{t}</li>)}</ul>
        <div className="actions">
          {p.github_url && <a className="btn" href={p.github_url} target="_blank" rel="noopener noreferrer">Kode di GitHub</a>}
          {p.demo_url && <a className="btn ghost" href={p.demo_url} target="_blank" rel="noopener noreferrer">Buka demo</a>}
        </div>
      </article>
    );
  }

  const list = (data ?? []).filter((p) => (cat === 'Semua' || p.category === cat) && `${p.title} ${p.summary} ${p.tech.join(' ')}`.toLowerCase().includes(q.trim().toLowerCase()));
  return (
    <div>
      <div className="filters">
        <label>Cari proyek<input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Judul atau teknologi" /></label>
        <label>Kategori<select value={cat} onChange={(e) => setCat(e.target.value)}>{cats.map((c) => <option key={c}>{c}</option>)}</select></label>
      </div>
      {loading && <p>Memuat proyek…</p>}
      {error && <p role="alert" className="err">Gagal memuat proyek: {error}</p>}
      {!loading && !error && !list.length && <p>Tidak ada proyek yang cocok.</p>}
      <div className="grid">{list.map((p) => <ProjectCard key={p.id} p={p} />)}</div>
    </div>
  );
}

function useSend(table: 'messages' | 'guestbook') {
  const [state, setState] = useState<'idle' | 'sending' | 'ok' | 'err'>('idle');
  const [msg, setMsg] = useState('');
  async function submit(e: FormEvent<HTMLFormElement>, pick: (f: FormData) => Record<string, unknown>) {
    e.preventDefault();
    const form = e.currentTarget, f = new FormData(form);
    if (f.get('website')) { setState('ok'); return; } // honeypot
    setState('sending');
    const { error } = await supabase.from(table).insert(pick(f)); // tanpa .select(): anon tidak boleh membaca
    if (error) { setMsg(error.message); setState('err'); return; }
    form.reset(); setState('ok');
  }
  return { state, msg, submit };
}
const str = (f: FormData, k: string) => String(f.get(k) ?? '').trim();

export function Reviews() {
  const { data } = useQuery<GuestEntry[]>(() => supabase.from('guestbook').select('id,name,comment,created_at').order('created_at', { ascending: false }), []);
  const { state, msg, submit } = useSend('guestbook');
  return (
    <div>
      <form className="form" onSubmit={(e) => submit(e, (f) => ({ name: str(f, 'name'), comment: str(f, 'comment') }))}>
        <label>Nama<input name="name" required minLength={2} maxLength={60} /></label>
        <label>Komentar<textarea name="comment" required minLength={3} maxLength={500} rows={3} /></label>
        <input name="website" tabIndex={-1} autoComplete="off" className="hp" aria-hidden="true" />
        <button className="btn" disabled={state === 'sending'}>{state === 'sending' ? 'Mengirim…' : 'Kirim komentar'}</button>
        {state === 'ok' && <p role="status" className="ok">Diterima, akan tampil setelah disetujui.</p>}
        {state === 'err' && <p role="alert" className="err">Gagal mengirim: {msg}</p>}
      </form>
      <ul className="notes">
        {(data ?? []).map((g) => <li key={g.id}><strong>{g.name}</strong> <small>{new Date(g.created_at).toLocaleDateString('id-ID')}</small><p>{g.comment}</p></li>)}
        {data && !data.length && <li>Belum ada komentar. Jadilah yang pertama.</li>}
      </ul>
    </div>
  );
}

export function Contact({ profile, socials }: P) {
  const { state, msg, submit } = useSend('messages');
  return (
    <div>
      <p className="lead">Tertarik bekerja sama? Kirim pesan{profile?.email ? <> atau email <a href={`mailto:${profile.email}`}>{profile.email}</a></> : ''}.</p>
      <form className="form" onSubmit={(e) => submit(e, (f) => ({ name: str(f, 'name'), email: str(f, 'email'), subject: str(f, 'subject') || null, message: str(f, 'message') }))}>
        <label>Nama<input name="name" required minLength={2} maxLength={80} autoComplete="name" /></label>
        <label>Email<input name="email" type="email" required maxLength={120} autoComplete="email" /></label>
        <label>Subjek (opsional)<input name="subject" maxLength={120} /></label>
        <label>Pesan<textarea name="message" required minLength={10} maxLength={2000} rows={5} /></label>
        <input name="website" tabIndex={-1} autoComplete="off" className="hp" aria-hidden="true" />
        <button className="btn" disabled={state === 'sending'}>{state === 'sending' ? 'Mengirim…' : 'Kirim pesan'}</button>
        {state === 'ok' && <p role="status" className="ok">Pesan terkirim. Terima kasih!</p>}
        {state === 'err' && <p role="alert" className="err">Gagal mengirim: {msg}</p>}
      </form>
      <div className="actions">{socials.map((s) => <a key={s.id} className="btn ghost" href={s.url} target="_blank" rel="noopener noreferrer">{s.platform}</a>)}</div>
    </div>
  );
}
