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