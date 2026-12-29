<script>
  import { onMount } from 'svelte'

  let { victory = false } = $props()
  let canvas

  onMount(() => {
    const context = canvas.getContext('2d')
    if (!context) return

    const reduced = matchMedia('(prefers-reduced-motion: reduce)')
    let width, height, points, frame, lastTime

    function resize() {
      width = window.innerWidth
      height = window.innerHeight
      const scale = window.devicePixelRatio || 1
      canvas.width = Math.round(width * scale)
      canvas.height = Math.round(height * scale)
      context.setTransform(scale, 0, 0, scale, 0, 0)
      const count = Math.ceil(victory ? height / 7 : width / 4)
      points = Array.from({ length: count }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        dx: Math.random() - 0.5,
        dy: Math.random() - 0.5,
        size: Math.floor(12 + Math.random() * 20),
        green: Math.floor(25 + Math.random() * 225)
      }))
      restart()
    }

    function draw(time) {
      const elapsed = Math.min((time - lastTime) / (1000 / 60), 2)
      lastTime = time
      context.fillStyle = 'black'
      context.fillRect(0, 0, width, height)
      const reach = Math.max(width, height) / 7
      context.lineWidth = 2
      for (const [i, point] of points.entries()) {
        point.x += point.dx * elapsed
        point.y += point.dy * elapsed
        if (point.x < 0 || point.x > width) point.dx *= -1
        if (point.y < 0 || point.y > height) point.dy *= -1
        if (!victory) {
          context.fillStyle = `rgba(76, ${point.green}, 4, ${100 / 255})`
          context.font = `${point.size}px sans-serif`
          context.fillText('?', point.x, point.y)
          continue
        }

        for (let j = i + 1; j < points.length; j++) {
          const other = points[j]
          const distance = Math.hypot(other.x - point.x, other.y - point.y)
          if (distance >= reach) continue
          context.strokeStyle = `rgba(76, 174, 4, ${1 - distance / reach})`
          context.beginPath()
          context.moveTo(point.x, point.y)
          context.lineTo(other.x, other.y)
          context.stroke()
        }
      }
      if (!reduced.matches) frame = requestAnimationFrame(draw)
    }

    function restart() {
      cancelAnimationFrame(frame)
      lastTime = performance.now()
      draw(lastTime)
    }

    resize()
    window.addEventListener('resize', resize)
    reduced.addEventListener('change', restart)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('resize', resize)
      reduced.removeEventListener('change', restart)
    }
  })
</script>

<canvas bind:this={canvas} aria-hidden="true"></canvas>

<style>
  canvas {
    position: fixed;
    inset: 0;
    width: 100%;
    height: 100%;
    z-index: -10;
    pointer-events: none;
  }
</style>
