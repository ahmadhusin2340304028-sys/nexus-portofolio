import { supabase } from '../lib/supabase';
import { useQuery } from '../lib/useQuery';
import { useMeta } from '../lib/meta';
import type { Entry, Profile, Skill, Social } from '../types';

const KIND = { experience: 'Pengalaman', education: 'Pendidikan', certificate: 'Sertifikat' } as const;

export default function About() {
  const { data: p } = useQuery<Profile>(() => supabase.from('profile').select('*').maybeSingle(), []);
  const { data: entries } = useQuery<Entry[]>(() => supabase.from('entries').select('*').order('sort_order'), []);
  const { data: skills } = useQuery<Skill[]>(() => supabase.from('skills').select('*').order('sort_order'), []);
  const { data: socials } = useQuery<Social[]>(() => supabase.from('social_links').select('*').order('sort_order'), []);
  useMeta('Tentang', p?.bio?.slice(0, 150) ?? 'Profil, skill, dan pengalaman');

  const byCat = (skills ?? []).reduce<Record<string, Skill[]>>((a, s) => ((a[s.category] ??= []).push(s), a), {});

  return (
    <div className="wrap">
      <h1>Tentang saya</h1>
      <div className="split">
        {p?.avatar_url && <img className="avatar" src={p.avatar_url} alt={`Foto ${p.full_name}`} width={200} height={200} />}
        <div>
          <p className="lead">{p?.bio}</p>
          {p?.location && <p>{p.location}</p>}
          <div className="actions">
            <a className="btn" href={p?.cv_url || '/cv.pdf'} download>Unduh CV (PDF)</a>
            {p?.email && <a className="btn ghost" href={`mailto:${p.email}`}>{p.email}</a>}
            {(socials ?? []).map((s) => <a key={s.id} className="btn ghost" href={s.url} target="_blank" rel="noopener noreferrer">{s.platform}</a>)}
          </div>
        </div>
      </div>

      <h2>Skill</h2>
      <div className="grid">
        {Object.entries(byCat).map(([cat, list]) => (
          <section key={cat} className="panel" aria-label={cat}>
            <h3>{cat}</h3>
            <ul className="skills">
              {list.map((s) => (
                <li key={s.id}>
                  <span>{s.name}</span>
                  <meter min={0} max={5} value={s.level} aria-label={`Tingkat ${s.name}: ${s.level} dari 5`} />
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>

      {(Object.keys(KIND) as (keyof typeof KIND)[]).map((k) => {
        const list = (entries ?? []).filter((e) => e.kind === k);
        return list.length ? (
          <section key={k}>
            <h2>{KIND[k]}</h2>
            <ol className="timeline">
              {list.map((e) => (
                <li key={e.id}><strong>{e.title}</strong> — {e.org}<br /><small>{e.period}</small><p>{e.description}</p></li>
              ))}
            </ol>
          </section>
        ) : null;
      })}
    </div>
  );
}
