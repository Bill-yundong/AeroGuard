export interface Allergen {
  id: string
  name: string
  type: 'pollen' | 'mold' | 'dust' | 'chemical'
  concentration: number
  unit: string
  riskLevel: 'low' | 'medium' | 'high'
  timestamp: number
}

export interface GeographicData {
  id: string
  latitude: number
  longitude: number
  locationName: string
  allergenIndex: AllergenIndex
  timestamp: number
}

export interface AllergenIndex {
  overallScore: number
  pollenScore: number
  moldScore: number
  dustScore: number
  chemicalScore: number
}

export interface AllergyHistory {
  id: string
  allergenId: string
  allergenName: string
  severity: 'mild' | 'moderate' | 'severe'
  symptoms: string[]
  location: {
    latitude: number
    longitude: number
  }
  timestamp: number
  notes?: string
}

export interface RiskPrediction {
  id: string
  overallRisk: number
  riskLevel: 'low' | 'medium' | 'high'
  factors: RiskFactor[]
  recommendations: string[]
  timestamp: number
  confidence: number
}

export interface RiskFactor {
  name: string
  weight: number
  contribution: number
  description: string
}

export interface UserProfile {
  id: string
  name: string
  age: number
  knownAllergies: string[]
  sensitivityLevel: 'low' | 'medium' | 'high'
  createdAt: number
  updatedAt: number
}

export interface LocationHistory {
  id: string
  latitude: number
  longitude: number
  locationName: string
  timestamp: number
  allergenSnapshot: Allergen[]
}

export interface WorkerMessage {
  type: 'predict' | 'correlate' | 'analyze'
  payload: any
}

export interface WorkerResult {
  type: string
  success: boolean
  data?: any
  error?: string
}
