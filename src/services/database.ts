import { openDB, DBSchema, IDBPDatabase } from 'idb'
import type {
  UserProfile,
  Allergen,
  AllergyHistory,
  GeographicData,
  RiskPrediction,
  LocationHistory
} from '@/types'

interface AeroGuardDB extends DBSchema {
  userProfiles: {
    key: string
    value: UserProfile
    indexes: { 'by-updatedAt': number }
  }
  allergens: {
    key: string
    value: Allergen
    indexes: { 'by-type': string; 'by-timestamp': number }
  }
  allergyHistories: {
    key: string
    value: AllergyHistory
    indexes: {
      'by-allergen': string
      'by-severity': string
      'by-timestamp': number
      'by-location': [number, number]
    }
  }
  geographicData: {
    key: string
    value: GeographicData
    indexes: {
      'by-location': [number, number]
      'by-timestamp': number
    }
  }
  riskPredictions: {
    key: string
    value: RiskPrediction
    indexes: { 'by-timestamp': number }
  }
  locationHistories: {
    key: string
    value: LocationHistory
    indexes: {
      'by-location': [number, number]
      'by-timestamp': number
    }
  }
}

const DB_NAME = 'AeroGuardDB'
const DB_VERSION = 1

export class DatabaseService {
  private db: IDBPDatabase<AeroGuardDB> | null = null

  async init(): Promise<void> {
    if (this.db) return

    this.db = await openDB<AeroGuardDB>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains('userProfiles')) {
          const userStore = db.createObjectStore('userProfiles', { keyPath: 'id' })
          userStore.createIndex('by-updatedAt', 'updatedAt')
        }

        if (!db.objectStoreNames.contains('allergens')) {
          const allergenStore = db.createObjectStore('allergens', { keyPath: 'id' })
          allergenStore.createIndex('by-type', 'type')
          allergenStore.createIndex('by-timestamp', 'timestamp')
        }

        if (!db.objectStoreNames.contains('allergyHistories')) {
          const historyStore = db.createObjectStore('allergyHistories', { keyPath: 'id' })
          historyStore.createIndex('by-allergen', 'allergenName')
          historyStore.createIndex('by-severity', 'severity')
          historyStore.createIndex('by-timestamp', 'timestamp')
          historyStore.createIndex('by-location', ['location.latitude', 'location.longitude'])
        }

        if (!db.objectStoreNames.contains('geographicData')) {
          const geoStore = db.createObjectStore('geographicData', { keyPath: 'id' })
          geoStore.createIndex('by-location', ['latitude', 'longitude'])
          geoStore.createIndex('by-timestamp', 'timestamp')
        }

        if (!db.objectStoreNames.contains('riskPredictions')) {
          const predictionStore = db.createObjectStore('riskPredictions', { keyPath: 'id' })
          predictionStore.createIndex('by-timestamp', 'timestamp')
        }

        if (!db.objectStoreNames.contains('locationHistories')) {
          const locationStore = db.createObjectStore('locationHistories', { keyPath: 'id' })
          locationStore.createIndex('by-location', ['latitude', 'longitude'])
          locationStore.createIndex('by-timestamp', 'timestamp')
        }
      }
    })
  }

  private async getDB(): Promise<IDBPDatabase<AeroGuardDB>> {
    if (!this.db) {
      await this.init()
    }
    return this.db!
  }

  // UserProfile operations
  async saveUserProfile(profile: UserProfile): Promise<void> {
    const db = await this.getDB()
    await db.put('userProfiles', profile)
  }

  async getUserProfile(id: string): Promise<UserProfile | undefined> {
    const db = await this.getDB()
    return db.get('userProfiles', id)
  }

  async getAllUserProfiles(): Promise<UserProfile[]> {
    const db = await this.getDB()
    return db.getAll('userProfiles')
  }

  // Allergen operations
  async saveAllergen(allergen: Allergen): Promise<void> {
    const db = await this.getDB()
    await db.put('allergens', allergen)
  }

  async saveAllergens(allergens: Allergen[]): Promise<void> {
    const db = await this.getDB()
    const tx = db.transaction('allergens', 'readwrite')
    for (const allergen of allergens) {
      await tx.store.put(allergen)
    }
    await tx.done
  }

  async getAllergensByType(type: string): Promise<Allergen[]> {
    const db = await this.getDB()
    return db.getAllFromIndex('allergens', 'by-type', type)
  }

  async getRecentAllergens(limit: number = 100): Promise<Allergen[]> {
    const db = await this.getDB()
    const tx = db.transaction('allergens', 'readonly')
    const index = tx.store.index('by-timestamp')
    const allergens: Allergen[] = []
    let count = 0

    for await (const cursor of index.iterate(null, 'prev')) {
      if (count >= limit) break
      allergens.push(cursor.value)
      count++
    }

    return allergens
  }

  // AllergyHistory operations
  async saveAllergyHistory(history: AllergyHistory): Promise<void> {
    const db = await this.getDB()
    await db.put('allergyHistories', history)
  }

  async saveAllergyHistories(histories: AllergyHistory[]): Promise<void> {
    const db = await this.getDB()
    const tx = db.transaction('allergyHistories', 'readwrite')
    for (const history of histories) {
      await tx.store.put(history)
    }
    await tx.done
  }

  async getAllergyHistoryByAllergen(allergenName: string): Promise<AllergyHistory[]> {
    const db = await this.getDB()
    return db.getAllFromIndex('allergyHistories', 'by-allergen', allergenName)
  }

  async getAllergyHistoryBySeverity(severity: string): Promise<AllergyHistory[]> {
    const db = await this.getDB()
    return db.getAllFromIndex('allergyHistories', 'by-severity', severity)
  }

  async getRecentAllergyHistories(limit: number = 50): Promise<AllergyHistory[]> {
    const db = await this.getDB()
    const tx = db.transaction('allergyHistories', 'readonly')
    const index = tx.store.index('by-timestamp')
    const histories: AllergyHistory[] = []
    let count = 0

    for await (const cursor of index.iterate(null, 'prev')) {
      if (count >= limit) break
      histories.push(cursor.value)
      count++
    }

    return histories
  }

  // GeographicData operations
  async saveGeographicData(data: GeographicData): Promise<void> {
    const db = await this.getDB()
    await db.put('geographicData', data)
  }

  async getGeographicDataByLocation(lat: number, lng: number): Promise<GeographicData[]> {
    const db = await this.getDB()
    return db.getAllFromIndex('geographicData', 'by-location', [lat, lng])
  }

  async getRecentGeographicData(limit: number = 50): Promise<GeographicData[]> {
    const db = await this.getDB()
    const tx = db.transaction('geographicData', 'readonly')
    const index = tx.store.index('by-timestamp')
    const data: GeographicData[] = []
    let count = 0

    for await (const cursor of index.iterate(null, 'prev')) {
      if (count >= limit) break
      data.push(cursor.value)
      count++
    }

    return data
  }

  // RiskPrediction operations
  async saveRiskPrediction(prediction: RiskPrediction): Promise<void> {
    const db = await this.getDB()
    await db.put('riskPredictions', prediction)
  }

  async getRecentRiskPredictions(limit: number = 20): Promise<RiskPrediction[]> {
    const db = await this.getDB()
    const tx = db.transaction('riskPredictions', 'readonly')
    const index = tx.store.index('by-timestamp')
    const predictions: RiskPrediction[] = []
    let count = 0

    for await (const cursor of index.iterate(null, 'prev')) {
      if (count >= limit) break
      predictions.push(cursor.value)
      count++
    }

    return predictions
  }

  // LocationHistory operations
  async saveLocationHistory(history: LocationHistory): Promise<void> {
    const db = await this.getDB()
    await db.put('locationHistories', history)
  }

  async getRecentLocationHistories(limit: number = 100): Promise<LocationHistory[]> {
    const db = await this.getDB()
    const tx = db.transaction('locationHistories', 'readonly')
    const index = tx.store.index('by-timestamp')
    const histories: LocationHistory[] = []
    let count = 0

    for await (const cursor of index.iterate(null, 'prev')) {
      if (count >= limit) break
      histories.push(cursor.value)
      count++
    }

    return histories
  }

  // Correlation analysis - get allergy history near a location
  async getAllergyHistoriesNearLocation(
    lat: number,
    lng: number,
    radiusKm: number = 50
  ): Promise<AllergyHistory[]> {
    const db = await this.getDB()
    const allHistories = await db.getAll('allergyHistories')

    return allHistories.filter((history) => {
      const distance = this.calculateDistance(
        lat,
        lng,
        history.location.latitude,
        history.location.longitude
      )
      return distance <= radiusKm
    })
  }

  private calculateDistance(lat1: number, lng1: number, lat2: number, lng2: number): number {
    const R = 6371
    const dLat = this.deg2rad(lat2 - lat1)
    const dLng = this.deg2rad(lng2 - lng1)
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(this.deg2rad(lat1)) *
        Math.cos(this.deg2rad(lat2)) *
        Math.sin(dLng / 2) *
        Math.sin(dLng / 2)
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
    return R * c
  }

  private deg2rad(deg: number): number {
    return deg * (Math.PI / 180)
  }

  async close(): Promise<void> {
    if (this.db) {
      this.db.close()
      this.db = null
    }
  }
}

export const databaseService = new DatabaseService()
