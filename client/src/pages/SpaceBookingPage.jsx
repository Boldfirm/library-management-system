import { useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';

const STUDY_SPACES = [
  {
    id: 'quiet-study-pod-a',
    name: 'Quiet Study Pod A',
    floor: 'Floor 2',
    capacity: '1–2 seats',
    amenities: 'Silent zone, power outlets, desk lamp',
  },
  {
    id: 'collaborative-room-b',
    name: 'Collaborative Room B',
    floor: 'Floor 3',
    capacity: 'Up to 6 seats',
    amenities: 'Whiteboard, 55" display, HDMI & USB-C',
  },
  {
    id: 'media-research-booth-c',
    name: 'Media & Research Booth C',
    floor: 'Floor 2',
    capacity: 'Up to 4 seats',
    amenities: 'Dual monitors, acoustic panels, audio rig',
  },
  {
    id: 'reading-hall-table-1',
    name: 'Reading Hall Table 1',
    floor: 'Floor 1',
    capacity: 'Up to 4 seats',
    amenities: 'Natural light, archival reference access',
  },
];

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

export default function SpaceBookingPage() {
  const { user } = useAuth();
  const today = getTodayDateString();

  const [formData, setFormData] = useState({
    spaceId: STUDY_SPACES[0].id,
    date: today,
    startTime: '10:00',
    endTime: '12:00',
    purpose: '',
  });
  const [error, setError] = useState('');
  const [confirmation, setConfirmation] = useState(null);

  const selectedSpace =
    STUDY_SPACES.find((space) => space.id === formData.spaceId) || STUDY_SPACES[0];

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
    if (error) {
      setError('');
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setError('');

    if (!formData.spaceId || !formData.date || !formData.startTime || !formData.endTime) {
      setError('Please select a study space, date, start time, and end time.');
      return;
    }

    if (formData.endTime <= formData.startTime) {
      setError('End time must be later than start time.');
      return;
    }

    // Structured payload prepared for Week 5 Space Booking API integration (POST /bookings)
    const bookingPayload = {
      spaceId: formData.spaceId,
      date: formData.date,
      startTime: formData.startTime,
      endTime: formData.endTime,
      purpose: formData.purpose.trim() || undefined,
      userId: user?.id ?? null,
    };

    const referenceCode = `SLB-${Date.now().toString(36).toUpperCase().slice(-6)}`;

    setConfirmation({
      referenceCode,
      space: selectedSpace,
      duration: calculateDurationLabel(formData.startTime, formData.endTime),
      bookedBy: user?.name || user?.email || 'Authenticated Patron',
      bookedEmail: user?.email || '',
      payload: bookingPayload,
      submittedAt: new Date().toISOString(),
    });
  };

  const handleNewBooking = () => {
    setConfirmation(null);
    setError('');
    setFormData({
      spaceId: STUDY_SPACES[0].id,
      date: today,
      startTime: '10:00',
      endTime: '12:00',
      purpose: '',
    });
  };

  return (
    <section className="max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">
          Reserve a Study Space
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Book a quiet pod, collaborative room, or media booth for your next reading or research
          session.
        </p>
      </div>

      {confirmation ? (
        <div
          data-testid="booking-confirmation"
          className="bg-white rounded-2xl border border-emerald-200 p-6 sm:p-8 shadow-xs space-y-6"
        >
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-5">
            <div>
              <span className="inline-flex items-center rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
                Reservation Confirmed
              </span>
              <h2 className="mt-3 text-2xl font-extrabold text-slate-900">
                {confirmation.space.name}
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                {confirmation.space.floor} &bull; {confirmation.space.capacity}
              </p>
            </div>
            <div className="rounded-xl bg-slate-50 border border-slate-200 px-4 py-2.5 text-right">
              <div className="text-xs font-medium text-slate-500">Reference Code</div>
              <div className="font-mono text-sm font-bold text-indigo-700">
                {confirmation.referenceCode}
              </div>
            </div>
          </div>

          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
            <div className="rounded-xl bg-slate-50 border border-slate-100 p-4">
              <dt className="text-slate-500 font-medium">Date</dt>
              <dd className="mt-1 font-semibold text-slate-900">{confirmation.payload.date}</dd>
            </div>
            <div className="rounded-xl bg-slate-50 border border-slate-100 p-4">
              <dt className="text-slate-500 font-medium">Time Slot</dt>
              <dd className="mt-1 font-semibold text-slate-900">
                {confirmation.payload.startTime} &ndash; {confirmation.payload.endTime}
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
                {confirmation.bookedEmail && confirmation.bookedBy !== confirmation.bookedEmail && (
                  <span className="block text-xs font-normal text-slate-500">
                    {confirmation.bookedEmail}
                  </span>
                )}
              </dd>
            </div>
            <div className="rounded-xl bg-slate-50 border border-slate-100 p-4">
              <dt className="text-slate-500 font-medium">Session Purpose</dt>
              <dd className="mt-1 font-semibold text-slate-900">
                {confirmation.payload.purpose || 'General Study & Research'}
              </dd>
            </div>
          </dl>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <p className="text-xs text-slate-500">
              Booking payload ready for backend sync in Week 5.
            </p>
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
              className="mb-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700"
            >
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
                required
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 shadow-xs focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              >
                {STUDY_SPACES.map((space) => (
                  <option key={space.id} value={space.id}>
                    {space.name} ({space.floor} &bull; {space.capacity})
                  </option>
                ))}
              </select>
              <p className="mt-1.5 text-xs text-slate-500">
                Amenities: {selectedSpace.amenities}
              </p>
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
                rows={3}
                value={formData.purpose}
                onChange={handleChange}
                placeholder="e.g., Group project review, exam preparation, archival research..."
                className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-900 placeholder-slate-400 shadow-xs focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>

            <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs text-slate-500">
                Booking as <span className="font-semibold text-slate-700">{user?.name || user?.email || 'Member'}</span>
              </p>
              <button
                type="submit"
                className="rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500/40 transition cursor-pointer"
              >
                Confirm Reservation
              </button>
            </div>
          </form>
        </div>
      )}
    </section>
  );
}
