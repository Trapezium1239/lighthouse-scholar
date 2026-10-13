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