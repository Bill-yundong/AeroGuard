<template>
  <div class="home-view">
    <Navigation />

    <div class="content-wrapper">
      <div class="hero-section">
        <Motion
          :initial="{ opacity: 0, y: 30 }"
          :animate="{ opacity: 1, y: 0 }"
          :transition="{ duration: 0.6 }"
          class="hero-content"
        >
          <h1 class="hero-title">
            智能健康预警系统
          </h1>
          <p class="hero-subtitle">
            通过环境因子建模，为您提供精准的个体健康风险预警
          </p>
        </Motion>

        <div class="quick-stats" v-if="!store.isLoading">
          <Motion
            v-for="(stat, index) in quickStats"
            :key="stat.label"
            :initial="{ opacity: 0, scale: 0.8 }"
            :animate="{ opacity: 1, scale: 1 }"
            :transition="{ duration: 0.5, delay: 0.3 + index * 0.1 }"
            class="stat-card"
            :class="stat.type"
          >
            <span class="stat-icon">{{ stat.icon }}</span>
            <span class="stat-value">{{ stat.value }}</span>
            <span class="stat-label">{{ stat.label }}</span>
          </Motion>
        </div>
      </div>

      <div class="main-content">
        <div class="content-grid">
          <div class="left-section">
            <AllergenGradient
              :allergens="store.currentAllergens"
              :is-loading="store.isLoading"
            />
          </div>

          <div class="right-section">
            <RiskPredictionCard
              v-if="store.riskPrediction"
              :overall-risk="store.riskPrediction.overallRisk"
              :risk-level="store.riskPrediction.riskLevel"
              :factors="store.riskPrediction.factors"
              :recommendations="store.riskPrediction.recommendations"
              :confidence="store.riskPrediction.confidence"
              :timestamp="store.riskPrediction.timestamp"
            />

            <div class="location-info" v-if="store.currentLocation">
              <Motion
                :initial="{ opacity: 0, y: 20 }"
                :animate="{ opacity: 1, y: 0 }"
                :transition="{ duration: 0.5, delay: 0.8 }"
                class="location-card"
              >
                <div class="location-header">
                  <span class="location-icon">📍</span>
                  <span class="location-name">{{ store.currentLocation.name }}</span>
                </div>
                <div class="location-coords">
                  {{ store.currentLocation.latitude.toFixed(4) }}°N, 
                  {{ store.currentLocation.longitude.toFixed(4) }}°E
                </div>
              </Motion>
            </div>

            <div class="action-buttons">
              <button class="btn btn-primary action-btn" @click="runPrediction">
                <span class="btn-icon">🔮</span>
                重新计算风险
              </button>
              <button class="btn btn-secondary action-btn" @click="generateMockData">
                <span class="btn-icon">📊</span>
                生成模拟数据
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { Motion } from '@motionone/vue'
import { useMainStore } from '@/stores/main'
import Navigation from '@/components/Navigation.vue'
import AllergenGradient from '@/components/AllergenGradient.vue'
import RiskPredictionCard from '@/components/RiskPredictionCard.vue'
import RiskPredictionWorker from '../workers/riskPrediction.worker.ts?worker'
import type {
  UserProfile,
  Allergen,
  AllergyHistory,
  GeographicData,
  RiskPrediction
} from '@/types'

const store = useMainStore()
const isCalculating = ref(false)

const quickStats = computed(() => {
  return [
    {
      icon: '🌡️',
      value: store.currentAllergens.length,
      label: '监测过敏原',
      type: 'info'
    },
    {
      icon: store.overallRiskLevel === 'high' ? '🚨' : store.overallRiskLevel === 'medium' ? '⚠️' : '✅',
      value: store.overallRiskLevel === 'low' ? '低' : store.overallRiskLevel === 'medium' ? '中' : '高',
      label: '当前风险',
      type: store.overallRiskLevel
    },
    {
      icon: '📋',
      value: store.allergyHistories.length,
      label: '历史记录',
      type: 'info'
    }
  ]
})

const generateMockData = async () => {
  const mockProfile: UserProfile = {
    id: 'user-001',
    name: '测试用户',
    age: 30,
    knownAllergies: ['花粉', '尘螨'],
    sensitivityLevel: 'medium',
    createdAt: Date.now(),
    updatedAt: Date.now()
  }

  const mockAllergens: Allergen[] = [
    {
      id: 'allergen-001',
      name: '豚草花粉',
      type: 'pollen',
      concentration: 75.5,
      unit: 'pollen/m³',
      riskLevel: 'high',
      timestamp: Date.now()
    },
    {
      id: 'allergen-002',
      name: '尘螨',
      type: 'dust',
      concentration: 42.3,
      unit: 'μg/m³',
      riskLevel: 'medium',
      timestamp: Date.now()
    },
    {
      id: 'allergen-003',
      name: '霉菌孢子',
      type: 'mold',
      concentration: 18.7,
      unit: 'spores/m³',
      riskLevel: 'low',
      timestamp: Date.now()
    },
    {
      id: 'allergen-004',
      name: 'PM2.5',
      type: 'chemical',
      concentration: 55.2,
      unit: 'μg/m³',
      riskLevel: 'medium',
      timestamp: Date.now()
    },
    {
      id: 'allergen-005',
      name: '桦树花粉',
      type: 'pollen',
      concentration: 28.9,
      unit: 'pollen/m³',
      riskLevel: 'low',
      timestamp: Date.now()
    }
  ]

  const mockHistory: AllergyHistory[] = [
    {
      id: 'history-001',
      allergenId: 'allergen-001',
      allergenName: '豚草花粉',
      severity: 'moderate',
      symptoms: ['打喷嚏', '流鼻涕', '眼睛发痒'],
      location: { latitude: 39.9042, longitude: 116.4074 },
      timestamp: Date.now() - 86400000 * 2,
      notes: '春季花粉高峰期'
    },
    {
      id: 'history-002',
      allergenId: 'allergen-002',
      allergenName: '尘螨',
      severity: 'mild',
      symptoms: ['鼻塞', '轻微咳嗽'],
      location: { latitude: 39.9142, longitude: 116.4174 },
      timestamp: Date.now() - 86400000 * 5
    }
  ]

  const mockGeographic: GeographicData[] = [
    {
      id: 'geo-001',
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
      timestamp: Date.now()
    },
    {
      id: 'geo-002',
      latitude: 39.8042,
      longitude: 116.5074,
      locationName: '北京市通州区',
      allergenIndex: {
        overallScore: 45,
        pollenScore: 50,
        moldScore: 35,
        dustScore: 40,
        chemicalScore: 55
      },
      timestamp: Date.now() - 3600000
    }
  ]

  await store.setUserProfile(mockProfile)
  for (const allergen of mockAllergens) {
    await store.addAllergen(allergen)
  }
  for (const history of mockHistory) {
    await store.addAllergyHistory(history)
  }
  for (const geo of mockGeographic) {
    await store.addGeographicData(geo)
  }

  await runPrediction()
}

const runPrediction = async () => {
  if (!store.userProfile) {
    alert('请先设置用户资料。您可以点击"生成模拟数据"来创建测试数据。')
    return
  }

  isCalculating.value = true

  try {
    const worker = new RiskPredictionWorker()

    const message = {
      type: 'predict',
      payload: {
        userProfile: store.userProfile,
        currentAllergens: store.currentAllergens,
        allergyHistories: store.allergyHistories,
        geographicData: store.geographicData
      }
    }

    worker.postMessage(message)

    worker.onmessage = (e) => {
      const result = e.data
      if (result.success) {
        const prediction = result.data as RiskPrediction
        store.setRiskPrediction(prediction)
        console.log('风险预测完成:', prediction)
      } else {
        console.error('Worker error:', result.error)
        alert('风险预测失败: ' + result.error)
      }
      worker.terminate()
      isCalculating.value = false
    }

    worker.onerror = (error) => {
      console.error('Worker error:', error)
      alert('风险预测执行出错')
      worker.terminate()
      isCalculating.value = false
    }
  } catch (error) {
    console.error('Failed to create worker:', error)
    alert('创建 Worker 失败: ' + (error instanceof Error ? error.message : '未知错误'))
    isCalculating.value = false
  }
}

onMounted(async () => {
  await store.init()
})
</script>

<style scoped>
.home-view {
  min-height: 100vh;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
}

.content-wrapper {
  max-width: 1400px;
  margin: 0 auto;
  padding: 20px;
}

.hero-section {
  text-align: center;
  margin-bottom: 40px;
}

.hero-title {
  font-size: 2.5rem;
  font-weight: 800;
  color: white;
  margin-bottom: 16px;
  text-shadow: 0 2px 10px rgba(0, 0, 0, 0.2);
}

.hero-subtitle {
  font-size: 1.2rem;
  color: rgba(255, 255, 255, 0.9);
  margin-bottom: 32px;
}

.quick-stats {
  display: flex;
  justify-content: center;
  gap: 24px;
  flex-wrap: wrap;
}

.stat-card {
  background: rgba(255, 255, 255, 0.95);
  border-radius: 16px;
  padding: 24px 32px;
  text-align: center;
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.15);
  min-width: 160px;
}

.stat-icon {
  font-size: 2rem;
  margin-bottom: 8px;
}

.stat-value {
  display: block;
  font-size: 1.8rem;
  font-weight: 800;
  margin-bottom: 4px;
}

.stat-card.high .stat-value {
  color: #c62828;
}

.stat-card.medium .stat-value {
  color: #e65100;
}

.stat-card.low .stat-value {
  color: #2e7d32;
}

.stat-card.info .stat-value {
  color: #1565c0;
}

.stat-label {
  font-size: 0.9rem;
  color: #666;
  font-weight: 500;
}

.content-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 24px;
}

@media (max-width: 1024px) {
  .content-grid {
    grid-template-columns: 1fr;
  }
}

.right-section {
  display: flex;
  flex-direction: column;
  gap: 24px;
}

.location-card {
  background: white;
  border-radius: 16px;
  padding: 20px;
  box-shadow: 0 10px 40px rgba(0, 0, 0, 0.1);
}

.location-header {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 8px;
}

.location-icon {
  font-size: 1.3rem;
}

.location-name {
  font-size: 1.1rem;
  font-weight: 600;
  color: #333;
}

.location-coords {
  font-size: 0.85rem;
  color: #999;
  font-family: 'SF Mono', Monaco, monospace;
}

.action-buttons {
  display: flex;
  gap: 16px;
}

.action-btn {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 16px 24px;
  font-size: 1rem;
}

.btn-icon {
  font-size: 1.2rem;
}

@media (max-width: 768px) {
  .action-buttons {
    flex-direction: column;
  }

  .hero-title {
    font-size: 1.8rem;
  }

  .hero-subtitle {
    font-size: 1rem;
  }
}
</style>
