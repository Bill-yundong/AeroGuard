<template>
  <div class="allergen-gradient-container">
    <Motion
      :initial="{ opacity: 0, y: 20 }"
      :animate="{ opacity: 1, y: 0 }"
      :transition="{ duration: 0.5 }"
      class="gradient-header"
    >
      <h3 class="gradient-title">过敏原浓度梯度监测</h3>
      <p class="gradient-subtitle">实时监测各类过敏原浓度变化</p>
    </Motion>

    <div class="gradient-bars">
      <Motion
        v-for="(allergen, index) in displayAllergens"
        :key="allergen.id"
        :initial="{ opacity: 0, x: -50 }"
        :animate="{ opacity: 1, x: 0 }"
        :transition="{ duration: 0.5, delay: index * 0.1 }"
        class="allergen-item"
      >
        <div class="allergen-info">
          <span class="allergen-name">{{ allergen.name }}</span>
          <span class="allergen-type" :class="allergen.type">
            {{ getTypeLabel(allergen.type) }}
          </span>
        </div>

        <div class="gradient-bar-container">
          <Motion
            class="gradient-bar"
            :class="allergen.riskLevel"
            :style="{
              background: getGradient(allergen.riskLevel),
              width: '0%'
            }"
            :animate="{
              width: `${Math.min(100, (allergen.concentration / maxConcentration) * 100)}%`
            }"
            :transition="{
              duration: 1.5,
              delay: index * 0.15
            }"
          >
            <Motion
              class="pulse-indicator"
              :animate="{
                scale: [1, 1.2, 1],
                opacity: [0.6, 1, 0.6]
              }"
              :transition="{
                duration: 2,
                repeat: Infinity,
                delay: index * 0.2
              }"
              v-if="allergen.riskLevel === 'high'"
            />
          </Motion>
        </div>

        <div class="allergen-stats">
          <Motion
            class="concentration-value"
            :initial="{ opacity: 0 }"
            :animate="{ opacity: 1 }"
            :transition="{ duration: 0.5, delay: index * 0.1 + 0.5 }"
          >
            {{ allergen.concentration.toFixed(2) }} <span class="unit">{{ allergen.unit }}</span>
          </Motion>
          <span class="risk-badge" :class="allergen.riskLevel">
            {{ getRiskLabel(allergen.riskLevel) }}
          </span>
        </div>
      </Motion>
    </div>

    <div class="legend" v-if="displayAllergens.length > 0">
      <div class="legend-item">
        <div class="legend-color low"></div>
        <span>低风险 (0-30)</span>
      </div>
      <div class="legend-item">
        <div class="legend-color medium"></div>
        <span>中风险 (30-70)</span>
      </div>
      <div class="legend-item">
        <div class="legend-color high"></div>
        <span>高风险 (70-100)</span>
      </div>
    </div>

    <div class="empty-state" v-else>
      <Motion
        :animate="{ rotate: 360 }"
        :transition="{ duration: 2, repeat: Infinity }"
        class="empty-icon"
        v-if="isLoading"
      >
        ⏳
      </Motion>
      <p v-else>暂无过敏原数据</p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { Motion } from '@motionone/vue'
import { computed } from 'vue'
import type { Allergen } from '@/types'

interface Props {
  allergens: Allergen[]
  isLoading?: boolean
}

const props = withDefaults(defineProps<Props>(), {
  isLoading: false
})

const displayAllergens = computed(() => {
  return [...props.allergens].sort((a, b) => b.concentration - a.concentration).slice(0, 8)
})

const maxConcentration = computed(() => {
  if (props.allergens.length === 0) return 100
  return Math.max(...props.allergens.map((a) => a.concentration), 100)
})

const getTypeLabel = (type: string): string => {
  const labels: Record<string, string> = {
    pollen: '花粉',
    mold: '霉菌',
    dust: '尘螨',
    chemical: '化学物质'
  }
  return labels[type] || type
}

const getRiskLabel = (level: string): string => {
  const labels: Record<string, string> = {
    low: '低风险',
    medium: '中风险',
    high: '高风险'
  }
  return labels[level] || level
}

const getGradient = (riskLevel: string): string => {
  const gradients: Record<string, string> = {
    low: 'linear-gradient(90deg, #84fab0 0%, #8fd3f4 100%)',
    medium: 'linear-gradient(90deg, #fa709a 0%, #fee140 100%)',
    high: 'linear-gradient(90deg, #f5576c 0%, #f093fb 100%)'
  }
  return gradients[riskLevel] || gradients.low
}
</script>

<style scoped>
.allergen-gradient-container {
  background: white;
  border-radius: 20px;
  padding: 24px;
  box-shadow: 0 10px 40px rgba(0, 0, 0, 0.1);
}

.gradient-header {
  text-align: center;
  margin-bottom: 32px;
}

.gradient-title {
  font-size: 1.5rem;
  font-weight: 700;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
  margin-bottom: 8px;
}

.gradient-subtitle {
  color: #666;
  font-size: 0.9rem;
}

.gradient-bars {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.allergen-item {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.allergen-info {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.allergen-name {
  font-weight: 600;
  color: #333;
  font-size: 1rem;
}

.allergen-type {
  font-size: 0.75rem;
  padding: 4px 12px;
  border-radius: 20px;
  font-weight: 500;
}

.allergen-type.pollen {
  background: #e8f5e9;
  color: #2e7d32;
}

.allergen-type.mold {
  background: #e3f2fd;
  color: #1565c0;
}

.allergen-type.dust {
  background: #fff3e0;
  color: #ef6c00;
}

.allergen-type.chemical {
  background: #fce4ec;
  color: #c2185b;
}

.gradient-bar-container {
  height: 24px;
  background: #f5f5f5;
  border-radius: 12px;
  overflow: hidden;
  position: relative;
}

.gradient-bar {
  height: 100%;
  border-radius: 12px;
  position: relative;
  min-width: 8px;
}

.pulse-indicator {
  position: absolute;
  right: 4px;
  top: 50%;
  transform: translateY(-50%);
  width: 12px;
  height: 12px;
  background: white;
  border-radius: 50%;
  box-shadow: 0 0 10px rgba(255, 255, 255, 0.8);
}

.allergen-stats {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.concentration-value {
  font-family: 'SF Mono', Monaco, monospace;
  font-size: 1.1rem;
  font-weight: 700;
  color: #333;
}

.concentration-value .unit {
  font-size: 0.8rem;
  color: #999;
  font-weight: 400;
}

.risk-badge {
  font-size: 0.85rem;
  padding: 6px 16px;
  border-radius: 20px;
  font-weight: 600;
}

.risk-badge.low {
  background: linear-gradient(135deg, #84fab0 0%, #8fd3f4 100%);
  color: #1b5e20;
}

.risk-badge.medium {
  background: linear-gradient(135deg, #fa709a 0%, #fee140 100%);
  color: #e65100;
}

.risk-badge.high {
  background: linear-gradient(135deg, #f5576c 0%, #f093fb 100%);
  color: white;
}

.legend {
  display: flex;
  justify-content: center;
  gap: 24px;
  margin-top: 32px;
  padding-top: 20px;
  border-top: 1px solid #eee;
}

.legend-item {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 0.85rem;
  color: #666;
}

.legend-color {
  width: 20px;
  height: 8px;
  border-radius: 4px;
}

.legend-color.low {
  background: linear-gradient(90deg, #84fab0 0%, #8fd3f4 100%);
}

.legend-color.medium {
  background: linear-gradient(90deg, #fa709a 0%, #fee140 100%);
}

.legend-color.high {
  background: linear-gradient(90deg, #f5576c 0%, #f093fb 100%);
}

.empty-state {
  text-align: center;
  padding: 40px;
  color: #999;
}

.empty-icon {
  font-size: 3rem;
  margin-bottom: 16px;
}
</style>
