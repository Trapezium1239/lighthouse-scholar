"use client";

import { useEffect, useState } from "react";
import { Review } from "@/types";
import { Button, Badge, Modal, Input, Textarea, LoadingSpinner, AdminFloatingPill } from "@/components/ui";
import { useSecretAuth } from "@/lib/useSecretAuth.tsx";

interface ReviewsProps {
  courseId?: string;
  instructorId?: string;
  title?: string;
}

export function Reviews({ courseId, instructorId, title = "Reviews" }: ReviewsProps) {
  const { isAdmin } = useSecretAuth();
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState({ authorName: "", authorEmail: "", rating: 5, content: "" });
  const [editForm, setEditForm] = useState({ rating: 5, content: "" });
  const [submitting, setSubmitting] = useState(false);
  const [editToken, setEditToken] = useState<string | null>(null);

  const myEditToken = typeof window !== "undefined" ? localStorage.getItem("myReviewEditToken") : null;

  useEffect(() => {
    fetch("/api/reviews")
      .then((r) => r.json())
      .then((data) => {
        let filtered = data;
        if (courseId) filtered = filtered.filter((r: Review) => r.courseId === courseId);
        if (instructorId) filtered = filtered.filter((r: Review) => r.instructorId === instructorId);
        setReviews(filtered);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [courseId, instructorId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      if (!res.ok) throw new Error("Failed to submit");
      const data = await res.json();
      setReviews((prev) => [data.review, ...prev]);
      if (data.editToken) {
        localStorage.setItem("myReviewEditToken", data.editToken);
        setEditToken(data.editToken);
      }
      setForm({ authorName: "", authorEmail: "", rating: 5, content: "" });
      setShowForm(false);
    } catch (err) {
      alert(err instanceof Error ? err.message : "Failed to submit");
    } finally {
      setSubmitting(false);
    }
  };

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingId || !editForm.content.trim()) return;
    try {
      const res = await fetch("/api/reviews", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          "X-Edit-Token": myEditToken || "",
        },
        body: JSON.stringify(editForm),
      });
      if (!res.ok) throw new Error("Failed to update");
      const updated = await res.json();
      setReviews((prev) => prev.map((r) => (r.id === editingId ? updated : r)));
      setEditingId(null);
    } catch (err) {
      alert(err instanceof Error ? err.message : "Failed to update");
    }
  };

  const handleDelete = async (id: string, token: string) => {
    if (!window.confirm("Delete this review?")) return;
    try {
      const res = await fetch(`/api/reviews?id=${id}`, {
        method: "DELETE",
        headers: isAdmin
          ? { Authorization: `Bearer ${localStorage.getItem("adminSecret")}` }
          : { "X-Edit-Token": token },
      });
      if (!res.ok) throw new Error("Delete failed");
      setReviews((prev) => prev.filter((r) => r.id !== id));
    } catch (err) {
      alert(err instanceof Error ? err.message : "Failed to delete");
    }
  };

  const startEdit = (review: Review) => {
    setEditForm({ rating: review.rating, content: review.content });
    setEditingId(review.id);
  };

  const canEdit = (review: Review) => {
    if (isAdmin) return true;
    return myEditToken && review.editToken === myEditToken;
  };

  const renderStars = (rating: number, interactive = false, onClick?: (n: number) => void) => (
    <div className="flex items-center gap-0.5" role="radiogroup" aria-label={`Rating: ${rating} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type={interactive ? "button" : undefined}
          onClick={() => interactive && onClick?.(n)}
          disabled={!interactive}
          className={`p-0.5 transition-transform hover:scale-110 ${interactive ? "cursor-pointer" : ""}`}
          aria-label={`${n} star${n !== 1 ? "s" : ""}`}
        >
          <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
            <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
          </svg>
        </button>
      ))}
    </div>
  );

  return (
    <section className="py-12 bg-white" aria-labelledby="reviews-heading">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between mb-8">
          <h2 id="reviews-heading" className="text-2xl font-bold text-gray-900">{title}</h2>
          <Button variant="outline" onClick={() => setShowForm(true)} className="text-sm">
            <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" /></svg>
            Write a Review
          </Button>
        </div>

        {loading ? (
          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="animate-pulse border border-gray-200 rounded-lg p-5">
                <div className="h-4 bg-gray-200 rounded w-1/4 mb-2" />
                <div className="h-4 bg-gray-200 rounded w-3/4 mb-1" />
                <div className="h-4 bg-gray-200 rounded w-1/2" />
              </div>
            ))}
          </div>
        ) : reviews.length === 0 ? (
          <div className="text-center py-12 border border-gray-200 rounded-lg">
            <svg className="w-12 h-12 text-gray-300 mx-auto mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" /></svg>
            <p className="text-gray-500">No reviews yet. Be the first to share your experience!</p>
            <Button onClick={() => setShowForm(true)} className="mt-4">Write the First Review</Button>
          </div>
        ) : (
          <div className="space-y-4" role="list" aria-label={`${title} list`}>
            {reviews.map((review) => (
              <article key={review.id} className="border border-gray-200 rounded-lg p-5 relative" role="listitem">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <span className="font-medium text-gray-900">{review.authorName}</span>
                      {renderStars(review.rating)}
                      {review.courseId && (
                        <Badge variant="info" className="text-xs">Course</Badge>
                      )}
                      {review.instructorId && (
                        <Badge variant="warning" className="text-xs">Instructor</Badge>
                      )}
                    </div>
                    <p className="text-gray-700 whitespace-pre-wrap">{review.content}</p>
                    <div className="mt-3 flex items-center gap-4 text-sm text-gray-500">
                      <time dateTime={review.createdAt}>{new Date(review.createdAt).toLocaleDateString()}</time>
                      {canEdit(review) && (
                        <button
                          onClick={() => startEdit(review)}
                          className="text-primary hover:underline text-sm font-medium"
                        >
                          Edit My Review
                        </button>
                      )}
                    </div>
                  </div>
                  {(isAdmin || canEdit(review)) && (
                    <button
                      onClick={() => handleDelete(review.id, review.editToken)}
                      className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                      aria-label="Delete review"
                    >
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v12m-6 0h12m-2.5-12V5" /></svg>
                    </button>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}

        <Modal
          isOpen={showForm}
          onClose={() => setShowForm(false)}
          title="Write a Review"
          size="lg"
        >
          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <Input label="Your Name *" value={form.authorName} onChange={(e) => setForm({ ...form, authorName: e.target.value })} required placeholder="John Doe" />
              <Input label="Email (optional)" type="email" value={form.authorEmail} onChange={(e) => setForm({ ...form, authorEmail: e.target.value })} placeholder="john@example.com" />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Your Rating *</label>
              {renderStars(form.rating, true, (n) => setForm({ ...form, rating: n }))}
            </div>

            <Textarea label="Your Review *" value={form.content} onChange={(e) => setForm({ ...form, content: e.target.value })} rows={5} required placeholder="Share your experience..." />

            <div className="flex justify-end gap-3 pt-4 border-t border-gray-200">
              <Button type="button" variant="secondary" onClick={() => setShowForm(false)}>Cancel</Button>
              <Button type="submit" disabled={submitting}>{submitting ? <LoadingSpinner size="sm" /> : "Submit Review"}</Button>
            </div>
          </form>
        </Modal>

        {editingId && (
          <Modal
            isOpen={true}
            onClose={() => setEditingId(null)}
            title="Edit Your Review"
            size="lg"
          >
            <form onSubmit={handleEdit} className="space-y-5">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Your Rating</label>
                {renderStars(editForm.rating, true, (n) => setEditForm({ ...editForm, rating: n }))}
              </div>
              <Textarea label="Your Review" value={editForm.content} onChange={(e) => setEditForm({ ...editForm, content: e.target.value })} rows={5} required />
              <div className="flex justify-end gap-3 pt-4 border-t border-gray-200">
                <Button type="button" variant="secondary" onClick={() => setEditingId(null)}>Cancel</Button>
                <Button type="submit">Save Changes</Button>
              </div>
            </form>
          </Modal>
        )}
      </div>
    </section>
  );
}