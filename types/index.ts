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

export interface ApiResponse<T> {
  data?: T;
  error?: string;
  message?: string;
}

export interface AuthState {
  isAdmin: boolean;
  secret: string | null;
}

export interface CloudinaryUploadResult {
  url: string;
  public_id: string;
  width: number;
  height: number;
  format: string;
  bytes: number;
}

export interface NetlifyBlobStore {
  get<T>(key: string, options?: { type: "json" }): Promise<T | null>;
  set(key: string, value: string): Promise<void>;
  delete(key: string): Promise<void>;
  list(): Promise<{ blobs: Array<{ key: string; size: number }> }>;
}

export interface Certificate {
  id: string;
  certId?: string;
  studentName?: string;
  name?: string;
  course?: string;
  completionDate?: string;
  date?: string;
}

export interface ContactSubmission {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  createdAt: string;
}