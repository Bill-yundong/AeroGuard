import type {
  Allergen,
  UserProfile,
  AllergyHistory,
  GeographicData,
  RiskPrediction,
  RiskFactor,
  WorkerMessage,
  WorkerResult
} from '@/types'

interface PredictionContext {
  userProfile: UserProfile
  currentAllergens: Allergen[]
  allergyHistories: AllergyHistory[]
  geographicData: GeographicData[]
}

const calculateDistance = (lat1: number, lng1: number, lat2: number, lng2: number): number => {
  const R = 6371
  const dLat = ((lat2 - lat1) * Math.PI) / 180
  const dLng = ((lng2 - lng1) * Math.PI) / 180
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2)
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
  return R * c
}

const calculateAllergenRisk = (
  allergen: Allergen,
  userProfile: UserProfile
): { risk: number; factor: RiskFactor } => {
  const baseRisk = allergen.concentration

  const sensitivityMultiplier =
    userProfile.sensitivityLevel === 'high'
      ? 2.0
      : userProfile.sensitivityLevel === 'medium'
        ? 1.5
        : 1.0

  const knownAllergyMultiplier = userProfile.knownAllergies.includes(allergen.name) ? 2.5 : 1.0

  const risk = baseRisk * sensitivityMultiplier * knownAllergyMultiplier

  const factor: RiskFactor = {
    name: `${allergen.name} 浓度`,
    weight: baseRisk,
    contribution: risk,
    description: `当前 ${allergen.name} 浓度为 ${allergen.concentration} ${allergen.unit}，风险等级: ${allergen.riskLevel}`
  }

  return { risk, factor }
}

const calculateHistoryRisk = (
  allergyHistories: AllergyHistory[],
  currentLocation: { latitude: number; longitude: number }
): { risk: number; factors: RiskFactor[] } => {
  if (allergyHistories.length === 0) {
    return {
      risk: 0,
      factors: []
    }
  }

  let totalRisk = 0
  const factors: RiskFactor[] = []

  const recentHistories = allergyHistories.slice(-10)

  for (const history of recentHistories) {
    const distance = calculateDistance(
      currentLocation.latitude,
      currentLocation.longitude,
      history.location.latitude,
      history.location.longitude
    )

    const distanceFactor = Math.max(0.2, 1 - distance / 100)

    const severityMultiplier =
      history.severity === 'severe' ? 3.0 : history.severity === 'moderate' ? 2.0 : 1.0

    const timeDiff = Date.now() - history.timestamp
    const ageFactor = Math.max(0.3, 1 - timeDiff / (30 * 24 * 60 * 60 * 1000))

    const historyRisk = distanceFactor * severityMultiplier * ageFactor * 10
    totalRisk += historyRisk

    factors.push({
      name: `历史过敏 - ${history.allergenName}`,
      weight: severityMultiplier,
      contribution: historyRisk,
      description: `${history.severity === 'severe' ? '重度' : history.severity === 'moderate' ? '中度' : '轻度'}过敏反应，距离当前位置 ${distance.toFixed(1)} km`
    })
  }

  return {
    risk: totalRisk / recentHistories.length,
    factors
  }
}

const calculateGeographicRisk = (
  geographicData: GeographicData[],
  currentLocation: { latitude: number; longitude: number }
): { risk: number; factors: RiskFactor[] } => {
  if (geographicData.length === 0) {
    return {
      risk: 0,
      factors: []
    }
  }

  const factors: RiskFactor[] = []
  let totalRisk = 0

  for (const data of geographicData) {
    const distance = calculateDistance(
      currentLocation.latitude,
      currentLocation.longitude,
      data.latitude,
      data.longitude
    )

    if (distance > 100) continue

    const distanceFactor = Math.max(0.3, 1 - distance / 100)
    const geoRisk = data.allergenIndex.overallScore * distanceFactor
    totalRisk += geoRisk

    factors.push({
      name: `${data.locationName} 区域指数`,
      weight: data.allergenIndex.overallScore,
      contribution: geoRisk,
      description: `该区域过敏原指数: ${data.allergenIndex.overallScore}，距离 ${distance.toFixed(1)} km`
    })
  }

  return {
    risk: totalRisk,
    factors
  }
}

const generateRecommendations = (
  riskLevel: 'low' | 'medium' | 'high',
  factors: RiskFactor[]
): string[] => {
  const recommendations: string[] = []

  const highContributionFactors = factors.filter((f) => f.contribution > 20)

  if (riskLevel === 'high') {
    recommendations.push('建议尽量待在室内，关闭门窗以减少过敏原进入')
    recommendations.push('外出时请佩戴 N95 或更高等级的口罩')
    recommendations.push('回家后及时更换衣物并洗澡，减少过敏原残留')
    recommendations.push('确保随身携带过敏急救药物')

    if (highContributionFactors.length > 0) {
      recommendations.push(`主要风险因素: ${highContributionFactors.map((f) => f.name).join('、')}`)
    }
  } else if (riskLevel === 'medium') {
    recommendations.push('外出时可考虑佩戴普通医用口罩')
    recommendations.push('注意观察身体状况，如有不适及时休息')
    recommendations.push('保持室内通风，但避免在花粉/霉菌高峰期开窗')

    if (highContributionFactors.length > 0) {
      recommendations.push(`需关注: ${highContributionFactors.map((f) => f.name).join('、')}`)
    }
  } else {
    recommendations.push('当前风险较低，可正常进行户外活动')
    recommendations.push('建议定期监测过敏原水平，做好预防措施')
  }

  return recommendations
}

const predictRisk = (context: PredictionContext): RiskPrediction => {
  const allFactors: RiskFactor[] = []
  let totalRisk = 0

  for (const allergen of context.currentAllergens) {
    const { risk, factor } = calculateAllergenRisk(allergen, context.userProfile)
    totalRisk += risk
    allFactors.push(factor)
  }

  const currentLocation =
    context.geographicData.length > 0
      ? {
          latitude: context.geographicData[0].latitude,
          longitude: context.geographicData[0].longitude
        }
      : { latitude: 39.9042, longitude: 116.4074 }

  const historyResult = calculateHistoryRisk(context.allergyHistories, currentLocation)
  totalRisk += historyResult.risk
  allFactors.push(...historyResult.factors)

  const geoResult = calculateGeographicRisk(context.geographicData, currentLocation)
  totalRisk += geoResult.risk
  allFactors.push(...geoResult.factors)

  const ageFactor = Math.max(1.0, (context.userProfile.age - 30) / 30 + 1)
  totalRisk *= ageFactor

  const normalizedRisk = Math.min(100, totalRisk)
  const riskLevel: 'low' | 'medium' | 'high' =
    normalizedRisk < 30 ? 'low' : normalizedRisk < 70 ? 'medium' : 'high'

  const recommendations = generateRecommendations(riskLevel, allFactors)

  const confidence = Math.min(
    95,
    50 +
      context.currentAllergens.length * 5 +
      context.allergyHistories.length * 2 +
      context.geographicData.length * 3
  )

  return {
    id: `prediction-${Date.now()}`,
    overallRisk: normalizedRisk,
    riskLevel,
    factors: allFactors.sort((a, b) => b.contribution - a.contribution),
    recommendations,
    timestamp: Date.now(),
    confidence
  }
}

const correlateData = (
  allergyHistories: AllergyHistory[],
  geographicData: GeographicData[]
): {
  correlations: Array<{
    allergen: string
    location: string
    correlation: number
    occurrences: number
  }>
} => {
  const correlations: Array<{
    allergen: string
    location: string
    correlation: number
    occurrences: number
  }> = []

  const allergenCounts = new Map<string, number>()
  const locationCounts = new Map<string, number>()
  const combinedCounts = new Map<string, number>()

  for (const history of allergyHistories) {
    allergenCounts.set(history.allergenName, (allergenCounts.get(history.allergenName) || 0) + 1)

    for (const geo of geographicData) {
      const distance = calculateDistance(
        history.location.latitude,
        history.location.longitude,
        geo.latitude,
        geo.longitude
      )

      if (distance < 50) {
        const key = `${history.allergenName}-${geo.locationName}`
        combinedCounts.set(key, (combinedCounts.get(key) || 0) + 1)
        locationCounts.set(geo.locationName, (locationCounts.get(geo.locationName) || 0) + 1)
      }
    }
  }

  for (const [key, count] of combinedCounts) {
    const [allergen, location] = key.split('-')
    const allergenTotal = allergenCounts.get(allergen) || 0
    const locationTotal = locationCounts.get(location) || 0

    if (allergenTotal > 0 && locationTotal > 0) {
      const expected = (allergenTotal * locationTotal) / allergyHistories.length
      const correlation = (count - expected) / Math.sqrt(expected + 1)

      correlations.push({
        allergen,
        location,
        correlation: Math.round(correlation * 100) / 100,
        occurrences: count
      })
    }
  }

  correlations.sort((a, b) => Math.abs(b.correlation) - Math.abs(a.correlation))

  return { correlations: correlations.slice(0, 10) }
}

const analyzeTrends = (
  allergens: Allergen[],
  histories: AllergyHistory[]
): {
  trends: Array<{
    allergen: string
    trend: 'increasing' | 'decreasing' | 'stable'
    changeRate: number
  }>
  seasonalPatterns: Array<{
    allergen: string
    peakMonths: number[]
    severity: string
  }>
} => {
  const trends: Array<{
    allergen: string
    trend: 'increasing' | 'decreasing' | 'stable'
    changeRate: number
  }> = []

  const seasonalPatterns: Array<{
    allergen: string
    peakMonths: number[]
    severity: string
  }> = []

  const allergenGroups = new Map<string, Allergen[]>()
  for (const allergen of allergens) {
    if (!allergenGroups.has(allergen.name)) {
      allergenGroups.set(allergen.name, [])
    }
    allergenGroups.get(allergen.name)!.push(allergen)
  }

  for (const [allergenName, allergenList] of allergenGroups) {
    const sortedByTime = [...allergenList].sort((a, b) => a.timestamp - b.timestamp)

    if (sortedByTime.length > 5) {
      const firstHalf = sortedByTime.slice(0, Math.floor(sortedByTime.length / 2))
      const secondHalf = sortedByTime.slice(Math.floor(sortedByTime.length / 2))

      const avgFirst = firstHalf.reduce((sum, a) => sum + a.concentration, 0) / firstHalf.length
      const avgSecond = secondHalf.reduce((sum, a) => sum + a.concentration, 0) / secondHalf.length

      const changeRate = ((avgSecond - avgFirst) / avgFirst) * 100

      let trend: 'increasing' | 'decreasing' | 'stable' = 'stable'
      if (changeRate > 10) trend = 'increasing'
      else if (changeRate < -10) trend = 'decreasing'

      trends.push({
        allergen: allergenName,
        trend,
        changeRate: Math.round(changeRate * 100) / 100
      })
    }

    const monthlyCounts = new Map<number, { count: number; severity: number }>()
    for (const history of histories) {
      if (history.allergenName === allergenName) {
        const month = new Date(history.timestamp).getMonth()
        const severityValue =
          history.severity === 'severe' ? 3 : history.severity === 'moderate' ? 2 : 1

        if (!monthlyCounts.has(month)) {
          monthlyCounts.set(month, { count: 0, severity: 0 })
        }
        const data = monthlyCounts.get(month)!
        data.count++
        data.severity += severityValue
      }
    }

    if (monthlyCounts.size > 0) {
      const sortedMonths = Array.from(monthlyCounts.entries()).sort(
        (a, b) => b[1].severity - a[1].severity
      )
      const peakMonths = sortedMonths.slice(0, 3).map(([month]) => month + 1)
      const avgSeverity = sortedMonths[0][1].severity / sortedMonths[0][1].count

      seasonalPatterns.push({
        allergen: allergenName,
        peakMonths,
        severity: avgSeverity > 2.5 ? '高' : avgSeverity > 1.5 ? '中' : '低'
      })
    }
  }

  return { trends, seasonalPatterns }
}

self.onmessage = function (e: MessageEvent<WorkerMessage>) {
  const { type, payload } = e.data

  try {
    let result: any

    switch (type) {
      case 'predict':
        result = predictRisk(payload as PredictionContext)
        break
      case 'correlate':
        result = correlateData(payload.allergyHistories, payload.geographicData)
        break
      case 'analyze':
        result = analyzeTrends(payload.allergens, payload.histories)
        break
      default:
        throw new Error(`Unknown message type: ${type}`)
    }

    self.postMessage({
      type,
      success: true,
      data: result
    } as WorkerResult)
  } catch (error) {
    self.postMessage({
      type,
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error'
    } as WorkerResult)
  }
}
