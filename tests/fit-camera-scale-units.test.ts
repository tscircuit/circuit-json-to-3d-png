import { expect, test } from "bun:test"
import { fitCameraToScene } from "../lib/fit-camera-to-scene"

const identity = new Float32Array([
  1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1,
])

test("frames meter-scaled glTF boards and sub-millimeter components to 90% NDC without hardcoded +1 clamp", () => {
  const meterBoard = {
    positions: new Float32Array([
      -0.014, -0.0008, -0.014, 0.014, 0.0008, 0.014,
    ]),
    model: identity,
  }
  const fittedMeter = fitCameraToScene(
    [meterBoard],
    { camPos: [0, 0, 0.005], lookAt: [0, 0, 0], fov: 50 },
    1,
  )
  const tanMeter = Math.tan((50 * Math.PI) / 360)
  const meterNdcRight =
    (0.014 - fittedMeter.camPos[0]) /
    ((fittedMeter.camPos[2] - 0.014) * tanMeter)
  expect(meterNdcRight).toBeCloseTo(0.9, 5)
  expect(fittedMeter.camPos[2]).toBeLessThan(0.1)

  const tinySmd = {
    positions: new Float32Array([4.7, -0.15, 0, 5.3, 0.15, 0.2]),
    model: identity,
  }
  const fittedSmd = fitCameraToScene(
    [tinySmd],
    { camPos: [0, 0, 2], lookAt: [0, 0, 0], fov: 60 },
    1.5,
  )
  const tanSmdX = Math.tan((60 * Math.PI) / 360) * 1.5
  const smdNdcRight =
    (5.3 - fittedSmd.camPos[0]) / ((fittedSmd.camPos[2] - 0.2) * tanSmdX)
  expect(smdNdcRight).toBeCloseTo(0.9, 5)

  const singlePoint = {
    positions: new Float32Array([5, 0, 0]),
    model: identity,
  }
  const fittedPoint = fitCameraToScene(
    [singlePoint],
    { camPos: [0, 0, 0.5], lookAt: [0, 0, 0], fov: 50 },
    1,
  )
  expect(fittedPoint.camPos[2]).toBeGreaterThan(0)
})
