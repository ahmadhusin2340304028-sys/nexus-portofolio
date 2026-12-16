import { Link } from 'react-router-dom';
import type { Project } from '../types';

export default function ProjectCard({ p }: { p: Project }) {
  return (
    <article className="card">
      {p.cover_url && <img src={p.cover_url} alt="" loading="lazy" width={640} height={360} />}
      <div className="card-body">
        <span className="tag">{p.category}</span>
        <h3><Link to={`/projects/${p.slug}`}>{p.title}</Link></h3>
        <p>{p.summary}</p>
        <ul className="chips">{p.tech.map((t) => <li key={t}>{t}</li>)}</ul>
      </div>
    </article>
  );
}
