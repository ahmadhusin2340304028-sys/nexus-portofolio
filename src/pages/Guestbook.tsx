import { useState, type FormEvent } from 'react';
import { supabase } from '../lib/supabase';
import { useQuery } from '../lib/useQuery';
import { useMeta } from '../lib/meta';
import type { GuestEntry } from '../types';

export default function Guestbook() {
  useMeta('Guestbook', 'Tinggalkan komentar. Komentar tampil setelah disetujui admin.');
  const { data } = useQuery<GuestEntry[]>(() => supabase.from('guestbook').select('id,name,comment,created_at').order('created_at', { ascending: false }), []);
  const [state, setState] = useState<'idle' | 'sending' | 'ok' | 'err'>('idle');
  const [msg, setMsg] = useState('');

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    if (f.get('website')) { setState('ok'); return; }
    setState('sending');
    const { error } = await supabase.from('guestbook').insert({ name: String(f.get('name')).trim(), comment: String(f.get('comment')).trim() });
    if (error) { setMsg(error.message); setState('err'); return; }
    form.reset(); setState('ok');
  }

  return (
    <div className="wrap narrow">
      <h1>Guestbook</h1>
      <form onSubmit={submit} className="form">
        <label>Nama<input name="name" required minLength={2} maxLength={60} /></label>
        <label>Komentar<textarea name="comment" required minLength={3} maxLength={500} rows={4} /></label>
        <input name="website" tabIndex={-1} autoComplete="off" className="hp" aria-hidden="true" />
        <button className="btn" disabled={state === 'sending'}>{state === 'sending' ? 'Mengirim…' : 'Kirim komentar'}</button>
        {state === 'ok' && <p role="status" className="ok">Komentar diterima dan akan tampil setelah disetujui.</p>}
        {state === 'err' && <p role="alert" className="err">Gagal mengirim: {msg}</p>}
      </form>
      {!data?.length && <p>Belum ada komentar. Jadilah yang pertama.</p>}
      <ul className="notes">
        {(data ?? []).map((g) => (
          <li key={g.id}><strong>{g.name}</strong> <small>{new Date(g.created_at).toLocaleDateString('id-ID')}</small><p>{g.comment}</p></li>
        ))}
      </ul>
    </div>
  );
}
