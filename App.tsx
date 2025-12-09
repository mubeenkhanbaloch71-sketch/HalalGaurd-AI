import React, { useState, useEffect } from 'react';
import { ShieldCheck, Github, History, User, Globe } from 'lucide-react';
import InputSection from './components/InputSection';
import AnalysisResultCard from './components/AnalysisResultCard';
import ComparisonView from './components/ComparisonView';
import HistoryDrawer from './components/HistoryDrawer';
import ProfileModal from './components/ProfileModal';
import ChatBot from './components/ChatBot';
import { analyzeProductWithGemini } from './services/geminiService';
import { getHistory, addToHistory, clearHistory } from './services/historyService';
import { AnalysisResult, HistoryItem, LanguageCode } from './types';
import { useLanguage } from './contexts/LanguageContext';

const App: React.FC = () => {
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [comparisonProducts, setComparisonProducts] = useState<AnalysisResult[]>([]);
  
  // History State
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  
  // Profile State
  const [isProfileOpen, setIsProfileOpen] = useState(false);

  // Language
  const { language, setLanguage, t } = useLanguage();
  const [showLangMenu, setShowLangMenu] = useState(false);

  // Load history on mount
  useEffect(() => {
    setHistory(getHistory());
  }, []);

  const handleAnalyze = async (input: string, mode: 'text' | 'image', preferences: string[], imageUrl?: string) => {
    setLoading(true);
    setError(null);
    setComparisonProducts([]); // Clear comparison when new analysis starts
    try {
      const data = await analyzeProductWithGemini(input, mode, preferences, imageUrl, language);
      setResult(data);
      // Save to history
      const updatedHistory = addToHistory(data);
      setHistory(updatedHistory);
    } catch (err) {
      setError(t('errAnalysis'));
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    setResult(null);
    setError(null);
    setComparisonProducts([]);
  };

  const handleClearHistory = () => {
    clearHistory();
    setHistory([]);
  };

  const handleCompare = (items: AnalysisResult[]) => {
    setComparisonProducts(items);
    setResult(null); // Clear single result to show comparison
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans text-slate-900 relative">
      {/* Navbar */}
      <nav className="bg-white border-b border-slate-200 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2 cursor-pointer" onClick={handleReset}>
            <div className="w-8 h-8 bg-emerald-600 rounded-lg flex items-center justify-center text-white">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <span className="font-bold text-xl tracking-tight text-slate-800">HalalGuard <span className="text-emerald-600">AI</span></span>
          </div>
          <div className="flex items-center gap-2">
             {/* Language Dropdown */}
             <div className="relative">
               <button 
                 onClick={() => setShowLangMenu(!showLangMenu)}
                 className="p-2 text-slate-500 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors flex items-center gap-2"
                 title="Select Language"
               >
                 <Globe className="w-5 h-5" />
                 <span className="hidden md:inline text-sm font-medium uppercase">{language}</span>
               </button>
               {showLangMenu && (
                 <>
                   <div className="fixed inset-0 z-10" onClick={() => setShowLangMenu(false)}></div>
                   <div className="absolute right-0 mt-2 w-48 bg-white rounded-xl shadow-lg border border-slate-100 py-2 z-20 overflow-hidden">
                     {[
                       { code: 'en', label: 'English' },
                       { code: 'ms', label: 'Bahasa Melayu' },
                       { code: 'id', label: 'Bahasa Indonesia' },
                       { code: 'ar', label: 'العربية' },
                       { code: 'fr', label: 'Français' }
                     ].map((lang) => (
                       <button
                         key={lang.code}
                         onClick={() => {
                           setLanguage(lang.code as LanguageCode);
                           setShowLangMenu(false);
                         }}
                         className={`w-full text-left px-4 py-2 text-sm hover:bg-emerald-50 hover:text-emerald-600 transition-colors ${language === lang.code ? 'bg-emerald-50 text-emerald-600 font-bold' : 'text-slate-700'}`}
                       >
                         {lang.label}
                       </button>
                     ))}
                   </div>
                 </>
               )}
             </div>

             <button 
               onClick={() => setIsProfileOpen(true)}
               className="p-2 text-slate-500 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors flex items-center gap-2"
               title="User Profile"
             >
               <User className="w-5 h-5" />
               <span className="hidden md:inline text-sm font-medium">{t('navProfile')}</span>
             </button>
             <button 
               onClick={() => setIsHistoryOpen(true)}
               className="p-2 text-slate-500 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors flex items-center gap-2"
               title="View History"
             >
               <History className="w-5 h-5" />
               <span className="hidden md:inline text-sm font-medium">{t('navHistory')}</span>
             </button>
          </div>
        </div>
      </nav>

      {/* History Drawer */}
      <HistoryDrawer 
        isOpen={isHistoryOpen} 
        onClose={() => setIsHistoryOpen(false)} 
        history={history}
        onSelect={(item) => {
          setResult(item.result);
          setComparisonProducts([]); // Clear comparison
        }}
        onClear={handleClearHistory}
        onCompare={handleCompare}
      />

      {/* Profile Modal */}
      <ProfileModal 
        isOpen={isProfileOpen}
        onClose={() => setIsProfileOpen(false)}
        onOpenHistory={() => setIsHistoryOpen(true)}
        history={history}
      />

      {/* Main Content */}
      <main className="flex-1 flex flex-col p-4 md:p-8">
        <div className="max-w-7xl mx-auto w-full">
          
          {/* Hero Section (Only visible when no result and no comparison) */}
          {!result && comparisonProducts.length === 0 && (
            <div className="text-center mb-12 mt-8 animate-fade-in-up">
              <h1 className="text-4xl md:text-5xl font-extrabold text-slate-900 mb-4 tracking-tight">
                {t('heroTitle')} <br className="hidden md:block"/>
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-600 to-teal-500">
                  {t('heroTitle2')}
                </span>
              </h1>
              <p className="text-lg text-slate-600 max-w-2xl mx-auto mb-8">
                {t('heroDesc')}
              </p>
            </div>
          )}

          {/* Error Message */}
          {error && (
            <div className="max-w-md mx-auto mb-6 p-4 bg-rose-50 border-l-4 border-rose-500 text-rose-700 rounded-r shadow-sm">
              <p className="font-medium">{t('errAnalysis')}</p>
              <p className="text-sm">{error}</p>
            </div>
          )}

          {/* Logic for determining which view to show */}
          {comparisonProducts.length > 0 ? (
            <ComparisonView products={comparisonProducts} onBack={handleReset} />
          ) : result ? (
            <AnalysisResultCard result={result} onReset={handleReset} />
          ) : (
            // Key is used to re-render InputSection when profile closes or language changes
            <InputSection 
              key={`${isProfileOpen ? 'open' : 'closed'}-${language}`}
              onAnalyze={handleAnalyze} 
              isLoading={loading} 
              onError={setError}
            />
          )}

        </div>
      </main>
      
      {/* Floating Chat Bot */}
      <ChatBot />

      {/* Footer */}
      <footer className="bg-white border-t border-slate-200 mt-auto">
        <div className="max-w-7xl mx-auto py-8 px-4 flex flex-col md:flex-row items-center justify-between gap-4 text-slate-500 text-sm">
          <p>© {new Date().getFullYear()} HalalGuard AI. {t('footerText')}</p>
          <div className="flex items-center gap-6">
            <a href="#" className="hover:text-emerald-600 transition-colors">{t('privacy')}</a>
            <a href="#" className="hover:text-emerald-600 transition-colors flex items-center gap-2">
              <Github className="w-4 h-4" /> {t('openSource')}
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default App;