-- Data contoh. Ganti lewat dashboard admin setelah login. Jalankan SETELAH schema.sql.
insert into public.profile (id, full_name, headline, bio, email, location) values
 (1, 'Nama Kamu', 'Web Developer · React & 3D', 'Tulis 2–3 kalimat tentang kamu di sini. Edit lewat /admin → Profil.', 'kamu@email.com', 'Balikpapan, Indonesia')
on conflict (id) do nothing;

insert into public.skills (category, name, level, sort_order) values
 ('Frontend','React',4,1),('Frontend','TypeScript',3,2),('Frontend','CSS',4,3),
 ('3D','Three.js',3,1),('3D','Blender',2,2),('Backend','Supabase',3,1),('Backend','PostgreSQL',3,2);

insert into public.social_links (platform, url, sort_order) values
 ('GitHub','https://github.com/username',1),('LinkedIn','https://linkedin.com/in/username',2);

insert into public.entries (kind, title, org, period, description, sort_order) values
 ('education','S1 Teknik Informatika','Nama Universitas','2020 – 2024','Isi ringkasan pendidikan.',1),
 ('experience','Frontend Developer','Nama Perusahaan','2024 – sekarang','Isi ringkasan pengalaman.',1);

insert into public.projects (slug, title, summary, description, category, tech, github_url, featured) values
 ('contoh-proyek','Contoh Proyek','Ringkasan satu kalimat tentang proyek ini.','Jelaskan masalah, solusi, dan peran kamu di proyek ini.','Web','{React,TypeScript,Supabase}','https://github.com/username/repo',true);

-- Menjadikan dirimu admin (WAJIB, lakukan setelah membuat user di Authentication → Users):
-- insert into public.admins (user_id) select id from auth.users where email = 'EMAIL_ADMIN_KAMU';
