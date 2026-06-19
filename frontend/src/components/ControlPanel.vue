<script setup lang="ts">
import { useFluidStore } from '../store/fluid'
import { PRESETS } from '../utils/sph-engine'
import type { Preset } from '../types'

const store = useFluidStore()

function selectPreset(preset: Preset) {
  store.initSimulation(preset)
}

function toggleRun() {
  if (store.isRunning) {
    store.stop()
  } else {
    store.start()
  }
}

function reset() {
  store.reset()
}

function stepOnce() {
  store.stepOnce()
}

function onGravity(e: Event) {
  store.updateParam('gravity', parseFloat((e.target as HTMLInputElement).value))
}
function onViscosity(e: Event) {
  store.updateParam('viscosity', parseFloat((e.target as HTMLInputElement).value))
}
function onSmoothingRadius(e: Event) {
  store.updateParam('smoothingRadius', parseFloat((e.target as HTMLInputElement).value))
}
function onParticleCount(e: Event) {
  store.particleCount = parseInt((e.target as HTMLInputElement).value)
}
function onDt(e: Event) {
  store.updateParam('dt', parseFloat((e.target as HTMLInputElement).value))
}
function onThermalDiffusion(e: Event) {
  store.updateParam('thermalDiffusion', parseFloat((e.target as HTMLInputElement).value))
}
function onBuoyancyStrength(e: Event) {
  store.updateParam('buoyancyStrength', parseFloat((e.target as HTMLInputElement).value))
}
function onAmbientTemperature(e: Event) {
  store.updateParam('ambientTemperature', parseFloat((e.target as HTMLInputElement).value))
}
function toggleTemperatureColor() {
  store.updateParam('temperatureColorMode', !store.params.temperatureColorMode)
}

function setBrush(mode: 'impulse' | 'heat' | 'cold' | 'source-heat' | 'source-cold') {
  store.setBrushMode(mode)
}

function clearAllSources() {
  store.clearSources()
}
</script>

<template>
  <div class="w-72 bg-gray-800 rounded-lg border border-gray-700 p-4 flex flex-col gap-4 overflow-auto h-full">
    <!-- Presets -->
    <div>
      <h3 class="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">预设场景</h3>
      <div class="grid grid-cols-2 gap-2">
        <button
          v-for="preset in PRESETS"
          :key="preset.name"
          @click="selectPreset(preset)"
          class="text-xs px-2 py-2 rounded transition text-left"
          :class="store.currentPreset.name === preset.name
            ? 'bg-blue-600 text-white'
            : 'bg-gray-700 text-gray-300 hover:bg-gray-600'"
        >
          {{ preset.label }}
        </button>
      </div>
      <p class="text-xs text-gray-500 mt-1">{{ store.currentPreset.description }}</p>
    </div>

    <!-- Controls -->
    <div class="flex gap-2">
      <button
        @click="toggleRun"
        class="flex-1 py-2 rounded text-sm font-medium transition"
        :class="store.isRunning
          ? 'bg-red-600 hover:bg-red-700 text-white'
          : 'bg-green-600 hover:bg-green-700 text-white'"
      >
        {{ store.isRunning ? '暂停' : '开始' }}
      </button>
      <button
        @click="reset"
        class="flex-1 bg-gray-700 hover:bg-gray-600 text-gray-200 py-2 rounded text-sm transition"
      >
        重置
      </button>
      <button
        @click="stepOnce"
        :disabled="store.isRunning"
        class="flex-1 bg-gray-700 hover:bg-gray-600 disabled:opacity-40 text-gray-200 py-2 rounded text-sm transition"
      >
        单步
      </button>
    </div>

    <!-- Brush Mode -->
    <div>
      <h3 class="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">交互笔刷</h3>
      <div class="grid grid-cols-3 gap-1.5">
        <button
          @click="setBrush('impulse')"
          class="text-xs py-1.5 rounded transition"
          :class="store.brushMode === 'impulse'
            ? 'bg-purple-600 text-white'
            : 'bg-gray-700 text-gray-300 hover:bg-gray-600'"
        >
          推力
        </button>
        <button
          @click="setBrush('heat')"
          class="text-xs py-1.5 rounded transition"
          :class="store.brushMode === 'heat'
            ? 'bg-red-600 text-white'
            : 'bg-gray-700 text-gray-300 hover:bg-gray-600'"
        >
          加热
        </button>
        <button
          @click="setBrush('cold')"
          class="text-xs py-1.5 rounded transition"
          :class="store.brushMode === 'cold'
            ? 'bg-blue-600 text-white'
            : 'bg-gray-700 text-gray-300 hover:bg-gray-600'"
        >
          制冷
        </button>
        <button
          @click="setBrush('source-heat')"
          class="text-xs py-1.5 rounded transition"
          :class="store.brushMode === 'source-heat'
            ? 'bg-orange-600 text-white'
            : 'bg-gray-700 text-gray-300 hover:bg-gray-600'"
        >
          热源
        </button>
        <button
          @click="setBrush('source-cold')"
          class="text-xs py-1.5 rounded transition"
          :class="store.brushMode === 'source-cold'
            ? 'bg-cyan-600 text-white'
            : 'bg-gray-700 text-gray-300 hover:bg-gray-600'"
        >
          冷源
        </button>
        <button
          @click="clearAllSources"
          class="text-xs py-1.5 rounded bg-gray-700 text-gray-300 hover:bg-gray-600 transition"
        >
          清源
        </button>
      </div>
      <p class="text-xs text-gray-600 mt-1">点击画布应用笔刷效果，可拖动涂抹</p>
    </div>

    <!-- Parameters -->
    <div class="space-y-3">
      <h3 class="text-xs font-semibold text-gray-400 uppercase tracking-wider">模拟参数</h3>

      <div>
        <label class="flex justify-between text-xs text-gray-400 mb-1">
          <span>重力</span>
          <span class="text-gray-300">{{ store.params.gravity.toFixed(1) }}</span>
        </label>
        <input
          type="range" min="0" max="20" step="0.1"
          :value="store.params.gravity"
          @input="onGravity"
          class="w-full accent-blue-500 h-1.5"
        />
      </div>

      <div>
        <label class="flex justify-between text-xs text-gray-400 mb-1">
          <span>粘性</span>
          <span class="text-gray-300">{{ store.params.viscosity.toFixed(1) }}</span>
        </label>
        <input
          type="range" min="0" max="5" step="0.1"
          :value="store.params.viscosity"
          @input="onViscosity"
          class="w-full accent-blue-500 h-1.5"
        />
      </div>

      <div>
        <label class="flex justify-between text-xs text-gray-400 mb-1">
          <span>光滑半径</span>
          <span class="text-gray-300">{{ store.params.smoothingRadius.toFixed(0) }}</span>
        </label>
        <input
          type="range" min="10" max="50" step="1"
          :value="store.params.smoothingRadius"
          @input="onSmoothingRadius"
          class="w-full accent-blue-500 h-1.5"
        />
      </div>

      <div>
        <label class="flex justify-between text-xs text-gray-400 mb-1">
          <span>粒子数量</span>
          <span class="text-gray-300">{{ store.particleCount }}</span>
        </label>
        <input
          type="range" min="200" max="2000" step="50"
          :value="store.particleCount"
          @input="onParticleCount"
          class="w-full accent-blue-500 h-1.5"
        />
        <p class="text-xs text-gray-600 mt-0.5">重置后生效</p>
      </div>

      <div>
        <label class="flex justify-between text-xs text-gray-400 mb-1">
          <span>时间步长</span>
          <span class="text-gray-300">{{ store.params.dt.toFixed(4) }}</span>
        </label>
        <input
          type="range" min="0.001" max="0.02" step="0.001"
          :value="store.params.dt"
          @input="onDt"
          class="w-full accent-blue-500 h-1.5"
        />
      </div>
    </div>

    <!-- Temperature Parameters -->
    <div class="space-y-3 pt-3 border-t border-gray-700">
      <h3 class="text-xs font-semibold text-gray-400 uppercase tracking-wider">温度场参数</h3>

      <div class="flex items-center justify-between">
        <span class="text-xs text-gray-400">温度着色模式</span>
        <button
          @click="toggleTemperatureColor"
          class="relative w-10 h-5 rounded-full transition"
          :class="store.params.temperatureColorMode ? 'bg-orange-500' : 'bg-gray-600'"
        >
          <span
            class="absolute top-0.5 w-4 h-4 rounded-full bg-white transition-transform"
            :class="store.params.temperatureColorMode ? 'translate-x-5' : 'translate-x-0.5'"
          />
        </button>
      </div>

      <div>
        <label class="flex justify-between text-xs text-gray-400 mb-1">
          <span>热扩散系数</span>
          <span class="text-gray-300">{{ store.params.thermalDiffusion.toFixed(0) }}</span>
        </label>
        <input
          type="range" min="10" max="200" step="5"
          :value="store.params.thermalDiffusion"
          @input="onThermalDiffusion"
          class="w-full accent-orange-500 h-1.5"
        />
      </div>

      <div>
        <label class="flex justify-between text-xs text-gray-400 mb-1">
          <span>浮力强度</span>
          <span class="text-gray-300">{{ store.params.buoyancyStrength.toFixed(0) }}</span>
        </label>
        <input
          type="range" min="0" max="300" step="10"
          :value="store.params.buoyancyStrength"
          @input="onBuoyancyStrength"
          class="w-full accent-orange-500 h-1.5"
        />
      </div>

      <div>
        <label class="flex justify-between text-xs text-gray-400 mb-1">
          <span>环境温度</span>
          <span class="text-gray-300">{{ store.params.ambientTemperature.toFixed(0) }}°C</span>
        </label>
        <input
          type="range" min="0" max="50" step="1"
          :value="store.params.ambientTemperature"
          @input="onAmbientTemperature"
          class="w-full accent-orange-500 h-1.5"
        />
      </div>
    </div>

    <!-- Stats -->
    <div class="mt-auto pt-3 border-t border-gray-700">
      <h3 class="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">运行状态</h3>
      <div class="grid grid-cols-2 gap-2 text-xs">
        <div class="bg-gray-900 rounded px-2 py-1.5">
          <span class="text-gray-500">FPS</span>
          <p class="text-green-400 font-mono text-sm">{{ store.fps }}</p>
        </div>
        <div class="bg-gray-900 rounded px-2 py-1.5">
          <span class="text-gray-500">粒子数</span>
          <p class="text-blue-400 font-mono text-sm">{{ store.particleArray.length }}</p>
        </div>
        <div class="bg-gray-900 rounded px-2 py-1.5">
          <span class="text-gray-500">平均密度</span>
          <p class="text-yellow-400 font-mono text-sm">{{ store.avgDensity.toFixed(0) }}</p>
        </div>
        <div class="bg-gray-900 rounded px-2 py-1.5">
          <span class="text-gray-500">最大速度</span>
          <p class="text-red-400 font-mono text-sm">{{ store.maxVelocity.toFixed(1) }}</p>
        </div>
        <div class="bg-gray-900 rounded px-2 py-1.5">
          <span class="text-gray-500">平均温度</span>
          <p class="text-orange-400 font-mono text-sm">{{ store.avgTemperature.toFixed(1) }}°</p>
        </div>
        <div class="bg-gray-900 rounded px-2 py-1.5">
          <span class="text-gray-500">温度源</span>
          <p class="text-cyan-400 font-mono text-sm">{{ store.temperatureSources.length }}</p>
        </div>
      </div>
    </div>
  </div>
</template>
