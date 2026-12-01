import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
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

export default function AdminPage() {
  const { user, token } = useAuth();
  const isStaff = user?.role === 'LIBRARIAN' || user?.role === 'ADMIN';

  const [borrowRequests, setBorrowRequests] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [updatingId, setUpdatingId] = useState(null);
  const [feedback, setFeedback] = useState('');

  const loadAdminData = useCallback(async () => {
    if (!isStaff) {
      setLoading(false);
      return;
    }

    const authToken = token || localStorage.getItem('token');
    setLoading(true);
    setError('');
    try {
      const headers = { Authorization: `Bearer ${authToken}` };
      const [requestsRes, bookingsRes] = await Promise.all([
        axios.get(`${API_BASE_URL}/admin/borrow-requests`, { headers }),
        axios.get(`${API_BASE_URL}/admin/bookings`, { headers }),
      ]);
      setBorrowRequests(Array.isArray(requestsRes.data) ? requestsRes.data : []);
      setBookings(Array.isArray(bookingsRes.data) ? bookingsRes.data : []);
    } catch (err) {
      setError(extractApiError(err, 'Unable to load admin dashboard data.'));
    } finally {
      setLoading(false);
    }
  }, [isStaff, token]);

  useEffect(() => {
    loadAdminData();
  }, [loadAdminData]);

  const handleUpdateBorrowStatus = async (requestId, status) => {
    const authToken = token || localStorage.getItem('token');
    setUpdatingId(requestId);
    setError('');
    setFeedback('');

    try {
      const res = await axios.patch(
        `${API_BASE_URL}/admin/borrow-requests/${requestId}`,
        { status },
        {
          headers: {
            Authorization: `Bearer ${authToken}`,
          },
        }
      );

      const updated = res.data;
      setBorrowRequests((prev) =>
        prev.map((item) => (item.id === requestId ? updated : item))
      );
      setFeedback(
        status === 'RETURNED'
          ? `Request #${requestId} marked RETURNED. Calculated fine: $${Number(updated.fineAmount || 0).toFixed(2)}.`
          : `Request #${requestId} updated to ${status}.`
      );
    } catch (err) {
      setError(extractApiError(err, `Failed to update request #${requestId}.`));
    } finally {
      setUpdatingId(null);
    }
  };

  if (!isStaff) {
    return (
      <section className="max-w-xl mx-auto py-8">
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-8 text-center">
          <h1 className="text-xl font-bold text-rose-800">Librarian Access Required</h1>
          <p className="mt-2 text-sm text-rose-700">
            This admin dashboard is restricted to accounts with the LIBRARIAN or ADMIN role.
          </p>
          <Link
            to="/"
            className="mt-5 inline-flex items-center rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 transition"
          >
            &larr; Back to Catalog
          </Link>
        </div>
      </section>
    );
  }

  return (
    <section className="space-y-10">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <span className="inline-flex items-center rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
            Staff Portal ({user?.role})
          </span>
          <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900">
            Library Admin Dashboard
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Manage patron borrow requests, inspect calculated late fines, and monitor study space
            bookings.
          </p>
        </div>

        <button
          type="button"
          onClick={loadAdminData}
          disabled={loading}
          className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60 transition cursor-pointer"
        >
          {loading ? 'Refreshing...' : 'Refresh All'}
        </button>
      </div>

      {feedback && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
          {feedback}
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700"
        >
          {error}
        </div>
      )}

      <div className="space-y-4">
        <h2 className="text-xl font-bold text-slate-900">
          Borrow Requests ({borrowRequests.length})
        </h2>

        {loading && borrowRequests.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-6 animate-pulse space-y-3">
            <div className="h-5 w-1/3 bg-slate-200 rounded" />
            <div className="h-14 w-full bg-slate-100 rounded-xl" />
          </div>
        ) : borrowRequests.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
            No borrow requests found.
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-sm">
                <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-4 py-3.5">Patron</th>
                    <th className="px-4 py-3.5">Book</th>
                    <th className="px-4 py-3.5">Status</th>
                    <th className="px-4 py-3.5">Due / Returned</th>
                    <th className="px-4 py-3.5 text-right">Fine</th>
                    <th className="px-4 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {borrowRequests.map((req) => {
                    const fine = Number(req.fineAmount || 0);
                    const busy = updatingId === req.id;

                    return (
                      <tr key={req.id} className="hover:bg-slate-50/70">
                        <td className="px-4 py-4">
                          <div className="font-semibold text-slate-900">
                            {req.user?.name || `User #${req.userId}`}
                          </div>
                          <div className="text-xs text-slate-500">{req.user?.email || ''}</div>
                        </td>
                        <td className="px-4 py-4">
                          <div className="font-semibold text-slate-900">{req.bookTitle}</div>
                          <div className="text-xs text-slate-500">by {req.bookAuthor}</div>
                        </td>
                        <td className="px-4 py-4">
                          <span
                            className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                              STATUS_BADGE_STYLES[req.status] ||
                              'bg-slate-100 text-slate-700 border-slate-200'
                            }`}
                          >
                            {req.status}
                          </span>
                        </td>
                        <td className="px-4 py-4 text-xs text-slate-600 space-y-0.5">
                          <div>Due: {formatDate(req.dueDate)}</div>
                          {req.returnDate && <div>Returned: {formatDate(req.returnDate)}</div>}
                        </td>
                        <td className="px-4 py-4 text-right font-semibold">
                          <span className={fine > 0 ? 'text-rose-600' : 'text-emerald-700'}>
                            ${fine.toFixed(2)}
                          </span>
                        </td>
                        <td className="px-4 py-4 text-right">
                          <div className="inline-flex flex-wrap justify-end gap-1.5">
                            {req.status === 'REQUESTED' && (
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => handleUpdateBorrowStatus(req.id, 'APPROVED')}
                                className="rounded-lg bg-sky-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-sky-700 disabled:opacity-50 cursor-pointer"
                              >
                                Approve
                              </button>
                            )}
                            {(req.status === 'REQUESTED' || req.status === 'APPROVED') && (
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => handleUpdateBorrowStatus(req.id, 'BORROWED')}
                                className="rounded-lg bg-indigo-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50 cursor-pointer"
                              >
                                Borrow
                              </button>
                            )}
                            {req.status !== 'RETURNED' && req.status !== 'CANCELLED' && (
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => handleUpdateBorrowStatus(req.id, 'RETURNED')}
                                className="rounded-lg bg-emerald-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50 cursor-pointer"
                              >
                                Return
                              </button>
                            )}
                            {req.status !== 'CANCELLED' && req.status !== 'RETURNED' && (
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => handleUpdateBorrowStatus(req.id, 'CANCELLED')}
                                className="rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-50 cursor-pointer"
                              >
                                Cancel
                              </button>
                            )}
                          </div>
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

      <div className="space-y-4">
        <h2 className="text-xl font-bold text-slate-900">
          All Space Bookings ({bookings.length})
        </h2>

        {loading && bookings.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-6 animate-pulse space-y-3">
            <div className="h-5 w-1/3 bg-slate-200 rounded" />
            <div className="h-14 w-full bg-slate-100 rounded-xl" />
          </div>
        ) : bookings.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
            No study space bookings found.
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-sm">
                <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-4 py-3.5">Space</th>
                    <th className="px-4 py-3.5">Patron</th>
                    <th className="px-4 py-3.5">Date</th>
                    <th className="px-4 py-3.5">Time Slot</th>
                    <th className="px-4 py-3.5">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {bookings.map((booking) => (
                    <tr key={booking.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-4 font-semibold text-slate-900">
                        {booking.space?.name || `Space #${booking.spaceId}`}
                      </td>
                      <td className="px-4 py-4">
                        <div className="font-medium text-slate-900">
                          {booking.user?.name || `User #${booking.userId}`}
                        </div>
                        <div className="text-xs text-slate-500">{booking.user?.email || ''}</div>
                      </td>
                      <td className="px-4 py-4 text-slate-700">{booking.date}</td>
                      <td className="px-4 py-4 text-slate-700">
                        {booking.startTime} &ndash; {booking.endTime}
                      </td>
                      <td className="px-4 py-4">
                        <span
                          className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                            booking.status === 'CONFIRMED'
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          {booking.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
