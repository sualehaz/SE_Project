import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import Navbar from './components/shared/Navbar';
import ProtectedRoute from './components/shared/ProtectedRoute';

import JourneyPlanner from './pages/JourneyPlanner';
import LiveTracking from './pages/LiveTracking';
import RoutesPage from './pages/RoutesPage';
import StopsPage from './pages/StopsPage';
import AdminLogin from './pages/admin/AdminLogin';
import AdminDashboard from './pages/admin/AdminDashboard';

import './styles/global.css';

const PublicLayout = ({ children }) => (
  <>
    <Navbar />
    {children}
  </>
);

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          {/* Public routes with Navbar */}
          <Route path="/" element={<PublicLayout><JourneyPlanner /></PublicLayout>} />
          <Route path="/track" element={<PublicLayout><LiveTracking /></PublicLayout>} />
          <Route path="/routes" element={<PublicLayout><RoutesPage /></PublicLayout>} />
          <Route path="/stops" element={<PublicLayout><StopsPage /></PublicLayout>} />

          {/* Admin routes */}
          <Route path="/admin/login" element={<AdminLogin />} />
          <Route
            path="/admin/dashboard/*"
            element={
              <ProtectedRoute>
                <AdminDashboard />
              </ProtectedRoute>
            }
          />

          {/* Fallback */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
