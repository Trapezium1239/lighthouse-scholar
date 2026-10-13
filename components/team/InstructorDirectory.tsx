"use client";

import { useEffect, useState } from "react";
import { Instructor } from "@/types";
import { InstructorCard } from "@/components/InstructorCard";
import { Button, Modal, Input, Textarea, LoadingSpinner, EmptyState } from "@/components/ui";
import { getOptimizedUrl } from "@/lib/cloudinary";

interface InstructorFormData {
  name: string;
  title: string;
  bio: string;
  photo: string;
  gallery: string[];
  specialties: string;
  social: { linkedin: string; twitter: string; website: string };
  isActive: boolean;
}

const EMPTY_FORM: InstructorFormData = {
  name: "",
  title: "",
  bio: "",
  photo: "",
  gallery: [],
  specialties: "",
  social: { linkedin: "", twitter: "", website: "" },
  isActive: true,
};

export function InstructorDirectory({ isAdmin }: { isAdmin: boolean }) {
  const [instructors, setInstructors] = useState<Instructor[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [form, setForm] = useState<InstructorFormData>(EMPTY_FORM);
  const [errors, setErrors] = useState<Partial<Record<keyof InstructorFormData, string>>>({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetch("/api/public/instructors")
      .then((r) => r.json())
      .then(setInstructors)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const closeModal = () => {
    setShowAddModal(false);
    setEditingId(null);
    setForm(EMPTY_FORM);
    setErrors({});
  };

  const validateForm = (): boolean => {
    const newErrors: Partial<Record<keyof InstructorFormData, string>> = {};
    if (!form.name?.trim()) newErrors.name = "Name is required";
    if (!form.title?.trim()) newErrors.title = "Title is required";
    if (!form.bio?.trim()) newErrors.bio = "Bio is required";
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;

    setSaving(true);
    try {
      const url = editingId ? `/api/admin/instructors?id=${editingId}` : "/api/admin/instructors";
      const method = editingId ? "PUT" : "POST";

      const payload = {
        ...form,
        specialties: form.specialties.split(",").map((s) => s.trim()).filter(Boolean),
        gallery: form.gallery || [],
        social: form.social || { linkedin: "", twitter: "", website: "" },
      };

      const res = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("adminSecret")}`,
        },
        body: JSON.stringify(payload),
      });

      if (!res.ok) throw new Error("Save failed");

      const saved = await res.json();
      if (editingId) {
        setInstructors((prev) => prev.map((i) => (i.id === editingId ? saved : i)));
      } else {
        setInstructors((prev) => [...prev, saved]);
      }
      closeModal();
    } catch (err) {
      alert(err instanceof Error ? err.message : "Failed to save");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm("Delete this instructor?")) return;
    try {
      const res = await fetch(`/api/admin/instructors?id=${id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${localStorage.getItem("adminSecret")}` },
      });
      if (!res.ok) throw new Error("Delete failed");
      setInstructors((prev) => prev.filter((i) => i.id !== id));
    } catch (err) {
      alert(err instanceof Error ? err.message : "Failed to delete");
    }
  };

  const handleImageUpload = async (field: "photo" | "gallery") => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = "image/*";
    input.multiple = field === "gallery";
    input.onchange = async (event) => {
      const files = (event.target as HTMLInputElement).files;
      if (!files || files.length === 0) return;

      for (const file of Array.from(files)) {
        const formData = new FormData();
        formData.append("file", file);
        formData.append("folder", "lighthouse-scholar/instructors");

        try {
          const res = await fetch("/api/admin/upload", {
            method: "POST",
            headers: { Authorization: `Bearer ${localStorage.getItem("adminSecret")}` },
            body: formData,
          });
          if (!res.ok) throw new Error("Upload failed");
          const result = await res.json();
          if (field === "photo") {
            setForm((prev) => ({ ...prev, photo: result.url }));
          } else {
            setForm((prev) => ({ ...prev, gallery: [...(prev.gallery || []), result.url] }));
          }
        } catch (err) {
          alert("Image upload failed: " + (err instanceof Error ? err.message : String(err)));
        }
      }
    };
    input.click();
  };

  const startEdit = (instructor: Instructor) => {
    setForm({
      name: instructor.name,
      title: instructor.title,
      bio: instructor.bio,
      photo: instructor.photo,
      gallery: instructor.gallery,
      specialties: instructor.specialties.join(", "),
      social: { linkedin: instructor.social?.linkedin || "", twitter: instructor.social?.twitter || "", website: instructor.social?.website || "" },
      isActive: instructor.isActive,
    });
    setEditingId(instructor.id);
    setShowAddModal(true);
  };

  const startAdd = () => {
    setForm(EMPTY_FORM);
    setEditingId(null);
    setShowAddModal(true);
  };

  return (
    <section className="py-16 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-10 gap-4">
          <div>
            <h2 className="text-2xl font-bold text-gray-900">Instructors</h2>
            <p className="text-gray-500 mt-1">{instructors.length} instructor{instructors.length !== 1 ? "s" : ""} available</p>
          </div>
          {isAdmin && (
            <Button onClick={startAdd} className="bg-accent text-primary hover:bg-accent-dark">
              <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" /></svg>
              Add Instructor
            </Button>
          )}
        </div>

        {loading ? (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="animate-pulse">
                <div className="aspect-[3/4] bg-gray-200 rounded-t-xl" />
                <div className="p-5 space-y-3">
                  <div className="h-5 bg-gray-200 rounded w-3/4" />
                  <div className="h-4 bg-gray-200 rounded w-1/2" />
                  <div className="h-4 bg-gray-200 rounded w-full" />
                  <div className="h-4 bg-gray-200 rounded w-2/3" />
                </div>
              </div>
            ))}
          </div>
        ) : instructors.length === 0 ? (
          <EmptyState
            icon={<svg className="w-16 h-16 text-gray-300 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" /></svg>}
            title="No instructors yet"
            description="Add your first instructor to showcase your team."
            action={<Button onClick={startAdd}>Add First Instructor</Button>}
          />
        ) : (
          <>
            {(() => {
              const leadership = instructors.filter((i) => i.order === 1 || i.order === 2);
              const rest = instructors.filter((i) => i.order !== 1 && i.order !== 2);
              return (
                <>
                  {leadership.length > 0 && (
                    <div className="mb-14">
                      <h3 className="text-xl font-bold text-gray-900 mb-2">Leadership</h3>
                      <p className="text-gray-500 mb-6">The vision and the engine room working side by side.</p>
                      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-2">
                        {leadership.map((instructor) => (
                          <InstructorCard
                            key={instructor.id}
                            instructor={instructor}
                            isAdmin={isAdmin}
                            onEdit={startEdit}
                            onDelete={handleDelete}
                          />
                        ))}
                      </div>
                    </div>
                  )}
                  {rest.length > 0 && (
                    <div>
                      <h3 className="text-xl font-bold text-gray-900 mb-2">Instructors & Team</h3>
                      <p className="text-gray-500 mb-6">The skilled mentors guiding students across every class level.</p>
                      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                        {rest.map((instructor) => (
                          <InstructorCard
                            key={instructor.id}
                            instructor={instructor}
                            isAdmin={isAdmin}
                            onEdit={startEdit}
                            onDelete={handleDelete}
                          />
                        ))}
                      </div>
                    </div>
                  )}
                </>
              );
            })()}
          </>
        )}
      </div>

      <Modal
        isOpen={showAddModal}
        onClose={closeModal}
        title={editingId ? "Edit Instructor" : "Add Instructor"}
        size="lg"
      >
        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <Input label="Name *" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} error={errors.name} required />
            <Input label="Title *" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} error={errors.title} required />
          </div>

          <Textarea label="Bio *" value={form.bio} onChange={(e) => setForm({ ...form, bio: e.target.value })} rows={4} error={errors.bio} required />

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Specialties (comma-separated)</label>
            <Input value={form.specialties} onChange={(e) => setForm({ ...form, specialties: e.target.value })} placeholder="React, Node.js, System Design, Mentoring" />
          </div>

          <div className="space-y-3">
            <label className="block text-sm font-medium text-gray-700">Profile Photo</label>
            <div className="flex items-center gap-4">
              {form.photo && (
                <img src={getOptimizedUrl(form.photo, { width: 100, height: 100, crop: "thumb" })} alt="" className="w-20 h-20 rounded-full object-cover" />
              )}
              <Button variant="outline" type="button" onClick={() => handleImageUpload("photo")}>
                {form.photo ? "Change Photo" : "Upload Photo"}
              </Button>
            </div>
          </div>

          <div className="space-y-3">
            <label className="block text-sm font-medium text-gray-700">Gallery Images</label>
            <div className="flex flex-wrap gap-2">
              {form.gallery?.map((url, i) => (
                <div key={i} className="relative w-16 h-16 rounded-lg overflow-hidden">
                  <img src={getOptimizedUrl(url, { width: 80, height: 80, crop: "thumb" })} alt="" className="w-full h-full object-cover" />
                  <button type="button" onClick={() => setForm({ ...form, gallery: form.gallery?.filter((_, idx) => idx !== i) })} className="absolute top-1 right-1 bg-red-600 text-white rounded-full w-5 h-5 flex items-center justify-center text-xs">×</button>
                </div>
              ))}
              <Button variant="outline" type="button" onClick={() => handleImageUpload("gallery")} className="w-16 h-16 flex items-center justify-center">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" /></svg>
              </Button>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <Input label="LinkedIn" value={form.social?.linkedin} onChange={(e) => setForm({ ...form, social: { ...form.social, linkedin: e.target.value } })} placeholder="https://linkedin.com/in/..." />
            <Input label="Twitter/X" value={form.social?.twitter} onChange={(e) => setForm({ ...form, social: { ...form.social, twitter: e.target.value } })} placeholder="https://twitter.com/..." />
            <Input label="Website" value={form.social?.website} onChange={(e) => setForm({ ...form, social: { ...form.social, website: e.target.value } })} placeholder="https://example.com" />
          </div>

          <label className="flex items-center gap-2 cursor-pointer">
            <input type="checkbox" checked={form.isActive} onChange={(e) => setForm({ ...form, isActive: e.target.checked })} className="w-4 h-4 text-primary border-gray-300 rounded focus:ring-primary" />
            <span className="text-sm text-gray-700">Active (visible on site)</span>
          </label>

          <div className="flex justify-end gap-3 pt-4 border-t border-gray-200">
            <Button type="button" variant="secondary" onClick={closeModal}>Cancel</Button>
            <Button type="submit" disabled={saving}>{saving ? <LoadingSpinner size="sm" /> : (editingId ? "Update" : "Create")}</Button>
          </div>
        </form>
      </Modal>
    </section>
  );
}
