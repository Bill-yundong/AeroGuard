import type {
  UserProfile,
  Allergen,
  AllergyHistory,
  GeographicData,
  RiskPrediction
} from '@/types'

export const createMockUserProfile = (overrides?: Partial<UserProfile>): UserProfile => ({
  id: 'user-test-001',
  name: '测试用户',
  age: 30,
  knownAllergies: ['花粉', '尘螨'],
  sensitivityLevel: 'medium',
  createdAt: Date.now(),
  updatedAt: Date.now(),
  ...overrides
})

export const createMockAllergen = (overrides?: Partial<Allergen>): Allergen => ({
  id: `allergen-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
  name: '豚草花粉',
  type: 'pollen',
  concentration: 75.5,
  unit: 'pollen/m³',
  riskLevel: 'high',
  timestamp: Date.now(),
  ...overrides
})

export const createMockAllergyHistory = (overrides?: Partial<AllergyHistory>): AllergyHistory => ({
  id: `history-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
  allergenId: 'allergen-test-001',
  allergenName: '豚草花粉',
  severity: 'moderate',
  symptoms: ['打喷嚏', '流鼻涕', '眼睛发痒'],
  location: { latitude: 39.9042, longitude: 116.4074 },
  timestamp: Date.now() - 86400000,
  notes: '春季花粉高峰期',
  ...overrides
})

export const createMockGeographicData = (overrides?: Partial<GeographicData>): GeographicData => ({
  id: `geo-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
  latitude: 39.9042,
  longitude: 116.4074,
  locationName: '北京市朝阳区',
  allergenIndex: {
    overallScore: 65,
    pollenScore: 75,
    moldScore: 45,
    dustScore: 55,
    chemicalScore: 60
  },
  timestamp: Date.now(),
  ...overrides
})

export const createMockRiskPrediction = (overrides?: Partial<RiskPrediction>): RiskPrediction => ({
  id: `prediction-${Date.now()}`,
  overallRisk: 72.5,
  riskLevel: 'high',
  factors: [
    {
      name: '豚草花粉浓度',
      weight: 75.5,
      contribution: 151,
      description: '当前豚草花粉浓度为 75.5 pollen/m³，风险等级: high'
    }
  ],
  recommendations: [
    '建议尽量待在室内，关闭门窗以减少过敏原进入',
    '外出时请佩戴 N95 或更高等级的口罩'
  ],
  timestamp: Date.now(),
  confidence: 85,
  ...overrides
})

export const createMultipleAllergens = (count: number): Allergen[] => {
  const allergenTypes = [
    { name: '豚草花粉', type: 'pollen' as const, unit: 'pollen/m³' },
    { name: '尘螨', type: 'dust' as const, unit: 'μg/m³' },
    { name: '霉菌孢子', type: 'mold' as const, unit: 'spores/m³' },
    { name: 'PM2.5', type: 'chemical' as const, unit: 'μg/m³' },
    { name: '桦树花粉', type: 'pollen' as const, unit: 'pollen/m³' }
  ]

  return Array.from({ length: count }, (_, i) => {
    const type = allergenTypes[i % allergenTypes.length]
    const concentration = Math.random() * 100
    const riskLevel = concentration < 30 ? 'low' : concentration < 70 ? 'medium' : 'high'

    return createMockAllergen({
      id: `allergen-batch-${i}`,
      name: type.name,
      type: type.type,
      concentration,
      unit: type.unit,
      riskLevel
    })
  })
}

export const createMultipleAllergyHistories = (count: number): AllergyHistory[] => {
  const allergens = ['豚草花粉', '尘螨', '霉菌孢子', 'PM2.5', '桦树花粉']
  const severities: Array<'mild' | 'moderate' | 'severe'> = ['mild', 'moderate', 'severe']
  const symptomsOptions = [
    ['打喷嚏', '流鼻涕'],
    ['眼睛发痒', '鼻塞'],
    ['咳嗽', '喘息'],
    ['皮肤瘙痒', '红肿'],
    ['打喷嚏', '流鼻涕', '眼睛发痒', '鼻塞']
  ]

  return Array.from({ length: count }, (_, i) => {
    const allergen = allergens[i % allergens.length]
    const severity = severities[Math.floor(Math.random() * severities.length)]
    const symptoms = symptomsOptions[i % symptomsOptions.length]

    return createMockAllergyHistory({
      id: `history-batch-${i}`,
      allergenName: allergen,
      severity,
      symptoms,
      timestamp: Date.now() - i * 86400000,
      location: {
        latitude: 39.9042 + (Math.random() - 0.5) * 0.1,
        longitude: 116.4074 + (Math.random() - 0.5) * 0.1
      }
    })
  })
}

export const waitFor = (ms: number): Promise<void> => {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

export const generateTestReportHeader = (): string => {
  return `
╔══════════════════════════════════════════════════════════════════════════════╗
║                           AeroGuard 集成测试报告                               ║
║                           生成时间: ${new Date().toLocaleString('zh-CN').padEnd(38)}║
║                           测试框架: Vitest + JSDOM                               ║
╚══════════════════════════════════════════════════════════════════════════════╝
`
}

export const generateTestSection = (title: string, tests: Array<{
  name: string
  status: 'pass' | 'fail' | 'pending'
  duration?: number
  error?: string
}>): string => {
  const passed = tests.filter((t) => t.status === 'pass').length
  const failed = tests.filter((t) => t.status === 'fail').length
  const total = tests.length

  let output = `
┌─────────────────────────────────────────────────────────────────────────────────┐
│ ${title.padEnd(77)}│
├─────────────────────────────────────────────────────────────────────────────────┤
│  通过: ${passed.toString().padEnd(3)} | 失败: ${failed.toString().padEnd(3)} | 总计: ${total.toString().padEnd(3)} | 通过率: ${total > 0 ? ((passed / total) * 100).toFixed(1) : '0.0'}%${''.padEnd(30)}│
├─────────────────────────────────────────────────────────────────────────────────┤
`

  tests.forEach((test) => {
    const statusIcon = test.status === 'pass' ? '✓' : test.status === 'fail' ? '✗' : '○'
    const statusStr = test.status === 'pass' ? 'PASS' : test.status === 'fail' ? 'FAIL' : 'PEND'
    const durationStr = test.duration ? ` (${test.duration}ms)` : ''

    output += `│  ${statusIcon} [${statusStr}] ${test.name}${durationStr}${''.padEnd(70 - test.name.length - durationStr.length)}│\n`

    if (test.error) {
      const errorLines = test.error.split('\n')
      errorLines.forEach((line) => {
        const truncatedLine = line.length > 70 ? line.substring(0, 67) + '...' : line
        output += `│      ${truncatedLine}${''.padEnd(70 - truncatedLine.length - 6)}│\n`
      })
    }
  })

  output += `└─────────────────────────────────────────────────────────────────────────────────┘`
  return output
}
