import React, { useState, useCallback, useRef, useEffect } from 'react';
import { Type, Search, Loader2, Image as ImageIcon, ScanLine, ScanBarcode, Filter } from 'lucide-react';
import { getProductByBarcode } from '../services/openFoodFactsService';
import { getSavedPreferences } from '../services/preferencesService';
import { PREFERENCES_OPTIONS } from '../constants';
import { useLanguage } from '../contexts/LanguageContext';

// Declare global variable from CDN script
declare const Html5QrcodeScanner: any;

interface Props {
  onAnalyze: (data: string, mode: 'text' | 'image', preferences: string[], imageUrl?: string) => void;
  onError: (message: string) => void;
  isLoading: boolean;
}

const InputSection: React.FC<Props> = ({ onAnalyze, onError, isLoading }) => {
  const { t } = useLanguage();
  const [activeTab, setActiveTab] = useState<'text' | 'image' | 'barcode'>('text');
  const [textInput, setTextInput] = useState('');
  const [dragActive, setDragActive] = useState(false);
  const [preview, setPreview] = useState<string | null>(null);
  
  // Initialize with saved preferences
  const [selectedPreferences, setSelectedPreferences] = useState<string[]>([]);
  
  useEffect(() => {
    setSelectedPreferences(getSavedPreferences());
  }, []);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const scannerRef = useRef<any>(null);
  const [isProcessingBarcode, setIsProcessingBarcode] = useState(false);

  // Initialize Scanner when tab is 'barcode'
  useEffect(() => {
    if (activeTab === 'barcode' && !isLoading && !isProcessingBarcode) {
      // Short timeout to ensure DOM element is ready
      const timer = setTimeout(() => {
        if (!document.getElementById('reader')) return;
        
        try {
          // Check if global exists
          if (typeof Html5QrcodeScanner !== 'undefined') {
            const scanner = new Html5QrcodeScanner(
              "reader",
              { 
                fps: 10, 
                qrbox: { width: 250, height: 250 },
                aspectRatio: 1.0
              },
              false
            );
            
            scannerRef.current = scanner;
            
            scanner.render(
              async (decodedText: string) => {
                await handleBarcodeDetected(decodedText);
              },
              (errorMessage: string) => {
                // Ignore frame errors
              }
            );
          } else {
            onError("Scanner library not loaded. Please refresh.");
          }
        } catch (e) {
          console.error("Scanner init error", e);
        }
      }, 100);

      return () => {
        clearTimeout(timer);
        cleanupScanner();
      };
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab, isLoading, isProcessingBarcode]);

  const cleanupScanner = async () => {
    if (scannerRef.current) {
      try {
        await scannerRef.current.clear();
      } catch (e) {
        console.error("Failed to clear scanner", e);
      }
      scannerRef.current = null;
    }
  };

  const handleBarcodeDetected = async (barcode: string) => {
    if (isProcessingBarcode) return;
    setIsProcessingBarcode(true);
    
    await cleanupScanner(); // Stop scanning immediately

    try {
      const product = await getProductByBarcode(barcode);
      
      if (product.found) {
        let prompt = `Product Name: ${product.name}. `;
        if (product.ingredients) {
          prompt += `Ingredients: ${product.ingredients}`;
        } else {
          prompt += `(Ingredients not found in database, analyze based on product name/category)`;
        }
        
        // Pass imageUrl here
        onAnalyze(prompt, 'text', selectedPreferences, product.imageUrl);
      } else {
        onError(t('errBarcode'));
      }
    } catch (err) {
      onError(t('errAnalysis'));
    } finally {
      setIsProcessingBarcode(false);
    }
  };

  const handleTextSubmit = () => {
    if (!textInput.trim()) return;
    onAnalyze(textInput, 'text', selectedPreferences);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      processFile(e.target.files[0]);
    }
  };

  const processFile = (file: File) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = reader.result as string;
      setPreview(result);
      onAnalyze(result, 'image', selectedPreferences);
    };
    reader.readAsDataURL(file);
  };

  const togglePreference = (pref: string) => {
    setSelectedPreferences(prev => 
      prev.includes(pref) ? prev.filter(p => p !== pref) : [...prev, pref]
    );
  };

  const handleDrag = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processFile(e.dataTransfer.files[0]);
    }
  }, [selectedPreferences]); // eslint-disable-next-line react-hooks/exhaustive-deps

  return (
    <div className="w-full max-w-2xl mx-auto space-y-6">
      {/* Tabs */}
      <div className="flex p-1 bg-slate-200 rounded-xl">
        <button
          onClick={() => setActiveTab('text')}
          className={`flex-1 py-3 text-sm font-medium rounded-lg flex items-center justify-center gap-2 transition-all ${
            activeTab === 'text' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700'
          }`}
        >
          <Type className="w-4 h-4" /> {t('tabText')}
        </button>
        <button
          onClick={() => setActiveTab('image')}
          className={`flex-1 py-3 text-sm font-medium rounded-lg flex items-center justify-center gap-2 transition-all ${
            activeTab === 'image' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700'
          }`}
        >
          <ScanLine className="w-4 h-4" /> {t('tabImage')}
        </button>
        <button
          onClick={() => setActiveTab('barcode')}
          className={`flex-1 py-3 text-sm font-medium rounded-lg flex items-center justify-center gap-2 transition-all ${
            activeTab === 'barcode' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700'
          }`}
        >
          <ScanBarcode className="w-4 h-4" /> {t('tabBarcode')}
        </button>
      </div>

      <div className="bg-white rounded-3xl shadow-xl p-6 md:p-8 min-h-[300px] flex flex-col justify-center relative overflow-hidden">
        
        {/* Loading Overlay */}
        {(isLoading || isProcessingBarcode) && (
          <div className="absolute inset-0 z-20 bg-white/90 backdrop-blur-sm flex flex-col items-center justify-center animate-fade-in">
             <Loader2 className="w-10 h-10 text-emerald-600 animate-spin mb-3" />
             <p className="text-emerald-800 font-medium animate-pulse">
               {isProcessingBarcode ? 'Fetching Product Info...' : t('analyzing')}
             </p>
          </div>
        )}

        {/* Text Input Tab */}
        {activeTab === 'text' && (
          <div className="space-y-4 animate-fade-in">
            <label className="block text-sm font-medium text-slate-700 mb-1">
              {t('textInputLabel')}
            </label>
            <textarea
              value={textInput}
              onChange={(e) => setTextInput(e.target.value)}
              placeholder={t('textInputPlaceholder')}
              className="w-full h-40 p-4 rounded-xl border border-slate-200 focus:ring-2 focus:ring-emerald-500 focus:border-transparent outline-none resize-none bg-slate-50 text-slate-800 placeholder:text-slate-400"
            />
            <button
              onClick={handleTextSubmit}
              disabled={isLoading || !textInput.trim()}
              className="w-full py-4 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-xl font-semibold flex items-center justify-center gap-2 transition-all shadow-lg shadow-emerald-200"
            >
              <Search className="w-5 h-5" /> {t('analyzeButton')}
            </button>
          </div>
        )}

        {/* Image Upload Tab */}
        {activeTab === 'image' && (
          <div className="animate-fade-in h-full flex flex-col">
            <div
              onDragEnter={handleDrag}
              onDragLeave={handleDrag}
              onDragOver={handleDrag}
              onDrop={handleDrop}
              onClick={() => !isLoading && fileInputRef.current?.click()}
              className={`flex-1 flex flex-col items-center justify-center border-3 border-dashed rounded-2xl p-8 transition-all cursor-pointer min-h-[250px] relative overflow-hidden ${
                dragActive ? 'border-emerald-500 bg-emerald-50' : 'border-slate-200 bg-slate-50 hover:bg-slate-100'
              }`}
            >
              {preview ? (
                <div className="relative w-full h-full flex items-center justify-center">
                   <img src={preview} alt="Preview" className="max-h-64 object-contain rounded-lg shadow-sm" />
                   <div className="absolute inset-0 bg-black/10 hover:bg-black/20 transition-colors flex items-center justify-center opacity-0 hover:opacity-100">
                     <p className="text-white font-medium bg-black/50 px-4 py-2 rounded-full backdrop-blur-md">{t('clickToChange')}</p>
                   </div>
                </div>
              ) : (
                <>
                  <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mb-4">
                    <ImageIcon className="w-8 h-8" />
                  </div>
                  <h3 className="text-lg font-semibold text-slate-700 mb-1">{t('uploadTitle')}</h3>
                  <p className="text-sm text-slate-500 text-center max-w-xs">
                    {t('uploadSubtitle')}
                  </p>
                </>
              )}
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                className="hidden"
              />
            </div>
          </div>
        )}

        {/* Barcode Scanner Tab */}
        {activeTab === 'barcode' && (
           <div className="animate-fade-in flex flex-col items-center justify-center h-full min-h-[300px]">
             <div id="reader" className="w-full max-w-sm rounded-xl overflow-hidden shadow-inner border border-slate-200 bg-slate-100"></div>
             <p className="text-sm text-slate-500 mt-4 text-center">
               {t('pointCamera')}<br/>
               {t('permissionsReq')}
             </p>
           </div>
        )}
      </div>

      {/* Dietary Preferences Section */}
      <div className="bg-white rounded-3xl shadow-lg p-6 animate-fade-in">
        <h3 className="text-md font-semibold text-slate-800 mb-3 flex items-center gap-2">
          <Filter className="w-4 h-4 text-emerald-600" />
          {t('dietaryPrefs')}
        </h3>
        <p className="text-xs text-slate-500 mb-3">{t('dietarySub')}</p>
        <div className="flex flex-wrap gap-2">
          {PREFERENCES_OPTIONS.map((pref) => (
            <button
              key={pref}
              onClick={() => togglePreference(pref)}
              className={`px-3 py-1.5 rounded-full text-sm font-medium transition-all border ${
                selectedPreferences.includes(pref)
                  ? 'bg-emerald-100 text-emerald-800 border-emerald-200 shadow-sm'
                  : 'bg-slate-50 text-slate-500 border-slate-200 hover:bg-slate-100'
              }`}
            >
              {t(pref)}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

export default InputSection;