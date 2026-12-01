import { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import axios from 'axios';
import { useReadingList } from '../context/ReadingListContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';

const API_BASE_URL = import.meta.env.VITE_API_URL || '';

const STATUS_BADGE_STYLES = {
  REQUESTED: 'bg-amber-50 text-amber-700 border-amber-200',
  APPROVED: 'bg-sky-50 text-sky-700 border-sky-200',
  BORROWED: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  RETURNED: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  OVERDUE: 'bg-rose-50 text-rose-700 border-rose-200',
  CANCELLED: 'bg-slate-100 text-slate-600 border-slate-200',
};

function formatDate(value) {
  if (!value) return '—';
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return String(value);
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

export default function ReadingListPage() {
  const { readingList, removeBook, clearList } = useReadingList();
  const { isAuthenticated, user, token } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [borrowRequests, setBorrowRequests] = useState([]);
  const [loadingRequests, setLoadingRequests] = useState(false);
  const [requestsError, setRequestsError] = useState('');
  const [submittingBookId, setSubmittingBookId] = useState(null);
  const [actionMessage, setActionMessage] = useState('');
  const [actionError, setActionError] = useState('');

  const fetchMyRequests = useCallback(async () => {
    const authToken = token || localStorage.getItem('token');
    if (!authToken) {
      setBorrowRequests([]);
      return;
    }

    setLoadingRequests(true);
    setRequestsError('');
    try {
      const res = await axios.get(`${API_BASE_URL}/borrow-requests/my`, {
        headers: {
          Authorization: `Bearer ${authToken}`,
        },
      });
      setBorrowRequests(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      setRequestsError(extractApiError(err, 'Unable to load your borrow requests.'));
    } finally {
      setLoadingRequests(false);
    }
  }, [token]);

  useEffect(() => {
    if (isAuthenticated) {
      fetchMyRequests();
    } else {
      setBorrowRequests([]);
    }
  }, [isAuthenticated, fetchMyRequests]);

  const handleSubmitBorrowRequest = async (book) => {
    setActionMessage('');
    setActionError('');

    const authToken = token || localStorage.getItem('token');
    if (!isAuthenticated || !authToken) {
      navigate('/login', { state: { from: location } });
      return;
    }

    setSubmittingBookId(book.id);
    try {
      const res = await axios.post(
        `${API_BASE_URL}/borrow-requests`,
        { bookId: Number(book.id) },
        {
          headers: {
            Authorization: `Bearer ${authToken}`,
          },
        }
      );

      setBorrowRequests((prev) => [res.data, ...prev]);
      setActionMessage(`Borrow request submitted for "${book.title}".`);
    } catch (err) {
      setActionError(extractApiError(err, `Failed to submit borrow request for "${book.title}".`));
    } finally {
      setSubmittingBookId(null);
    }
  };

  return (
    <section className="space-y-10">
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">
              My Reading List
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              {isAuthenticated
                ? `Saved to ${user?.name || user?.email || 'your account'} (${readingList.length} ${readingList.length === 1 ? 'book' : 'books'}).`
                : `Saved locally in guest mode (${readingList.length} ${readingList.length === 1 ? 'book' : 'books'}). Sign in anytime to merge this list and submit borrow requests.`}
            </p>
          </div>

          <div className="flex items-center gap-3">
            <Link
              to="/"
              className="inline-flex items-center rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition"
            >
              Browse Catalog
            </Link>
            {readingList.length > 0 && (
              <button
                type="button"
                onClick={clearList}
                className="inline-flex items-center rounded-xl border border-rose-200 bg-rose-50 px-4 py-2 text-sm font-semibold text-rose-700 hover:bg-rose-100 transition cursor-pointer"
              >
                Clear List
              </button>
            )}
          </div>
        </div>

        {actionMessage && (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
            {actionMessage}
          </div>
        )}

        {actionError && (
          <div
            role="alert"
            className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700"
          >
            {actionError}
          </div>
        )}

        {readingList.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center shadow-xs">
            <h2 className="text-lg font-bold text-slate-900">Your reading list is empty</h2>
            <p className="mt-1 text-sm text-slate-500">
              Explore the catalog and click &ldquo;Add to Reading List&rdquo; on any book to save it
              for later or request a loan.
            </p>
            <Link
              to="/"
              className="mt-5 inline-flex items-center rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 transition"
            >
              Explore Catalog &rarr;
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {readingList.map((book) => {
              const isAvailable = (book.availableCopies ?? 0) > 0;
              const isSubmitting = submittingBookId === book.id;

              return (
                <article
                  key={book.id}
                  className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs hover:shadow-md hover:border-indigo-300 transition flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <span className="inline-flex items-center rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700">
                        {book.genre?.name || 'General'}
                      </span>
                      <span
                        className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${
                          isAvailable
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-rose-50 text-rose-700'
                        }`}
                      >
                        {isAvailable
                          ? `${book.availableCopies} of ${book.totalCopies} available`
                          : 'Checked out'}
                      </span>
                    </div>

                    <h2 className="text-lg font-bold text-slate-900 hover:text-indigo-700 transition line-clamp-2">
                      <Link to={`/books/${book.id}`}>{book.title}</Link>
                    </h2>
                    <p className="mt-1 text-sm text-slate-600 font-medium">by {book.author}</p>
                    {book.isbn && (
                      <p className="mt-3 text-xs text-slate-400 font-mono">ISBN: {book.isbn}</p>
                    )}
                  </div>

                  <div className="mt-5 pt-4 border-t border-slate-100 space-y-3">
                    <button
                      type="button"
                      onClick={() => handleSubmitBorrowRequest(book)}
                      disabled={isSubmitting}
                      className="w-full rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-60 transition cursor-pointer"
                    >
                      {isSubmitting ? 'Submitting Request...' : 'Submit Borrow Request'}
                    </button>

                    <div className="flex items-center justify-between gap-3">
                      <Link
                        to={`/books/${book.id}`}
                        className="text-sm font-semibold text-indigo-600 hover:text-indigo-800 inline-flex items-center gap-1"
                      >
                        View Details <span aria-hidden="true">&rarr;</span>
                      </Link>
                      <button
                        type="button"
                        onClick={() => removeBook(book.id)}
                        className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100 transition cursor-pointer"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-2xl font-extrabold tracking-tight text-slate-900">
              My Borrow Requests
            </h2>
            <p className="text-sm text-slate-600">
              Track approval status, due dates, return dates, and any overdue fines.
            </p>
          </div>
          {isAuthenticated && (
            <button
              type="button"
              onClick={fetchMyRequests}
              disabled={loadingRequests}
              className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60 transition cursor-pointer"
            >
              {loadingRequests ? 'Refreshing...' : 'Refresh'}
            </button>
          )}
        </div>

        {!isAuthenticated ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-600 flex flex-wrap items-center justify-between gap-4">
            <span>Sign in to submit borrow requests and view your active loan status.</span>
            <Link
              to="/login"
              state={{ from: location }}
              className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 transition"
            >
              Sign In
            </Link>
          </div>
        ) : requestsError ? (
          <div className="rounded-2xl border border-rose-200 bg-rose-50 p-5 text-sm font-medium text-rose-700">
            {requestsError}
          </div>
        ) : loadingRequests && borrowRequests.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-6 animate-pulse space-y-3">
            <div className="h-5 w-1/3 bg-slate-200 rounded" />
            <div className="h-12 w-full bg-slate-100 rounded-xl" />
          </div>
        ) : borrowRequests.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
            You haven&rsquo;t submitted any borrow requests yet.
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-sm">
                <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-5 py-3.5">Book</th>
                    <th className="px-5 py-3.5">Status</th>
                    <th className="px-5 py-3.5">Requested</th>
                    <th className="px-5 py-3.5">Due Date</th>
                    <th className="px-5 py-3.5">Returned</th>
                    <th className="px-5 py-3.5 text-right">Fine</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {borrowRequests.map((req) => {
                    const fine = Number(req.fineAmount || 0);
                    return (
                      <tr key={req.id} className="hover:bg-slate-50/70">
                        <td className="px-5 py-4">
                          <div className="font-semibold text-slate-900">{req.bookTitle}</div>
                          <div className="text-xs text-slate-500">by {req.bookAuthor}</div>
                        </td>
                        <td className="px-5 py-4">
                          <span
                            className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                              STATUS_BADGE_STYLES[req.status] ||
                              'bg-slate-100 text-slate-700 border-slate-200'
                            }`}
                          >
                            {req.status}
                          </span>
                        </td>
                        <td className="px-5 py-4 text-slate-600">{formatDate(req.requestDate)}</td>
                        <td className="px-5 py-4 text-slate-600">{formatDate(req.dueDate)}</td>
                        <td className="px-5 py-4 text-slate-600">{formatDate(req.returnDate)}</td>
                        <td className="px-5 py-4 text-right font-semibold">
                          <span className={fine > 0 ? 'text-rose-600' : 'text-emerald-700'}>
                            ${fine.toFixed(2)}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
