<template>
  <div class="alert-view">
    <Navigation />

    <div class="content-wrapper">
      <Motion
        :initial="{ opacity: 0, y: 20 }"
        :animate="{ opacity: 1, y: 0 }"
        :transition="{ duration: 0.5 }"
        class="page-header"
      >
        <h1 class="page-title">风险预警中心</h1>
        <p class="page-subtitle">实时监测并预警潜在的健康风险</p>
      </Motion>

      <div class="alert-content">
        <div class="prediction-section" v-if="store.riskPrediction">
          <RiskPredictionCard
            :overall-risk="store.riskPrediction.overallRisk"
            :risk-level="store.riskPrediction.riskLevel"
            :factors="store.riskPrediction.factors"
            :recommendations="store.riskPrediction.recommendations"
            :confidence="store.riskPrediction.confidence"
            :timestamp="store.riskPrediction.timestamp"
          />
        </div>

        <div class="no-prediction" v-else>
          <Motion
            :initial="{ opacity: 0, scale: 0.9 }"
            :animate="{ opacity: 1, scale: 1 }"
            :transition="{ duration: 0.5 }"
            class="empty-card"
          >
            <span class="empty-icon">🔍</span>
            <h3>暂无风险预测数据</h3>
            <p>请返回首页点击"生成模拟数据"或"重新计算风险"来获取风险预测</p>
            <RouterLink to="/" class="btn btn-primary">
              前往首页
            </RouterLink>
          </Motion>
        </div>

        <div class="high-risk-section" v-if="store.highRiskAllergens.length > 0">
          <Motion
            :initial="{ opacity: 0, y: 20 }"
            :animate="{ opacity: 1, y: 0 }"
            :transition="{ duration: 0.5, delay: 0.2 }"
            class="section-header"
          >
            <span class="alert-icon">🚨</span>
            <h2 class="section-title">高风险过敏原</h2>
          </Motion>

          <div class="high-risk-list">
            <Motion
              v-for="(allergen, index) in store.highRiskAllergens"
              :key="allergen.id"
              :initial="{ opacity: 0, x: -30 }"
              :animate="{ opacity: 1, x: 0 }"
              :transition="{ duration: 0.4, delay: 0.3 + index * 0.1 }"
              class="high-risk-card"
            >
              <div class="risk-card-header">
                <span class="allergen-icon" :class="allergen.type">
                  {{ getTypeIcon(allergen.type) }}
                </span>
                <div class="allergen-info">
                  <h3 class="allergen-name">{{ allergen.name }}</h3>
                  <span class="allergen-type">{{ getTypeLabel(allergen.type) }}</span>
                </div>
                <span class="risk-badge high">高风险</span>
              </div>

              <div class="risk-details">
                <div class="detail-item">
                  <span class="detail-label">当前浓度</span>
                  <span class="detail-value">{{ allergen.concentration.toFixed(2) }} {{ allergen.unit }}</span>
                </div>
                <div class="detail-item">
                  <span class="detail-label">更新时间</span>
                  <span class="detail-value">{{ formatTime(allergen.timestamp) }}</span>
                </div>
              </div>

              <div class="warning-message">
                <span class="warning-icon">⚠️</span>
                <span>建议避免接触此过敏原，外出请佩戴口罩</span>
              </div>
            </Motion>
          </div>
        </div>

        <div class="prediction-history" v-if="recentPredictions.length > 0">
          <Motion
            :initial="{ opacity: 0, y: 20 }"
            :animate="{ opacity: 1, y: 0 }"
            :transition="{ duration: 0.5, delay: 0.4 }"
            class="section-header"
          >
            <span class="history-icon">📊</span>
            <h2 class="section-title">预测历史</h2>
          </Motion>

          <div class="history-list">
            <Motion
              v-for="(prediction, index) in recentPredictions"
              :key="prediction.id"
              :initial="{ opacity: 0, y: 20 }"
              :animate="{ opacity: 1, y: 0 }"
              :transition="{ duration: 0.4, delay: 0.5 + index * 0.05 }"
              class="history-item"
              :class="prediction.riskLevel"
            >
              <div class="history-risk">
                <span class="history-score">{{ Math.round(prediction.overallRisk) }}</span>
                <span class="history-unit">分</span>
              </div>
              <div class="history-info">
                <span class="history-level" :class="prediction.riskLevel">
                  {{ getRiskLevelLabel(prediction.riskLevel) }}
                </span>
                <span class="history-time">{{ formatTime(prediction.timestamp) }}</span>
              </div>
              <div class="history-confidence">
                置信度: {{ prediction.confidence }}%
              </div>
            </Motion>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { Motion } from '@motionone/vue'
import { useMainStore } from '@/stores/main'
import Navigation from '@/components/Navigation.vue'
import RiskPredictionCard from '@/components/RiskPredictionCard.vue'
import type { RiskPrediction } from '@/types'

const store = useMainStore()

const recentPredictions = computed((): RiskPrediction[] => {
  if (store.riskPrediction) {
    return [store.riskPrediction]
  }
  return []
})

const getTypeIcon = (type: string): string => {
  const icons: Record<string, string> = {
    pollen: '🌸',
    mold: '🍄',
    dust: '🧹',
    chemical: '⚗️'
  }
  return icons[type] || '🔬'
}

const getTypeLabel = (type: string): string => {
  const labels: Record<string, string> = {
    pollen: '花粉类',
    mold: '霉菌类',
    dust: '尘螨类',
    chemical: '化学物质'
  }
  return labels[type] || type
}

const getRiskLevelLabel = (level: string): string => {
  const labels: Record<string, string> = {
    low: '低风险',
    medium: '中风险',
    high: '高风险'
  }
  return labels[level] || '未知'
}

const formatTime = (timestamp: number): string => {
  return new Date(timestamp).toLocaleString('zh-CN')
}

onMounted(async () => {
  await store.init()
})
</script>

<style scoped>
.alert-view {
  min-height: 100vh;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
}

.content-wrapper {
  max-width: 1200px;
  margin: 0 auto;
  padding: 20px;
}

.page-header {
  text-align: center;
  margin-bottom: 40px;
}

.page-title {
  font-size: 2.2rem;
  font-weight: 800;
  color: white;
  margin-bottom: 12px;
  text-shadow: 0 2px 10px rgba(0, 0, 0, 0.2);
}

.page-subtitle {
  font-size: 1.1rem;
  color: rgba(255, 255, 255, 0.9);
}

.alert-content {
  display: flex;
  flex-direction: column;
  gap: 32px;
}

.no-prediction {
  display: flex;
  justify-content: center;
}

.empty-card {
  background: white;
  border-radius: 20px;
  padding: 48px;
  text-align: center;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.15);
}

.empty-icon {
  font-size: 4rem;
  margin-bottom: 20px;
  display: block;
}

.empty-card h3 {
  font-size: 1.5rem;
  color: #333;
  margin-bottom: 12px;
}

.empty-card p {
  color: #666;
  margin-bottom: 24px;
  line-height: 1.6;
}

.section-header {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 20px;
}

.alert-icon,
.history-icon {
  font-size: 1.5rem;
}

.section-title {
  font-size: 1.4rem;
  font-weight: 700;
  color: white;
  text-shadow: 0 2px 10px rgba(0, 0, 0, 0.2);
}

.high-risk-list {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(350px, 1fr));
  gap: 20px;
}

.high-risk-card {
  background: white;
  border-radius: 16px;
  padding: 24px;
  box-shadow: 0 10px 40px rgba(0, 0, 0, 0.1);
  border-left: 4px solid #f5576c;
}

.risk-card-header {
  display: flex;
  align-items: center;
  gap: 16px;
  margin-bottom: 20px;
}

.allergen-icon {
  width: 48px;
  height: 48px;
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 1.5rem;
}

.allergen-icon.pollen {
  background: #e8f5e9;
}

.allergen-icon.mold {
  background: #e3f2fd;
}

.allergen-icon.dust {
  background: #fff3e0;
}

.allergen-icon.chemical {
  background: #fce4ec;
}

.allergen-info {
  flex: 1;
}

.allergen-name {
  font-size: 1.1rem;
  font-weight: 700;
  color: #333;
  margin: 0;
}

.allergen-type {
  font-size: 0.85rem;
  color: #999;
}

.risk-badge {
  font-size: 0.85rem;
  font-weight: 600;
  padding: 6px 14px;
  border-radius: 20px;
}

.risk-badge.high {
  background: linear-gradient(135deg, #f5576c 0%, #f093fb 100%);
  color: white;
}

.risk-details {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 16px;
  margin-bottom: 16px;
}

.detail-item {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.detail-label {
  font-size: 0.8rem;
  color: #999;
}

.detail-value {
  font-size: 1rem;
  font-weight: 600;
  color: #333;
}

.warning-message {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 12px;
  background: #fff3e0;
  border-radius: 8px;
  font-size: 0.9rem;
  color: #e65100;
}

.warning-icon {
  font-size: 1.1rem;
}

.history-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.history-item {
  background: white;
  border-radius: 12px;
  padding: 20px;
  display: flex;
  align-items: center;
  gap: 20px;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.08);
  border-left: 4px solid;
}

.history-item.low {
  border-left-color: #84fab0;
}

.history-item.medium {
  border-left-color: #fa709a;
}

.history-item.high {
  border-left-color: #f5576c;
}

.history-risk {
  display: flex;
  align-items: baseline;
  gap: 4px;
}

.history-score {
  font-size: 2rem;
  font-weight: 800;
}

.history-item.low .history-score {
  color: #2e7d32;
}

.history-item.medium .history-score {
  color: #e65100;
}

.history-item.high .history-score {
  color: #c62828;
}

.history-unit {
  font-size: 0.9rem;
  color: #999;
}

.history-info {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.history-level {
  font-size: 1rem;
  font-weight: 600;
}

.history-level.low {
  color: #2e7d32;
}

.history-level.medium {
  color: #e65100;
}

.history-level.high {
  color: #c62828;
}

.history-time {
  font-size: 0.85rem;
  color: #999;
}

.history-confidence {
  font-size: 0.9rem;
  color: #666;
  font-weight: 500;
}

@media (max-width: 768px) {
  .page-title {
    font-size: 1.8rem;
  }

  .high-risk-list {
    grid-template-columns: 1fr;
  }

  .history-item {
    flex-direction: column;
    align-items: flex-start;
    gap: 12px;
  }
}
</style>
