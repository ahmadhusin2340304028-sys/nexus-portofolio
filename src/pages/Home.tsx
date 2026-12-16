import { Component, lazy, Suspense, useMemo, useState, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { hasWebGL, prefersReducedMotion } from '../lib/env';
import { supabase } from '../lib/supabase';
import { useQuery } from '../lib/useQuery';
import { useMeta } from '../lib/meta';
import ProjectCard from '../components/ProjectCard';
import type { Profile, Project } from '../types';

const Scene3D = lazy(() => import('../components/Scene3D'));

// Jika WebGL gagal di tengah jalan, situs tetap bisa dipakai (acceptance #12)
class SceneBoundary extends Component<{ children: ReactNode; fallback: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? this.props.fallback : this.props.children; }
}

type Mode = 'intro' | 'explore' | 'skipped';

export default function Home() {
  const navigate = useNavigate();
  const webgl = useMemo(hasWebGL, []);
  const animate = useMemo(() => !prefersReducedMotion(), []);
  const [mode, setMode] = useState<Mode>(() => (sessionStorage.getItem('skip3d') === '1' ? 'skipped' : 'intro'));
  const { data: profile } = useQuery<Profile>(() => supabase.from('profile').select('*').maybeSingle(), []);
  const { data: featured } = useQuery<Project[]>(() => supabase.from('projects').select('*').eq('published', true).eq('featured', true).order('sort_order').limit(3), []);
  useMeta('Beranda', profile?.headline ?? 'Portofolio interaktif developer');

  const show3d = webgl && mode !== 'skipped';
  const skip = () => { sessionStorage.setItem('skip3d', '1'); setMode('skipped'); };

  return (
    <>
      <section className="hero">
        <div className="hero-text">
          <h1>{profile?.full_name || 'Halo, saya developer.'}</h1>
          <p className="lead">{profile?.headline || 'Saya membangun web interaktif.'}</p>
          <div className="actions">
            {show3d && mode === 'intro' && <button className="btn" onClick={() => setMode('explore')}>Mulai eksplorasi</button>}
            {show3d && <button className="btn ghost" onClick={skip}>Lewati animasi 3D</button>}
            <Link className="btn ghost" to="/projects">Lihat proyek</Link>
          </div>
        </div>
        {show3d && (
          <div className="stage">
            <SceneBoundary fallback={null}>
              <Suspense fallback={<p className="stage-note">Memuat scene 3D…</p>}>
                <Scene3D explore={mode === 'explore'} animate={animate} onGo={(to) => navigate(to)} />
              </Suspense>
            </SceneBoundary>
          </div>
        )}
      </section>

      <section className="wrap" aria-labelledby="quick">
        <h2 id="quick">Navigasi cepat</h2>
        <ul className="quick">
          <li><Link to="/about">Tentang & skill</Link></li>
          <li><Link to="/projects">Semua proyek</Link></li>
          <li><Link to="/guestbook">Guestbook</Link></li>
          <li><Link to="/contact">Hubungi saya</Link></li>
        </ul>
      </section>

      {!!featured?.length && (
        <section className="wrap" aria-labelledby="feat">
          <h2 id="feat">Proyek pilihan</h2>
          <div className="grid">{featured.map((p) => <ProjectCard key={p.id} p={p} />)}</div>
        </section>
      )}
    </>
  );
}
