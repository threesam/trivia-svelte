// Move every endpoint before drawing any links between them.
export function advance(points, width, height, elapsed) {
  for (const point of points) {
    point.x += point.dx * elapsed
    point.y += point.dy * elapsed
    if (point.x < 0 || point.x > width) {
      point.x = Math.max(0, Math.min(point.x, width))
      point.dx *= -1
    }
    if (point.y < 0 || point.y > height) {
      point.y = Math.max(0, Math.min(point.y, height))
      point.dy *= -1
    }
  }
}
