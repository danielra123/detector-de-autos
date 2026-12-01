/** Creates one compact JPEG crop around the detected vehicle for cloud identification. */
export function captureVehicleCrop(video: HTMLVideoElement, bbox: [number, number, number, number]): string {
  const [x, y, width, height] = bbox
  const paddingX = width * 0.14
  const paddingY = height * 0.14
  const left = Math.max(0, x - paddingX)
  const top = Math.max(0, y - paddingY)
  const right = Math.min(video.videoWidth, x + width + paddingX)
  const bottom = Math.min(video.videoHeight, y + height + paddingY)
  const cropWidth = Math.max(1, right - left)
  const cropHeight = Math.max(1, bottom - top)
  const scale = Math.min(1, 1024 / Math.max(cropWidth, cropHeight))
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(cropWidth * scale))
  canvas.height = Math.max(1, Math.round(cropHeight * scale))
  const context = canvas.getContext('2d')
  if (!context) throw new Error('CANVAS_UNAVAILABLE')
  context.drawImage(video, left, top, cropWidth, cropHeight, 0, 0, canvas.width, canvas.height)
  return canvas.toDataURL('image/jpeg', 0.78)
}
