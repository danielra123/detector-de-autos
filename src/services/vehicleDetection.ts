import type * as cocoSsd from '@tensorflow-models/coco-ssd'

export type VehicleCategoryDetection = {
  category: 'car' | 'truck' | 'bus' | 'motorcycle'
  confidence: number
  bbox: [number, number, number, number]
}

let detectorPromise: Promise<cocoSsd.ObjectDetection> | null = null
let detectionCanvas: HTMLCanvasElement | null = null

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
  if (video.videoWidth < 1 || video.videoHeight < 1) return null
  const detector = await loadVehicleDetector()
  if (!detectionCanvas) detectionCanvas = document.createElement('canvas')
  const maxInputSide = 480
  const scale = Math.min(1, maxInputSide / Math.max(video.videoWidth, video.videoHeight))
  const width = Math.max(1, Math.round(video.videoWidth * scale))
  const height = Math.max(1, Math.round(video.videoHeight * scale))
  if (detectionCanvas.width !== width) detectionCanvas.width = width
  if (detectionCanvas.height !== height) detectionCanvas.height = height
  const context = detectionCanvas.getContext('2d', { alpha: false })
  if (!context) throw new Error('DETECTION_CANVAS_UNAVAILABLE')
  context.drawImage(video, 0, 0, width, height)
  const predictions = await detector.detect(detectionCanvas, 5, 0.45)
  const vehicles = predictions
    .filter((item) => ['car', 'truck', 'bus', 'motorcycle'].includes(item.class) && item.score >= 0.45)
    .sort((a, b) => b.score - a.score)
  const first = vehicles[0]
  if (!first) return null
  const [x, y, boxWidth, boxHeight] = first.bbox
  const scaleX = video.videoWidth / width
  const scaleY = video.videoHeight / height
  return {
    category: first.class as VehicleCategoryDetection['category'],
    confidence: first.score,
    bbox: [x * scaleX, y * scaleY, boxWidth * scaleX, boxHeight * scaleY] as [number, number, number, number],
  }
}
