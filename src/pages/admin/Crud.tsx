import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { supabase } from '../../lib/supabase';

export type Field = { key: string; label: string; type: 'text' | 'textarea' | 'number' | 'bool' | 'tags' | 'image' | 'select'; options?: string[]; required?: boolean };
type Row = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
type Props = {
  table: string; fields: Field[]; titleKey: string; order?: string;
  canCreate?: boolean; canDelete?: boolean; defaults?: Row; beforeSave?: (p: Row) => Row;
};

/** Editor CRUD generik: dipakai untuk proyek, profil, skill, riwayat, dan sosial media. */
export default function Crud({ table, fields, titleKey, order = 'created_at', canCreate = true, canDelete = true, defaults = {}, beforeSave }: Props) {
  const [rows, setRows] = useState<Row[]>([]);
  const [form, setForm] = useState<Row | null>(null);
  const [msg, setMsg] = useState('');

  const load = useCallback(async () => {
    const { data, error } = await supabase.from(table).select('*').order(order, { ascending: true });
    if (error) setMsg(error.message); else setRows(data ?? []);
  }, [table, order]);
  useEffect(() => { load(); }, [load]);

  const open = (r: Row, isNew = false) => setForm({
    ...r, __new: isNew,
    ...Object.fromEntries(fields.filter((f) => f.type === 'tags').map((f) => [f.key, (r[f.key] ?? []).join(', ')])),
  });

  async function save(e: FormEvent) {
    e.preventDefault();
    if (!form) return;
    let p: Row = {};
    for (const f of fields) {
      let v = form[f.key];
      if (f.type === 'tags') v = String(v ?? '').split(',').map((s) => s.trim()).filter(Boolean);
      else if (f.type === 'number') v = Number(v || 0);
      else if (f.type === 'bool') v = Boolean(v);
      else if ((v === '' || v === undefined) && !f.required) v = null;
      p[f.key] = v;
    }
    if (beforeSave) p = beforeSave(p);
    const { error } = form.__new ? await supabase.from(table).insert(p) : await supabase.from(table).update(p).eq('id', form.id);
    if (error) { setMsg(error.message); return; }
    setMsg('Tersimpan.'); setForm(null); load();
  }

  async function remove(r: Row) {
    if (!window.confirm(`Hapus "${r[titleKey]}"? Tindakan ini tidak bisa dibatalkan.`)) return;
    const { error } = await supabase.from(table).delete().eq('id', r.id);
    if (error) setMsg(error.message); else load();
  }

  async function upload(key: string, file: File) {
    const path = `${table}/${Date.now()}-${file.name.replace(/[^\w.-]/g, '_')}`;
    const { error } = await supabase.storage.from('portfolio').upload(path, file);
    if (error) { setMsg(error.message); return; }
    setForm((f) => f && { ...f, [key]: supabase.storage.from('portfolio').getPublicUrl(path).data.publicUrl });
  }

  if (form) return (
    <form onSubmit={save} className="form">
      {fields.map((f) => (
        <label key={f.key}>{f.label}
          {f.type === 'textarea' ? <textarea rows={5} value={form[f.key] ?? ''} onChange={(e) => setForm({ ...form, [f.key]: e.target.value })} />
            : f.type === 'bool' ? <input type="checkbox" checked={Boolean(form[f.key])} onChange={(e) => setForm({ ...form, [f.key]: e.target.checked })} />
            : f.type === 'select' ? <select value={form[f.key] ?? ''} onChange={(e) => setForm({ ...form, [f.key]: e.target.value })}>{f.options?.map((o) => <option key={o}>{o}</option>)}</select>
            : f.type === 'image' ? <>
                <input type="file" onChange={(e) => e.target.files?.[0] && upload(f.key, e.target.files[0])} />
                {form[f.key] && <small>{form[f.key]}</small>}
              </>
            : <input type={f.type === 'number' ? 'number' : 'text'} required={f.required} value={form[f.key] ?? ''} onChange={(e) => setForm({ ...form, [f.key]: e.target.value })} />}
        </label>
      ))}
      <div className="actions"><button className="btn">Simpan</button><button type="button" className="btn ghost" onClick={() => setForm(null)}>Batal</button></div>
      {msg && <p role="alert" className="err">{msg}</p>}
    </form>
  );

  return (
    <div>
      {canCreate && <button className="btn" onClick={() => open(defaults, true)}>Tambah baru</button>}
      {msg && <p role="status">{msg}</p>}
      <ul className="rows">
        {rows.map((r) => (
          <li key={r.id}>
            <span>{String(r[titleKey])}{r.published === false && <em> (draf)</em>}</span>
            <span className="actions">
              <button className="btn ghost" onClick={() => open(r)}>Ubah</button>
              {canDelete && <button className="btn ghost danger" onClick={() => remove(r)}>Hapus</button>}
            </span>
          </li>
        ))}
        {!rows.length && <li>Belum ada data.</li>}
      </ul>
    </div>
  );
}
