import { useState, type FormEvent } from 'react';
import { supabase } from '../lib/supabase';
import { useMeta } from '../lib/meta';

export default function Contact() {
  useMeta('Kontak', 'Kirim pesan langsung kepada saya.');
  const [state, setState] = useState<'idle' | 'sending' | 'ok' | 'err'>('idle');
  const [msg, setMsg] = useState('');

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    if (f.get('website')) { setState('ok'); return; } // honeypot: bot mengisi kolom tersembunyi
    const row = { name: String(f.get('name')).trim(), email: String(f.get('email')).trim(), subject: String(f.get('subject') || '').trim() || null, message: String(f.get('message')).trim() };
    setState('sending');
    const { error } = await supabase.from('messages').insert(row); // tanpa .select(): anon tidak boleh membaca
    if (error) { setMsg(error.message); setState('err'); return; }
    form.reset(); setState('ok');
  }

  return (
    <div className="wrap narrow">
      <h1>Kontak</h1>
      <form onSubmit={submit} className="form">
        <label>Nama<input name="name" required minLength={2} maxLength={80} autoComplete="name" /></label>
        <label>Email<input name="email" type="email" required maxLength={120} autoComplete="email" /></label>
        <label>Subjek (opsional)<input name="subject" maxLength={120} /></label>
        <label>Pesan<textarea name="message" required minLength={10} maxLength={2000} rows={6} /></label>
        <input name="website" tabIndex={-1} autoComplete="off" className="hp" aria-hidden="true" />
        <button className="btn" disabled={state === 'sending'}>{state === 'sending' ? 'Mengirim…' : 'Kirim pesan'}</button>
        {state === 'ok' && <p role="status" className="ok">Pesan terkirim. Terima kasih!</p>}
        {state === 'err' && <p role="alert" className="err">Pesan gagal dikirim: {msg}</p>}
      </form>
    </div>
  );
}
