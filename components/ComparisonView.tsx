import React from 'react';
import { AnalysisResult, HalalStatus, HealthStatus } from '../types';
import { CheckCircle, XCircle, AlertTriangle, ArrowLeft, Activity, Heart, ShieldAlert } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';

interface Props {
  products: AnalysisResult[];
  onBack: () => void;
}

const ComparisonView: React.FC<Props> = ({ products, onBack }) => {
  const { t } = useLanguage();

  const getHalalIcon = (status: HalalStatus) => {
    switch (status) {
      case HalalStatus.HALAL: return <CheckCircle className="w-6 h-6 text-emerald-600" />;
      case HalalStatus.HARAM: return <XCircle className="w-6 h-6 text-rose-600" />;
      case HalalStatus.DOUBTFUL: return <AlertTriangle className="w-6 h-6 text-amber-600" />;
    }
  };

  const getHealthColor = (score: number) => {
    if (score >= 80) return 'text-emerald-500 bg-emerald-50 border-emerald-200';
    if (score >= 50) return 'text-amber-500 bg-amber-50 border-amber-200';
    return 'text-rose-500 bg-rose-50 border-rose-200';
  };

  return (
    <div className="w-full max-w-7xl mx-auto space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <button 
          onClick={onBack}
          className="flex items-center gap-2 text-slate-600 hover:text-emerald-600 transition-colors font-medium px-4 py-2 bg-white rounded-xl shadow-sm border border-slate-200"
        >
          <ArrowLeft className="w-5 h-5" /> {t('close')}
        </button>
        <h2 className="text-2xl font-bold text-slate-900">{t('comparisonTitle')}</h2>
        <div className="w-[88px]">{/* Spacer */}</div>
      </div>

      {/* Comparison Grid/Table Container */}
      <div className="bg-white rounded-3xl shadow-xl border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto pb-4">
          <div className="min-w-max">
            {/* Grid Layout */}
            <div className="grid" style={{ gridTemplateColumns: `150px repeat(${products.length}, minmax(280px, 1fr))` }}>
              
              {/* Row 1: Product Header */}
              <div className="p-6 border-b border-r border-slate-100 bg-slate-50 font-bold text-slate-500 flex items-center">
                {t('compFeatures')}
              </div>
              {products.map((product, idx) => (
                <div key={idx} className="p-6 border-b border-r border-slate-100 flex flex-col items-center text-center gap-3">
                  <div className="w-20 h-20 rounded-xl bg-slate-100 border border-slate-200 flex items-center justify-center overflow-hidden">
                    {product.imageUrl ? (
                      <img src={product.imageUrl} alt={product.productName} className="w-full h-full object-cover" />
                    ) : (
                      <span className="text-2xl font-bold text-slate-400">{product.productName.charAt(0)}</span>
                    )}
                  </div>
                  <h3 className="font-bold text-lg leading-tight line-clamp-2">{product.productName}</h3>
                </div>
              ))}

              {/* Row 2: Halal Status */}
              <div className="p-4 border-b border-r border-slate-100 bg-slate-50 font-semibold text-slate-700 flex items-center">
                {t('status_Halal')}
              </div>
              {products.map((product, idx) => (
                <div key={idx} className="p-4 border-b border-r border-slate-100 flex flex-col items-center justify-center gap-2">
                  {getHalalIcon(product.halalStatus)}
                  <span className={`font-bold ${
                    product.halalStatus === HalalStatus.HALAL ? 'text-emerald-700' : 
                    product.halalStatus === HalalStatus.HARAM ? 'text-rose-700' : 'text-amber-700'
                  }`}>
                    {t(`status_${product.halalStatus}`)}
                  </span>
                </div>
              ))}

              {/* Row 3: Health Score */}
              <div className="p-4 border-b border-r border-slate-100 bg-slate-50 font-semibold text-slate-700 flex items-center">
                {t('healthImpact')}
              </div>
              {products.map((product, idx) => (
                <div key={idx} className="p-4 border-b border-r border-slate-100 flex flex-col items-center justify-center gap-2">
                  <div className={`w-16 h-16 rounded-full flex items-center justify-center text-xl font-bold border-4 ${getHealthColor(product.healthScore)}`}>
                    {product.healthScore}
                  </div>
                  <span className="text-sm font-medium text-slate-600">{t(`status_${product.healthStatus}`)}</span>
                </div>
              ))}

              {/* Row 4: Hazardous Additives */}
              <div className="p-4 border-b border-r border-slate-100 bg-slate-50 font-semibold text-slate-700 flex items-start pt-6">
                {t('hazardousAdditives')}
              </div>
              {products.map((product, idx) => (
                <div key={idx} className="p-4 border-b border-r border-slate-100">
                  {product.hazardousAdditives.length > 0 ? (
                    <div className="flex flex-wrap gap-2 justify-center">
                      {product.hazardousAdditives.map((add, i) => (
                        <span key={i} className="px-2 py-1 bg-rose-50 text-rose-700 border border-rose-100 rounded text-xs font-medium">
                          {add}
                        </span>
                      ))}
                    </div>
                  ) : (
                    <span className="text-slate-400 text-sm italic">None detected</span>
                  )}
                </div>
              ))}

              {/* Row 5: Dietary Match */}
              <div className="p-4 border-b border-r border-slate-100 bg-slate-50 font-semibold text-slate-700 flex items-center">
                {t('dietaryPrefs')}
              </div>
              {products.map((product, idx) => (
                <div key={idx} className="p-4 border-b border-r border-slate-100 flex justify-center">
                  {product.dietaryMatch ? (
                    <span className="flex items-center gap-1 text-emerald-600 font-medium text-sm bg-emerald-50 px-3 py-1 rounded-full">
                      <CheckCircle className="w-4 h-4" /> Match
                    </span>
                  ) : (
                    <span className="flex items-center gap-1 text-rose-600 font-medium text-sm bg-rose-50 px-3 py-1 rounded-full" title={product.dietaryWarning}>
                      <XCircle className="w-4 h-4" /> Conflict
                    </span>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ComparisonView;