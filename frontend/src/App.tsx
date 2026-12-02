import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { LanguageProvider } from './i18n/LanguageContext';
import { AuthProvider } from './context/AuthContext';
import { CompareProvider } from './context/CompareContext';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import AuthModal from './components/AuthModal';
import HomePage from './pages/HomePage';
import VenueDetailPage from './pages/VenueDetailPage';
import EvaluatePage from './pages/EvaluatePage';
import ComparePage from './pages/ComparePage';
import MethodologyPage from './pages/MethodologyPage';
import DashboardPage from './pages/DashboardPage';

export default function App() {
  return (
    <LanguageProvider>
      <AuthProvider>
        <CompareProvider>
          <BrowserRouter>
            <div className="flex min-h-screen flex-col bg-slate-50">
              <Navbar />
              <main className="flex-1">
                <Routes>
                  <Route path="/" element={<HomePage />} />
                  <Route path="/venues/:idOrSlug" element={<VenueDetailPage />} />
                  <Route path="/evaluate" element={<EvaluatePage />} />
                  <Route path="/evaluate/:venueId" element={<EvaluatePage />} />
                  <Route path="/compare" element={<ComparePage />} />
                  <Route path="/methodology" element={<MethodologyPage />} />
                  <Route path="/dashboard" element={<DashboardPage />} />
                </Routes>
              </main>
              <Footer />
              <AuthModal />
            </div>
          </BrowserRouter>
        </CompareProvider>
      </AuthProvider>
    </LanguageProvider>
  );
}
