import React, { useState, useEffect } from 'react';
import { AnalysisResult, HalalStatus, HealthStatus } from '../types';
import { CheckCircle, AlertTriangle, XCircle, Activity, Heart, AlertOctagon, Info, Share2, ImageOff, ShieldAlert, ThumbsUp, ThumbsDown, Send, MessageSquarePlus, Stethoscope, Loader2, X } from 'lucide-react';
import { saveFeedback } from '../services/feedbackService';
import { useLanguage } from '../contexts/LanguageContext';
import { getIngredientExplanation } from '../services/geminiService';

interface Props {
  result: AnalysisResult;
  onReset: () => void;
}

const AnalysisResultCard: React.FC<Props> = ({ result, onReset }) => {
  const { t, language } = useLanguage();
  const [animatedScore, setAnimatedScore] = useState(0);
  const [feedbackState, setFeedbackState] = useState<'idle' | 'input' | 'submitted'>('idle');
  const [rating, setRating] = useState<'positive' | 'negative' | null>(null);
  const [comment, setComment] = useState('');
  
  // Ingredient Explanation State
  const [explainingItem, setExplainingItem] = useState<string | null>(null);
  const [explanationText, setExplanationText] = useState<string | null>(null);
  const [loadingExplanation, setLoadingExplanation] = useState(false);

  useEffect(() => {
    const duration = 1000;
    const startTime = performance.now();
    const startScore = 0;
    const targetScore = result.healthScore;

    const animate = (currentTime: number) => {
      const elapsed = currentTime - startTime;
      const progress = Math.min(elapsed / duration, 1);
      
      // Ease out cubic
      const ease = 1 - Math.pow(1 - progress, 3);
      
      const current = Math.round(startScore + (targetScore - startScore) * ease);
      setAnimatedScore(current);

      if (progress < 1) {
        requestAnimationFrame(animate);
      }
    };

    requestAnimationFrame(animate);
  }, [result.healthScore]);

  const handleRate = (type: 'positive' | 'negative') => {
    setRating(type);
    setFeedbackState('input');
  };

  const handleSubmitFeedback = () => {
    if (!rating) return;
    
    saveFeedback({
      productName: result.productName,
      rating,
      comment,
      analysisDetails: {
        halalStatus: result.halalStatus,
        healthScore: result.healthScore
      }
    });
    
    setFeedbackState('submitted');
  };

  const handleExplainIngredient = async (item: string) => {
    setExplainingItem(item);
    setLoadingExplanation(true);
    setExplanationText(null);
    try {
      const text = await getIngredientExplanation(item, language);
      setExplanationText(text);
    } catch (error) {
      setExplanationText("Could not load explanation.");
    } finally {
      setLoadingExplanation(false);
    }
  };

  const closeExplanation = () => {
    setExplainingItem(null);
    setExplanationText(null);
  };

  const getHalalColor = (status: HalalStatus) => {
    switch (status) {
      case HalalStatus.HALAL: return 'text-emerald-600 bg-emerald-50 border-emerald-200';
      case HalalStatus.HARAM: return 'text-rose-600 bg-rose-50 border-rose-200';
      case HalalStatus.DOUBTFUL: return 'text-amber-600 bg-amber-50 border-amber-200';
      default: return 'text-slate-600 bg-slate-50 border-slate-200';
    }
  };

  const getHalalIcon = (status: HalalStatus) => {
    switch (status) {
      case HalalStatus.HALAL: return <CheckCircle className="w-8 h-8" />;
      case HalalStatus.HARAM: return <XCircle className="w-8 h-8" />;
      case HalalStatus.DOUBTFUL: return <AlertTriangle className="w-8 h-8" />;
    }
  };

  const getHealthColor = (score: number) => {
    if (score >= 80) return 'text-emerald-500';
    if (score >= 50) return 'text-amber-500';
    return 'text-rose-500';
  };

  const getHealthImpactTheme = (status: HealthStatus) => {
    if (status === HealthStatus.UNHEALTHY) return { bg: 'bg-rose-50', text: 'text-rose-800', border: 'border-rose-100', icon: 'text-rose-500' };
    if (status === HealthStatus.MODERATE) return { bg: 'bg-amber-50', text: 'text-amber-800', border: 'border-amber-100', icon: 'text-amber-500' };
    return { bg: 'bg-emerald-50', text: 'text-emerald-800', border: 'border-emerald-100', icon: 'text-emerald-500' };
  };

  const handleShare = async () => {
    const shareText = `HalalGuard AI Analysis for ${result.productName || 'Product'}:
• Halal Status: ${result.halalStatus}
• Health Score: ${result.healthScore}/100
• Verdict: ${result.halalExplanation}

Analyze your food with HalalGuard AI!`;

    if (navigator.share) {
      try {
        const shareData: any = {
          title: `HalalGuard Analysis: ${result.productName}`,
          text: shareText,
        };

        if (window.location.protocol.startsWith('http')) {
          shareData.url = window.location.href;
        }

        await navigator.share(shareData);
      } catch (err) {
        if ((err as Error).name !== 'AbortError') {
           console.error("Share failed:", err);
           try {
            await navigator.clipboard.writeText(shareText);
            alert('Analysis summary copied to clipboard!');
          } catch (clipboardErr) {
            console.error("Copy failed:", clipboardErr);
          }
        }
      }
    } else {
      try {
        await navigator.clipboard.writeText(shareText);
        alert('Analysis summary copied to clipboard!');
      } catch (err) {
        console.error("Copy failed:", err);
      }
    }
  };

  return (
    <div className="w-full max-w-4xl mx-auto bg-white rounded-3xl shadow-xl overflow-hidden animate-fade-in mb-8 relative">
      
      {/* Explanation Modal */}
      {explainingItem && (
        <div className="absolute inset-0 z-20 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm overflow-hidden animate-fade-in-up">
            <div className="bg-rose-50 p-4 border-b border-rose-100 flex items-center justify-between">
              <h3 className="font-bold text-rose-800 flex items-center gap-2">
                <AlertTriangle className="w-5 h-5 text-rose-600" />
                {t('healthRisksTitle')} <span className="underline">{explainingItem}</span>
              </h3>
              <button onClick={closeExplanation} className="p-1 hover:bg-rose-100 rounded-full text-rose-500">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6">
              {loadingExplanation ? (
                <div className="flex flex-col items-center justify-center py-4 text-slate-500 gap-3">
                  <Loader2 className="w-8 h-8 animate-spin text-emerald-600" />
                  <p className="text-sm">Consulting AI expert...</p>
                </div>
              ) : (
                <p className="text-slate-700 leading-relaxed text-sm">
                  {explanationText}
                </p>
              )}
            </div>
            <div className="p-3 bg-slate-50 border-t border-slate-100 text-right">
              <button 
                onClick={closeExplanation}
                className="px-4 py-2 bg-white border border-slate-300 rounded-lg text-sm font-medium hover:bg-slate-50 text-slate-700"
              >
                {t('close')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Header */}
      <div className="bg-slate-900 text-white p-6 flex flex-col md:flex-row justify-between items-center gap-4">
        <div className="flex items-center gap-4 w-full md:w-auto">
          {/* Product Image Thumbnail */}
          <div className="w-16 h-16 shrink-0 bg-white rounded-lg overflow-hidden border-2 border-slate-700 flex items-center justify-center">
            {result.imageUrl ? (
              <img src={result.imageUrl} alt="Product" className="w-full h-full object-cover" />
            ) : (
              <ImageOff className="w-8 h-8 text-slate-400" />
            )}
          </div>
          <div>
            <h2 className="text-2xl font-bold line-clamp-1">{result.productName || "Unknown Product"}</h2>
            <p className="text-slate-400 text-sm">AI Analysis Result</p>
          </div>
        </div>
        
        <div className="flex items-center gap-3 shrink-0">
          <button
            onClick={handleShare}
            className="px-4 py-2 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-lg text-sm transition-colors flex items-center gap-2"
          >
            <Share2 className="w-4 h-4" /> {t('share')}
          </button>
          <button 
            onClick={onReset}
            className="px-4 py-2 bg-slate-700 hover:bg-slate-600 rounded-lg text-sm transition-colors"
          >
            {t('analyzeAnother')}
          </button>
        </div>
      </div>

      <div className="p-6 md:p-8 space-y-8">
        
        {/* Dietary Mismatch Warning */}
        {result.dietaryMatch === false && (
          <div className="bg-rose-50 border-l-4 border-rose-500 p-4 rounded-r shadow-sm flex items-start gap-3">
             <AlertTriangle className="w-6 h-6 text-rose-500 shrink-0 mt-0.5" />
             <div>
               <h3 className="font-bold text-rose-800">{t('dietaryConflict')}</h3>
               <p className="text-sm text-rose-700 mt-1">{result.dietaryWarning}</p>
             </div>
          </div>
        )}

        {/* Fake Halal Logo Warning */}
        {result.fakeHalalLogoAnalysis && (result.fakeHalalLogoAnalysis.status === 'Fake' || result.fakeHalalLogoAnalysis.status === 'Suspicious') && (
          <div className={`p-4 rounded-r shadow-sm flex items-start gap-3 border-l-4 ${
            result.fakeHalalLogoAnalysis.status === 'Fake' 
              ? 'bg-rose-50 border-rose-600' 
              : 'bg-amber-50 border-amber-500'
          }`}>
             <ShieldAlert className={`w-6 h-6 shrink-0 mt-0.5 ${
               result.fakeHalalLogoAnalysis.status === 'Fake' ? 'text-rose-600' : 'text-amber-600'
             }`} />
             <div>
               <h3 className={`font-bold ${
                 result.fakeHalalLogoAnalysis.status === 'Fake' ? 'text-rose-800' : 'text-amber-800'
               }`}>
                 {result.fakeHalalLogoAnalysis.status === 'Fake' ? t('fakeLogoDetected') : t('unverifiedLogo')}
               </h3>
               <p className={`text-sm mt-1 ${
                 result.fakeHalalLogoAnalysis.status === 'Fake' ? 'text-rose-700' : 'text-amber-700'
               }`}>
                 {result.fakeHalalLogoAnalysis.explanation}
               </p>
             </div>
          </div>
        )}

        {/* Top Status Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Halal Status */}
          <div className={`p-6 rounded-2xl border-2 flex flex-col items-center text-center ${getHalalColor(result.halalStatus)}`}>
            <div className="mb-3">{getHalalIcon(result.halalStatus)}</div>
            <h3 className="text-2xl font-bold uppercase tracking-wide mb-2">{t(`status_${result.halalStatus}`)}</h3>
            <p className="text-sm md:text-base opacity-90">{result.halalExplanation}</p>
          </div>

          {/* Health Status */}
          <div className="p-6 rounded-2xl border border-slate-200 bg-slate-50 flex flex-col items-center">
             <div className="relative w-24 h-24 mb-3 flex items-center justify-center">
                <svg className="w-full h-full" viewBox="0 0 36 36">
                  <path
                    className="text-slate-200"
                    d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="3"
                  />
                  <path
                    className={`${getHealthColor(animatedScore)} transition-colors duration-200 ease-out`}
                    strokeDasharray={`${animatedScore}, 100`}
                    d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="3"
                  />
                </svg>
                <div className={`absolute text-2xl font-bold ${getHealthColor(animatedScore)}`}>
                  {animatedScore}
                </div>
             </div>
             <h3 className={`text-xl font-bold mb-1 ${getHealthColor(result.healthScore)}`}>
               {t(`status_${result.healthStatus}`)}
             </h3>
             <p className="text-sm text-slate-600 text-center">{result.healthExplanation}</p>
          </div>
        </div>

        {/* Detailed Lists */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          
          {/* Ingredients & E-Numbers */}
          <div className="space-y-6">
            <div>
              <h4 className="text-lg font-semibold text-slate-800 flex items-center gap-2 mb-3">
                <Activity className="w-5 h-5 text-indigo-500" /> {t('detectedIngredients')}
              </h4>
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-100 max-h-48 overflow-y-auto">
                <p className="text-sm text-slate-700 leading-relaxed">
                  {result.ingredients.join(", ")}
                </p>
              </div>
            </div>

            {result.eNumbers.length > 0 && (
              <div>
                <h4 className="text-lg font-semibold text-slate-800 flex items-center gap-2 mb-3">
                  <AlertOctagon className="w-5 h-5 text-amber-500" /> {t('eNumberAnalysis')}
                </h4>
                <div className="space-y-3">
                  {result.eNumbers.map((en, idx) => (
                    <div key={idx} className="flex items-start gap-3 bg-white p-3 rounded-lg border border-slate-200 shadow-sm">
                      <span className={`px-2 py-1 text-xs font-bold rounded ${
                        en.status === 'Halal' ? 'bg-emerald-100 text-emerald-700' :
                        en.status === 'Haram' ? 'bg-rose-100 text-rose-700' :
                        'bg-amber-100 text-amber-700'
                      }`}>
                        {en.code}
                      </span>
                      <div>
                        <p className="text-sm font-medium text-slate-900">{en.name}</p>
                        <p className="text-xs text-slate-500">{en.description}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Health & Alternatives */}
          <div className="space-y-6">
            
            {/* New Health Impacts Section */}
            {result.healthRisks && result.healthRisks.length > 0 && (
              <div>
                <h4 className="text-lg font-semibold text-slate-800 flex items-center gap-2 mb-3">
                  <Stethoscope className={`w-5 h-5 ${getHealthImpactTheme(result.healthStatus).icon}`} /> 
                  {result.healthStatus === HealthStatus.HEALTHY ? t('healthBenefits') : t('healthImpact')}
                </h4>
                <div className={`${getHealthImpactTheme(result.healthStatus).bg} p-4 rounded-xl border ${getHealthImpactTheme(result.healthStatus).border}`}>
                  <ul className={`list-disc list-inside text-sm ${getHealthImpactTheme(result.healthStatus).text} space-y-1`}>
                    {result.healthRisks.map((risk, idx) => (
                      <li key={idx}>{risk}</li>
                    ))}
                  </ul>
                </div>
              </div>
            )}

            {result.hazardousAdditives && result.hazardousAdditives.length > 0 && (
              <div>
                <h4 className="text-lg font-semibold text-slate-800 flex items-center gap-2 mb-3">
                  <AlertTriangle className="w-5 h-5 text-rose-500" /> {t('hazardousAdditives')}
                </h4>
                <ul className="grid grid-cols-1 gap-2">
                  {result.hazardousAdditives.map((item, idx) => (
                    <li key={idx} className="bg-rose-50 text-rose-700 px-3 py-2 rounded-lg text-sm border border-rose-100 flex items-center justify-between group">
                      <span>{item}</span>
                      <button 
                        onClick={() => handleExplainIngredient(item)}
                        className="bg-white hover:bg-rose-100 text-rose-500 p-1.5 rounded-md border border-rose-200 transition-colors"
                        title={t('explainHarm')}
                      >
                         <Info className="w-4 h-4" />
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {result.alternatives && result.alternatives.length > 0 && (
              <div>
                <h4 className="text-lg font-semibold text-slate-800 flex items-center gap-2 mb-3">
                  <Heart className="w-5 h-5 text-emerald-500" /> {t('betterAlternatives')}
                </h4>
                <div className="bg-gradient-to-r from-emerald-50 to-teal-50 p-4 rounded-xl border border-emerald-100">
                  <ul className="list-disc list-inside text-sm text-slate-700 space-y-1">
                    {result.alternatives.map((alt, idx) => (
                      <li key={idx}>{alt}</li>
                    ))}
                  </ul>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Feedback Section */}
        <div className="mt-8 pt-8 border-t border-slate-100">
          {feedbackState === 'submitted' ? (
            <div className="bg-emerald-50 border border-emerald-100 rounded-xl p-4 text-center animate-fade-in">
              <p className="text-emerald-700 font-medium flex items-center justify-center gap-2">
                <Heart className="w-5 h-5 fill-emerald-600" /> {t('thankYouFeedback')}
              </p>
              <p className="text-sm text-emerald-600 mt-1">This helps us improve our analysis accuracy.</p>
            </div>
          ) : (
            <div className="bg-slate-50 rounded-xl p-5 border border-slate-100 transition-all">
              <div className="flex flex-col md:flex-row items-center justify-between gap-4">
                <div>
                  <h4 className="font-semibold text-slate-800">{t('helpUsImprove')}</h4>
                  <p className="text-sm text-slate-500">{t('howAccurate')}</p>
                </div>
                <div className="flex items-center gap-3">
                  <button
                    onClick={() => handleRate('positive')}
                    className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-colors ${
                      rating === 'positive' 
                        ? 'bg-emerald-600 text-white shadow-md' 
                        : 'bg-white text-slate-600 border border-slate-200 hover:border-emerald-500 hover:text-emerald-600'
                    }`}
                  >
                    <ThumbsUp className="w-4 h-4" /> {t('accurate')}
                  </button>
                  <button
                    onClick={() => handleRate('negative')}
                    className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-colors ${
                      rating === 'negative' 
                        ? 'bg-rose-600 text-white shadow-md' 
                        : 'bg-white text-slate-600 border border-slate-200 hover:border-rose-500 hover:text-rose-600'
                    }`}
                  >
                    <ThumbsDown className="w-4 h-4" /> {t('inaccurate')}
                  </button>
                </div>
              </div>

              {feedbackState === 'input' && (
                <div className="mt-4 pt-4 border-t border-slate-200 animate-fade-in">
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    {rating === 'negative' ? 'What was incorrect?' : 'Any additional comments? (Optional)'}
                  </label>
                  <div className="flex gap-2">
                    <div className="relative flex-1">
                      <MessageSquarePlus className="absolute left-3 top-3 w-5 h-5 text-slate-400" />
                      <textarea
                        value={comment}
                        onChange={(e) => setComment(e.target.value)}
                        placeholder={rating === 'negative' ? "e.g., Missing ingredients, wrong Halal status..." : "e.g., Very helpful analysis..."}
                        className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-emerald-500 focus:border-transparent outline-none text-sm min-h-[80px]"
                      />
                    </div>
                    <button
                      onClick={handleSubmitFeedback}
                      className="self-end px-4 py-2 bg-slate-900 text-white rounded-xl hover:bg-slate-800 transition-colors flex items-center gap-2 font-medium shadow-lg h-[42px]"
                    >
                      <Send className="w-4 h-4" /> {t('submit')}
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

      </div>
    </div>
  );
};

export default AnalysisResultCard;