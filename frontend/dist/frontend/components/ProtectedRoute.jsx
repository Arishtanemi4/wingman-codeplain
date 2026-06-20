import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { isAuthenticated } from '../services/auth';

/**
 * ProtectedRoute component
 * 
 * This component acts as a guard for routes that require authentication.
 * It checks the browser's localStorage for a valid session.
 * If unauthenticated, it redirects the user to the login page.
 */
const ProtectedRoute = ({ children }) => {
  const location = useLocation();
  const authenticated = isAuthenticated();

  if (!authenticated) {
    // Extensive info for debugging if needed: 
    // console.log(`[AuthGuard] Unauthenticated access attempt to ${location.pathname}. Redirecting to /login.`);
    
    // Redirect to /login, but save the current location they were trying to go to
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return children;
};

export default ProtectedRoute;