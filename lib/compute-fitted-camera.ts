import type { DrawCall } from "poppygl"
import type { CameraOptions } from "./camera-presets"

type Vector = readonly [number, number, number]

export interface FitCameraInput {
  drawCalls: readonly Pick<DrawCall, "positions" | "model">[]
  camera: CameraOptions
  aspectRatio: number
}

export function computeFittedCamera({
  drawCalls,
  camera,
  aspectRatio,
}: FitCameraInput): CameraOptions {
  if (
    ![...camera.camPos, ...camera.lookAt, camera.fov, aspectRatio].every(
      Number.isFinite,
    ) ||
    aspectRatio <= 0 ||
    camera.fov <= 0 ||
    camera.fov >= 180
  ) {
    return camera
  }

  const center = camera.lookAt
  const rawDir: Vector = [
    camera.camPos[0] - center[0],
    camera.camPos[1] - center[1],
    camera.camPos[2] - center[2],
  ]
  const originalDistance = Math.hypot(rawDir[0], rawDir[1], rawDir[2])
  if (originalDistance === 0) return camera
  const direction: Vector = [
    rawDir[0] / originalDistance,
    rawDir[1] / originalDistance,
    rawDir[2] / originalDistance,
  ]
  const rawRight: Vector = [direction[2], 0, -direction[0]]
  const rightLen = Math.hypot(rawRight[0], rawRight[1], rawRight[2])
  if (rightLen === 0) return camera
  const right: Vector = [
    rawRight[0] / rightLen,
    rawRight[1] / rightLen,
    rawRight[2] / rightLen,
  ]
  const up: Vector = [
    direction[1] * right[2] - direction[2] * right[1],
    direction[2] * right[0] - direction[0] * right[2],
    direction[0] * right[1] - direction[1] * right[0],
  ]
  if (![...direction, ...right, ...up].every(Number.isFinite)) return camera

  const tanY = Math.tan((camera.fov * Math.PI) / 360)
  const tanX = tanY * aspectRatio
  const tx = tanX * 0.9
  const ty = tanY * 0.9

  let xPlus = -Infinity
  let xMinus = Infinity
  let yPlus = -Infinity
  let yMinus = Infinity
  let minZ = Infinity
  let maxZ = -Infinity
  let alreadyFits = true

  for (const { positions, model: m } of drawCalls) {
    for (let i = 0; i < positions.length; i += 3) {
      const px = positions[i]!
      const py = positions[i + 1]!
      const pz = positions[i + 2]!
      const rx = m[0]! * px + m[4]! * py + m[8]! * pz + m[12]! - center[0]
      const ry = m[1]! * px + m[5]! * py + m[9]! * pz + m[13]! - center[1]
      const rz = m[2]! * px + m[6]! * py + m[10]! * pz + m[14]! - center[2]
      const x = rx * right[0] + ry * right[1] + rz * right[2]
      const y = rx * up[0] + ry * up[1] + rz * up[2]
      const z = rx * direction[0] + ry * direction[1] + rz * direction[2]
      if (![x, y, z].every(Number.isFinite)) return camera
      const depth = originalDistance - z
      alreadyFits &&=
        depth > 0 && Math.abs(x) <= depth * tanX && Math.abs(y) <= depth * tanY
      xPlus = Math.max(xPlus, x + tx * z)
      xMinus = Math.min(xMinus, x - tx * z)
      yPlus = Math.max(yPlus, y + ty * z)
      yMinus = Math.min(yMinus, y - ty * z)
      minZ = Math.min(minZ, z)
      maxZ = Math.max(maxZ, z)
    }
  }

  if (alreadyFits) return camera

  const frustumEyeZ = Math.max(
    (xPlus - xMinus) / (2 * tx),
    (yPlus - yMinus) / (2 * ty),
  )
  const spanZ = maxZ - minZ
  const minFrontClearance =
    spanZ > 0
      ? spanZ * 0.05
      : frustumEyeZ > maxZ
        ? 0
        : originalDistance > 0
          ? originalDistance
          : 1
  const eyeZ = Math.max(frustumEyeZ, maxZ + minFrontClearance)
  const x = (xPlus + xMinus) / 2
  const y = (yPlus + yMinus) / 2
  const targetZ = (minZ + maxZ) / 2

  return {
    camPos: [
      center[0] + x * right[0] + y * up[0] + eyeZ * direction[0],
      center[1] + x * right[1] + y * up[1] + eyeZ * direction[1],
      center[2] + x * right[2] + y * up[2] + eyeZ * direction[2],
    ],
    lookAt: [
      center[0] + x * right[0] + y * up[0] + targetZ * direction[0],
      center[1] + x * right[1] + y * up[1] + targetZ * direction[1],
      center[2] + x * right[2] + y * up[2] + targetZ * direction[2],
    ],
    fov: camera.fov,
  }
}
