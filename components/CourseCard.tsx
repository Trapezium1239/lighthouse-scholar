"use client";

import { Course } from "@/types";
import { getResponsiveUrls } from "@/lib/cloudinary";
import { Button, Badge, Card } from "./ui";

interface CourseCardProps {
  course: Course;
  isAdmin?: boolean;
  onEdit?: (course: Course) => void;
  onDelete?: (id: string) => void;
  onAdd?: () => void;
}

export function CourseCard({ course, isAdmin, onEdit, onDelete, onAdd }: CourseCardProps) {
  const { src, srcSet, cloudinary } = getResponsiveUrls(course.heroImage);

  return (
    <Card className="relative flex flex-col h-full group">
      <div className="relative aspect-[4/3] overflow-hidden rounded-t-xl">
        {course.heroImage ? (
          <picture>
            {srcSet && <source srcSet={srcSet} type="image/webp" />}
            <img
              src={src || course.heroImage}
              alt={course.title}
              className={`w-full h-full object-cover ${cloudinary ? "group-hover:scale-105" : ""} transition-transform duration-300`}
              loading="lazy"
            />
          </picture>
        ) : (
          <div className="w-full h-full bg-gray-100 flex items-center justify-center text-gray-400">
            <svg className="w-12 h-12" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
          </div>
        )}
        <div className="absolute top-3 right-3 flex gap-1.5">
          <Badge variant={course.level === "Basic" ? "info" : course.level === "Master" ? "warning" : "success"}>
            {course.level}
          </Badge>
          <Badge variant={course.isPublished ? "success" : "warning"}>
            {course.isPublished ? "Published" : "Draft"}
          </Badge>
        </div>
        {isAdmin && (
          <div className="absolute bottom-3 right-3 flex gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
            <Button variant="ghost" size="sm" onClick={() => onEdit?.(course)} className="bg-white/90">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>
            </Button>
            <Button variant="dangerOutline" size="sm" onClick={() => onDelete?.(course.id)} className="bg-white/90">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v12m-6 0h12m-2.5-12V5" /></svg>
            </Button>
          </div>
        )}
      </div>

      <div className="flex-1 flex flex-col p-5">
        <h3 className="text-lg font-semibold text-gray-900 mb-2 line-clamp-2">{course.title}</h3>
        <p className="text-gray-600 text-sm mb-4 line-clamp-2 flex-1">{course.shortDescription}</p>

        <div className="flex items-center justify-between pt-3 border-t border-gray-100">
          <span className="text-xl font-bold text-primary">₦{course.price.toLocaleString()}</span>
          <div className="flex items-center gap-2 text-sm text-gray-500">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
            <span>{course.duration}</span>
          </div>
        </div>

        <Button
          className="mt-4 w-full"
          onClick={() => window.location.href = `/register/?course=${course.slug}`}
        >
          Enrol Now
        </Button>
      </div>

      {isAdmin && onAdd && (
        <div className="absolute top-3 left-3">
          <Button variant="secondary" size="sm" onClick={onAdd} className="bg-white/90">
            <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" /></svg>
            Add Course
          </Button>
        </div>
      )}
    </Card>
  );
}