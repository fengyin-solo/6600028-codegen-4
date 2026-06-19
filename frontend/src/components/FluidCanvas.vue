<script setup lang="ts">
import { ref, onMounted, onUnmounted, watch, nextTick } from 'vue'
import { useFluidStore } from '../store/fluid'

const store = useFluidStore()
const canvas = ref<HTMLCanvasElement | null>(null)

const W = 800
const H = 500

function velocityToColor(speed: number): string {
  const maxSpeed = 200
  const t = Math.min(speed / maxSpeed, 1)
  const hue = (1 - t) * 240
  const sat = 80
  const light = 40 + t * 20
  return `hsl(${hue}, ${sat}%, ${light}%)`
}

function temperatureToColor(temp: number): string {
  const minTemp = -10
  const maxTemp = 90
  const t = (temp - minTemp) / (maxTemp - minTemp)
  const clampedT = Math.max(0, Math.min(1, t))
  
  const hue = (1 - clampedT) * 240
  const sat = 85
  const light = 35 + clampedT * 25
  return `hsl(${hue}, ${sat}%, ${light}%)`
}

function draw() {
  const ctx = canvas.value?.getContext('2d')
  if (!ctx) return

  // Clear
  ctx.fillStyle = '#0c1222'
  ctx.fillRect(0, 0, W, H)

  // Draw boundary walls
  ctx.strokeStyle = '#475569'
  ctx.lineWidth = 3
  ctx.strokeRect(2, 2, W - 4, H - 4)

  // Draw grid (faint)
  ctx.strokeStyle = '#1e293b'
  ctx.lineWidth = 0.3
  for (let x = 0; x < W; x += 50) {
    ctx.beginPath()
    ctx.moveTo(x, 0)
    ctx.lineTo(x, H)
    ctx.stroke()
  }
  for (let y = 0; y < H; y += 50) {
    ctx.beginPath()
    ctx.moveTo(0, y)
    ctx.lineTo(W, y)
    ctx.stroke()
  }

  if (!store.engine) return

  // Draw temperature sources
  for (const source of store.engine.temperatureSources) {
    const gradient = ctx.createRadialGradient(source.x, source.y, 0, source.x, source.y, source.radius)
    if (source.type === 'heat') {
      gradient.addColorStop(0, 'rgba(239, 68, 68, 0.35)')
      gradient.addColorStop(0.5, 'rgba(239, 68, 68, 0.15)')
      gradient.addColorStop(1, 'rgba(239, 68, 68, 0)')
    } else {
      gradient.addColorStop(0, 'rgba(59, 130, 246, 0.35)')
      gradient.addColorStop(0.5, 'rgba(59, 130, 246, 0.15)')
      gradient.addColorStop(1, 'rgba(59, 130, 246, 0)')
    }
    ctx.fillStyle = gradient
    ctx.beginPath()
    ctx.arc(source.x, source.y, source.radius, 0, Math.PI * 2)
    ctx.fill()

    // Draw source center indicator
    ctx.fillStyle = source.type === 'heat' ? '#ef4444' : '#3b82f6'
    ctx.beginPath()
    ctx.arc(source.x, source.y, 5, 0, Math.PI * 2)
    ctx.fill()
    ctx.strokeStyle = '#fff'
    ctx.lineWidth = 1.5
    ctx.stroke()
  }

  // Draw temperature heatmap background (low-res)
  if (store.params.temperatureColorMode) {
    const gridSize = 16
    const gw = Math.ceil(W / gridSize)
    const gh = Math.ceil(H / gridSize)
    const tempGrid = new Float32Array(gw * gh)
    const countGrid = new Float32Array(gw * gh)
    
    for (const p of store.engine.particles) {
      const gx = Math.floor(p.x / gridSize)
      const gy = Math.floor(p.y / gridSize)
      if (gx >= 0 && gx < gw && gy >= 0 && gy < gh) {
        tempGrid[gy * gw + gx] += p.temperature
        countGrid[gy * gw + gx] += 1
      }
    }
    
    for (let gy = 0; gy < gh; gy++) {
      for (let gx = 0; gx < gw; gx++) {
        const idx = gy * gw + gx
        if (countGrid[idx] > 0) {
          const avgTemp = tempGrid[idx] / countGrid[idx]
          const minTemp = -10
          const maxTemp = 90
          const t = (avgTemp - minTemp) / (maxTemp - minTemp)
          const clampedT = Math.max(0, Math.min(1, t))
          const hue = (1 - clampedT) * 240
          const alpha = 0.12 + clampedT * 0.08
          ctx.fillStyle = `hsla(${hue}, 85%, 50%, ${alpha})`
          ctx.fillRect(gx * gridSize, gy * gridSize, gridSize, gridSize)
        }
      }
    }
  } else {
    // Draw density heatmap background (low-res)
    const gridSize = 20
    const gw = Math.ceil(W / gridSize)
    const gh = Math.ceil(H / gridSize)
    const densityGrid = new Float32Array(gw * gh)
    for (const p of store.engine.particles) {
      const gx = Math.floor(p.x / gridSize)
      const gy = Math.floor(p.y / gridSize)
      if (gx >= 0 && gx < gw && gy >= 0 && gy < gh) {
        densityGrid[gy * gw + gx] += p.density
      }
    }
    const maxDens = Math.max(...densityGrid, 1)
    for (let gy = 0; gy < gh; gy++) {
      for (let gx = 0; gx < gw; gx++) {
        const d = densityGrid[gy * gw + gx]
        if (d > 0) {
          const alpha = Math.min(d / maxDens * 0.15, 0.15)
          ctx.fillStyle = `rgba(59, 130, 246, ${alpha})`
          ctx.fillRect(gx * gridSize, gy * gridSize, gridSize, gridSize)
        }
      }
    }
  }

  // Draw particles
  const particles = store.engine.particles
  for (const p of particles) {
    let color: string
    if (store.params.temperatureColorMode) {
      color = temperatureToColor(p.temperature)
    } else {
      const speed = Math.sqrt(p.vx * p.vx + p.vy * p.vy)
      color = velocityToColor(speed)
    }
    const radius = 4

    ctx.beginPath()
    ctx.arc(p.x, p.y, radius, 0, Math.PI * 2)
    ctx.fillStyle = color
    ctx.fill()
  }

  // FPS overlay
  ctx.fillStyle = 'rgba(0, 0, 0, 0.6)'
  ctx.fillRect(W - 80, 5, 75, 22)
  ctx.fillStyle = '#22c55e'
  ctx.font = 'bold 12px monospace'
  ctx.fillText(`FPS: ${store.fps}`, W - 74, 20)

  // Frame count
  ctx.fillStyle = 'rgba(0, 0, 0, 0.6)'
  ctx.fillRect(W - 120, 30, 115, 22)
  ctx.fillStyle = '#94a3b8'
  ctx.font = '11px monospace'
  ctx.fillText(`Frame: ${store.frameCount}`, W - 114, 44)

  // Current brush mode indicator
  ctx.fillStyle = 'rgba(0, 0, 0, 0.6)'
  ctx.fillRect(5, 5, 90, 22)
  let brushLabel = ''
  let brushColor = '#94a3b8'
  switch (store.brushMode) {
    case 'impulse': brushLabel = '推力'; brushColor = '#a78bfa'; break
    case 'heat': brushLabel = '加热'; brushColor = '#ef4444'; break
    case 'cold': brushLabel = '制冷'; brushColor = '#3b82f6'; break
    case 'source-heat': brushLabel = '热源'; brushColor = '#f97316'; break
    case 'source-cold': brushLabel = '冷源'; brushColor = '#06b6d4'; break
  }
  ctx.fillStyle = brushColor
  ctx.font = 'bold 11px monospace'
  ctx.fillText(`笔刷: ${brushLabel}`, 10, 20)
}

let raf: number | null = null
function animate() {
  draw()
  raf = requestAnimationFrame(animate)
}

function onClick(e: MouseEvent) {
  if (!store.engine || !canvas.value) return
  const rect = canvas.value.getBoundingClientRect()
  const scaleX = W / rect.width
  const scaleY = H / rect.height
  const x = (e.clientX - rect.left) * scaleX
  const y = (e.clientY - rect.top) * scaleY
  store.applyBrush(x, y)
}

let isMouseDown = false
function onMouseDown(e: MouseEvent) {
  isMouseDown = true
  onClick(e)
}
function onMouseMove(e: MouseEvent) {
  if (isMouseDown) {
    onClick(e)
  }
}
function onMouseUp() {
  isMouseDown = false
}

onMounted(() => {
  animate()
})

onUnmounted(() => {
  if (raf) cancelAnimationFrame(raf)
})
</script>

<template>
  <div class="relative">
    <canvas
      ref="canvas"
      :width="W"
      :height="H"
      class="rounded-lg border border-gray-700 cursor-crosshair w-full max-w-[800px]"
      @mousedown="onMouseDown"
      @mousemove="onMouseMove"
      @mouseup="onMouseUp"
      @mouseleave="onMouseUp"
    />
  </div>
</template>
