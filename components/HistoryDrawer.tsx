import React, { useState } from 'react';
import { X, Clock, Trash2, ChevronRight, Search, CheckSquare, Square, Layers } from 'lucide-react';
import { HistoryItem, HalalStatus, AnalysisResult } from '../types';
import { useLanguage } from '../contexts/LanguageContext';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  history: HistoryItem[];
  onSelect: (item: HistoryItem) => void;
  onClear: () => void;
  onCompare: (items: AnalysisResult[]) => void;
}

const HistoryDrawer: React.FC<Props> = ({ isOpen, onClose, history, onSelect, onClear, onCompare }) => {
  const { t } = useLanguage();
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  
  // Format date relative or absolute
  const formatDate = (timestamp: number) => {
    return new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    }).format(new Date(timestamp));
  };

  const getStatusColor = (status: HalalStatus) => {
    switch (status) {
      case HalalStatus.HALAL: return 'bg-emerald-100 text-emerald-700 border-emerald-200';
      case HalalStatus.HARAM: return 'bg-rose-100 text-rose-700 border-rose-200';
      case HalalStatus.DOUBTFUL: return 'bg-amber-100 text-amber-700 border-amber-200';
      default: return 'bg-slate-100 text-slate-700 border-slate-200';
    }
  };

  const toggleSelection = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setSelectedIds(prev => {
      if (prev.includes(id)) return prev.filter(i => i !== id);
      if (prev.length >= 3) return prev; // Limit to 3
      return [...prev, id];
    });
  };

  const handleCompareClick = () => {
    const selectedItems = history
      .filter(item => selectedIds.includes(item.id))
      .map(item => item.result);
    onCompare(selectedItems);
    onClose();
  };

  if (!isOpen) return null;

  return (
    <>
      {/* Backdrop */}
      <div 
        className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 transition-opacity"
        onClick={onClose}
      />
      
      {/* Drawer */}
      <div className={`fixed inset-y-0 ${document.dir === 'rtl' ? 'left-0' : 'right-0'} z-50 w-full max-w-md bg-white shadow-2xl transform transition-transform duration-300 ease-in-out flex flex-col`}>
        {/* Header */}
        <div className="p-5 border-b border-slate-200 bg-slate-50">
           <div className="flex items-center justify-between mb-2">
             <div className="flex items-center gap-2 text-slate-800">
               <Clock className="w-5 h-5 text-emerald-600" />
               <h2 className="font-bold text-lg">{t('scanHistory')}</h2>
             </div>
             <button 
               onClick={onClose}
               className="p-2 hover:bg-slate-200 rounded-full transition-colors text-slate-500"
             >
               <X className="w-5 h-5" />
             </button>
           </div>
           
           <p className="text-sm text-slate-500 px-1">
             {t('selectToCompare')}
           </p>
        </div>

        {/* List */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {history.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-slate-400 gap-3">
              <Search className="w-12 h-12 opacity-20" />
              <p>{t('noScans')}</p>
            </div>
          ) : (
            history.map((item) => {
              const isSelected = selectedIds.includes(item.id);
              return (
                <div
                  key={item.id}
                  onClick={() => onSelect(item)}
                  className={`relative w-full text-left bg-white p-4 rounded-xl border transition-all group flex items-start gap-3 cursor-pointer ${
                    isSelected 
                      ? 'border-emerald-500 ring-1 ring-emerald-500 bg-emerald-50/30' 
                      : 'border-slate-200 hover:border-emerald-300 hover:shadow-md'
                  }`}
                >
                  {/* Checkbox Area */}
                  <button
                    onClick={(e) => toggleSelection(item.id, e)}
                    className="mt-1 p-1 -ml-1 text-slate-400 hover:text-emerald-600 transition-colors"
                  >
                    {isSelected ? (
                      <CheckSquare className="w-5 h-5 text-emerald-600 fill-emerald-100" />
                    ) : (
                      <Square className="w-5 h-5" />
                    )}
                  </button>

                  <div className="flex-1 min-w-0">
                    <div className="flex justify-between items-start mb-2">
                      <h3 className="font-bold text-slate-900 truncate pr-2">
                        {item.result.productName || "Unknown Product"}
                      </h3>
                      <span className={`text-xs px-2 py-0.5 rounded-full border font-semibold whitespace-nowrap ${getStatusColor(item.result.halalStatus)}`}>
                        {t(`status_${item.result.halalStatus}`)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-xs text-slate-500">
                      <span>{formatDate(item.timestamp)}</span>
                      <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity text-emerald-600 font-medium">
                        View <ChevronRight className="w-3 h-3" />
                      </div>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-slate-200 bg-slate-50 flex gap-3">
          {history.length > 0 && (
             <button
               onClick={() => {
                 if (window.confirm(t('confirmClear'))) {
                   onClear();
                   setSelectedIds([]);
                 }
               }}
               className="px-4 py-2.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600 rounded-lg transition-colors"
               title={t('clearHistory')}
             >
               <Trash2 className="w-5 h-5" />
             </button>
          )}
          
          <button
            onClick={handleCompareClick}
            disabled={selectedIds.length < 2}
            className="flex-1 py-2.5 text-sm font-bold text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed rounded-xl transition-all shadow-md flex items-center justify-center gap-2"
          >
            <Layers className="w-4 h-4" />
            {t('compareBtn').replace('{count}', selectedIds.length.toString())}
          </button>
        </div>
      </div>
    </>
  );
};

export default HistoryDrawer;