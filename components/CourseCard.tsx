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
          <div className="w-full h-full bg-gradient-to-br from-[#0B192C] via-[#12223d] to-[#1b3a5f] flex flex-col items-center justify-center text-center p-6">
            <svg className="w-12 h-12 text-[#C9A227]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
            </svg>
            <span className="mt-3 text-[#C9A227] font-semibold text-sm uppercase tracking-wide">{course.level}</span>
            <span className="mt-1 text-white/90 text-sm font-medium line-clamp-2">{course.title}</span>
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