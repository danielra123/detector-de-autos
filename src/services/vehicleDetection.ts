import type * as cocoSsd from '@tensorflow-models/coco-ssd'

export type VehicleCategoryDetection = {
  category: 'car' | 'truck' | 'bus' | 'motorcycle'
  confidence: number
  bbox: [number, number, number, number]
}

let detectorPromise: Promise<cocoSsd.ObjectDetection> | null = null

export async function loadVehicleDetector() {
  if (!detectorPromise) {
    detectorPromise = (async () => {
      await import('@tensorflow/tfjs')
      const coco = await import('@tensorflow-models/coco-ssd')
      return coco.load({ base: 'lite_mobilenet_v2' })
    })().catch((error) => {
      detectorPromise = null
      throw error
    })
  }
  return detectorPromise
}

/** Detects only broad COCO vehicle categories. It does not identify make/model. */
export async function detectVehicleCategory(video: HTMLVideoElement): Promise<VehicleCategoryDetection | null> {
  const detector = await loadVehicleDetector()
  const predictions = await detector.detect(video)
  const vehicles = predictions
    .filter((item) => ['car', 'truck', 'bus', 'motorcycle'].includes(item.class) && item.score >= 0.45)
    .sort((a, b) => b.score - a.score)
  const first = vehicles[0]
  if (!first) return null
  return { category: first.class as VehicleCategoryDetection['category'], confidence: first.score, bbox: first.bbox as [number, number, number, number] }
}
