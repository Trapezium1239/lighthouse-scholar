"use client";

import { useEffect, useState, useCallback } from "react";
import { Button, Input, Textarea } from "@/components/ui";
import { useSecretAuth } from "@/lib/useSecretAuth.tsx";

interface PublicReview {
  id: string;
  authorName: string;
  rating: number;
  content: string;
  courseId?: string;
  createdAt: string;
}

const EDIT_WINDOW_MS = 15 * 60 * 1000;

function reviewExpired(review: PublicReview): boolean {
  const created = new Date(review.createdAt).getTime();
  if (Number.isNaN(created)) return true;
  return Date.now() - created > EDIT_WINDOW_MS;
}

function minsLeft(review: PublicReview): number {
  const created = new Date(review.createdAt).getTime();
  if (Number.isNaN(created)) return 0;
  const left = EDIT_WINDOW_MS - (Date.now() - created);
  return Math.max(0, Math.ceil(left / 60000));
}

function formatDate(iso: string) {
  try {
    return new Date(iso).toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
  } catch {
    return "";
  }
}

function Stars({ value, onChange, size = "w-5 h-5" }: { value: number; onChange?: (v: number) => void; size?: string }) {
  return (
    <div className="flex gap-1">
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          disabled={!onChange}
          onClick={() => onChange?.(n)}
          aria-label={`${n} star${n > 1 ? "s" : ""}`}
          className={onChange ? "cursor-pointer" : "cursor-default"}
        >
          <svg
            className={`${size} ${n <= value ? "text-accent" : "text-gray-300"}`}
            fill="currentColor"
            viewBox="0 0 20 20"
          >
            <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
          </svg>
        </button>
      ))}
    </div>
  );
}

export function ReviewsSection() {
  const { isAdmin, secret } = useSecretAuth();
  const [reviews, setReviews] = useState<PublicReview[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [name, setName] = useState("");
  const [course, setCourse] = useState("");
  const [message, setMessage] = useState("");
  const [website, setWebsite] = useState("");
  const [rating, setRating] = useState(5);
  const [formError, setFormError] = useState("");

  const SUBMIT_COOLDOWN_MS = 30 * 1000;

  const [myTokens, setMyTokens] = useState<Record<string, string>>({});
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editText, setEditText] = useState("");

  const refresh = useCallback(async () => {
    try {
      const res = await fetch("/api/public/reviews");
      if (res.ok) {
        const data = await res.json();
        setReviews(Array.isArray(data) ? data : []);
      }
    } catch (err) {
      console.error("ReviewsSection failed to load reviews", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
    try {
      setMyTokens(JSON.parse(localStorage.getItem("myReviewTokens") || "{}"));
    } catch {
      setMyTokens({});
    }
  }, [refresh]);

  const saveTokens = (tokens: Record<string, string>) => {
    setMyTokens(tokens);
    localStorage.setItem("myReviewTokens", JSON.stringify(tokens));
  };

  const average = reviews.length ? reviews.reduce((s, r) => s + r.rating, 0) / reviews.length : 0;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError("");
    if (!name.trim()) return setFormError("Please enter your name.");
    if (!message.trim()) return setFormError("Please write a short review.");

    const lastSubmit = Number(localStorage.getItem("lastReviewSubmitAt") || 0);
    const remaining = SUBMIT_COOLDOWN_MS - (Date.now() - lastSubmit);
    if (remaining > 0) {
      return setFormError(`Please wait ${Math.ceil(remaining / 1000)}s before submitting another review.`);
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/public/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, course, message, rating, website }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        setFormError(err.error || "Could not submit review. Please try again.");
        return;
      }
      const { review, editToken } = await res.json();
      const next = { ...myTokens, [review.id]: editToken };
      saveTokens(next);
      localStorage.setItem("lastReviewSubmitAt", String(Date.now()));
      setName("");
      setCourse("");
      setMessage("");
      setWebsite("");
      setRating(5);
      setFormError("");
      await refresh();
    } catch {
      setFormError("Network error. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string, token?: string) => {
    if (!window.confirm("Delete this review?")) return;
    const editToken = token || myTokens[id] || "";
    const headers: Record<string, string> = {};
    if (isAdmin && secret) headers.Authorization = `Bearer ${secret}`;
    const res = await fetch(`/api/admin/reviews?id=${id}&editToken=${encodeURIComponent(editToken)}`, {
      method: "DELETE",
      headers,
    });
    if (res.ok) {
      const { [id]: _removed, ...rest } = myTokens;
      saveTokens(rest);
      await refresh();
    } else {
      alert("You can only delete a review you authored (or as an admin).");
    }
  };

  const handleEdit = async (id: string, token?: string) => {
    const editToken = token || myTokens[id] || "";
    const headers: Record<string, string> = { "Content-Type": "application/json" };
    if (isAdmin && secret) headers.Authorization = `Bearer ${secret}`;
    const res = await fetch(`/api/admin/reviews?id=${id}`, {
      method: "PUT",
      headers,
      body: JSON.stringify({ editToken, content: editText, id }),
    });
    if (res.ok) {
      setEditingId(null);
      setEditText("");
      await refresh();
    } else {
      alert("You can only edit a review you authored (or as an admin).");
    }
  };

  return (
    <section className="py-16 bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-10">
          <h2 className="text-3xl font-bold text-gray-900 mb-2">Student Reviews</h2>
          <p className="text-gray-600 max-w-2xl mx-auto">
            Real feedback from our students. Drop a review below — we&apos;d love to hear about your experience.
          </p>
          {reviews.length > 0 && (
            <div className="mt-4 flex items-center justify-center gap-3 text-sm text-gray-600">
              <Stars value={Math.round(average)} size="w-5 h-5" />
              <span className="font-semibold text-gray-900">{average.toFixed(1)}</span>
              <span>· {reviews.length} review{reviews.length !== 1 ? "s" : ""}</span>
            </div>
          )}
        </div>

        <div className="grid gap-10 lg:grid-cols-5">
          <div className="lg:col-span-3">
            {loading ? (
              <div className="space-y-4">
                {[...Array(3)].map((_, i) => (
                  <div key={i} className="bg-white p-6 rounded-2xl border border-gray-200 animate-pulse">
                    <div className="h-4 bg-gray-200 rounded w-1/3 mb-3" />
                    <div className="h-4 bg-gray-200 rounded w-full" />
                    <div className="h-4 bg-gray-200 rounded w-2/3" />
                  </div>
                ))}
              </div>
            ) : reviews.length === 0 ? (
              <div className="bg-white rounded-2xl border border-dashed border-gray-300 p-10 text-center">
                <p className="text-gray-500 mb-2 text-lg font-medium">No reviews yet</p>
                <p className="text-gray-400 text-sm">Be the first to share your experience with us!</p>
              </div>
            ) : (
              <div className="space-y-4">
                {reviews.map((review) => {
                  const mine = Boolean(myTokens[review.id]);
                  const expired = !isAdmin && mine && reviewExpired(review);
                  const left = !isAdmin && mine ? minsLeft(review) : 0;
                  return (
                    <div key={review.id} className="bg-white p-6 rounded-2xl border border-gray-200">
                      <div className="flex items-start justify-between gap-4 mb-3">
                        <div>
                          <p className="font-bold text-gray-900">{review.authorName}</p>
                          {review.courseId && <p className="text-sm text-accent font-medium">{review.courseId}</p>}
                        </div>
                        <div className="text-right">
                          <div className="flex justify-end">
                            <Stars value={review.rating} size="w-4 h-4" />
                          </div>
                          <p className="text-xs text-gray-400 mt-1">{formatDate(review.createdAt)}</p>
                        </div>
                      </div>

                      {editingId === review.id ? (
                        <div className="space-y-3">
                          <Textarea
                            value={editText}
                            onChange={(e) => setEditText(e.target.value)}
                            rows={3}
                            autoFocus
                          />
                          <div className="flex gap-2">
                            <Button size="sm" onClick={() => handleEdit(review.id)}>Save</Button>
                            <Button size="sm" variant="secondary" onClick={() => { setEditingId(null); setEditText(""); }}>Cancel</Button>
                          </div>
                        </div>
                      ) : (
                        <p className="text-gray-700 leading-relaxed">&ldquo;{review.content}&rdquo;</p>
                      )}

                      {((mine && !expired) || isAdmin) && editingId !== review.id && (
                        <div className="flex items-center gap-3 mt-4 pt-3 border-t border-gray-100">
                          <button
                            onClick={() => { setEditingId(review.id); setEditText(review.content); }}
                            className="text-sm text-accent hover:underline"
                          >
                            Edit
                          </button>
                          <button
                            onClick={() => handleDelete(review.id)}
                            className="text-sm text-red-600 hover:underline"
                          >
                            Delete
                          </button>
                          {mine && !isAdmin && left > 0 && (
                            <span className="text-xs text-gray-400 ml-auto">
                              {left} min{left !== 1 ? "s" : ""} left to edit
                            </span>
                          )}
                        </div>
                      )}
                      {mine && !isAdmin && expired && (
                        <p className="text-xs text-gray-400 mt-3 pt-2 border-t border-gray-100">
                          The 15-minute edit &amp; delete window for this review has ended.
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="lg:col-span-2">
            <div className="bg-white p-6 rounded-2xl border border-gray-200 lg:sticky lg:top-24">
              <h3 className="text-xl font-bold text-gray-900 mb-2">Leave a Review</h3>
              <p className="text-gray-500 text-sm mb-5">Rate your experience out of 5 stars and tell us what you think.</p>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="hidden" aria-hidden="true">
                  <label htmlFor="website">Leave this field empty</label>
                  <input
                    id="website"
                    name="website"
                    type="text"
                    autoComplete="off"
                    tabIndex={-1}
                    value={website}
                    onChange={(e) => setWebsite(e.target.value)}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Your rating</label>
                  <Stars value={rating} onChange={setRating} size="w-7 h-7" />
                </div>
                <Input label="Your name *" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Ada Johnson" />
                <Input label="Course (optional)" value={course} onChange={(e) => setCourse(e.target.value)} placeholder="e.g. Master Class" />
                <Textarea label="Your review *" value={message} onChange={(e) => setMessage(e.target.value)} rows={4} placeholder="Share your experience..." />
                {formError && <p className="text-sm text-red-600">{formError}</p>}
                <Button type="submit" disabled={submitting} className="w-full">
                  {submitting ? "Submitting..." : "Submit Review"}
                </Button>
              </form>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
