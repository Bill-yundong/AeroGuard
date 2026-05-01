import { describe, it, expect } from 'vitest'
import {
  createMockUserProfile,
  createMockAllergen,
  createMockAllergyHistory,
  createMockGeographicData,
  createMultipleAllergens,
  createMultipleAllergyHistories
} from './testUtils'
import type {
  Allergen,
  UserProfile,
  AllergyHistory,
  GeographicData,
  RiskFactor
} from '@/types'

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

const predictRisk = (context: {
  userProfile: UserProfile
  currentAllergens: Allergen[]
  allergyHistories: AllergyHistory[]
  geographicData: GeographicData[]
}) => {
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

describe('风险预测算法 - 单元测试', () => {
  describe('calculateDistance 函数', () => {
    it('应该正确计算北京到上海的距离', () => {
      const beijing = { latitude: 39.9042, longitude: 116.4074 }
      const shanghai = { latitude: 31.2304, longitude: 121.4737 }

      const distance = calculateDistance(beijing.latitude, beijing.longitude, shanghai.latitude, shanghai.longitude)

      expect(distance).toBeGreaterThan(1000)
      expect(distance).toBeLessThan(1500)
    })

    it('相同点的距离应该为 0', () => {
      const distance = calculateDistance(39.9042, 116.4074, 39.9042, 116.4074)
      expect(distance).toBe(0)
    })
  })

  describe('calculateAllergenRisk 函数', () => {
    it('应该对已知过敏原应用更高的风险系数', () => {
      const userProfile = createMockUserProfile({ knownAllergies: ['豚草花粉'] })
      const knownAllergen = createMockAllergen({ name: '豚草花粉' })
      const unknownAllergen = createMockAllergen({ name: '桦树花粉' })

      const knownResult = calculateAllergenRisk(knownAllergen, userProfile)
      const unknownResult = calculateAllergenRisk(unknownAllergen, userProfile)

      expect(knownResult.risk).toBeGreaterThan(unknownResult.risk)
    })

    it('高敏感度用户应该有更高的风险', () => {
      const highSensitivityUser = createMockUserProfile({ sensitivityLevel: 'high' })
      const lowSensitivityUser = createMockUserProfile({ sensitivityLevel: 'low' })
      const allergen = createMockAllergen()

      const highResult = calculateAllergenRisk(allergen, highSensitivityUser)
      const lowResult = calculateAllergenRisk(allergen, lowSensitivityUser)

      expect(highResult.risk).toBeGreaterThan(lowResult.risk)
    })

    it('应该生成正确的风险因子描述', () => {
      const userProfile = createMockUserProfile()
      const allergen = createMockAllergen({
        name: '豚草花粉',
        concentration: 75.5,
        unit: 'pollen/m³',
        riskLevel: 'high'
      })

      const result = calculateAllergenRisk(allergen, userProfile)

      expect(result.factor.description).toContain('豚草花粉')
      expect(result.factor.description).toContain('75.5')
      expect(result.factor.description).toContain('pollen/m³')
      expect(result.factor.description).toContain('high')
    })
  })

  describe('calculateHistoryRisk 函数', () => {
    it('当没有历史记录时应该返回 0 风险', () => {
      const location = { latitude: 39.9042, longitude: 116.4074 }
      const result = calculateHistoryRisk([], location)

      expect(result.risk).toBe(0)
      expect(result.factors).toHaveLength(0)
    })

    it('应该考虑历史记录的严重程度', () => {
      const location = { latitude: 39.9042, longitude: 116.4074 }
      const severeHistory = createMockAllergyHistory({
        severity: 'severe',
        location
      })
      const mildHistory = createMockAllergyHistory({
        severity: 'mild',
        location
      })

      const severeResult = calculateHistoryRisk([severeHistory], location)
      const mildResult = calculateHistoryRisk([mildHistory], location)

      expect(severeResult.risk).toBeGreaterThan(mildResult.risk)
    })

    it('最近的历史记录应该有更高权重', () => {
      const location = { latitude: 39.9042, longitude: 116.4074 }
      const recentHistory = createMockAllergyHistory({
        timestamp: Date.now(),
        location
      })
      const oldHistory = createMockAllergyHistory({
        timestamp: Date.now() - 60 * 24 * 60 * 60 * 1000,
        location
      })

      const recentResult = calculateHistoryRisk([recentHistory], location)
      const oldResult = calculateHistoryRisk([oldHistory], location)

      expect(recentResult.risk).toBeGreaterThan(oldResult.risk)
    })
  })

  describe('calculateGeographicRisk 函数', () => {
    it('当没有地理数据时应该返回 0 风险', () => {
      const location = { latitude: 39.9042, longitude: 116.4074 }
      const result = calculateGeographicRisk([], location)

      expect(result.risk).toBe(0)
      expect(result.factors).toHaveLength(0)
    })

    it('应该忽略距离超过 100km 的地理数据', () => {
      const beijing = { latitude: 39.9042, longitude: 116.4074 }
      const shanghaiGeo = createMockGeographicData({
        latitude: 31.2304,
        longitude: 121.4737,
        locationName: '上海市'
      })
      const nearBeijingGeo = createMockGeographicData({
        latitude: 39.9042 + 0.01,
        longitude: 116.4074 + 0.01,
        locationName: '北京市中心'
      })

      const result = calculateGeographicRisk([shanghaiGeo, nearBeijingGeo], beijing)

      expect(result.factors).toHaveLength(1)
      expect(result.factors[0].name).toContain('北京市中心')
    })
  })

  describe('generateRecommendations 函数', () => {
    it('高风险时应该给出严格的防护建议', () => {
      const recommendations = generateRecommendations('high', [])

      expect(recommendations).toContain('建议尽量待在室内，关闭门窗以减少过敏原进入')
      expect(recommendations).toContain('外出时请佩戴 N95 或更高等级的口罩')
      expect(recommendations).toContain('确保随身携带过敏急救药物')
    })

    it('中风险时应该给出适度的防护建议', () => {
      const recommendations = generateRecommendations('medium', [])

      expect(recommendations).toContain('外出时可考虑佩戴普通医用口罩')
      expect(recommendations).toContain('注意观察身体状况，如有不适及时休息')
    })

    it('低风险时应该给出宽松的建议', () => {
      const recommendations = generateRecommendations('low', [])

      expect(recommendations).toContain('当前风险较低，可正常进行户外活动')
      expect(recommendations).toContain('建议定期监测过敏原水平，做好预防措施')
    })
  })

  describe('predictRisk 函数 - 集成测试', () => {
    it('应该正确计算综合风险评分', () => {
      const userProfile = createMockUserProfile({
        knownAllergies: ['豚草花粉'],
        sensitivityLevel: 'high'
      })
      const allergens = createMultipleAllergens(3)
      const histories = createMultipleAllergyHistories(2)
      const geoData = [createMockGeographicData()]

      const result = predictRisk({
        userProfile,
        currentAllergens: allergens,
        allergyHistories: histories,
        geographicData: geoData
      })

      expect(result.overallRisk).toBeGreaterThanOrEqual(0)
      expect(result.overallRisk).toBeLessThanOrEqual(100)
      expect(['low', 'medium', 'high']).toContain(result.riskLevel)
      expect(result.factors.length).toBeGreaterThan(0)
      expect(result.recommendations.length).toBeGreaterThan(0)
      expect(result.confidence).toBeGreaterThanOrEqual(50)
    })

    it('已知过敏原用户应该有更高的风险', () => {
      const allergens = [createMockAllergen({ name: '豚草花粉', concentration: 20 })]
      const geoData = []

      const knownAllergyUser = createMockUserProfile({
        knownAllergies: ['豚草花粉'],
        sensitivityLevel: 'medium',
        age: 25
      })
      const unknownAllergyUser = createMockUserProfile({
        knownAllergies: [],
        sensitivityLevel: 'medium',
        age: 25
      })

      const knownResult = predictRisk({
        userProfile: knownAllergyUser,
        currentAllergens: allergens,
        allergyHistories: [],
        geographicData: geoData
      })

      const unknownResult = predictRisk({
        userProfile: unknownAllergyUser,
        currentAllergens: allergens,
        allergyHistories: [],
        geographicData: geoData
      })

      expect(knownResult.overallRisk).toBeGreaterThan(unknownResult.overallRisk)
    })

    it('风险因子应该按贡献度降序排列', () => {
      const userProfile = createMockUserProfile()
      const highConcentrationAllergen = createMockAllergen({ concentration: 100 })
      const lowConcentrationAllergen = createMockAllergen({ concentration: 10 })

      const result = predictRisk({
        userProfile,
        currentAllergens: [highConcentrationAllergen, lowConcentrationAllergen],
        allergyHistories: [],
        geographicData: []
      })

      for (let i = 0; i < result.factors.length - 1; i++) {
        expect(result.factors[i].contribution).toBeGreaterThanOrEqual(result.factors[i + 1].contribution)
      }
    })
  })

  describe('correlateData 函数 - 关联分析测试', () => {
    it('应该能够分析过敏原与地理位置的相关性', () => {
      const histories = createMultipleAllergyHistories(5)
      const geoData = [
        createMockGeographicData({
          latitude: 39.9042,
          longitude: 116.4074,
          locationName: '北京市朝阳区'
        })
      ]

      const result = correlateData(histories, geoData)

      expect(result).toHaveProperty('correlations')
      expect(Array.isArray(result.correlations)).toBe(true)
    })

    it('当没有数据时应该返回空数组', () => {
      const result = correlateData([], [])
      expect(result.correlations).toHaveLength(0)
    })
  })
})

describe('风险预测边界条件测试', () => {
  it('空数据输入应该正确处理', () => {
    const userProfile = createMockUserProfile()

    const result = predictRisk({
      userProfile,
      currentAllergens: [],
      allergyHistories: [],
      geographicData: []
    })

    expect(result.overallRisk).toBe(0)
    expect(result.riskLevel).toBe('low')
  })

  it('极高浓度过敏原应该产生高风险', () => {
    const userProfile = createMockUserProfile()
    const extremeAllergen = createMockAllergen({
      concentration: 500,
      riskLevel: 'high'
    })

    const result = predictRisk({
      userProfile,
      currentAllergens: [extremeAllergen],
      allergyHistories: [],
      geographicData: []
    })

    expect(result.overallRisk).toBe(100)
    expect(result.riskLevel).toBe('high')
  })

  it('年龄因素应该影响风险计算', () => {
    const allergens = [createMockAllergen({ concentration: 50 })]

    const youngUser = createMockUserProfile({ age: 20 })
    const elderlyUser = createMockUserProfile({ age: 70 })

    const youngResult = predictRisk({
      userProfile: youngUser,
      currentAllergens: allergens,
      allergyHistories: [],
      geographicData: []
    })

    const elderlyResult = predictRisk({
      userProfile: elderlyUser,
      currentAllergens: allergens,
      allergyHistories: [],
      geographicData: []
    })

    expect(elderlyResult.overallRisk).toBeGreaterThan(youngResult.overallRisk)
  })
})
