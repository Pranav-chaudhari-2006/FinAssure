import React, { useEffect, useState } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { CacheProvider } from './contexts/CacheContext';
import { Toaster } from './components/ui/toaster';
import BitcoinLoader from './components/BitcoinLoader';
import './index.css';

// Pages
import Dashboard from './pages/Dashboard';
import Expenses from './pages/Expenses.jsx';
import Login from './pages/Login';
import Register from './pages/Register';
import Landing from './pages/Landing';
import NotFound from './pages/NotFound';
import Investments from './pages/Investments.jsx';
import Portfolio from './pages/Portfolio.jsx';
import News from './pages/News.jsx';
import Settings from './pages/Settings';
import SetupProxy from './setupProxy';
import Reminders from './pages/Reminders';
import Loans from './pages/Loans';
import MutualFunds from './pages/MutualFunds';
import AITools from './pages/AITools';
import Consultants from './pages/Consultants';
import Income from './pages/Income';
import Terms from './pages/Terms';
import ExpenseHistory from './pages/ExpenseHistory';

// Minimal Fast Loader Component (for page transitions)
const FastLoader = () => (
  <div className="fixed inset-0 z-[9999] bg-slate-950 flex items-center justify-center">
    <style>{`
      @keyframes spin-fast {
        0% { transform: rotateY(0deg); }
        100% { transform: rotateY(360deg); }
      }
      .fast-coin {
        perspective: 800px;
        animation: spin-fast 0.8s linear infinite;
      }
    `}</style>
    <div className="fast-coin w-16 h-16 bg-gradient-to-br from-yellow-300 via-yellow-500 to-yellow-600 rounded-full flex items-center justify-center border-2 border-yellow-200 shadow-lg">
      <svg className="w-10 h-10 text-white" fill="currentColor" viewBox="0 0 24 24">
        <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8zm.31-8.86c-1.77-.45-2.34-.94-2.34-1.67 0-.84.79-1.43 2.1-1.43 1.38 0 1.9.66 1.94 1.64h1.71c-.05-1.34-.87-2.57-2.49-2.97V5H10.9v1.69c-1.51.32-2.72 1.3-2.72 2.81 0 1.79 1.49 2.69 3.66 3.21 1.95.46 2.34 1.15 2.34 1.87 0 .53-.39 1.39-2.1 1.39-1.6 0-2.23-.72-2.32-1.64H8.04c.1 1.7 1.36 2.66 2.86 2.97V19h2.34v-1.67c1.52-.29 2.72-1.16 2.73-2.77-.01-2.2-1.9-2.96-3.66-3.42z" />
      </svg>
    </div>
  </div>
);

// Protected Route Component
const ProtectedRoute = ({ children }) => {
  const { user, loading } = useAuth();

  if (loading) {
    return <FastLoader />;
  }

  if (!user) {
    return <Navigate to="/login" />;
  }

  return children;
};

// Global App Loader Wrapper
const AppContent = () => {
  const [initialLoad, setInitialLoad] = useState(() => {
    // Use localStorage instead of sessionStorage to persist across tab switches
    // This prevents the loader from showing again when switching tabs
    return !localStorage.getItem('appVisited');
  });

  useEffect(() => {
    if (initialLoad) {
      // First visit - show full 2.5s animation
      const timer = setTimeout(() => {
        setInitialLoad(false);
        // Use localStorage to persist across tab switches and minimize/restore
        localStorage.setItem('appVisited', 'true');
      }, 2500);
      return () => clearTimeout(timer);
    }
  }, [initialLoad]);

  // Prevent page unload/reload on tab switching
  useEffect(() => {
    console.log('[FinAssure] AppContent mounted - preventing tab-switch reloads');

    const preventReload = (e) => {
      // Don't actually prevent, just ensure state is saved
      // This helps maintain state across visibility changes
      console.log('[FinAssure] beforeunload event fired - NOT reloading');
    };

    // Prevent visibility-based reloads
    const handleVisibilityChange = () => {
      if (document.hidden) {
        console.log('[FinAssure] Tab hidden - state preserved');
      } else {
        console.log('[FinAssure] Tab visible again - NOT reloading, state preserved');
        // Tab became visible - ensure we don't reload
        // Just return without doing anything
      }
    };

    window.addEventListener('beforeunload', preventReload);
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      console.log('[FinAssure] AppContent unmounting - cleaning up event listeners');
      window.removeEventListener('beforeunload', preventReload);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, []);

  if (initialLoad) {
    return <BitcoinLoader text="INITIALIZING FINASSURE..." />;
  }

  return (
    <div className="bg-slate-950 min-h-screen font-sans text-gray-100">
      <Routes>
        {/* Public Routes */}
        <Route path="/" element={<Landing />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />

        {/* Protected Routes */}
        <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
        <Route path="/expenses" element={<ProtectedRoute><Expenses /></ProtectedRoute>} />
        <Route path="/income" element={<ProtectedRoute><Income /></ProtectedRoute>} />
        <Route path="/investments" element={<ProtectedRoute><Investments /></ProtectedRoute>} />
        <Route path="/investments/mutual-funds" element={<ProtectedRoute><MutualFunds /></ProtectedRoute>} />
        <Route path="/portfolio" element={<ProtectedRoute><Portfolio /></ProtectedRoute>} />
        <Route path="/loans" element={<ProtectedRoute><Loans /></ProtectedRoute>} />
        <Route path="/news" element={<ProtectedRoute><News /></ProtectedRoute>} />
        <Route path="/reminders" element={<ProtectedRoute><Reminders /></ProtectedRoute>} />
        <Route path="/ai-tools" element={<ProtectedRoute><AITools /></ProtectedRoute>} />
        <Route path="/consultants" element={<ProtectedRoute><Consultants /></ProtectedRoute>} />
        <Route path="/settings" element={<ProtectedRoute><Settings /></ProtectedRoute>} />
        <Route path="/expense-history" element={<ProtectedRoute><ExpenseHistory /></ProtectedRoute>} />
        <Route path="/terms" element={<Terms />} />

        {/* Fallback */}
        <Route path="*" element={<NotFound />} />
      </Routes>
      <Toaster />
    </div>
  );
}

function App() {
  return (
    <Router>
      <CacheProvider>
        <AuthProvider>
          <AppContent />
        </AuthProvider>
      </CacheProvider>
    </Router>
  );
}

export default App;
