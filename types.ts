export type LanguageCode = 'en' | 'ms' | 'id' | 'ar' | 'fr';

export enum HalalStatus {
  HALAL = 'Halal',
  HARAM = 'Haram',
  DOUBTFUL = 'Doubtful'
}

export enum HealthStatus {
  HEALTHY = 'Healthy',
  MODERATE = 'Moderate',
  UNHEALTHY = 'Unhealthy'
}

export interface ENumberAnalysis {
  code: string;
  name: string;
  status: string;
  description: string;
}

export interface FakeHalalLogoAnalysis {
  detected: boolean;
  status: 'Authentic' | 'Fake' | 'Suspicious' | 'None';
  explanation: string;
}

export interface AnalysisResult {
  productName: string;
  halalStatus: HalalStatus;
  halalExplanation: string;
  healthStatus: HealthStatus;
  healthExplanation: string;
  healthScore: number;
  healthRisks: string[];
  dietaryMatch: boolean;
  dietaryWarning: string;
  ingredients: string[];
  hazardousAdditives: string[];
  eNumbers: ENumberAnalysis[];
  alternatives: string[];
  imageUrl?: string;
  fakeHalalLogoAnalysis?: FakeHalalLogoAnalysis;
}

export interface HistoryItem {
  id: string;
  timestamp: number;
  result: AnalysisResult;
}

export interface Feedback {
  id: string;
  timestamp: number;
  productName: string;
  rating: 'positive' | 'negative';
  comment: string;
  analysisDetails?: {
    halalStatus: string;
    healthScore: number;
  };
}