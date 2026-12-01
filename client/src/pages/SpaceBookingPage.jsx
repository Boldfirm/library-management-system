import { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext.jsx';

const API_BASE_URL = import.meta.env.VITE_API_URL || '';

function getTodayDateString() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function calculateDurationLabel(startTime, endTime) {
  if (!startTime || !endTime) return '';
  const [startH, startM] = startTime.split(':').map(Number);
  const [endH, endM] = endTime.split(':').map(Number);
  const diffMinutes = endH * 60 + endM - (startH * 60 + startM);
  if (diffMinutes <= 0) return '';
  const hours = Math.floor(diffMinutes / 60);
  const minutes = diffMinutes % 60;
  if (hours > 0 && minutes > 0) return `${hours}h ${minutes}m`;
  if (hours > 0) return `${hours} ${hours === 1 ? 'hour' : 'hours'}`;
  return `${minutes} mins`;
}

function extractApiError(err, fallback) {
  const msg = err.response?.data?.message;
  if (Array.isArray(msg)) return msg.join(', ');
  if (typeof msg === 'string' && msg.trim()) return msg;
  return err.message || fallback;
}

export default function SpaceBookingPage() {
  const { user, token } = useAuth();
  const today = getTodayDateString();

  const [spaces, setSpaces] = useState([]);
  const [loadingSpaces, setLoadingSpaces] = useState(true);
  const [spacesError, setSpacesError] = useState('');

  const [myBookings, setMyBookings] = useState([]);
  const [loadingBookings, setLoadingBookings] = useState(true);
  const [bookingsError, setBookingsError] = useState('');
  const [cancellingId, setCancellingId] = useState(null);

  const [formData, setFormData] = useState({
    spaceId: '',
    date: today,
    startTime: '10:00',
    endTime: '12:00',
    purpose: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [isConflictError, setIsConflictError] = useState(false);
  const [confirmation, setConfirmation] = useState(null);

  const fetchSpaces = useCallback(async () => {
    setLoadingSpaces(true);
    setSpacesError('');
    try {
      const res = await axios.get(`${API_BASE_URL}/spaces`);
      const list = Array.isArray(res.data) ? res.data : [];
      setSpaces(list);
      if (list.length > 0) {
        setFormData((prev) => ({
          ...prev,
          spaceId: prev.spaceId || String(list[0].id),
        }));
      }
    } catch (err) {
      setSpacesError(extractApiError(err, 'Unable to load available study spaces.'));
    } finally {
      setLoadingSpaces(false);
    }
  }, []);

  const fetchMyBookings = useCallback(async () => {
    const authToken = token || localStorage.getItem('token');
    if (!authToken) {
      setMyBookings([]);
      setLoadingBookings(false);
      return;
    }

    setLoadingBookings(true);
    setBookingsError('');
    try {
      const res = await axios.get(`${API_BASE_URL}/bookings/my`, {
        headers: {
          Authorization: `Bearer ${authToken}`,
        },
      });
      setMyBookings(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      setBookingsError(extractApiError(err, 'Unable to load your bookings.'));
    } finally {
      setLoadingBookings(false);
    }
  }, [token]);

  useEffect(() => {
    fetchSpaces();
    fetchMyBookings();
  }, [fetchSpaces, fetchMyBookings]);

  const selectedSpace =
    spaces.find((space) => String(space.id) === String(formData.spaceId)) || spaces[0] || null;

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
    if (error) {
      setError('');
      setIsConflictError(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setIsConflictError(false);

    if (!formData.spaceId || !formData.date || !formData.startTime || !formData.endTime) {
      setError('Please select a study space, date, start time, and end time.');
      return;
    }

    if (formData.endTime <= formData.startTime) {
      setError('End time must be later than start time.');
      return;
    }

    const authToken = token || localStorage.getItem('token');
    setSubmitting(true);
    try {
      const res = await axios.post(
        `${API_BASE_URL}/bookings`,
        {
          spaceId: Number(formData.spaceId),
          date: formData.date,
          startTime: formData.startTime,
          endTime: formData.endTime,
        },
        {
          headers: {
            Authorization: `Bearer ${authToken}`,
          },
        }
      );

      const created = res.data;
      setConfirmation({
        booking: created,
        space: created.space || selectedSpace,
        duration: calculateDurationLabel(created.startTime, created.endTime),
        purpose: formData.purpose.trim(),
        bookedBy: user?.name || user?.email || 'Authenticated Patron',
        bookedEmail: user?.email || '',
      });
      setMyBookings((prev) => [created, ...prev]);
    } catch (err) {
      if (err.response?.status === 409) {
        setIsConflictError(true);
        setError(
          extractApiError(
            err,
            'This space is already booked for that time. Please pick another slot or room.'
          )
        );
      } else {
        setError(extractApiError(err, 'Unable to create booking. Please try again.'));
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancelBooking = async (bookingId) => {
    const authToken = token || localStorage.getItem('token');
    setCancellingId(bookingId);
    setBookingsError('');
    try {
      const res = await axios.patch(
        `${API_BASE_URL}/bookings/${bookingId}/cancel`,
        {},
        {
          headers: {
            Authorization: `Bearer ${authToken}`,
          },
        }
      );
      setMyBookings((prev) =>
        prev.map((item) => (item.id === bookingId ? res.data : item))
      );
    } catch (err) {
      setBookingsError(extractApiError(err, 'Unable to cancel booking.'));
    } finally {
      setCancellingId(null);
    }
  };

  const handleNewBooking = () => {
    setConfirmation(null);
    setError('');
    setIsConflictError(false);
    setFormData((prev) => ({
      ...prev,
      spaceId: spaces[0] ? String(spaces[0].id) : '',
      date: today,
      startTime: '10:00',
      endTime: '12:00',
      purpose: '',
    }));
  };

  return (
    <section className="max-w-4xl mx-auto space-y-10">
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">
            Reserve a Study Space
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Book a quiet pod, collaborative room, or media booth with real-time double-booking
            protection.
          </p>
        </div>

        {spacesError && (
          <div
            role="alert"
            className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700"
          >
            {spacesError}
          </div>
        )}

        {confirmation ? (
          <div
            data-testid="booking-confirmation"
            className="bg-white rounded-2xl border border-emerald-200 p-6 sm:p-8 shadow-xs space-y-6"
          >
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-5">
              <div>
                <span className="inline-flex items-center rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
                  {confirmation.booking.status || 'CONFIRMED'}
                </span>
                <h2 className="mt-3 text-2xl font-extrabold text-slate-900">
                  {confirmation.space?.name || `Space #${confirmation.booking.spaceId}`}
                </h2>
                {confirmation.space && (
                  <p className="mt-1 text-sm text-slate-600">
                    Capacity: {confirmation.space.capacity} seats
                    {confirmation.space.description ? ` • ${confirmation.space.description}` : ''}
                  </p>
                )}
              </div>
              <div className="rounded-xl bg-slate-50 border border-slate-200 px-4 py-2.5 text-right">
                <div className="text-xs font-medium text-slate-500">Booking ID</div>
                <div className="font-mono text-sm font-bold text-indigo-700">
                  #{confirmation.booking.id}
                </div>
              </div>
            </div>

            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <div className="rounded-xl bg-slate-50 border border-slate-100 p-4">
                <dt className="text-slate-500 font-medium">Date</dt>
                <dd className="mt-1 font-semibold text-slate-900">
                  {confirmation.booking.date}
                </dd>
              </div>
              <div className="rounded-xl bg-slate-50 border border-slate-100 p-4">
                <dt className="text-slate-500 font-medium">Time Slot</dt>
                <dd className="mt-1 font-semibold text-slate-900">
                  {confirmation.booking.startTime} &ndash; {confirmation.booking.endTime}
                  {confirmation.duration && (
                    <span className="ml-2 text-xs font-medium text-indigo-600">
                      ({confirmation.duration})
                    </span>
                  )}
                </dd>
              </div>
              <div className="rounded-xl bg-slate-50 border border-slate-100 p-4">
                <dt className="text-slate-500 font-medium">Reserved By</dt>
                <dd className="mt-1 font-semibold text-slate-900">
                  {confirmation.bookedBy}
                  {confirmation.bookedEmail &&
                    confirmation.bookedBy !== confirmation.bookedEmail && (
                      <span className="block text-xs font-normal text-slate-500">
                        {confirmation.bookedEmail}
                      </span>
                    )}
                </dd>
              </div>
              <div className="rounded-xl bg-slate-50 border border-slate-100 p-4">
                <dt className="text-slate-500 font-medium">Session Purpose</dt>
                <dd className="mt-1 font-semibold text-slate-900">
                  {confirmation.purpose || 'General Study & Research'}
                </dd>
              </div>
            </dl>

            <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={handleNewBooking}
                className="rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 transition cursor-pointer"
              >
                Book Another Space
              </button>
            </div>
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-xs">
            {error && (
              <div
                role="alert"
                className={`mb-5 rounded-xl border px-4 py-3 text-sm font-medium ${
                  isConflictError
                    ? 'border-amber-300 bg-amber-50 text-amber-900'
                    : 'border-rose-200 bg-rose-50 text-rose-700'
                }`}
              >
                {isConflictError && (
                  <span className="font-bold mr-1.5">Scheduling Conflict (409):</span>
                )}
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <label
                  htmlFor="booking-space"
                  className="block text-sm font-semibold text-slate-700 mb-1.5"
                >
                  Study Room / Space
                </label>
                <select
                  id="booking-space"
                  name="spaceId"
                  value={formData.spaceId}
                  onChange={handleChange}
                  disabled={loadingSpaces || spaces.length === 0}
                  required
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 shadow-xs focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 disabled:opacity-60"
                >
                  {loadingSpaces ? (
                    <option value="">Loading study spaces...</option>
                  ) : spaces.length === 0 ? (
                    <option value="">No study spaces available</option>
                  ) : (
                    spaces.map((space) => (
                      <option key={space.id} value={space.id}>
                        {space.name} (Capacity: {space.capacity})
                      </option>
                    ))
                  )}
                </select>
                {selectedSpace?.description && (
                  <p className="mt-1.5 text-xs text-slate-500">
                    {selectedSpace.description}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label
                    htmlFor="booking-date"
                    className="block text-sm font-semibold text-slate-700 mb-1.5"
                  >
                    Date
                  </label>
                  <input
                    id="booking-date"
                    type="date"
                    name="date"
                    min={today}
                    required
                    value={formData.date}
                    onChange={handleChange}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 shadow-xs focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  />
                </div>

                <div>
                  <label
                    htmlFor="booking-start-time"
                    className="block text-sm font-semibold text-slate-700 mb-1.5"
                  >
                    Start Time
                  </label>
                  <input
                    id="booking-start-time"
                    type="time"
                    name="startTime"
                    required
                    value={formData.startTime}
                    onChange={handleChange}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 shadow-xs focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  />
                </div>

                <div>
                  <label
                    htmlFor="booking-end-time"
                    className="block text-sm font-semibold text-slate-700 mb-1.5"
                  >
                    End Time
                  </label>
                  <input
                    id="booking-end-time"
                    type="time"
                    name="endTime"
                    required
                    value={formData.endTime}
                    onChange={handleChange}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 shadow-xs focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="booking-purpose"
                  className="block text-sm font-semibold text-slate-700 mb-1.5"
                >
                  Purpose <span className="font-normal text-slate-400">(optional)</span>
                </label>
                <textarea
                  id="booking-purpose"
                  name="purpose"
                  rows={2}
                  value={formData.purpose}
                  onChange={handleChange}
                  placeholder="e.g., Group project review, exam preparation, archival research..."
                  className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-900 placeholder-slate-400 shadow-xs focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
              </div>

              <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs text-slate-500">
                  Booking as{' '}
                  <span className="font-semibold text-slate-700">
                    {user?.name || user?.email || 'Member'}
                  </span>
                </p>
                <button
                  type="submit"
                  disabled={submitting || loadingSpaces || spaces.length === 0}
                  className="rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500/40 disabled:opacity-60 transition cursor-pointer"
                >
                  {submitting ? 'Confirming Reservation...' : 'Confirm Reservation'}
                </button>
              </div>
            </form>
          </div>
        )}
      </div>

      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-2xl font-extrabold tracking-tight text-slate-900">
              My Space Bookings
            </h2>
            <p className="text-sm text-slate-600">
              Your confirmed and cancelled study room reservations.
            </p>
          </div>
          <button
            type="button"
            onClick={fetchMyBookings}
            disabled={loadingBookings}
            className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60 transition cursor-pointer"
          >
            {loadingBookings ? 'Refreshing...' : 'Refresh'}
          </button>
        </div>

        {bookingsError && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">
            {bookingsError}
          </div>
        )}

        {loadingBookings && myBookings.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-6 animate-pulse space-y-3">
            <div className="h-5 w-1/3 bg-slate-200 rounded" />
            <div className="h-12 w-full bg-slate-100 rounded-xl" />
          </div>
        ) : myBookings.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
            You don&rsquo;t have any space bookings yet. Reserve a room above to get started.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {myBookings.map((booking) => {
              const isConfirmed = booking.status === 'CONFIRMED';
              return (
                <article
                  key={booking.id}
                  className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs flex flex-col justify-between gap-4"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <span
                        className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          isConfirmed
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {booking.status}
                      </span>
                      <span className="font-mono text-xs text-slate-400">#{booking.id}</span>
                    </div>
                    <h3 className="text-base font-bold text-slate-900">
                      {booking.space?.name || `Space #${booking.spaceId}`}
                    </h3>
                    <p className="mt-1 text-sm text-slate-600 font-medium">
                      {booking.date} &bull; {booking.startTime} &ndash; {booking.endTime}
                    </p>
                  </div>

                  {isConfirmed && (
                    <div className="pt-3 border-t border-slate-100 flex justify-end">
                      <button
                        type="button"
                        onClick={() => handleCancelBooking(booking.id)}
                        disabled={cancellingId === booking.id}
                        className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-60 transition cursor-pointer"
                      >
                        {cancellingId === booking.id ? 'Cancelling...' : 'Cancel Booking'}
                      </button>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
