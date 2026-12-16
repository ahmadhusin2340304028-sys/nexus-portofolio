import { useMemo, useState } from 'react';
import { supabase } from '../lib/supabase';
import { useQuery } from '../lib/useQuery';
import { useMeta } from '../lib/meta';
import ProjectCard from '../components/ProjectCard';
import type { Project } from '../types';

export default function Projects() {
  useMeta('Proyek', 'Daftar proyek yang pernah saya kembangkan, lengkap dengan teknologi dan tautan GitHub.');
  const { data, loading, error } = useQuery<Project[]>(
    () => supabase.from('projects').select('*').eq('published', true).order('sort_order').order('created_at', { ascending: false }), []);
  const [q, setQ] = useState('');
  const [cat, setCat] = useState('Semua');

  const cats = useMemo(() => ['Semua', ...new Set((data ?? []).map((p) => p.category))], [data]);
  const list = (data ?? []).filter((p) =>
    (cat === 'Semua' || p.category === cat) && `${p.title} ${p.summary} ${p.tech.join(' ')}`.toLowerCase().includes(q.trim().toLowerCase()));

  return (
    <div className="wrap">
      <h1>Proyek</h1>
      <div className="filters">
        <label>Cari proyek<input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Judul atau teknologi" /></label>
        <label>Kategori
          <select value={cat} onChange={(e) => setCat(e.target.value)}>{cats.map((c) => <option key={c}>{c}</option>)}</select>
        </label>
      </div>
      {loading && <p>Memuat proyek…</p>}
      {error && <p role="alert" className="err">Gagal memuat proyek: {error}</p>}
      {!loading && !error && !list.length && <p>Tidak ada proyek yang cocok. Coba ubah kata kunci atau kategori.</p>}
      <div className="grid">{list.map((p) => <ProjectCard key={p.id} p={p} />)}</div>
    </div>
  );
}
