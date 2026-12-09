import React, { useState, useEffect, useCallback } from 'react';
import { AppDataProvider, useAppData } from './context/AppDataContext';
import { api } from './api';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { Toast } from './components/Toast';
import { AdminModal } from './components/AdminModal';
import { AIChatWidget } from './components/AIChatWidget';

import { Home } from './pages/Home';
import { DivisiPage } from './pages/Divisi';
import { ProgramKerjaPage } from './pages/ProgramKerja';
import { BeritaPage } from './pages/Berita';
import { PengurusPage } from './pages/Pengurus';
import { KontakPage } from './pages/Kontak';
import { AdminDashboard } from './pages/AdminDashboard';

const DEFAULT_TITLE = 'PPI Polandia | Persatuan Pelajar Indonesia di Polandia';

const extractNewsIdFromLocation = () => {
  try {
    const pathMatch = window.location.pathname.match(/^\/berita\/([^/?#]+)/i);
    if (pathMatch && pathMatch[1]) {
      return decodeURIComponent(pathMatch[1]);
    }
    const params = new URLSearchParams(window.location.search);
    const queryId = params.get('berita');
    if (queryId) return queryId;
  } catch {
    // Ignore malformed URI
  }
  return null;
};

export function MainApp() {
  const { berita, refreshServerData } = useAppData();

  const [pendingNewsId, setPendingNewsId] = useState(() => extractNewsIdFromLocation());
  const [activePage, setActivePage] = useState(() => {
    const newsId = extractNewsIdFromLocation();
    if (newsId || window.location.pathname.toLowerCase().startsWith('/berita')) {
      return 'berita';
    }
    return 'beranda';
  });
  const [isAdminModalOpen, setIsAdminModalOpen] = useState(false);
  const [adminUser, setAdminUser] = useState(null);

  // Shared state between Divisi and Program Kerja pages
  const [selectedDivisionFilter, setSelectedDivisionFilter] = useState('Semua');

  // Shared state for Berita article detail reader modal
  const [selectedNewsModal, setSelectedNewsModal] = useState(null);

  // Resolve deep-linked news article once berita data is loaded/updated from server
  useEffect(() => {
    if (!pendingNewsId || !Array.isArray(berita)) return;
    const matched = berita.find((item) => String(item.id) === String(pendingNewsId));
    if (matched) {
      setSelectedNewsModal(matched);
      setActivePage('berita');
      setPendingNewsId(null);
      document.title = `${matched.judul} | PPI Polandia`;
    }
  }, [berita, pendingNewsId]);

  // Sync browser Back/Forward buttons
  useEffect(() => {
    const handlePopState = () => {
      const newsId = extractNewsIdFromLocation();
      if (newsId) {
        const matched = (berita || []).find((item) => String(item.id) === String(newsId));
        setActivePage('berita');
        if (matched) {
          setSelectedNewsModal(matched);
          setPendingNewsId(null);
          document.title = `${matched.judul} | PPI Polandia`;
        } else {
          setPendingNewsId(newsId);
        }
      } else if (window.location.pathname.toLowerCase().startsWith('/berita')) {
        setSelectedNewsModal(null);
        setPendingNewsId(null);
        setActivePage('berita');
        document.title = DEFAULT_TITLE;
      } else {
        setSelectedNewsModal(null);
        setPendingNewsId(null);
        setActivePage('beranda');
        document.title = DEFAULT_TITLE;
      }
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [berita]);

  const handleSetActivePage = useCallback((page) => {
    setActivePage(page);
    if (page !== 'berita') {
      setSelectedNewsModal(null);
      setPendingNewsId(null);
      if (window.location.pathname !== '/' || window.location.search) {
        window.history.pushState({}, '', '/');
      }
      document.title = DEFAULT_TITLE;
    } else if (!selectedNewsModal) {
      if (window.location.pathname !== '/berita') {
        window.history.pushState({}, '', '/berita');
      }
      document.title = DEFAULT_TITLE;
    }
  }, [selectedNewsModal]);

  const handleSelectNewsModal = useCallback((newsItem) => {
    if (newsItem && newsItem.id) {
      setSelectedNewsModal(newsItem);
      setPendingNewsId(null);
      const targetPath = `/berita/${encodeURIComponent(newsItem.id)}`;
      if (window.location.pathname !== targetPath || window.location.search) {
        window.history.pushState({ newsId: newsItem.id }, '', targetPath);
      }
      document.title = `${newsItem.judul} | PPI Polandia`;
    } else {
      setSelectedNewsModal(null);
      setPendingNewsId(null);
      if (window.location.pathname !== '/berita' || window.location.search) {
        window.history.pushState({}, '', '/berita');
      }
      document.title = DEFAULT_TITLE;
    }
  }, []);

  const handleReadNews = useCallback((newsItem) => {
    setActivePage('berita');
    handleSelectNewsModal(newsItem);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [handleSelectNewsModal]);

  const handleLoginSuccess = async (userData) => {
    setAdminUser(userData || {
      name: 'Admin Utama PPI Polandia',
      email: '',
      picture: '',
      loginType: 'passcode'
    });
    await refreshServerData();
    setIsAdminModalOpen(false);
    handleSetActivePage('admin');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
      {/* Show Navbar & Footer only on Public pages */}
      {activePage !== 'admin' && (
        <Navbar
          activePage={activePage}
          setActivePage={handleSetActivePage}
          onOpenAdminModal={() => setIsAdminModalOpen(true)}
        />
      )}

      {/* Main Page Rendering */}
      <main style={{ flex: 1 }}>
        {activePage === 'beranda' && (
          <Home
            setActivePage={handleSetActivePage}
            setSelectedDivisionFilter={setSelectedDivisionFilter}
            onReadNews={handleReadNews}
          />
        )}

        {activePage === 'divisi' && (
          <DivisiPage
            setActivePage={handleSetActivePage}
            setSelectedDivisionFilter={setSelectedDivisionFilter}
          />
        )}

        {activePage === 'programKerja' && (
          <ProgramKerjaPage
            selectedDivisionFilter={selectedDivisionFilter}
            setSelectedDivisionFilter={setSelectedDivisionFilter}
          />
        )}

        {activePage === 'berita' && (
          <BeritaPage
            selectedNewsModal={selectedNewsModal}
            setSelectedNewsModal={handleSelectNewsModal}
          />
        )}

        {activePage === 'pengurus' && (
          <PengurusPage />
        )}

        {activePage === 'kontak' && (
          <KontakPage />
        )}

        {activePage === 'admin' && (
          <AdminDashboard
            adminUser={adminUser}
            onExitAdmin={() => {
              api.logout();
              setAdminUser(null);
              handleSetActivePage('beranda');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        )}
      </main>

      {activePage !== 'admin' && (
        <Footer
          setActivePage={handleSetActivePage}
          onOpenAdminModal={() => setIsAdminModalOpen(true)}
        />
      )}

      {/* Toast Notification Container */}
      <Toast />

      {/* Floating AI Assistant Chatbot Widget */}
      {activePage !== 'admin' && <AIChatWidget />}

      {/* Admin Passcode Modal */}
      <AdminModal
        isOpen={isAdminModalOpen}
        onClose={() => setIsAdminModalOpen(false)}
        onLoginSuccess={handleLoginSuccess}
      />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppDataProvider>
        <MainApp />
      </AppDataProvider>
    </ErrorBoundary>
  );
}
