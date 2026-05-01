<template>
  <div class="history-view">
    <Navigation />

    <div class="content-wrapper">
      <Motion
        :initial="{ opacity: 0, y: 20 }"
        :animate="{ opacity: 1, y: 0 }"
        :transition="{ duration: 0.5 }"
        class="page-header"
      >
        <h1 class="page-title">过敏历史记录</h1>
        <p class="page-subtitle">管理和查看您的过敏历史记录</p>
      </Motion>

      <div class="history-content">
        <div class="add-record-section">
          <Motion
            :initial="{ opacity: 0, y: 20 }"
            :animate="{ opacity: 1, y: 0 }"
            :transition="{ duration: 0.5, delay: 0.1 }"
            class="add-card"
          >
            <h2 class="section-title">
              <span class="title-icon">➕</span>
              添加新记录
            </h2>

            <form @submit.prevent="handleAddRecord" class="record-form">
              <div class="form-grid">
                <div class="form-group">
                  <label class="form-label">过敏原名称</label>
                  <input
                    v-model="newRecord.allergenName"
                    type="text"
                    class="form-input"
                    placeholder="如：花粉、尘螨等"
                    required
                  />
                </div>

                <div class="form-group">
                  <label class="form-label">严重程度</label>
                  <select v-model="newRecord.severity" class="form-select" required>
                    <option value="mild">轻度</option>
                    <option value="moderate">中度</option>
                    <option value="severe">重度</option>
                  </select>
                </div>

                <div class="form-group full-width">
                  <label class="form-label">症状（逗号分隔）</label>
                  <input
                    v-model="symptomsInput"
                    type="text"
                    class="form-input"
                    placeholder="如：打喷嚏,流鼻涕,眼睛发痒"
                  />
                </div>

                <div class="form-group">
                  <label class="form-label">纬度</label>
                  <input
                    v-model.number="newRecord.location.latitude"
                    type="number"
                    step="0.0001"
                    class="form-input"
                    placeholder="39.9042"
                  />
                </div>

                <div class="form-group">
                  <label class="form-label">经度</label>
                  <input
                    v-model.number="newRecord.location.longitude"
                    type="number"
                    step="0.0001"
                    class="form-input"
                    placeholder="116.4074"
                  />
                </div>

                <div class="form-group full-width">
                  <label class="form-label">备注</label>
                  <textarea
                    v-model="newRecord.notes"
                    class="form-textarea"
                    placeholder="添加更多详细信息..."
                    rows="3"
                  ></textarea>
                </div>
              </div>

              <button type="submit" class="btn btn-primary submit-btn" :disabled="isAdding">
                <span v-if="!isAdding">添加记录</span>
                <span v-else>添加中...</span>
              </button>
            </form>
          </Motion>
        </div>

        <div class="history-list-section">
          <div class="section-header">
            <h2 class="section-title">
              <span class="title-icon">📋</span>
              历史记录
            </h2>
            <span class="record-count" v-if="store.allergyHistories.length > 0">
              共 {{ store.allergyHistories.length }} 条记录
            </span>
          </div>

          <div class="history-list" v-if="store.allergyHistories.length > 0">
            <Motion
              v-for="(record, index) in sortedHistories"
              :key="record.id"
              :initial="{ opacity: 0, x: 30 }"
              :animate="{ opacity: 1, x: 0 }"
              :transition="{ duration: 0.4, delay: 0.2 + index * 0.05 }"
              class="history-card"
              :class="record.severity"
            >
              <div class="card-header">
                <div class="allergen-info">
                  <span class="allergen-badge" :class="record.severity">
                    {{ getSeverityLabel(record.severity) }}
                  </span>
                  <h3 class="allergen-name">{{ record.allergenName }}</h3>
                </div>
                <span class="record-time">{{ formatTime(record.timestamp) }}</span>
              </div>

              <div class="card-body">
                <div class="symptoms-section" v-if="record.symptoms.length > 0">
                  <span class="section-label">症状:</span>
                  <div class="symptoms-list">
                    <span
                      v-for="symptom in record.symptoms"
                      :key="symptom"
                      class="symptom-tag"
                    >
                      {{ symptom }}
                    </span>
                  </div>
                </div>

                <div class="location-section" v-if="record.location.latitude && record.location.longitude">
                  <span class="section-label">位置:</span>
                  <span class="location-coords">
                    {{ record.location.latitude.toFixed(4) }}°N, 
                    {{ record.location.longitude.toFixed(4) }}°E
                  </span>
                </div>

                <div class="notes-section" v-if="record.notes">
                  <span class="section-label">备注:</span>
                  <p class="notes-text">{{ record.notes }}</p>
                </div>
              </div>
            </Motion>
          </div>

          <div class="empty-state" v-else>
            <Motion
              :initial="{ opacity: 0, scale: 0.9 }"
              :animate="{ opacity: 1, scale: 1 }"
              :transition="{ duration: 0.5 }"
              class="empty-card"
            >
              <span class="empty-icon">📝</span>
              <h3>暂无过敏历史记录</h3>
              <p>添加您的第一条过敏记录来开始追踪健康状况</p>
            </Motion>
          </div>
        </div>

        <div class="correlation-section" v-if="store.allergyHistories.length > 0 && store.geographicData.length > 0">
          <Motion
            :initial="{ opacity: 0, y: 20 }"
            :animate="{ opacity: 1, y: 0 }"
            :transition="{ duration: 0.5, delay: 0.4 }"
            class="correlation-card"
          >
            <h2 class="section-title">
              <span class="title-icon">🔗</span>
              地理空间关联分析
            </h2>

            <button
              class="btn btn-secondary analyze-btn"
              @click="runCorrelationAnalysis"
              :disabled="isAnalyzing"
            >
              <span v-if="!isAnalyzing">分析数据关联</span>
              <span v-else>分析中...</span>
            </button>

            <div class="correlation-results" v-if="correlationResults.length > 0">
              <h3 class="results-title">发现的关联模式</h3>
              <div class="results-list">
                <Motion
                  v-for="(result, index) in correlationResults"
                  :key="`${result.allergen}-${result.location}`"
                  :initial="{ opacity: 0, y: 10 }"
                  :animate="{ opacity: 1, y: 0 }"
                  :transition="{ duration: 0.3, delay: index * 0.1 }"
                  class="result-item"
                >
                  <div class="result-main">
                    <span class="result-allergen">{{ result.allergen }}</span>
                    <span class="result-arrow">→</span>
                    <span class="result-location">{{ result.location }}</span>
                  </div>
                  <div class="result-stats">
                    <span class="stat-correlation" :class="result.correlation > 0 ? 'positive' : 'negative'">
                      关联度: {{ result.correlation > 0 ? '+' : '' }}{{ result.correlation }}
                    </span>
                    <span class="stat-occurrences">发生 {{ result.occurrences }} 次</span>
                  </div>
                </Motion>
              </div>
            </div>
          </Motion>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { Motion } from '@motionone/vue'
import { useMainStore } from '@/stores/main'
import Navigation from '@/components/Navigation.vue'
import RiskPredictionWorker from '../workers/riskPrediction.worker.ts?worker'
import type { AllergyHistory } from '@/types'

const store = useMainStore()

const isAdding = ref(false)
const isAnalyzing = ref(false)
const symptomsInput = ref('')
const correlationResults = ref<any[]>([])

const newRecord = reactive({
  allergenName: '',
  severity: 'mild' as 'mild' | 'moderate' | 'severe',
  symptoms: [] as string[],
  location: {
    latitude: 39.9042,
    longitude: 116.4074
  },
  notes: ''
})

const sortedHistories = computed(() => {
  return [...store.allergyHistories].sort((a, b) => b.timestamp - a.timestamp)
})

const getSeverityLabel = (severity: string): string => {
  const labels: Record<string, string> = {
    mild: '轻度',
    moderate: '中度',
    severe: '重度'
  }
  return labels[severity] || severity
}

const formatTime = (timestamp: number): string => {
  return new Date(timestamp).toLocaleString('zh-CN')
}

const handleAddRecord = async () => {
  if (!newRecord.allergenName) return

  isAdding.value = true

  try {
    const symptoms = symptomsInput.value
      .split(',')
      .map((s) => s.trim())
      .filter((s) => s.length > 0)

    const record: AllergyHistory = {
      id: `history-${Date.now()}`,
      allergenId: `allergen-${Date.now()}`,
      allergenName: newRecord.allergenName,
      severity: newRecord.severity as 'mild' | 'moderate' | 'severe',
      symptoms,
      location: {
        latitude: newRecord.location?.latitude || 0,
        longitude: newRecord.location?.longitude || 0
      },
      timestamp: Date.now(),
      notes: newRecord.notes
    }

    await store.addAllergyHistory(record)

    newRecord.allergenName = ''
    newRecord.severity = 'mild'
    newRecord.symptoms = []
    newRecord.notes = ''
    symptomsInput.value = ''
  } finally {
    isAdding.value = false
  }
}

const runCorrelationAnalysis = async () => {
  isAnalyzing.value = true

  try {
    const worker = new RiskPredictionWorker()

    const message = {
      type: 'correlate',
      payload: {
        allergyHistories: store.allergyHistories,
        geographicData: store.geographicData
      }
    }

    worker.postMessage(message)

    worker.onmessage = (e) => {
      const result = e.data
      if (result.success) {
        correlationResults.value = result.data.correlations || []
        console.log('关联分析完成:', result.data.correlations)
      } else {
        console.error('Worker error:', result.error)
        alert('关联分析失败: ' + result.error)
      }
      worker.terminate()
      isAnalyzing.value = false
    }

    worker.onerror = (error) => {
      console.error('Worker error:', error)
      alert('关联分析执行出错')
      worker.terminate()
      isAnalyzing.value = false
    }
  } catch (error) {
    console.error('Failed to create worker:', error)
    alert('创建 Worker 失败: ' + (error instanceof Error ? error.message : '未知错误'))
    isAnalyzing.value = false
  }
}

onMounted(async () => {
  await store.init()
})
</script>

<style scoped>
.history-view {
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

.history-content {
  display: flex;
  flex-direction: column;
  gap: 32px;
}

.add-card,
.empty-card,
.correlation-card {
  background: white;
  border-radius: 20px;
  padding: 32px;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.15);
}

.section-title {
  font-size: 1.3rem;
  font-weight: 700;
  color: #333;
  margin-bottom: 24px;
  display: flex;
  align-items: center;
  gap: 10px;
}

.title-icon {
  font-size: 1.5rem;
}

.section-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
}

.record-count {
  background: rgba(255, 255, 255, 0.2);
  padding: 6px 16px;
  border-radius: 20px;
  color: white;
  font-size: 0.9rem;
  font-weight: 500;
}

.record-form {
  display: flex;
  flex-direction: column;
  gap: 24px;
}

.form-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 20px;
}

@media (max-width: 768px) {
  .form-grid {
    grid-template-columns: 1fr;
  }
}

.form-group {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.form-group.full-width {
  grid-column: 1 / -1;
}

.form-label {
  font-size: 0.9rem;
  font-weight: 600;
  color: #333;
}

.form-input,
.form-select,
.form-textarea {
  padding: 12px 16px;
  border: 2px solid #e0e0e0;
  border-radius: 12px;
  font-size: 1rem;
  transition: all 0.3s ease;
}

.form-input:focus,
.form-select:focus,
.form-textarea:focus {
  outline: none;
  border-color: #667eea;
  box-shadow: 0 0 0 3px rgba(102, 126, 234, 0.1);
}

.form-textarea {
  resize: vertical;
  min-height: 100px;
}

.submit-btn {
  align-self: flex-start;
  padding: 14px 32px;
  font-size: 1rem;
}

.history-list {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.history-card {
  background: white;
  border-radius: 16px;
  padding: 24px;
  box-shadow: 0 10px 40px rgba(0, 0, 0, 0.1);
  border-left: 4px solid;
}

.history-card.mild {
  border-left-color: #84fab0;
}

.history-card.moderate {
  border-left-color: #fa709a;
}

.history-card.severe {
  border-left-color: #f5576c;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
}

.allergen-info {
  display: flex;
  align-items: center;
  gap: 12px;
}

.allergen-badge {
  font-size: 0.85rem;
  font-weight: 600;
  padding: 6px 14px;
  border-radius: 20px;
}

.allergen-badge.mild {
  background: #e8f5e9;
  color: #2e7d32;
}

.allergen-badge.moderate {
  background: #fff3e0;
  color: #e65100;
}

.allergen-badge.severe {
  background: #ffebee;
  color: #c62828;
}

.allergen-name {
  font-size: 1.2rem;
  font-weight: 700;
  color: #333;
  margin: 0;
}

.record-time {
  font-size: 0.85rem;
  color: #999;
}

.card-body {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.symptoms-section,
.location-section,
.notes-section {
  display: flex;
  align-items: flex-start;
  gap: 8px;
}

.section-label {
  font-size: 0.85rem;
  font-weight: 600;
  color: #666;
  min-width: 50px;
}

.symptoms-list {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.symptom-tag {
  background: #f5f5f5;
  padding: 4px 12px;
  border-radius: 16px;
  font-size: 0.85rem;
  color: #666;
}

.location-coords {
  font-size: 0.9rem;
  color: #333;
  font-family: 'SF Mono', Monaco, monospace;
}

.notes-text {
  font-size: 0.9rem;
  color: #666;
  margin: 0;
  line-height: 1.5;
}

.empty-state {
  display: flex;
  justify-content: center;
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
}

.correlation-card {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.analyze-btn {
  align-self: flex-start;
  padding: 12px 24px;
}

.correlation-results {
  margin-top: 20px;
  padding-top: 20px;
  border-top: 1px solid #eee;
}

.results-title {
  font-size: 1.1rem;
  font-weight: 600;
  color: #333;
  margin-bottom: 16px;
}

.results-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.result-item {
  background: #fafafa;
  border-radius: 12px;
  padding: 16px;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.result-main {
  display: flex;
  align-items: center;
  gap: 12px;
}

.result-allergen {
  font-weight: 600;
  color: #667eea;
}

.result-arrow {
  color: #999;
}

.result-location {
  font-weight: 600;
  color: #764ba2;
}

.result-stats {
  display: flex;
  gap: 16px;
  font-size: 0.85rem;
}

.stat-correlation {
  font-weight: 600;
}

.stat-correlation.positive {
  color: #2e7d32;
}

.stat-correlation.negative {
  color: #c62828;
}

.stat-occurrences {
  color: #666;
}

@media (max-width: 768px) {
  .page-title {
    font-size: 1.8rem;
  }

  .card-header {
    flex-direction: column;
    align-items: flex-start;
    gap: 8px;
  }

  .result-item {
    flex-direction: column;
    align-items: flex-start;
    gap: 12px;
  }
}
</style>
