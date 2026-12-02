import { Link } from 'react-router-dom';
import { useReadingList } from '../context/ReadingListContext.jsx';

export default function BookCard({ book }) {
  const { addBook, removeBook, isInReadingList } = useReadingList();
  const isAvailable = (book.availableCopies ?? 0) > 0;
  const saved = isInReadingList(book.id);
  const totalReviews = Number(book.totalReviews ?? book.reviews?.length ?? 0);
  const averageRating = Number(book.averageRating ?? 0);

  const handleToggleReadingList = () => {
    if (saved) {
      removeBook(book.id);
    } else {
      addBook(book);
    }
  };

  return (
    <article className="group bg-white rounded-2xl border border-slate-200 p-5 shadow-xs hover:shadow-md hover:border-indigo-300 transition flex flex-col justify-between">
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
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

        <h2 className="text-lg font-bold text-slate-900 group-hover:text-indigo-700 transition line-clamp-2">
          <Link to={`/books/${book.id}`}>{book.title}</Link>
        </h2>
        <p className="mt-1 text-sm text-slate-600 font-medium">by {book.author}</p>

        <div className="mt-2.5 flex items-center justify-between gap-2">
          <span
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
              totalReviews > 0
                ? 'bg-amber-50 text-amber-700 border border-amber-200/80'
                : 'bg-slate-100 text-slate-500'
            }`}
          >
            <span aria-hidden="true">{totalReviews > 0 ? '★' : '☆'}</span>
            {totalReviews > 0
              ? `${averageRating.toFixed(1)} (${totalReviews})`
              : 'No reviews yet'}
          </span>
          <span className="text-xs text-slate-400 font-mono">ISBN: {book.isbn}</span>
        </div>
      </div>

      <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between gap-2">
        <Link
          to={`/books/${book.id}`}
          className="text-sm font-semibold text-indigo-600 hover:text-indigo-800 inline-flex items-center gap-1"
        >
          View Details <span aria-hidden="true">&rarr;</span>
        </Link>

        <button
          type="button"
          onClick={handleToggleReadingList}
          aria-pressed={saved}
          className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
            saved
              ? 'border border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
              : 'border border-indigo-200 bg-indigo-50 text-indigo-700 hover:bg-indigo-100'
          }`}
        >
          {saved ? 'Saved in Reading List' : 'Add to Reading List'}
        </button>
      </div>
    </article>
  );
}
