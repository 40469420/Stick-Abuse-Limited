import { HW_CURVE_XS, resampleCurve, resampleSpline, traceSpline } from './sticklab'
import type { Point } from './profile-studio'

export const nativeGrid = (points: Point[]) =>
  points.length === 5 && points.every((p, i) => p.x === HW_CURVE_XS[i])

export function validPoints(points: Point[]): boolean {
  return Array.isArray(points) && points.length >= 2 && points.length <= 10 &&
    points.every((p, i) => p && [p.x, p.y].every(v => Number.isInteger(v) && v >= 0 && v <= 255)
      && (!i || p.x > points[i - 1].x))
}

export function fit(points: Point[], smooth: boolean): Point[] {
  if (!validPoints(points)) throw Error('Use increasing, unique X values from 0 to 255.')
  if (nativeGrid(points)) return points.map(p => ({ ...p }))
  return smooth ? resampleSpline(points) : resampleCurve(points)
}

export function move(points: Point[], i: number, target: Point, fixed: boolean): Point[] {
  const min = i ? points[i - 1].x + 1 : 0
  const max = i + 1 < points.length ? points[i + 1].x - 1 : 255
  const x = fixed ? points[i].x : Math.max(min, Math.min(max, Math.round(target.x)))
  const y = Math.max(0, Math.min(255, Math.round(target.y)))
  return points.map((p, j) => j === i ? { x, y } : p)
}

export function interpolate(points: Point[], x: number): number {
  if (x <= points[0].x) return points[0].y
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1], b = points[i]
    if (x <= b.x) return a.y + (b.y - a.y) * (x - a.x) / (b.x - a.x)
  }
  return points[points.length - 1].y
}

export function preview(points: Point[], smooth: boolean, staged: Point[]) {
  const line = smooth ? traceSpline(points, 255) :
    Array.from({ length: 256 }, (_, x) => ({ x, y: interpolate(points, x) }))
  let error = 0, at = 0
  for (const p of line) {
    const difference = Math.abs(p.y - interpolate(staged, p.x))
    if (difference > error) { error = difference; at = p.x }
  }
  return { line, error, at }
}
