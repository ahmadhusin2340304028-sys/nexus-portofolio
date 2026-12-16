export type Project = {
  id: string; slug: string; title: string; summary: string; description: string; category: string;
  tech: string[]; github_url: string | null; demo_url: string | null; cover_url: string | null;
  featured: boolean; published: boolean; sort_order: number; created_at: string;
};
export type Skill = { id: string; category: string; name: string; level: number };
export type Entry = { id: string; kind: 'education' | 'experience' | 'certificate'; title: string; org: string; period: string; description: string };
export type Profile = { full_name: string; headline: string; bio: string; email: string | null; location: string | null; avatar_url: string | null; cv_url: string | null };
export type Social = { id: string; platform: string; url: string };
export type GuestEntry = { id: string; name: string; comment: string; created_at: string };
