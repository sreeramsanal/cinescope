import React, { useState } from 'react';
import { Header } from '../navigation/Header';
import { Footer } from '../navigation/Footer';
import { ToastContainer } from '../common/StateFeedback';
import { GlobalSearchModal } from '../common/GlobalSearchModal';
import { PreferencesModal } from '../common/PreferencesModal';

export const AppLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [searchOpen, setSearchOpen] = useState(false);
  const [preferencesOpen, setPreferencesOpen] = useState(false);

  return (
    <div className="min-h-screen flex flex-col bg-background text-on-surface">
      <Header
        onOpenSearch={() => setSearchOpen(true)}
        onOpenPreferences={() => setPreferencesOpen(true)}
      />
      <main className="flex-1 w-full pt-20">{children}</main>
      <Footer />
      <ToastContainer />
      <GlobalSearchModal open={searchOpen} onClose={() => setSearchOpen(false)} />
      <PreferencesModal open={preferencesOpen} onClose={() => setPreferencesOpen(false)} />
    </div>
  );
};

