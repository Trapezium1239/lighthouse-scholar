"use client";

import { useEffect, useState } from "react";
import { Course, CourseLevel, Instructor } from "@/types";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { CourseCard } from "@/components/CourseCard";
import { Button, Badge, Modal, Input, Textarea, Select, LoadingSpinner, EmptyState, AdminFloatingPill } from "@/components/ui";
import { useSecretAuth, AdminAuthProvider } from "@/lib/useSecretAuth.tsx";
import { getOptimizedUrl } from "@/lib/cloudinary";

export default function CoursesPage() {
  const { isAdmin } = useSecretAuth();
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);

  interface CourseFormData {
    title: string;
    slug: string;
    shortDescription: string;
    fullDescription: string;
    heroImage: string;
    gallery: string[];
    price: number;
    currency: string;
    duration: string;
    level: CourseLevel;
    outcomes: string;
    instructorIds: string[];
    schedule: string;
    isPublished: boolean;
  }

  const [form, setForm] = useState<CourseFormData>({
    title: "",
    slug: "",
    shortDescription: "",
    fullDescription: "",
    heroImage: "",
    gallery: [],
    price: 0,
    currency: "NGN",
    duration: "",
    level: "Basic" as CourseLevel,
    outcomes: "",
    instructorIds: [],
    schedule: "",
    isPublished: true,
  });
  const [errors, setErrors] = useState<Partial<Record<keyof CourseFormData, string>>>({});
  const [saving, setSaving] = useState(false);
  const [instructors, setInstructors] = useState<{ id: string; name: string }[]>([]);

  useEffect(() => {
    fetch("/api/public/courses")
      .then((r) => r.json())
      .then(setCourses)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    fetch("/api/public/instructors")
      .then((r) => r.json())
      .then((data: Instructor[]) => setInstructors(data.map((i) => ({ id: i.id, name: i.name }))))
      .catch(console.error);
  }, []);

  const generateSlug = (title: string) =>
    title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "").substring(0, 60);

  const validateForm = (): boolean => {
    const newErrors: Partial<Record<keyof CourseFormData, string>> = {};
    if (!form.title?.trim()) newErrors.title = "Title is required";
    if (!form.shortDescription?.trim()) newErrors.shortDescription = "Short description is required";
    if (!form.fullDescription?.trim()) newErrors.fullDescription = "Full description is required";
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;

    setSaving(true);
    try {
      const url = editingId ? `/api/admin/courses?id=${editingId}` : "/api/admin/courses";
      const method = editingId ? "PUT" : "POST";

      const outcomesArray = form.outcomes.split(",").map((s) => s.trim()).filter(Boolean);

      const payload = {
        ...form,
        price: Number(form.price),
        outcomes: outcomesArray,
        gallery: form.gallery || [],
        instructorIds: form.instructorIds || [],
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
        setCourses((prev) => prev.map((c) => (c.id === editingId ? saved : c)));
      } else {
        setCourses((prev) => [...prev, saved]);
      }
      setEditingId(null);
      setShowAddModal(false);
      setForm({
        title: "", slug: "", shortDescription: "", fullDescription: "", heroImage: "", gallery: [],
        price: 0, currency: "NGN", duration: "", level: "Basic" as CourseLevel, outcomes: "",
        instructorIds: [], schedule: "", isPublished: true,
      });
    } catch (err) {
      alert(err instanceof Error ? err.message : "Failed to save");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm("Delete this course?")) return;
    try {
      const res = await fetch(`/api/admin/courses?id=${id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${localStorage.getItem("adminSecret")}` },
      });
      if (!res.ok) throw new Error("Delete failed");
      setCourses((prev) => prev.filter((c) => c.id !== id));
    } catch (err) {
      alert(err instanceof Error ? err.message : "Failed to delete");
    }
  };

  const handleImageUpload = async (field: "heroImage" | "gallery") => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = "image/*";
    input.multiple = field === "gallery";
    input.onchange = async (event) => {
      const files = (event.target as HTMLInputElement).files;
      if (!files || files.length === 0) return;

      for (const file of Array.from(files)) {
        const b64 = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result).split(",")[1]);
          reader.onerror = reject;
          reader.readAsDataURL(file);
        });

        try {
          const res = await fetch("/api/admin/upload", {
            method: "POST",
            headers: { "Content-Type": "application/json", Authorization: `Bearer ${localStorage.getItem("adminSecret")}` },
            body: JSON.stringify({ file: `data:${file.type};base64,${b64}`, folder: "lighthouse-scholar/courses" }),
          });
          if (!res.ok) throw new Error("Upload failed");
          const result = await res.json();
          if (field === "heroImage") {
            setForm((prev) => ({ ...prev, heroImage: result.url }));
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

  const startEdit = (course: Course) => {
    setForm({
      title: course.title,
      slug: course.slug,
      shortDescription: course.shortDescription,
      fullDescription: course.fullDescription,
      heroImage: course.heroImage,
      gallery: course.gallery,
      price: course.price,
      currency: course.currency,
      duration: course.duration,
      level: course.level,
      outcomes: course.outcomes.join(", "),
      instructorIds: course.instructorIds,
      schedule: course.schedule,
      isPublished: course.isPublished,
    });
    setEditingId(course.id);
    setShowAddModal(true);
  };

  const startAdd = () => {
    setForm({
      title: "", slug: "", shortDescription: "", fullDescription: "", heroImage: "", gallery: [],
      price: 0, currency: "NGN", duration: "", level: "Basic", outcomes: "",
      instructorIds: [], schedule: "", isPublished: true,
    });
    setEditingId(null);
    setShowAddModal(true);
  };

  return (
    <>
      <Header />
      <AdminAuthProvider>
        <main className="min-h-screen bg-gray-50">
          <section className="bg-primary text-white py-16 sm:py-24">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
              <h1 className="text-4xl sm:text-5xl font-bold mb-4">Courses & Curriculum</h1>
              <p className="text-xl text-gray-200 max-w-3xl mx-auto">
                Complete, practical course outlines. Every track is broken down module-by-module and week-by-week,
                so you know exactly what you'll learn, build and master before you start.
              </p>
            </div>
          </section>

          <section className="py-6 bg-white border-b border-gray-100">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <p className="text-center text-gray-600 max-w-3xl mx-auto">
                Only <strong>payment secures your registration</strong>. The one-time <strong>₦2,500 registration fee</strong> reserves your spot — this is separate from your course fee. Class fees: <strong>Basic ₦15,000</strong> · <strong>Master ₦20,000</strong> · <strong>Professional ₦30,000</strong>.
              </p>
            </div>
          </section>

          <section className="py-16 bg-white">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-10 gap-4">
                <div>
                  <h2 className="text-2xl font-bold text-gray-900">Available Courses</h2>
                  <p className="text-gray-500 mt-1">{courses.length} course{courses.length !== 1 ? "s" : ""} available</p>
                </div>
                {isAdmin && (
                  <Button onClick={startAdd} className="bg-accent text-primary hover:bg-accent-dark">
                    <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" /></svg>
                    Add Course
                  </Button>
                )}
              </div>

              {loading ? (
                <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                  {[...Array(3)].map((_, i) => (
                    <div key={i} className="animate-pulse">
                      <div className="aspect-[4/3] bg-gray-200 rounded-t-xl" />
                      <div className="p-5 space-y-3">
                        <div className="h-5 bg-gray-200 rounded w-3/4" />
                        <div className="h-4 bg-gray-200 rounded w-1/2" />
                        <div className="h-4 bg-gray-200 rounded w-full" />
                        <div className="h-4 bg-gray-200 rounded w-2/3" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : courses.length === 0 ? (
                <EmptyState
                  icon={<svg className="w-16 h-16 text-gray-300 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" /></svg>}
                  title="No courses available yet"
                  description="Check back soon for new programmes."
                  action={isAdmin ? <Button onClick={startAdd}>Add First Course</Button> : undefined}
                />
              ) : (
                <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                  {courses.map((course) => (
                    <CourseCard
                      key={course.id}
                      course={course}
                      isAdmin={isAdmin}
                      onEdit={startEdit}
                      onDelete={handleDelete}
                    />
                  ))}
                </div>
              )}
            </div>
          </section>

          <section className="py-16 bg-gray-50">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
              <h2 className="text-3xl font-bold text-gray-900 mb-4">Need a printable copy for parents, schools or sponsors?</h2>
              <p className="text-gray-600 mb-8 max-w-2xl mx-auto">
                Download the complete syllabus — every module and week across all three tracks — ready to print or share.
              </p>
              <Button variant="outline" size="lg" className="text-lg px-8">
                <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" /></svg>
                Download Full Syllabus
              </Button>
            </div>
          </section>
        </main>
        <Footer />

        {isAdmin && <AdminFloatingPill onExit={() => { localStorage.removeItem("adminSecret"); window.location.reload(); }} />}

        <Modal
          isOpen={showAddModal}
          onClose={() => { setShowAddModal(false); setEditingId(null); setForm({ title: "", slug: "", shortDescription: "", fullDescription: "", heroImage: "", gallery: [], price: 0, currency: "NGN", duration: "", level: "Basic", outcomes: "", instructorIds: [], schedule: "", isPublished: true }); setErrors({}); }}
          title={editingId ? "Edit Course" : "Add Course"}
          size="xl"
        >
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="grid gap-4 sm:grid-cols-2">
              <Input label="Title *" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value, slug: form.slug || generateSlug(e.target.value) })} error={errors.title} required />
              <Input label="Slug (URL)" value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} placeholder="auto-generated-from-title" />
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <Input label="Price (₦)" type="number" min="0" step="0.01" value={form.price} onChange={(e) => setForm({ ...form, price: Number(e.target.value) })} placeholder="0.00" />
              <Select label="Level" value={form.level} onChange={(e) => setForm({ ...form, level: e.target.value as CourseLevel })}>
                <option value="Basic">Basic</option>
                <option value="Master">Master</option>
                <option value="Professional">Professional</option>
              </Select>
              <Input label="Duration" value={form.duration} onChange={(e) => setForm({ ...form, duration: e.target.value })} placeholder="e.g. 12 Weeks" />
            </div>

            <Textarea label="Short Description *" value={form.shortDescription} onChange={(e) => setForm({ ...form, shortDescription: e.target.value })} rows={3} error={errors.shortDescription} placeholder="Brief summary for course cards" required />

            <Textarea label="Full Description *" value={form.fullDescription} onChange={(e) => setForm({ ...form, fullDescription: e.target.value })} rows={6} error={errors.fullDescription} placeholder="Full course description (Markdown supported)" required />

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Learning Outcomes (comma-separated)</label>
              <Textarea value={form.outcomes} onChange={(e) => setForm({ ...form, outcomes: e.target.value })} rows={3} placeholder="Build REST APIs, Deploy to AWS, Write unit tests" />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Schedule</label>
              <Input value={form.schedule} onChange={(e) => setForm({ ...form, schedule: e.target.value })} placeholder="Morning & Afternoon batches available" />
            </div>

            <div className="space-y-3">
              <label className="block text-sm font-medium text-gray-700">Hero Image</label>
              <div className="flex items-center gap-4">
                {form.heroImage && (
                  <img src={getOptimizedUrl(form.heroImage, { width: 120, height: 80, crop: "fill" })} alt="" className="w-24 h-16 rounded-lg object-cover" />
                )}
                <Button variant="outline" type="button" onClick={() => handleImageUpload("heroImage")}>
                  {form.heroImage ? "Change Image" : "Upload Hero Image"}
                </Button>
              </div>
            </div>

            <div className="space-y-3">
              <label className="block text-sm font-medium text-gray-700">Gallery Images</label>
              <div className="flex flex-wrap gap-2">
                {form.gallery?.map((url, i) => (
                  <div key={i} className="relative w-20 h-20 rounded-lg overflow-hidden">
                    <img src={getOptimizedUrl(url, { width: 100, height: 100, crop: "fill" })} alt="" className="w-full h-full object-cover" />
                    <button type="button" onClick={() => setForm({ ...form, gallery: form.gallery?.filter((_, idx) => idx !== i) })} className="absolute top-1 right-1 bg-red-600 text-white rounded-full w-5 h-5 flex items-center justify-center text-xs">×</button>
                  </div>
                ))}
                <Button variant="outline" type="button" onClick={() => handleImageUpload("gallery")} className="w-20 h-20 flex items-center justify-center">
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" /></svg>
                </Button>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              {instructors.map((inst) => (
                <label key={inst.id} className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={form.instructorIds?.includes(inst.id)} onChange={(e) => setForm({ ...form, instructorIds: e.target.checked ? [...(form.instructorIds || []), inst.id] : (form.instructorIds || []).filter((id) => id !== inst.id) })} className="w-4 h-4 text-primary border-gray-300 rounded focus:ring-primary" />
                  <span className="text-sm text-gray-700">{inst.name}</span>
                </label>
              ))}
            </div>

            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={form.isPublished} onChange={(e) => setForm({ ...form, isPublished: e.target.checked })} className="w-4 h-4 text-primary border-gray-300 rounded focus:ring-primary" />
              <span className="text-sm text-gray-700">Published (visible on site)</span>
            </label>

            <div className="flex justify-end gap-3 pt-4 border-t border-gray-200">
              <Button type="button" variant="secondary" onClick={() => { setShowAddModal(false); setEditingId(null); }}>Cancel</Button>
              <Button type="submit" disabled={saving}>{saving ? <LoadingSpinner size="sm" /> : (editingId ? "Update" : "Create")}</Button>
            </div>
          </form>
        </Modal>
      </AdminAuthProvider>
    </>
  );
}