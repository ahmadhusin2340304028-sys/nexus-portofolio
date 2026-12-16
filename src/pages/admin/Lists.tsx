import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';

type Row = { id: string; name: string; status: string; created_at: string; email?: string; subject?: string | null; message?: string; comment?: string };

function useRows(table: 'messages' | 'guestbook') {
  const [rows, setRows] = useState<Row[]>([]);
  const [err, setErr] = useState('');
  const load = useCallback(async () => {
    const { data, error } = await supabase.from(table).select('*').order('created_at', { ascending: false });
    if (error) setErr(error.message); else setRows(data ?? []);
  }, [table]);
  useEffect(() => { load(); }, [load]);
  const setStatus = async (id: string, status: string) => { await supabase.from(table).update({ status }).eq('id', id); load(); };
  const remove = async (id: string) => { if (window.confirm('Hapus permanen?')) { await supabase.from(table).delete().eq('id', id); load(); } };
  return { rows, err, setStatus, remove };
}

export function Inbox() {
  const { rows, err, setStatus, remove } = useRows('messages');
  return (
    <ul className="notes">
      {err && <li className="err">{err}</li>}
      {!rows.length && <li>Belum ada pesan.</li>}
      {rows.map((m) => (
        <li key={m.id} className={m.status === 'new' ? 'is-new' : ''}>
          <strong>{m.name}</strong> <a href={`mailto:${m.email}`}>{m.email}</a> <small>{new Date(m.created_at).toLocaleString('id-ID')} · {m.status}</small>
          {m.subject && <p><b>{m.subject}</b></p>}
          <p className="pre">{m.message}</p>
          <span className="actions">
            {m.status !== 'read' && <button className="btn ghost" onClick={() => setStatus(m.id, 'read')}>Tandai dibaca</button>}
            {m.status !== 'archived' && <button className="btn ghost" onClick={() => setStatus(m.id, 'archived')}>Arsipkan</button>}
            <button className="btn ghost danger" onClick={() => remove(m.id)}>Hapus</button>
          </span>
        </li>
      ))}
    </ul>
  );
}

export function Guestbook() {
  const { rows, err, setStatus, remove } = useRows('guestbook');
  return (
    <ul className="notes">
      {err && <li className="err">{err}</li>}
      {!rows.length && <li>Belum ada komentar.</li>}
      {rows.map((g) => (
        <li key={g.id} className={g.status === 'pending' ? 'is-new' : ''}>
          <strong>{g.name}</strong> <small>{new Date(g.created_at).toLocaleString('id-ID')} · {g.status}</small>
          <p>{g.comment}</p>
          <span className="actions">
            {g.status !== 'approved' && <button className="btn ghost" onClick={() => setStatus(g.id, 'approved')}>Setujui</button>}
            {g.status !== 'rejected' && <button className="btn ghost" onClick={() => setStatus(g.id, 'rejected')}>Tolak</button>}
            <button className="btn ghost danger" onClick={() => remove(g.id)}>Hapus</button>
          </span>
        </li>
      ))}
    </ul>
  );
}
