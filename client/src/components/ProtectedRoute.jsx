import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

export default function ProtectedRoute({ children }) {
  const { token, isAuthenticated } = useAuth();
  const location = useLocation();
  const storedToken = localStorage.getItem('token');

  if (!isAuthenticated && !token && !storedToken) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return children;
}
