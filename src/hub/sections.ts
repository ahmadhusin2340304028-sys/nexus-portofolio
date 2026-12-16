export type SectionId = 'home' | 'skills' | 'experience' | 'contact' | 'projects' | 'reviews' | 'about';
export type Section = { id: SectionId; path: string; label: string; short: string };

// Urutan = urutan melingkar di dunia 3D (searah jarum jam dari kiri-atas)
export const SECTIONS: Section[] = [
  { id: 'home', path: 'home', label: 'Home', short: 'Home' },
  { id: 'skills', path: 'skills', label: 'Skills', short: 'Skills' },
  { id: 'experience', path: 'experience', label: 'Experience', short: 'Experience' },
  { id: 'contact', path: 'contact', label: 'Contact', short: 'Contact' },
  { id: 'projects', path: 'projects', label: 'Project', short: 'Project' },
  { id: 'reviews', path: 'reviews', label: 'What others say', short: 'Reviews' },
  { id: 'about', path: 'about', label: 'About', short: 'About' },
];
// Urutan di navbar
export const NAV_ORDER: SectionId[] = ['home', 'about', 'skills', 'experience', 'projects', 'reviews', 'contact'];
export const byId = (id: SectionId) => SECTIONS.find((s) => s.id === id)!;

export type Spot = { x: number; z: number; stopX: number; stopZ: number };
/** Posisi tiap stasiun di lantai, menyesuaikan rasio layar (layar HP = elips tinggi). */
export function stationLayout(aspect: number) {
  const portrait = aspect < 1;
  const rx = portrait ? 3.4 : Math.min(10, 2.6 + aspect * 3.6);
  const rz = portrait ? 7.5 : 4.6;
  const spots = {} as Record<SectionId, Spot>;
  SECTIONS.forEach((s, i) => {
    const a = ((-140 + (i * 360) / SECTIONS.length) * Math.PI) / 180;
    const x = rx * Math.cos(a), z = rz * Math.sin(a), k = 1 - 1.9 / Math.hypot(x, z);
    spots[s.id] = { x, z, stopX: x * k, stopZ: z * k };
  });
  return { rx, rz, panelScale: portrait ? 1.2 : 1, spots };
}
