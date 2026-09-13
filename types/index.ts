export type CourseLevel = "Basic" | "Master" | "Professional";

export interface Course {
  id: string;
  slug: string;
  title: string;
  shortDescription: string;
  fullDescription: string;
  heroImage: string;
  gallery: string[];
  price: number;
  currency: "NGN";
  duration: string;
  level: CourseLevel;
  outcomes: string[];
  instructorIds: string[];
  schedule: string;
  isPublished: boolean;
  order: number;
  createdAt: string;
  updatedAt: string;
}

export interface Instructor {
  id: string;
  name: string;
  title: string;
  bio: string;
  photo: string;
  gallery: string[];
  specialties: string[];
  social: {
    linkedin?: string;
    twitter?: string;
    website?: string;
  };
  order: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface PageSection {
  id: string;
  type: "hero" | "richtext" | "grid" | "cta" | "testimonials" | "instructors" | "courses";
  title?: string;
  subtitle?: string;
  content?: string;
  backgroundImage?: string;
  backgroundColor?: string;
  textAlign?: "left" | "center" | "right";
  buttonText?: string;
  buttonLink?: string;
  items?: PageSectionItem[];
  order: number;
}

export interface PageSectionItem {
  title: string;
  description: string;
  image?: string;
  link?: string;
}

export interface PageContent {
  id: string;
  slug: string;
  title: string;
  metaDescription?: string;
  sections: PageSection[];
  isPublished: boolean;
  updatedAt: string;
}

export interface CloudinaryAsset {
  public_id: string;
  secure_url: string;
  format: string;
  width: number;
  height: number;
  bytes: number;
  created_at: string;
  folder?: string;
  resource_type: string;
}

export interface Review {
  id: string;
  authorName: string;
  authorEmail?: string;
  rating: number;
  content: string;
  courseId?: string;
  instructorId?: string;
  editToken: string;
  isPublished: boolean;
  createdAt: string;
  updatedAt: string;
}


export interface Certificate {
  id: string;
  certId?: string;
  studentName?: string;
  name?: string;
  course?: string;
  completionDate?: string;
  date?: string;
  fileName?: string;
  mimeType?: string;
  link?: string; // URL to the certificate file (PDF)
  chunkCount?: number; // number of Redis blob chunks the file is stored as (>=1)
}

export type ShowcaseCategory = "Word Processing" | "Presentations" | "Spreadsheets";

export interface ShowcaseItem {
  id: string;
  serial: string; // sequential unique serial, e.g. LIA-0001
  initials: string; // student initials, e.g. "A.B."
  subject: string; // Word / PowerPoint / Excel
  category: ShowcaseCategory;
  title: string;
  fileName: string;
  mimeType: string;
  link: string; // /api/showcase/file/{id}
  createdAt: string;
}

export interface ContactSubmission {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  createdAt: string;
}