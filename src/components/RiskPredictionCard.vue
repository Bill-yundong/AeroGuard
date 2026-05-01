<template>
  <Motion
    :initial="{ opacity: 0, scale: 0.9 }"
    :animate="{ opacity: 1, scale: 1 }"
    :transition="{ duration: 0.5 }"
    class="risk-card"
    :class="riskLevel"
  >
    <div class="risk-header">
      <h3 class="risk-title">当前风险评估</h3>
      <span class="confidence-badge">置信度: {{ confidence }}%</span>
    </div>

    <div class="risk-display">
      <div class="risk-circle-container">
        <svg class="risk-circle" viewBox="0 0 120 120">
          <defs>
            <linearGradient id="riskGradient" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" :stop-color="getGradientColors(riskLevel).start" />
              <stop offset="100%" :stop-color="getGradientColors(riskLevel).end" />
            </linearGradient>
          </defs>
          <circle cx="60" cy="60" r="50" fill="none" stroke="#f0f0f0" stroke-width="8" />
          <Motion
            as="circle"
            cx="60"
            cy="60"
            r="50"
            fill="none"
            stroke="url(#riskGradient)"
            stroke-width="8"
            stroke-linecap="round"
            :style="{
              strokeDasharray: 314.16,
              strokeDashoffset: 314.16,
              transform: 'rotate(-90deg)',
              transformOrigin: '60px 60px'
            }"
            :animate="{
              strokeDashoffset: 314.16 - (overallRisk / 100) * 314.16
            }"
            :transition="{ duration: 1.5, delay: 0.3 }"
          />
        </svg>
        <div class="risk-value-container">
          <Motion
            class="risk-value"
            :initial="{ opacity: 0 }"
            :animate="{ opacity: 1 }"
            :transition="{ duration: 0.5, delay: 0.8 }"
          >
            {{ Math.round(overallRisk) }}
          </Motion>
          <span class="risk-unit">分</span>
        </div>
      </div>

      <div class="risk-info">
        <Motion
          class="risk-level-badge"
          :class="riskLevel"
          :initial="{ scale: 0 }"
          :animate="{ scale: 1 }"
          :transition="{ duration: 0.6, delay: 0.5 }"
        >
          {{ getRiskLevelLabel(riskLevel) }}
        </Motion>
        <p class="risk-description">
          {{ getRiskDescription(riskLevel) }}
        </p>
      </div>
    </div>

    <div class="factors-section" v-if="factors && factors.length > 0">
      <h4 class="factors-title">主要风险因素</h4>
      <div class="factors-list">
        <Motion
          v-for="(factor, index) in displayFactors"
          :key="factor.name"
          :initial="{ opacity: 0, x: -20 }"
          :animate="{ opacity: 1, x: 0 }"
          :transition="{ duration: 0.4, delay: 1 + index * 0.1 }"
          class="factor-item"
        >
          <div class="factor-info">
            <span class="factor-name">{{ factor.name }}</span>
            <span class="factor-contribution"
              >+{{ factor.contribution.toFixed(1) }} 分</span
            >
          </div>
          <div class="factor-bar-container">
            <div
              class="factor-bar"
              :style="{ width: `${Math.min(100, (factor.contribution / maxFactorContribution) * 100)}%` }"
            ></div>
          </div>
          <p class="factor-desc">{{ factor.description }}</p>
        </Motion>
      </div>
    </div>

    <div class="recommendations-section" v-if="recommendations && recommendations.length > 0">
      <h4 class="recommendations-title">健康建议</h4>
      <ul class="recommendations-list">
        <Motion
          v-for="(rec, index) in recommendations"
          :key="index"
          :initial="{ opacity: 0, y: 10 }"
          :animate="{ opacity: 1, y: 0 }"
          :transition="{ duration: 0.3, delay: 1.5 + index * 0.1 }"
          class="recommendation-item"
        >
          <span class="rec-icon">💡</span>
          {{ rec }}
        </Motion>
      </ul>
    </div>

    <div class="update-time">
      更新时间: {{ formattedTime }}
    </div>
  </Motion>
</template>

<script setup lang="ts">
import { Motion } from '@motionone/vue'
import { computed } from 'vue'
import type { RiskFactor } from '@/types'

interface Props {
  overallRisk: number
  riskLevel: 'low' | 'medium' | 'high'
  factors?: RiskFactor[]
  recommendations?: string[]
  confidence: number
  timestamp: number
}

const props = defineProps<Props>()

const displayFactors = computed(() => {
  return (props.factors || []).slice(0, 5)
})

const maxFactorContribution = computed(() => {
  if (displayFactors.value.length === 0) return 1
  return Math.max(...displayFactors.value.map((f) => f.contribution), 1)
})

const formattedTime = computed(() => {
  return new Date(props.timestamp).toLocaleString('zh-CN')
})

const getRiskLevelLabel = (level: string): string => {
  const labels: Record<string, string> = {
    low: '低风险',
    medium: '中风险',
    high: '高风险'
  }
  return labels[level] || '未知'
}

const getRiskDescription = (level: string): string => {
  const descriptions: Record<string, string> = {
    low: '当前环境过敏原水平较低，过敏风险可控。',
    medium: '存在一定过敏风险，建议注意防护并关注症状变化。',
    high: '过敏风险较高，请采取充分防护措施并避免接触过敏原。'
  }
  return descriptions[level] || '未知风险等级'
}

const getGradientColors = (level: string): { start: string; end: string } => {
  const colors: Record<string, { start: string; end: string }> = {
    low: { start: '#84fab0', end: '#8fd3f4' },
    medium: { start: '#fa709a', end: '#fee140' },
    high: { start: '#f5576c', end: '#f093fb' }
  }
  return colors[level] || colors.low
}
</script>

<style scoped>
.risk-card {
  background: white;
  border-radius: 24px;
  padding: 32px;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.15);
  position: relative;
  overflow: hidden;
}

.risk-card::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 4px;
}

.risk-card.low::before {
  background: linear-gradient(90deg, #84fab0 0%, #8fd3f4 100%);
}

.risk-card.medium::before {
  background: linear-gradient(90deg, #fa709a 0%, #fee140 100%);
}

.risk-card.high::before {
  background: linear-gradient(90deg, #f5576c 0%, #f093fb 100%);
}

.risk-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 24px;
}

.risk-title {
  font-size: 1.25rem;
  font-weight: 700;
  color: #333;
  margin: 0;
}

.confidence-badge {
  font-size: 0.85rem;
  color: #666;
  background: #f5f5f5;
  padding: 6px 12px;
  border-radius: 20px;
}

.risk-display {
  display: flex;
  align-items: center;
  gap: 32px;
  margin-bottom: 32px;
}

.risk-circle-container {
  position: relative;
  width: 120px;
  height: 120px;
  flex-shrink: 0;
}

.risk-circle {
  width: 100%;
  height: 100%;
}

.risk-value-container {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  text-align: center;
}

.risk-value {
  font-size: 2.5rem;
  font-weight: 800;
  line-height: 1;
}

.risk-card.low .risk-value {
  background: linear-gradient(135deg, #2e7d32 0%, #1565c0 100%);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
}

.risk-card.medium .risk-value {
  background: linear-gradient(135deg, #e65100 0%, #f9a825 100%);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
}

.risk-card.high .risk-value {
  background: linear-gradient(135deg, #c62828 0%, #7b1fa2 100%);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
}

.risk-unit {
  font-size: 0.9rem;
  color: #999;
  font-weight: 500;
}

.risk-info {
  flex: 1;
}

.risk-level-badge {
  display: inline-block;
  font-size: 1.1rem;
  font-weight: 700;
  padding: 8px 20px;
  border-radius: 24px;
  margin-bottom: 12px;
}

.risk-level-badge.low {
  background: linear-gradient(135deg, #e8f5e9 0%, #e3f2fd 100%);
  color: #2e7d32;
}

.risk-level-badge.medium {
  background: linear-gradient(135deg, #fff3e0 0%, #fffde7 100%);
  color: #e65100;
}

.risk-level-badge.high {
  background: linear-gradient(135deg, #ffebee 0%, #f3e5f5 100%);
  color: #c62828;
}

.risk-description {
  color: #666;
  font-size: 0.95rem;
  line-height: 1.6;
  margin: 0;
}

.factors-section,
.recommendations-section {
  margin-top: 24px;
  padding-top: 24px;
  border-top: 1px solid #f0f0f0;
}

.factors-title,
.recommendations-title {
  font-size: 1rem;
  font-weight: 600;
  color: #333;
  margin-bottom: 16px;
}

.factors-list {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.factor-item {
  padding: 16px;
  background: #fafafa;
  border-radius: 12px;
}

.factor-info {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 8px;
}

.factor-name {
  font-weight: 600;
  color: #333;
}

.factor-contribution {
  font-size: 0.85rem;
  font-weight: 600;
  color: #e65100;
}

.factor-bar-container {
  height: 6px;
  background: #e0e0e0;
  border-radius: 3px;
  overflow: hidden;
  margin-bottom: 8px;
}

.factor-bar {
  height: 100%;
  background: linear-gradient(90deg, #667eea 0%, #764ba2 100%);
  border-radius: 3px;
}

.factor-desc {
  font-size: 0.85rem;
  color: #666;
  margin: 0;
  line-height: 1.4;
}

.recommendations-list {
  list-style: none;
  padding: 0;
  margin: 0;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.recommendation-item {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  padding: 12px 16px;
  background: #f8f9ff;
  border-radius: 10px;
  font-size: 0.9rem;
  color: #333;
  line-height: 1.5;
}

.rec-icon {
  flex-shrink: 0;
  font-size: 1.1rem;
}

.update-time {
  margin-top: 20px;
  padding-top: 16px;
  border-top: 1px solid #f0f0f0;
  font-size: 0.85rem;
  color: #999;
  text-align: right;
}
</style>
