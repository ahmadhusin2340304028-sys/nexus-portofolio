# NEXUS — Peta Jalan Menuju Rilis

Estimasi: 3–4 minggu paruh waktu. Urutan di bawah sengaja dibuat agar tiap fase menghasilkan sesuatu yang bisa dites.

## 0. Pembagian tugas

**Sudah dikerjakan di starter ini (sudah lolos typecheck & build produksi):**
Skema database + RLS + anti-spam + storage (`supabase/schema.sql`), seed data, seluruh halaman publik, scene 3D (robot placeholder + 4 checkpoint), fallback tanpa WebGL, tombol lewati, dark/light mode, kontak, guestbook, dashboard admin (login, CRUD proyek/profil/skill/riwayat/sosial, pesan, moderasi, statistik), SEO dasar + sitemap, reduced motion, dan code-splitting Three.js.

**Hanya bisa kamu kerjakan** (saya tidak punya akses akun, perangkat, atau materi pribadimu): lihat Fase 0, 1, 2, 5, 9 dan 10 — ditandai **[KAMU]**.

## 1. Catatan tentang PRD (putuskan sebelum lanjut)

| Temuan | Keputusan di starter |
|---|---|
| FR-07 menyebut "chat atau contact form" | MVP = contact form. Realtime chat ada di Future Development. |
| FR-16 Analytics ada di requirement, tapi "Visitor analytics" ada di Future | Dibuat versi dasar (`page_views`, 30 hari, halaman terpopuler). |
| FR-13 minta kelola sertifikat | Digabung di tabel `entries` (jenis: education / experience / certificate). |
| Situs React (SPA) → NFR-06 SEO "dapat diindeks" | Google bisa merender JS, tapi bot sosmed (WhatsApp, LinkedIn) tidak membaca OG tag dinamis. Lihat Fase 6 untuk solusi prerender. |
| NFR-04 "mencegah spam" tanpa detail | Honeypot + batas kiriman per jam di database. Disarankan tambah Cloudflare Turnstile (Fase 8). |
| Model 3D Blender | Belum ada aset. Starter memakai robot dari primitif; ganti dengan GLB buatanmu (Fase 5). |

## 2. Fase-fase

### Fase 0 — Persiapan **[KAMU]** (±1 jam)
1. Pasang Node.js 20 LTS, Git, VS Code. Pasang Blender dan buat akun Figma bila perlu.
2. Buat akun: GitHub, Supabase (supabase.com), Cloudflare.
3. Siapkan folder kerja, ekstrak starter ini, jalankan `git init`.

### Fase 1 — Konten & desain **[KAMU]** (3–5 hari)
Konten adalah penentu utama kesuksesan; recruiter menilai ini lebih dulu daripada 3D-nya.
1. Tulis: nama, headline satu kalimat, bio 2–3 kalimat, lokasi, email kerja.
2. Pilih 3–6 proyek terbaik. Untuk tiap proyek siapkan: judul, ringkasan 1 kalimat, deskripsi (masalah → solusi → peran kamu → hasil), teknologi, link GitHub, link demo, screenshot 1280×720.
3. Siapkan CV PDF (maks 2 MB), foto profil persegi (min 400×400), daftar skill + level jujur 1–5, pendidikan, pengalaman, sertifikat.
4. Di Figma: wireframe Beranda, Proyek, Detail, Kontak (mobile dulu). Warna dan font starter ada di `src/styles.css` (variabel `:root`) — ubah sesuai seleranya.
5. Rancang karakter robot (sketsa) dan 4 checkpoint yang akan dikunjungi.

### Fase 2 — Supabase **[KAMU]** (±1 jam)
1. Buat project baru (pilih region terdekat, mis. Singapore). Simpan password database.
2. SQL Editor → tempel seluruh `supabase/schema.sql` → Run. Lalu `supabase/seed.sql` → Run.
3. Authentication → Users → **Add user** (email + password kuat). Authentication → Providers/Sign In → **matikan "Allow new users to sign up"**. Aktifkan MFA bila tersedia.
4. SQL Editor, jalankan (ganti email):
   `insert into public.admins (user_id) select id from auth.users where email = 'EMAIL_ADMIN_KAMU';`
5. Project Settings → API: salin **Project URL** dan **anon public key**. Jangan pernah memakai `service_role` di frontend atau commit ke Git.
6. Uji RLS (SQL Editor → pilih role `anon`, atau lewat curl dengan anon key). Harus **gagal/kosong**:
   - `select * from messages` → kosong
   - `select * from page_views` → kosong
   - `select * from guestbook where status='pending'` → kosong
   - `insert into guestbook (name,comment,status) values ('x','yyy','approved')` → ditolak
   - `update projects set title='x'` → 0 baris berubah

### Fase 3 — Jalankan lokal (±30 menit)
```bash
npm install
cp .env.example .env.local     # isi VITE_SUPABASE_URL dan VITE_SUPABASE_PUBLISHABLE_KEY
npm run dev                    # http://localhost:5173
```
Cek: beranda tampil, data seed muncul, `/admin` bisa login. Lalu buat repo GitHub (privat dulu) dan `git push`.

### Fase 4 — Isi konten lewat /admin
Hapus data contoh, isi Profil, Skill, Riwayat, Sosial, dan tambah proyek asli. Unggah CV di tab Profil (kolom "File CV") — URL-nya otomatis dipakai tombol Unduh CV. Taruh juga salinan di `public/cv.pdf` sebagai cadangan.

### Fase 5 — Aset 3D **[KAMU]** (3–7 hari, bagian paling lama)
1. Model robot di Blender, target **< 20k segitiga**, tekstur maks 1024 px, satu material bila bisa.
2. Ekspor GLB. Kompres: `npx @gltf-transform/cli optimize robot.glb public/robot.glb --compress draco --texture-compress webp`. Target < 1,5 MB.
3. Di `src/components/Scene3D.tsx`, ganti isi `<Robot>` dengan `const { scene } = useGLTF('/robot.glb'); return <primitive object={scene} />` dan tambahkan `useGLTF.preload('/robot.glb')`.
4. Animasi (idle, melambai) dibuat di Blender (Action) lalu dimainkan dengan `useAnimations` dari drei.
5. Sesuaikan posisi checkpoint di array `STOPS`. Jaga agar tetap terbaca di layar sempit.
6. GSAP (ada di PRD) belum dipasang karena belum dibutuhkan. Pasang (`npm i gsap`) hanya jika kamu ingin transisi intro yang rumit; satu momen intro yang rapi lebih baik daripada animasi di setiap section.

### Fase 6 — Poles & SEO
1. Favicon, `og:image` 1200×630 (taruh di `public/`, tambahkan di `index.html`).
2. Cek tiap halaman punya `title` dan `description` unik (sudah lewat `useMeta`).
3. Sitemap otomatis dibuat saat build bila `SITE_URL` diisi. Daftarkan ke Google Search Console.
4. **Prerender (disarankan):** agar preview link di WhatsApp/LinkedIn dan crawler non-JS membaca konten, tambahkan prerender statis (mis. paket `vite-prerender-plugin` atau `react-snap`) untuk rute publik, atau pindahkan ke framework SSR bila SEO jadi prioritas utama.
5. Periksa semua gambar punya `alt` bermakna dan ukuran (width/height) agar tidak melompat.

### Fase 7 — Aksesibilitas & performa
1. Keyboard: tekan Tab dari awal ke akhir di setiap halaman — fokus selalu terlihat, tidak ada jebakan.
2. Reduced motion: aktifkan di OS ("Reduce motion") → robot diam, Lenis mati.
3. Tanpa WebGL: di Chrome matikan hardware acceleration, atau tes di browser lawas → beranda harus tetap tampil dengan navigasi cepat.
4. Lighthouse (mobile) target: Performance ≥ 85, Accessibility ≥ 95, SEO ≥ 95, Best Practices ≥ 95.
5. Uji di HP kelas menengah sungguhan (bukan emulator) dan di Safari iOS bila memungkinkan.
6. Kontras: periksa kedua tema dengan DevTools → Accessibility.

### Fase 8 — Keamanan
- [ ] Sign-up publik Supabase mati; hanya akun di tabel `admins` yang bisa masuk dashboard.
- [ ] Tidak ada `service_role`/secret di repo (`git log -p | grep -i service_role` harus kosong).
- [ ] Semua tabel RLS aktif (Table Editor → tidak ada label "RLS disabled").
- [ ] Tambah **Cloudflare Turnstile** pada form kontak/guestbook (token diverifikasi di Supabase Edge Function) bila spam muncul.
- [ ] Notifikasi email pesan baru: Database Webhook → Edge Function → Resend (opsional).
- [ ] Aktifkan backup / catat cara ekspor data Supabase.

### Fase 9 — Deploy **[KAMU]** (±1 jam)
1. Cloudflare → Workers & Pages → Create → Pages → Connect to Git → pilih repo.
2. Build command: `npm run build` · Output directory: `dist` · Environment variables: `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`, `SITE_URL`, `NODE_VERSION=20`.
3. Setelah live, Supabase → Authentication → URL Configuration: isi **Site URL** dengan domain produksi.
4. (Opsional) domain sendiri lewat tab Custom domains.
5. Agar sitemap memuat proyek baru, buat **Deploy Hook** di Cloudflare dan panggil setelah menambah proyek (atau trigger ulang manual).
6. Setiap `git push` ke branch utama akan deploy otomatis; gunakan branch lain untuk preview.

### Fase 10 — Uji penerimaan **[KAMU]**
| # | Kriteria PRD | Cara menguji |
|---|---|---|
| 1 | Akses beranda tanpa login | Buka di jendela incognito |
| 2 | Animasi 3D jalan di perangkat WebGL | Klik "Mulai eksplorasi", checkpoint muncul |
| 3 | Bisa lewati animasi | Klik "Lewati animasi 3D"; muat ulang tetap terlewati |
| 4 | Navigasi tanpa dunia 3D | Pakai menu atas dan "Navigasi cepat" |
| 5 | Info proyek terbaca | Buka detail proyek di HP |
| 6–7 | Admin CRUD proyek, tersimpan di DB | Tambah → ubah → hapus; cek di Supabase Table Editor |
| 8 | Kirim pesan | Kirim lewat /contact; muncul di tab Pesan |
| 9 | Kelola komentar | Kirim komentar → setujui → muncul di /guestbook |
| 10 | Ganti tema | Toggle, muat ulang (pilihan tersimpan) |
| 11 | Dapat dipakai di mobile | Uji di HP sungguhan |
| 12 | Fallback tanpa WebGL | Lihat Fase 7 butir 3 |

Tambahan dari Success Metrics: coba akses `/admin` tanpa login (hanya form login), dan ubah konten proyek tanpa menyentuh kode.

### Fase 11 — Setelah rilis (urutan saran)
1. Tambahkan link portofolio ke CV, GitHub README profil, LinkedIn.
2. Pantau tab Statistik tiap minggu; perbaiki halaman yang tidak dikunjungi.
3. Future development, dari yang paling berguna: filter lanjutan → multibahasa (ID/EN) → analitik lebih rinci → realtime chat (Supabase Realtime) → asisten AI → demo interaktif.

## 3. Peta requirement → kode

| Requirement | Lokasi |
|---|---|
| FR-01, 02 Intro & navigasi 3D | `pages/Home.tsx`, `components/Scene3D.tsx`, `components/Layout.tsx` |
| FR-03, 04, 09, 10 Profil, skill, sosial, CV | `pages/About.tsx` |
| FR-05 Proyek (cari, filter, detail) | `pages/Projects.tsx`, `pages/ProjectDetail.tsx` |
| FR-06 Tema | `context/Theme.tsx` |
| FR-07 Kontak · FR-08 Guestbook | `pages/Contact.tsx`, `pages/Guestbook.tsx` |
| FR-11–15 Admin | `pages/admin/*` |
| FR-16 Analitik | `Layout.tsx` (pencatatan), `admin/Stats.tsx` |
| NFR-01 Performa | lazy-load Scene3D, `loading="lazy"`, `dpr` dibatasi |
| NFR-03 Aksesibilitas | skip link, fokus terlihat, `prefers-reduced-motion`, fallback non-WebGL |
| NFR-04 Keamanan | `supabase/schema.sql` (RLS, constraint, trigger rate-limit), honeypot |
| NFR-06 SEO | `lib/meta.ts`, `scripts/generate-sitemap.mjs`, `public/robots.txt` |

---

## Pembaruan v2 — Konsep "Hub 3D" tunggal

Konsep baru menggantikan halaman biasa + mode lewati: satu dunia 3D untuk semua pengunjung.

- Robot di tengah lantai grid neon; 7 stasiun 3D (Home, About, Skills, Experience, Project, What others say, Contact) mengelilinginya.
- Klik stasiun **atau** menu navbar → URL berubah (`/about`, `/projects/slug`, dst.) → robot berjalan → saat tiba, popup kaca berisi konten muncul.
- Navbar: kaca, opasitas 75%, blur. Tombol Hire me membuka Contact.
- Suara disintesis lewat Web Audio (tanpa file): dengung ambient, hover, klik, whoosh, dentang tiba, buka/tutup popup. Pengunjung memilih "Masuk" / "Masuk tanpa suara" (browser memang mewajibkan klik sebelum audio).
- Tetap ada jalur darurat (bukan fitur "lewati"): bila WebGL tidak ada/gagal, atau pengguna memakai *reduced motion*, popup dibuka langsung tanpa animasi jalan. Ini menjaga NFR-03 dan acceptance #12.
- File utama: `src/hub/{Hub,World,Robot,Floor,Popup,sfx,sections}.ts(x)`, isi popup di `src/sections/Content.tsx`.

### Mengganti robot dengan model Meshy/Blender
`src/hub/Robot.tsx` berisi robot prosedural. Jika sudah punya `robot.glb`, ganti isi `<group ref={tilt}>` dengan `<primitive object={useGLTF('/robot.glb').scene} />` (pertahankan `root`/`tilt` agar gerak, bobbing, dan arah hadap tetap bekerja). Prompt Meshy yang disarankan: *"cute floating white robot, glossy white egg-shaped body, large rounded head with black glass visor, glowing cyan happy-arc eyes, small antenna on left, ring earpiece on right, detached floating leaf-shaped hands, no legs, no arms, clean stylized 3D, T-pose-free neutral pose"*. Pisahkan kepala, badan, dan tangan sebagai objek berbeda bila memungkinkan agar tangan bisa diayun.
