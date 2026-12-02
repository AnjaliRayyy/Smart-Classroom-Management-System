import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

/**
 * RoleRoute — only allows users with the specified role(s).
 * @param {{ children: React.ReactNode, roles: string[] }} props
 */
export default function RoleRoute({ children, roles }) {
  const { user, isAuthenticated } = useAuth();
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  if (!roles.includes(user?.role)) {
    // redirect to their home page
    const home = user?.role === 'admin' ? '/admin' : user?.role === 'teacher' ? '/teacher' : '/student';
    return <Navigate to={home} replace />;
  }
  return children;
}
