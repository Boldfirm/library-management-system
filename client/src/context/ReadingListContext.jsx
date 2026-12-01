import { createContext, useContext, useReducer, useEffect, useRef, useCallback } from 'react';
import { useAuth } from './AuthContext.jsx';

const GUEST_STORAGE_KEY = 'reading_list_guest';

export const ReadingListContext = createContext(null);

function deduplicateBooks(books) {
  if (!Array.isArray(books)) return [];
  const seen = new Set();
  const result = [];
  for (const book of books) {
    if (!book || book.id === undefined || book.id === null) continue;
    const key = String(book.id);
    if (!seen.has(key)) {
      seen.add(key);
      result.push(book);
    }
  }
  return result;
}

export function readingListReducer(state, action) {
  switch (action.type) {
    case 'ADD_BOOK': {
      const book = action.payload;
      if (!book || book.id === undefined || book.id === null) return state;
      const exists = state.some((item) => String(item.id) === String(book.id));
      if (exists) return state;
      return [...state, book];
    }
    case 'REMOVE_BOOK': {
      const targetId =
        typeof action.payload === 'object' && action.payload !== null
          ? action.payload.id
          : action.payload;
      return state.filter((item) => String(item.id) !== String(targetId));
    }
    case 'CLEAR_LIST':
      return [];
    case 'SET_LIST':
      return deduplicateBooks(action.payload);
    default:
      return state;
  }
}

function readListFromStorage(storageKey) {
  try {
    const raw = localStorage.getItem(storageKey);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return deduplicateBooks(parsed);
  } catch {
    return [];
  }
}

function readAuthSnapshot(contextAuth) {
  const storedToken = localStorage.getItem('token');
  if (!storedToken) {
    return { isLoggedIn: false, user: null };
  }

  try {
    const rawUser = localStorage.getItem('user');
    const parsedUser = rawUser ? JSON.parse(rawUser) : null;
    if (parsedUser && (parsedUser.id || parsedUser.email)) {
      return { isLoggedIn: true, user: parsedUser };
    }
  } catch {
    // ignore malformed storage and fall back to context
  }

  if (contextAuth?.user && (contextAuth.user.id || contextAuth.user.email)) {
    return { isLoggedIn: true, user: contextAuth.user };
  }

  return { isLoggedIn: true, user: null };
}

function resolveStorageKey(isLoggedIn, user) {
  if (!isLoggedIn) {
    return GUEST_STORAGE_KEY;
  }
  const identifier = user?.id ?? user?.email;
  return identifier ? `reading_list_${identifier}` : GUEST_STORAGE_KEY;
}

function initReadingList(initialAuth) {
  const snapshot = readAuthSnapshot(initialAuth);
  const key = resolveStorageKey(snapshot.isLoggedIn, snapshot.user);
  return readListFromStorage(key);
}

export function ReadingListProvider({ children }) {
  const auth = useAuth();
  const initialSnapshot = readAuthSnapshot(auth);
  const initialKey = resolveStorageKey(initialSnapshot.isLoggedIn, initialSnapshot.user);

  const storageKeyRef = useRef(initialKey);
  const [readingList, dispatch] = useReducer(readingListReducer, auth, initReadingList);

  const syncWithAuth = useCallback(() => {
    const { isLoggedIn, user } = readAuthSnapshot(auth);
    const nextKey = resolveStorageKey(isLoggedIn, user);

    if (isLoggedIn && nextKey !== GUEST_STORAGE_KEY) {
      const userList = readListFromStorage(nextKey);
      const guestList = readListFromStorage(GUEST_STORAGE_KEY);

      if (guestList.length > 0) {
        const merged = deduplicateBooks([...userList, ...guestList]);
        localStorage.setItem(nextKey, JSON.stringify(merged));
        localStorage.removeItem(GUEST_STORAGE_KEY);
        storageKeyRef.current = nextKey;
        dispatch({ type: 'SET_LIST', payload: merged });
        return;
      }

      if (storageKeyRef.current !== nextKey) {
        storageKeyRef.current = nextKey;
        dispatch({ type: 'SET_LIST', payload: userList });
      }
      return;
    }

    if (storageKeyRef.current !== GUEST_STORAGE_KEY) {
      storageKeyRef.current = GUEST_STORAGE_KEY;
      const guestList = readListFromStorage(GUEST_STORAGE_KEY);
      dispatch({ type: 'SET_LIST', payload: guestList });
    }
  }, [auth]);

  useEffect(() => {
    syncWithAuth();
  }, [syncWithAuth, auth?.isAuthenticated, auth?.user?.id, auth?.user?.email]);

  useEffect(() => {
    const handleAuthChanged = () => {
      syncWithAuth();
    };

    window.addEventListener('auth-changed', handleAuthChanged);
    return () => {
      window.removeEventListener('auth-changed', handleAuthChanged);
    };
  }, [syncWithAuth]);

  useEffect(() => {
    try {
      localStorage.setItem(storageKeyRef.current, JSON.stringify(readingList));
    } catch (err) {
      console.error('Failed to persist reading list:', err);
    }
  }, [readingList]);

  const addBook = useCallback((book) => {
    dispatch({ type: 'ADD_BOOK', payload: book });
  }, []);

  const removeBook = useCallback((bookId) => {
    dispatch({ type: 'REMOVE_BOOK', payload: bookId });
  }, []);

  const clearList = useCallback(() => {
    dispatch({ type: 'CLEAR_LIST' });
  }, []);

  const isInReadingList = useCallback(
    (bookId) => readingList.some((item) => String(item.id) === String(bookId)),
    [readingList]
  );

  return (
    <ReadingListContext.Provider
      value={{
        readingList,
        dispatch,
        addBook,
        removeBook,
        clearList,
        isInReadingList,
      }}
    >
      {children}
    </ReadingListContext.Provider>
  );
}

export function useReadingList() {
  const context = useContext(ReadingListContext);
  if (!context) {
    throw new Error('useReadingList must be used within a ReadingListProvider');
  }
  return context;
}
