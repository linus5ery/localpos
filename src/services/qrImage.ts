// Builds a printable QR poster as a PNG: LocalPOS logo, a title (Staff / Customer),
// the QR code and a short caption underneath.

import QRCode from 'qrcode'

const WIDTH = 720
const PADDING = 56
const LOGO_SIZE = 150
const QR_SIZE = WIDTH - PADDING * 2
const FONT = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif'
const TEXT_COLOR = '#1f2933'
const MUTED_COLOR = '#6b7280'

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error('Could not load the LocalPOS logo.'))
    img.src = src
  })
}

export async function createQrPoster(url: string, title: string, caption: string): Promise<Blob> {
  const [logo, qr] = await Promise.all([
    loadImage(`${import.meta.env.BASE_URL}logo.png`),
    (async () => {
      const qrCanvas = document.createElement('canvas')
      await QRCode.toCanvas(qrCanvas, url, { width: QR_SIZE, margin: 0 })
      return qrCanvas
    })(),
  ])

  const titleTop = PADDING + LOGO_SIZE + 28
  const qrTop = titleTop + 64 + 32
  const captionTop = qrTop + QR_SIZE + 36
  const height = captionTop + 30 + PADDING

  const canvas = document.createElement('canvas')
  canvas.width = WIDTH
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Could not create the QR image.')

  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, WIDTH, height)

  ctx.drawImage(logo, (WIDTH - LOGO_SIZE) / 2, PADDING, LOGO_SIZE, LOGO_SIZE)

  ctx.textAlign = 'center'
  ctx.textBaseline = 'top'
  ctx.fillStyle = TEXT_COLOR
  ctx.font = `700 56px ${FONT}`
  ctx.fillText(title, WIDTH / 2, titleTop)

  ctx.drawImage(qr, PADDING, qrTop, QR_SIZE, QR_SIZE)

  ctx.fillStyle = MUTED_COLOR
  ctx.font = `500 28px ${FONT}`
  ctx.fillText(caption, WIDTH / 2, captionTop)

  return new Promise((resolve, reject) =>
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error('Could not create the QR image.'))),
      'image/png',
    ),
  )
}

export function downloadBlob(blob: Blob, filename: string): void {
  const href = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = href
  a.download = filename
  a.click()
  setTimeout(() => URL.revokeObjectURL(href), 1000)
}
