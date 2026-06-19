import { defineStore } from 'pinia'
import { SPHEngine, DEFAULT_PARAMS, PRESETS } from '../utils/sph-engine'
import type { SimParams, Preset, Particle, TemperatureSource } from '../types'

export const useFluidStore = defineStore('fluid', {
  state: () => ({
    engine: null as SPHEngine | null,
    isRunning: false,
    particleCount: 800,
    currentPreset: PRESETS[0],
    params: { ...DEFAULT_PARAMS } as SimParams,
    fps: 0,
    frameCount: 0,
    _animId: null as number | null,
    _lastTime: 0,
    _fpsAccum: 0,
    _fpsFrames: 0,
    brushMode: 'impulse' as 'impulse' | 'heat' | 'cold' | 'source-heat' | 'source-cold',
  }),
  getters: {
    particleArray: (state) => state.engine?.particles ?? [],
    avgDensity: (state) => {
      if (!state.engine || state.engine.particles.length === 0) return 0
      const sum = state.engine.particles.reduce((s, p) => s + p.density, 0)
      return sum / state.engine.particles.length
    },
    maxVelocity: (state) => {
      if (!state.engine || state.engine.particles.length === 0) return 0
      return Math.max(...state.engine.particles.map(p => Math.sqrt(p.vx * p.vx + p.vy * p.vy)))
    },
    avgTemperature: (state) => {
      if (!state.engine || state.engine.particles.length === 0) return 0
      const sum = state.engine.particles.reduce((s, p) => s + p.temperature, 0)
      return sum / state.engine.particles.length
    },
    temperatureSources: (state) => state.engine?.temperatureSources ?? [],
  },
  actions: {
    initSimulation(preset?: Preset) {
      if (preset) {
        this.currentPreset = preset
        this.params = { ...DEFAULT_PARAMS, ...preset.params }
        this.particleCount = preset.particleCount
      }
      const canvas = { width: 800, height: 500 }
      this.engine = new SPHEngine(this.particleCount, canvas.width, canvas.height, this.params)
      this.engine.initParticles(this.currentPreset.initialConfig, this.particleCount)
      if (this.currentPreset.temperatureSources) {
        this.engine.setTemperatureSources(this.currentPreset.temperatureSources)
      }
      this.frameCount = 0
      this.fps = 0
    },
    start() {
      if (this.isRunning || !this.engine) return
      this.isRunning = true
      this._lastTime = performance.now()
      this._fpsAccum = 0
      this._fpsFrames = 0
      const loop = (now: number) => {
        if (!this.isRunning || !this.engine) return
        const elapsed = now - this._lastTime
        this._lastTime = now
        this._fpsAccum += elapsed
        this._fpsFrames++
        if (this._fpsAccum >= 500) {
          this.fps = Math.round(this._fpsFrames / (this._fpsAccum / 1000))
          this._fpsAccum = 0
          this._fpsFrames = 0
        }
        // Sub-steps for stability
        const subSteps = 3
        for (let s = 0; s < subSteps; s++) {
          this.engine.step()
        }
        this.frameCount++
        this._animId = requestAnimationFrame(loop)
      }
      this._animId = requestAnimationFrame(loop)
    },
    stop() {
      this.isRunning = false
      if (this._animId !== null) {
        cancelAnimationFrame(this._animId)
        this._animId = null
      }
    },
    reset() {
      this.stop()
      this.initSimulation(this.currentPreset)
    },
    stepOnce() {
      if (!this.engine || this.isRunning) return
      const subSteps = 3
      for (let s = 0; s < subSteps; s++) {
        this.engine.step()
      }
      this.frameCount++
    },
    updateParam(key: keyof SimParams, value: number | boolean) {
      this.params[key] = value as any
      if (this.engine) {
        this.engine.params[key] = value as any
        if (key === 'smoothingRadius') {
          this.engine['cellSize'] = value
        }
      }
    },
    setBrushMode(mode: 'impulse' | 'heat' | 'cold' | 'source-heat' | 'source-cold') {
      this.brushMode = mode
    },
    applyBrush(x: number, y: number) {
      if (!this.engine) return
      switch (this.brushMode) {
        case 'impulse':
          this.engine.applyImpulse(x, y, 300)
          break
        case 'heat':
          this.engine.applyTemperature(x, y, 'heat', 40)
          break
        case 'cold':
          this.engine.applyTemperature(x, y, 'cold', 40)
          break
        case 'source-heat':
          this.engine.addTemperatureSource(x, y, 'heat', 80)
          break
        case 'source-cold':
          this.engine.addTemperatureSource(x, y, 'cold', 80)
          break
      }
    },
    clearSources() {
      if (this.engine) {
        this.engine.clearTemperatureSources()
      }
    },
  },
})
