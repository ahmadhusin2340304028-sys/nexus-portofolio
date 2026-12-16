import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';

type View = { path: string; created_at: string };

export default function Stats() {
  const [views, setViews] = useState<View[]>([]);
  const [unread, setUnread] = useState(0);
  const [pending, setPending] = useState(0);

  useEffect(() => {
    const since = new Date(Date.now() - 30 * 864e5).toISOString();
    supabase.from('page_views').select('path,created_at').gte('created_at', since).order('created_at', { ascending: false }).limit(5000)
      .then(({ data }) => setViews(data ?? []));
    supabase.from('messages').select('id', { count: 'exact', head: true }).eq('status', 'new').then(({ count }) => setUnread(count ?? 0));
    supabase.from('guestbook').select('id', { count: 'exact', head: true }).eq('status', 'pending').then(({ count }) => setPending(count ?? 0));
  }, []);

  const week = Date.now() - 7 * 864e5;
  const last7 = views.filter((v) => new Date(v.created_at).getTime() >= week).length;
  const top = Object.entries(views.reduce<Record<string, number>>((a, v) => ((a[v.path] = (a[v.path] ?? 0) + 1), a), {}))
    .sort((a, b) => b[1] - a[1]).slice(0, 8);

  return (
    <div>
      <ul className="stats">
        <li><b>{views.length}</b> kunjungan halaman (30 hari)</li>
        <li><b>{last7}</b> kunjungan (7 hari)</li>
        <li><b>{unread}</b> pesan belum dibaca</li>
        <li><b>{pending}</b> komentar menunggu moderasi</li>
      </ul>
      <h2>Halaman terpopuler</h2>
      <ul className="rows">{top.map(([p, n]) => <li key={p}><span>{p}</span><b>{n}</b></li>)}{!top.length && <li>Belum ada data kunjungan.</li>}</ul>
    </div>
  );
}
