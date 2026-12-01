import { Link } from 'react-router-dom';
import { useReadingList } from '../context/ReadingListContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';

export default function ReadingListPage() {
  const { readingList, removeBook, clearList } = useReadingList();
  const { isAuthenticated, user } = useAuth();

  return (
    <section className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">
            My Reading List
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            {isAuthenticated
              ? `Saved to ${user?.name || user?.email || 'your account'} (${readingList.length} ${readingList.length === 1 ? 'book' : 'books'}).`
              : `Saved locally in guest mode (${readingList.length} ${readingList.length === 1 ? 'book' : 'books'}). Sign in anytime to merge this list into your account.`}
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

      {readingList.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center shadow-xs">
          <h2 className="text-lg font-bold text-slate-900">Your reading list is empty</h2>
          <p className="mt-1 text-sm text-slate-500">
            Explore the catalog and click &ldquo;Add to Reading List&rdquo; on any book to save it
            for later.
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

                <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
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
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
