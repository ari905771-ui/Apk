export type TabId = 'about' | 'portfolio' | 'blog' | 'studio' | 'files' | 'contact';

export type ThemeAccent = 'cobalt' | 'emerald' | 'amber' | 'rose';

export type BackgroundMode = 'obsidian' | 'earth' | 'aurora' | 'grid' | 'photo';

export interface BackgroundSettings {
  mode: BackgroundMode;
  earthSpeed: number;
  opacity: number;
  earthPhotoUrl: string | null;
  customPhotoUrl: string | null;
  photoRotateGlobe: boolean;
}

export interface CatalogItem {
  id: string;
  title: string;
  category: string;
  price: string;
  summary: string;
  highlights: string[];
  skillId?: string;
}

export interface SocialLinks {
  instagram: string;
  facebook: string;
  twitter: string;
  telegram: string;
}

export interface UserProfile {
  siteName: string;
  name: string;
  profession: string;
  title: string;
  bio: string;
  avatar: string;
  email: string;
  location: string;
  cvFileId: string | null;
  socials: SocialLinks;
}

export interface Project {
  id: string;
  title: string;
  category: string;
  year: string;
  description: string;
  image: string;
  tags: string[];
  link: string;
  attachedFileId?: string;
}

export interface BlogPost {
  id: string;
  title: string;
  date: string;
  readTime: string;
  category: string;
  excerpt: string;
  content: string;
}

export type FileKind = 'image' | 'document' | 'pdf' | 'archive' | 'other';

export interface UploadedFile {
  id: string;
  name: string;
  mimeType: string;
  size: number;
  kind: FileKind;
  uploadedAt: string;
  dataUrl: string;
  textPreview?: string;
}

export interface ContactMessage {
  id: string;
  name: string;
  email: string;
  message: string;
  sentAt: string;
}
