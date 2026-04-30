import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Page } from './types';

// Components
import Sidebar from './components/Sidebar';
import Header from './components/Header';
import ToastPopup from './components/ToastPopup';

// Pages
import LoginPage from './pages/LoginPage';
import DashboardPage from './pages/DashboardPage';
import DailyInputPage from './pages/DailyInputPage';
import AIRoutinePage from './pages/AIRoutinePage';
import AIChatbotPage from './pages/AIChatbotPage';
import AlertsPage from './pages/AlertsPage';
import HistoryPage from './pages/HistoryPage';
import ProfilePage from './pages/ProfilePage';
import { HabitManagerPage } from './components/HabitManagerPage';

export default function App() {
  const [currentPage, setCurrentPage] = useState<Page>('login');
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [token, setToken] = useState<string | null>(localStorage.getItem('habit_token'));
  const [username, setUsername] = useState<string | null>(localStorage.getItem('habit_username'));
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);

  useEffect(() => {
    const fetchProfile = async () => {
      if (!token || token === 'null' || token === 'undefined') return;
      try {
        const response = await fetch('/api/goals', {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        if (response.ok) {
          const data = await response.json();
          setAvatarUrl(data.avatarUrl);
        } else if (response.status === 401 || response.status === 403) {
          handleSessionExpired();
        }
      } catch (error) {
        console.error('Failed to fetch profile on mount:', error);
      }
    };
    fetchProfile();
  }, [token]);

  useEffect(() => {
    // Check if token is valid (not null, not "null" string, and not empty)
    if (token && token !== 'null' && token !== 'undefined' && token.length > 10) {
      setIsLoggedIn(true);
      if (currentPage === 'login') {
        setCurrentPage('dashboard');
      }
    } else {
      setIsLoggedIn(false);
      setCurrentPage('login');
      // Clean up potentially corrupted localStorage
      if (token === 'null' || token === 'undefined') {
        localStorage.removeItem('habit_token');
        localStorage.removeItem('habit_username');
        localStorage.removeItem('habit_avatar');
        localStorage.removeItem('habit_goals');
        setToken(null);
      }
    }
  }, [token]);

  const handleLogin = (newToken: string, newUsername: string) => {
    localStorage.setItem('habit_token', newToken);
    localStorage.setItem('habit_username', newUsername);
    setToken(newToken);
    setUsername(newUsername);
    setIsLoggedIn(true);
    setCurrentPage('dashboard');
  };

  const [authError, setAuthError] = useState<string | null>(null);

  const handleLogout = () => {
    localStorage.removeItem('habit_token');
    localStorage.removeItem('habit_username');
    localStorage.removeItem('habit_avatar');
    localStorage.removeItem('habit_goals');
    setToken(null);
    setUsername(null);
    setAvatarUrl(null);
    setIsLoggedIn(false);
    setCurrentPage('login');
  };

  const handleSessionExpired = () => {
    handleLogout();
    setAuthError('Your session has expired. Please log in again.');
    // Clear error after 8 seconds
    setTimeout(() => setAuthError(null), 8000);
  };

  return (
    <div className="min-h-screen flex">
      {isLoggedIn && (
        <Sidebar 
          currentPage={currentPage} 
          setCurrentPage={setCurrentPage} 
          onLogout={handleLogout} 
          avatarUrl={avatarUrl}
        />
      )}
      
      <main className={`flex-1 flex flex-col ${!isLoggedIn ? 'w-full' : ''}`}>
        {isLoggedIn && <Header title={currentPage.replace('-', ' ').toUpperCase()} avatarUrl={avatarUrl} />}
        
        {authError && (
          <motion.div 
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="mx-6 mt-4 p-4 bg-red-100 border border-red-200 text-red-700 rounded-2xl flex items-center justify-between shadow-sm"
          >
            <div className="flex items-center gap-3">
              <div className="w-2 h-2 bg-red-500 rounded-full animate-pulse" />
              <span className="font-bold text-sm">{authError}</span>
            </div>
            <button onClick={() => setAuthError(null)} className="text-red-400 hover:text-red-600 font-black text-xs uppercase tracking-widest">Dismiss</button>
          </motion.div>
        )}

        <div className="p-6 overflow-auto">
          <AnimatePresence mode="wait">
            {currentPage === 'login' && (
              <motion.div key="login" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                <LoginPage onLogin={handleLogin} />
              </motion.div>
            )}
            {currentPage === 'dashboard' && (
              <motion.div key="dashboard" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                <DashboardPage token={token} onLogout={handleSessionExpired} />
              </motion.div>
            )}
            {currentPage === 'daily-input' && (
              <motion.div key="daily-input" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                <DailyInputPage token={token} onLogout={handleSessionExpired} />
              </motion.div>
            )}
            {currentPage === 'ai-routine' && (
              <motion.div key="ai-routine" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                <AIRoutinePage token={token} onLogout={handleSessionExpired} />
              </motion.div>
            )}
            {currentPage === 'ai-chatbot' && (
              <motion.div key="ai-chatbot" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                <AIChatbotPage token={token} onLogout={handleSessionExpired} />
              </motion.div>
            )}
            {currentPage === 'alerts' && (
              <motion.div key="alerts" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                <AlertsPage token={token} onLogout={handleSessionExpired} />
              </motion.div>
            )}
            {currentPage === 'history' && (
              <motion.div key="history" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                <HistoryPage token={token} onLogout={handleSessionExpired} />
              </motion.div>
            )}
            {currentPage === 'profile' && (
              <motion.div key="profile" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                <ProfilePage token={token} onAvatarUpdate={setAvatarUrl} onLogout={handleSessionExpired} />
              </motion.div>
            )}
            {currentPage === 'habit-manager' && (
              <motion.div key="habit-manager" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                <HabitManagerPage token={token || ''} onLogout={handleSessionExpired} />
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </main>
      <ToastPopup />
    </div>
  );
}
