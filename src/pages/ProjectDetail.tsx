import { Link, useParams } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { useQuery } from '../lib/useQuery';
import { useMeta } from '../lib/meta';
import type { Project } from '../types';

export default function ProjectDetail() {
  const { slug } = useParams();
  const { data: p, loading } = useQuery<Project>(() => supabase.from('projects').select('*').eq('slug', slug ?? '').eq('published', true).maybeSingle(), [slug]);
  useMeta(p?.title ?? 'Proyek', p?.summary, { image: p?.cover_url });

  if (loading) return <p className="wrap">Memuat…</p>;
  if (!p) return <div className="wrap"><h1>Proyek tidak ditemukan</h1><Link to="/projects">Kembali ke daftar proyek</Link></div>;
  return (
    <article className="wrap narrow">
      <p><Link to="/projects">← Semua proyek</Link></p>
      <h1>{p.title}</h1>
      <p className="lead">{p.summary}</p>
      {p.cover_url && <img className="cover" src={p.cover_url} alt={`Tampilan proyek ${p.title}`} width={1280} height={720} />}
      <p className="pre">{p.description}</p>
      <h2>Teknologi</h2>
      <ul className="chips">{p.tech.map((t) => <li key={t}>{t}</li>)}</ul>
      <div className="actions">
        {p.github_url && <a className="btn" href={p.github_url} target="_blank" rel="noopener noreferrer">Kode di GitHub</a>}
        {p.demo_url && <a className="btn ghost" href={p.demo_url} target="_blank" rel="noopener noreferrer">Buka demo</a>}
      </div>
    </article>
  );
}
