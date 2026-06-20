import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { currentUsername } from './services/auth';
import ProtectedRoute from './components/ProtectedRoute';
import ErrorBoundary from './components/ErrorBoundary';
import { WingmanProvider } from './context/WingmanContext';
import LoginPage from './pages/LoginPage';
import AnalyzePage from './pages/AnalyzePage';
import EvaluatePage from './pages/EvaluatePage';
import PersonasPage from './pages/PersonasPage';
import ChatPage from './pages/ChatPage';

const App = () => {
  const username = currentUsername();

  return (
    <ErrorBoundary>
      <BrowserRouter>
        <Routes>
          {/* Public Route */}
          <Route path="/login" element={<LoginPage />} />
          
          {/* 
            Protected Routes 
            Wrapped in ProtectedRoute for authentication check and WingmanProvider for state.
          */}
          <Route 
            path="/*" 
            element={
              <ProtectedRoute>
                <WingmanProvider key={username} username={username}>
                  <div className="min-h-screen bg-slate-900 text-slate-100">
                    <Routes>
                      <Route path="analyze" element={<AnalyzePage />} />
                      <Route path="simulate" element={<EvaluatePage />} />
                      <Route path="personas" element={<PersonasPage />} />
                      <Route path="chat/:name" element={<ChatPage />} />
                      <Route path="*" element={<Navigate to="/analyze" replace />} />
                    </Routes>
                  </div>
                </WingmanProvider>
              </ProtectedRoute>
            } 
          />
        </Routes>
      </BrowserRouter>
    </ErrorBoundary>
  );
};

export default App;