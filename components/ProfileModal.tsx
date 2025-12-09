import React, { useEffect, useState } from 'react';
import { User, X, Save, History, Activity, ShieldCheck } from 'lucide-react';
import { PREFERENCES_OPTIONS } from '../constants';
import { getSavedPreferences, savePreferences } from '../services/preferencesService';
import { HistoryItem } from '../types';
import { useLanguage } from '../contexts/LanguageContext';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onOpenHistory: () => void;
  history: HistoryItem[];
}

const ProfileModal: React.FC<Props> = ({ isOpen, onClose, onOpenHistory, history }) => {
  const { t } = useLanguage();
  const [preferences, setPreferences] = useState<string[]>([]);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setPreferences(getSavedPreferences());
      setSaved(false);
    }
  }, [isOpen]);

  const togglePreference = (pref: string) => {
    setPreferences(prev => 
      prev.includes(pref) ? prev.filter(p => p !== pref) : [...prev, pref]
    );
    setSaved(false);
  };

  const handleSave = () => {
    savePreferences(preferences);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  if (!isOpen) return null;

  const halalCount = history.filter(h => h.result.halalStatus === 'Halal').length;
  const haramCount = history.filter(h => h.result.halalStatus === 'Haram').length;

  return (
    <>
      <div 
        className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 transition-opacity"
        onClick={onClose}
      />
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 pointer-events-none">
        <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md pointer-events-auto flex flex-col max-h-[90vh]">
          
          {/* Header */}
          <div className="p-6 border-b border-slate-100 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center">
                <User className="w-6 h-6" />
              </div>
              <div>
                <h2 className="text-xl font-bold text-slate-900">{t('myProfile')}</h2>
                <p className="text-xs text-slate-500">{t('manageStats')}</p>
              </div>
            </div>
            <button 
              onClick={onClose}
              className="p-2 text-slate-400 hover:bg-slate-100 rounded-full transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Body */}
          <div className="flex-1 overflow-y-auto p-6 space-y-8">
            
            {/* Stats Section */}
            <div>
              <h3 className="text-sm font-semibold text-slate-900 uppercase tracking-wider mb-4 flex items-center gap-2">
                <Activity className="w-4 h-4 text-emerald-500" /> {t('activitySummary')}
              </h3>
              <div className="grid grid-cols-3 gap-4">
                <div className="bg-slate-50 p-3 rounded-xl border border-slate-100 text-center">
                  <div className="text-2xl font-bold text-slate-900">{history.length}</div>
                  <div className="text-xs text-slate-500 font-medium">{t('scans')}</div>
                </div>
                <div className="bg-emerald-50 p-3 rounded-xl border border-emerald-100 text-center">
                  <div className="text-2xl font-bold text-emerald-600">{halalCount}</div>
                  <div className="text-xs text-emerald-700 font-medium">{t('halalFound')}</div>
                </div>
                <div className="bg-rose-50 p-3 rounded-xl border border-rose-100 text-center">
                  <div className="text-2xl font-bold text-rose-600">{haramCount}</div>
                  <div className="text-xs text-rose-700 font-medium">{t('haramFound')}</div>
                </div>
              </div>
              <button 
                onClick={() => { onClose(); onOpenHistory(); }}
                className="w-full mt-3 py-2 text-sm text-emerald-600 font-medium hover:bg-emerald-50 rounded-lg transition-colors flex items-center justify-center gap-2"
              >
                <History className="w-4 h-4" /> {t('scanHistory')}
              </button>
            </div>

            {/* Preferences Section */}
            <div>
              <h3 className="text-sm font-semibold text-slate-900 uppercase tracking-wider mb-4 flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-500" /> {t('defaultPrefs')}
              </h3>
              <p className="text-sm text-slate-500 mb-4">
                {t('defaultPrefsDesc')}
              </p>
              <div className="grid grid-cols-1 gap-2">
                {PREFERENCES_OPTIONS.map((pref) => (
                  <label 
                    key={pref}
                    className={`flex items-center gap-3 p-3 rounded-xl border cursor-pointer transition-all ${
                      preferences.includes(pref) 
                        ? 'bg-emerald-50 border-emerald-200 shadow-sm' 
                        : 'bg-white border-slate-200 hover:border-emerald-200'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={preferences.includes(pref)}
                      onChange={() => togglePreference(pref)}
                      className="w-5 h-5 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                    />
                    <span className={`text-sm font-medium ${preferences.includes(pref) ? 'text-emerald-900' : 'text-slate-700'}`}>
                      {t(pref)}
                    </span>
                  </label>
                ))}
              </div>
            </div>

          </div>

          {/* Footer */}
          <div className="p-4 border-t border-slate-100 bg-slate-50 rounded-b-3xl">
            <button
              onClick={handleSave}
              className={`w-full py-3 rounded-xl font-bold text-white flex items-center justify-center gap-2 transition-all shadow-lg ${
                saved ? 'bg-emerald-500' : 'bg-slate-900 hover:bg-slate-800'
              }`}
            >
              {saved ? (
                <>{t('saved')}</>
              ) : (
                <><Save className="w-5 h-5" /> {t('savePrefs')}</>
              )}
            </button>
          </div>

        </div>
      </div>
    </>
  );
};

export default ProfileModal;