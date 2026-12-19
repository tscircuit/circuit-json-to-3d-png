import { expect, test } from "bun:test"
import { normalizeToArrayBuffer } from "lib/binary-utils"
import { applyCameraPreset, type CameraPreset } from "lib/camera-presets"

const sampleCam = {
  camPos: [0, 10, 10] as const,
  lookAt: [0, 0, 0] as const,
  fov: 45,
}

test("applyCameraPreset rejects prototype property names as unknown presets", () => {
  for (const name of ["toString", "valueOf", "constructor", "__proto__"]) {
    expect(() =>
      applyCameraPreset(name as unknown as CameraPreset, sampleCam),
    ).toThrow(`Unknown camera preset "${name}"`)
  }
})

test("normalizeToArrayBuffer throws descriptive error on null or primitive input", async () => {
  for (const bad of [null, undefined, "invalid", 123]) {
    await expect(
      normalizeToArrayBuffer(bad as unknown as ArrayBuffer),
    ).rejects.toThrow(
      "Expected ArrayBuffer, ArrayBufferView, or Buffer-compatible object",
    )
  }
})
