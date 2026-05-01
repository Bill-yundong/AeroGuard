import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type {
  UserProfile,
  Allergen,
  AllergyHistory,
  GeographicData,
  RiskPrediction
} from '@/types'
import { databaseService } from '@/services/database'

export const useMainStore = defineStore('main', () => {
  const userProfile = ref<UserProfile | null>(null)
  const currentAllergens = ref<Allergen[]>([])
  const allergyHistories = ref<AllergyHistory[]>([])
  const geographicData = ref<GeographicData[]>([])
  const riskPrediction = ref<RiskPrediction | null>(null)
  const isLoading = ref(false)
  const error = ref<string | null>(null)

  const isInitialized = ref(false)

  const currentLocation = computed(() => {
    if (geographicData.value.length > 0) {
      return {
        latitude: geographicData.value[0].latitude,
        longitude: geographicData.value[0].longitude,
        name: geographicData.value[0].locationName
      }
    }
    return {
      latitude: 39.9042,
      longitude: 116.4074,
      name: '北京'
    }
  })

  const overallRiskLevel = computed(() => {
    return riskPrediction.value?.riskLevel || 'low'
  })

  const highRiskAllergens = computed(() => {
    return currentAllergens.value.filter((a) => a.riskLevel === 'high')
  })

  const recentHistories = computed(() => {
    return [...allergyHistories.value]
      .sort((a, b) => b.timestamp - a.timestamp)
      .slice(0, 10)
  })

  async function init(): Promise<void> {
    if (isInitialized.value) return

    isLoading.value = true
    error.value = null

    try {
      await databaseService.init()

      const profiles = await databaseService.getAllUserProfiles()
      if (profiles.length > 0) {
        userProfile.value = profiles[0]
      }

      currentAllergens.value = await databaseService.getRecentAllergens(50)
      allergyHistories.value = await databaseService.getRecentAllergyHistories(100)
      geographicData.value = await databaseService.getRecentGeographicData(30)

      const predictions = await databaseService.getRecentRiskPredictions(10)
      if (predictions.length > 0) {
        riskPrediction.value = predictions[0]
      }

      isInitialized.value = true
    } catch (err) {
      error.value = err instanceof Error ? err.message : '初始化失败'
    } finally {
      isLoading.value = false
    }
  }

  async function setUserProfile(profile: UserProfile): Promise<void> {
    isLoading.value = true
    try {
      await databaseService.saveUserProfile(profile)
      userProfile.value = profile
    } catch (err) {
      error.value = err instanceof Error ? err.message : '保存用户资料失败'
    } finally {
      isLoading.value = false
    }
  }

  async function addAllergen(allergen: Allergen): Promise<void> {
    isLoading.value = true
    try {
      await databaseService.saveAllergen(allergen)
      currentAllergens.value.push(allergen)
    } catch (err) {
      error.value = err instanceof Error ? err.message : '添加过敏原数据失败'
    } finally {
      isLoading.value = false
    }
  }

  async function addAllergyHistory(history: AllergyHistory): Promise<void> {
    isLoading.value = true
    try {
      await databaseService.saveAllergyHistory(history)
      allergyHistories.value.push(history)
    } catch (err) {
      error.value = err instanceof Error ? err.message : '添加过敏史失败'
    } finally {
      isLoading.value = false
    }
  }

  async function addGeographicData(data: GeographicData): Promise<void> {
    isLoading.value = true
    try {
      await databaseService.saveGeographicData(data)
      geographicData.value.push(data)
    } catch (err) {
      error.value = err instanceof Error ? err.message : '添加地理数据失败'
    } finally {
      isLoading.value = false
    }
  }

  function setRiskPrediction(prediction: RiskPrediction): void {
    riskPrediction.value = prediction
    databaseService.saveRiskPrediction(prediction)
  }

  function clearError(): void {
    error.value = null
  }

  return {
    userProfile,
    currentAllergens,
    allergyHistories,
    geographicData,
    riskPrediction,
    isLoading,
    error,
    isInitialized,
    currentLocation,
    overallRiskLevel,
    highRiskAllergens,
    recentHistories,
    init,
    setUserProfile,
    addAllergen,
    addAllergyHistory,
    addGeographicData,
    setRiskPrediction,
    clearError
  }
})
