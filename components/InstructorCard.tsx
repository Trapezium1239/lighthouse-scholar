"use client";

import { Instructor } from "@/types";
import { getResponsiveUrls } from "@/lib/cloudinary";
import { Button, Badge, Card } from "./ui";

interface InstructorCardProps {
  instructor: Instructor;
  isAdmin?: boolean;
  onEdit?: (instructor: Instructor) => void;
  onDelete?: (id: string) => void;
  onAdd?: () => void;
}

export function InstructorCard({ instructor, isAdmin, onEdit, onDelete, onAdd }: InstructorCardProps) {
  const { src, srcSet } = getResponsiveUrls(instructor.photo, [300, 600, 900, 1200]);

  const initials = instructor.name
    .split(" ")
    .map((n) => n[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase();

  return (
    <Card className="relative flex flex-col h-full group hover:shadow-[0_8px_30px_rgba(11,25,44,0.12)] hover:-translate-y-1 transition-all duration-300">
      <div className="relative aspect-[3/4] overflow-hidden rounded-t-xl bg-gray-100">
        {instructor.photo ? (
          <picture>
            <source srcSet={srcSet} type="image/webp" />
            <img
              src={src}
              alt={instructor.name}
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
              loading="lazy"
            />
          </picture>
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-primary to-primary-dark flex items-center justify-center">
            <div className="w-24 h-24 rounded-full bg-accent/20 border-2 border-accent flex items-center justify-center">
              <span className="text-2xl font-bold text-accent">{initials || "?"}</span>
            </div>
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-primary/60 via-transparent to-transparent pointer-events-none" />
        <div className="absolute top-3 right-3">
          <Badge variant={instructor.isActive ? "success" : "warning"}>
            {instructor.isActive ? "Active" : "Inactive"}
          </Badge>
        </div>
        {isAdmin && (
          <div className="absolute bottom-3 right-3 flex gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
            <Button variant="ghost" size="sm" onClick={() => onEdit?.(instructor)} className="bg-white/90">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>
            </Button>
            <Button variant="dangerOutline" size="sm" onClick={() => onDelete?.(instructor.id)} className="bg-white/90">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v12m-6 0h12m-2.5-12V5" /></svg>
            </Button>
          </div>
        )}
      </div>

      <div className="flex-1 flex flex-col p-5 text-center">
        <h3 className="text-lg font-semibold text-gray-900 mb-1">{instructor.name}</h3>
        <p className="text-accent text-sm font-medium mb-2">{instructor.title}</p>
        <p className="text-gray-600 text-sm mb-4 line-clamp-2 flex-1">{instructor.bio}</p>

        {instructor.specialties.length > 0 && (
          <div className="flex flex-wrap justify-center gap-1.5 mb-4">
            {instructor.specialties.slice(0, 4).map((s) => (
              <Badge key={s} variant="info" className="text-xs">{s}</Badge>
            ))}
            {instructor.specialties.length > 4 && (
              <Badge variant="default" className="text-xs">+{instructor.specialties.length - 4} more</Badge>
            )}
          </div>
        )}

        {Object.values(instructor.social).some(Boolean) && (
          <div className="flex justify-center gap-3 mb-4">
            {instructor.social.linkedin && (
              <a href={instructor.social.linkedin} target="_blank" rel="noopener noreferrer" className="text-gray-400 hover:text-blue-600 transition-colors" aria-label="LinkedIn">
                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"><path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/></svg>
              </a>
            )}
            {instructor.social.twitter && (
              <a href={instructor.social.twitter} target="_blank" rel="noopener noreferrer" className="text-gray-400 hover:text-sky-500 transition-colors" aria-label="Twitter">
                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 9.243h-3.308l-7.227-8.26-8.502-9.243h3.308l7.227 8.26-8.502 9.243h3.308l7.227-8.26 8.502-9.243h-3.308l-7.227 8.26 8.502-9.243z"/></svg>
              </a>
            )}
            {instructor.social.website && (
              <a href={instructor.social.website} target="_blank" rel="noopener noreferrer" className="text-gray-400 hover:text-primary transition-colors" aria-label="Website">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 01-9 9m9-9a9 9 0 00-9-9m9 9H3m9 9a9 9 0 01-9-9m9 9c1.657 0 3-4.03 3-9s-1.343-9-3-9m0 18c-1.657 0-3-4.03-3-9s1.343-9 3-9m-9 9a9 9 0 019-9" /></svg>
              </a>
            )}
          </div>
        )}
      </div>

      {isAdmin && onAdd && (
        <div className="absolute top-3 left-3">
          <Button variant="secondary" size="sm" onClick={onAdd} className="bg-white/90">
            <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" /></svg>
            Add Instructor
          </Button>
        </div>
      )}
    </Card>
  );
}