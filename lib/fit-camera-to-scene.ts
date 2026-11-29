import type { DrawCall } from "poppygl"
import type { CameraOptions } from "./camera-presets"
import {
  type FitCameraInput,
  computeFittedCamera,
} from "./compute-fitted-camera"

export function fitCameraToScene(
  ...args:
    | [input: FitCameraInput]
    | [
        drawCalls: readonly Pick<DrawCall, "positions" | "model">[],
        camera: CameraOptions,
        aspectRatio: number,
      ]
): CameraOptions {
  return args.length === 1
    ? computeFittedCamera(args[0])
    : computeFittedCamera({
        drawCalls: args[0],
        camera: args[1],
        aspectRatio: args[2],
      })
}
