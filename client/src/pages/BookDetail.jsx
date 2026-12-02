import { useState, useEffect, useCallback } from 'react';
import { useParams, Link, useLocation } from 'react-router-dom';
import axios from 'axios';
import { useReadingList } from '../context/ReadingListContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';

const API_BASE_URL = import.meta.env.VITE_API_URL || '';

function formatDate(value) {
  if (!value) return '';
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return '';
  return parsed.toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

function extractApiError(err, fallback) {
  const msg = err.response?.data?.message;
  if (Array.isArray(msg)) return msg.join(', ');
  if (typeof msg === 'string' && msg.trim()) return msg;
  return err.message || fallback;
}

export default function BookDetail() {
  const { id } = useParams();
  const location = useLocation();
  const { addBook, removeBook, isInReadingList } = useReadingList();
  const { isAuthenticated, user, token } = useAuth();

  const [book, setBook] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [reviews, setReviews] = useState([]);
  const [averageRating, setAverageRating] = useState(0);
  const [totalReviews, setTotalReviews] = useState(0);

  const [rating, setRating] = useState(5);
  const [hoverRating, setHoverRating] = useState(0);
  const [comment, setComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);
  const [reviewError, setReviewError] = useState('');
  const [reviewFeedback, setReviewFeedback] = useState('');
  const [deletingReviewId, setDeletingReviewId] = useState(null);

  const fetchReviews = useCallback(async () => {
    try {
      const res = await axios.get(`${API_BASE_URL}/books/${id}/reviews`);
      const list = Array.isArray(res.data?.reviews) ? res.data.reviews : [];
      setReviews(list);
      setAverageRating(Number(res.data?.averageRating ?? 0));
      setTotalReviews(Number(res.data?.totalReviews ?? list.length));

      if (user?.id) {
        const existing = list.find((item) => item.userId === user.id);
        if (existing) {
          setRating(existing.rating);
          setComment(existing.comment || '');
        }
      }
    } catch {
      // Keep fallback reviews from book response if endpoint fails
    }
  }, [id, user?.id]);

  useEffect(() => {
    let isCancelled = false;

    const loadBookData = async () => {
      try {
        const [bookRes, reviewsRes] = await Promise.all([
          axios.get(`${API_BASE_URL}/books/${id}`),
          axios.get(`${API_BASE_URL}/books/${id}/reviews`).catch(() => null),
        ]);

        if (!isCancelled) {
          setBook(bookRes.data);
          if (reviewsRes?.data) {
            const list = Array.isArray(reviewsRes.data.reviews) ? reviewsRes.data.reviews : [];
            setReviews(list);
            setAverageRating(Number(reviewsRes.data.averageRating ?? 0));
            setTotalReviews(Number(reviewsRes.data.totalReviews ?? list.length));

            if (user?.id) {
              const existing = list.find((item) => item.userId === user.id);
              if (existing) {
                setRating(existing.rating);
                setComment(existing.comment || '');
              }
            }
          } else if (Array.isArray(bookRes.data?.reviews)) {
            setReviews(bookRes.data.reviews);
            setAverageRating(Number(bookRes.data.averageRating ?? 0));
            setTotalReviews(Number(bookRes.data.totalReviews ?? bookRes.data.reviews.length));
          }
          setError('');
        }
      } catch (err) {
        if (!isCancelled) {
          setError(
            err.response?.status === 404
              ? 'Book not found in the catalog.'
              : extractApiError(err, 'Unable to fetch book details.')
          );
        }
      } finally {
        if (!isCancelled) {
          setLoading(false);
        }
      }
    };

    loadBookData();

    return () => {
      isCancelled = true;
    };
  }, [id, user?.id]);

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    setReviewError('');
    setReviewFeedback('');

    if (!comment.trim()) {
      setReviewError('Please write a short comment to submit your review.');
      return;
    }

    const authToken = token || localStorage.getItem('token');
    setSubmittingReview(true);
    try {
      await axios.post(
        `${API_BASE_URL}/books/${id}/reviews`,
        {
          rating: Number(rating),
          comment: comment.trim(),
        },
        {
          headers: {
            Authorization: `Bearer ${authToken}`,
          },
        }
      );

      setReviewFeedback('Your review has been saved.');
      await fetchReviews();
    } catch (err) {
      setReviewError(extractApiError(err, 'Unable to submit your review. Please try again.'));
    } finally {
      setSubmittingReview(false);
    }
  };

  const handleDeleteReview = async (reviewId) => {
    const authToken = token || localStorage.getItem('token');
    setDeletingReviewId(reviewId);
    setReviewError('');
    setReviewFeedback('');
    try {
      await axios.delete(`${API_BASE_URL}/reviews/${reviewId}`, {
        headers: {
          Authorization: `Bearer ${authToken}`,
        },
      });
      setReviewFeedback('Review deleted.');
      await fetchReviews();
    } catch (err) {
      setReviewError(extractApiError(err, 'Unable to delete review.'));
    } finally {
      setDeletingReviewId(null);
    }
  };

  if (loading) {
    return (
      <div className="max-w-3xl mx-auto bg-white rounded-2xl border border-slate-200 p-8 animate-pulse space-y-4">
        <div className="h-4 w-28 bg-slate-200 rounded" />
        <div className="h-8 w-2/3 bg-slate-200 rounded" />
        <div className="h-5 w-1/3 bg-slate-200 rounded" />
        <div className="h-24 w-full bg-slate-100 rounded-xl mt-6" />
      </div>
    );
  }

  if (error || !book) {
    return (
      <div className="max-w-2xl mx-auto rounded-2xl border border-rose-200 bg-rose-50 p-8 text-center">
        <h2 className="text-lg font-bold text-rose-800">Book Unavailable</h2>
        <p className="mt-1 text-sm text-rose-600">{error || 'Book record could not be loaded.'}</p>
        <Link
          to="/"
          className="mt-5 inline-flex items-center rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
        >
          &larr; Back to Catalog
        </Link>
      </div>
    );
  }

  const isAvailable = (book.availableCopies ?? 0) > 0;
  const saved = isInReadingList(book.id);
  const isStaff = user?.role === 'LIBRARIAN' || user?.role === 'ADMIN';
  const displayedStars = hoverRating || rating;

  const handleToggleReadingList = () => {
    if (saved) {
      removeBook(book.id);
    } else {
      addBook(book);
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <Link
        to="/"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-indigo-600 hover:text-indigo-800"
      >
        &larr; Back to Catalog
      </Link>

      <article className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
              {book.genre?.name || 'General'}
            </span>
            <span
              data-testid="book-rating-summary"
              className="inline-flex items-center gap-1 rounded-full bg-amber-50 border border-amber-200/80 px-3 py-1 text-xs font-semibold text-amber-700"
            >
              <span aria-hidden="true">★</span>
              {totalReviews > 0
                ? `${averageRating.toFixed(1)} / 5 (${totalReviews} ${totalReviews === 1 ? 'review' : 'reviews'})`
                : 'No ratings yet'}
            </span>
          </div>

          <span
            className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold ${
              isAvailable
                ? 'bg-emerald-50 text-emerald-700'
                : 'bg-rose-50 text-rose-700'
            }`}
          >
            {isAvailable
              ? `${book.availableCopies} of ${book.totalCopies} copies available`
              : 'All copies checked out'}
          </span>
        </div>

        <div className="mt-4 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div>
            <h1 className="text-3xl font-extrabold text-slate-900">{book.title}</h1>
            <p className="mt-1 text-lg text-slate-600 font-medium">by {book.author}</p>
          </div>

          <button
            type="button"
            onClick={handleToggleReadingList}
            aria-pressed={saved}
            className={`shrink-0 rounded-xl px-4 py-2.5 text-sm font-semibold transition cursor-pointer ${
              saved
                ? 'border border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                : 'bg-indigo-600 text-white hover:bg-indigo-700 shadow-xs'
            }`}
          >
            {saved ? 'Saved in Reading List' : 'Add to Reading List'}
          </button>
        </div>

        <dl className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-4 border-y border-slate-100 py-5 text-sm">
          <div>
            <dt className="text-slate-400 font-medium">ISBN</dt>
            <dd className="mt-1 font-mono font-semibold text-slate-800">{book.isbn}</dd>
          </div>
          <div>
            <dt className="text-slate-400 font-medium">Total Copies</dt>
            <dd className="mt-1 font-semibold text-slate-800">{book.totalCopies}</dd>
          </div>
          <div>
            <dt className="text-slate-400 font-medium">Available Copies</dt>
            <dd className="mt-1 font-semibold text-slate-800">{book.availableCopies}</dd>
          </div>
        </dl>

        <section className="mt-8 space-y-6" aria-labelledby="reviews-heading">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 id="reviews-heading" className="text-xl font-bold text-slate-900">
                Reader Reviews &amp; Ratings
              </h2>
              <p className="text-sm text-slate-500">
                {totalReviews > 0
                  ? `Average rating ${averageRating.toFixed(1)} out of 5 across ${totalReviews} ${totalReviews === 1 ? 'review' : 'reviews'}.`
                  : 'Be the first patron to rate and review this title.'}
              </p>
            </div>
          </div>

          {reviewFeedback && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
              {reviewFeedback}
            </div>
          )}

          {reviewError && (
            <div
              role="alert"
              className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700"
            >
              {reviewError}
            </div>
          )}

          {isAuthenticated ? (
            <form
              onSubmit={handleReviewSubmit}
              className="rounded-2xl border border-slate-200 bg-slate-50/70 p-5 space-y-4"
            >
              <div>
                <span className="block text-sm font-semibold text-slate-700 mb-2">
                  Your Rating
                </span>
                <div className="flex items-center gap-1" role="radiogroup" aria-label="Star rating">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setRating(star)}
                      onMouseEnter={() => setHoverRating(star)}
                      onMouseLeave={() => setHoverRating(0)}
                      aria-label={`Rate ${star} out of 5 stars`}
                      aria-pressed={rating === star}
                      className={`text-2xl leading-none transition cursor-pointer ${
                        star <= displayedStars
                          ? 'text-amber-500 scale-105'
                          : 'text-slate-300 hover:text-amber-400'
                      }`}
                    >
                      ★
                    </button>
                  ))}
                  <span className="ml-2 text-xs font-semibold text-slate-600">
                    {rating} / 5
                  </span>
                </div>
              </div>

              <div>
                <label
                  htmlFor="review-comment"
                  className="block text-sm font-semibold text-slate-700 mb-1.5"
                >
                  Your Review
                </label>
                <textarea
                  id="review-comment"
                  rows={3}
                  required
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="Share what stood out to you about this book..."
                  className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-900 placeholder-slate-400 shadow-xs focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={submittingReview}
                  className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60 transition cursor-pointer"
                >
                  {submittingReview ? 'Saving Review...' : 'Submit Review'}
                </button>
              </div>
            </form>
          ) : (
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5 flex flex-wrap items-center justify-between gap-3 text-sm text-slate-600">
              <span>Sign in to rate this book and share your review with fellow readers.</span>
              <Link
                to="/login"
                state={{ from: location }}
                className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 transition"
              >
                Sign In to Review
              </Link>
            </div>
          )}

          {reviews.length === 0 ? (
            <p className="text-sm text-slate-500 italic">No reviews yet for this book.</p>
          ) : (
            <ul className="space-y-3">
              {reviews.map((rev) => {
                const canDelete = isAuthenticated && (rev.userId === user?.id || isStaff);
                return (
                  <li
                    key={rev.id}
                    className="rounded-xl bg-slate-50 border border-slate-200/80 p-4 text-sm space-y-2"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <span className="font-semibold text-slate-900">
                          {rev.user?.name || 'Library Patron'}
                        </span>
                        <span
                          className="font-semibold text-amber-500 tracking-tight"
                          aria-label={`${rev.rating} out of 5 stars`}
                        >
                          {'★'.repeat(rev.rating)}
                          {'☆'.repeat(Math.max(0, 5 - rev.rating))}
                        </span>
                      </div>

                      <div className="flex items-center gap-3">
                        {rev.createdAt && (
                          <span className="text-xs text-slate-400">
                            {formatDate(rev.createdAt)}
                          </span>
                        )}
                        {canDelete && (
                          <button
                            type="button"
                            disabled={deletingReviewId === rev.id}
                            onClick={() => handleDeleteReview(rev.id)}
                            className="text-xs font-semibold text-rose-600 hover:text-rose-800 disabled:opacity-50 cursor-pointer"
                          >
                            {deletingReviewId === rev.id ? 'Deleting...' : 'Delete'}
                          </button>
                        )}
                      </div>
                    </div>

                    {rev.comment && <p className="text-slate-700 leading-relaxed">{rev.comment}</p>}
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </article>
    </div>
  );
}
