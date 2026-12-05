import { cardSvg, parseCard, type ProfileCard } from '@shared/profile-studio'

export function downloadFile(name: string, data: BlobPart, type: string): void {
  const url = URL.createObjectURL(new Blob([data], { type }))
  const anchor = document.createElement('a')
  anchor.href = url; anchor.download = name; anchor.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
export const profileFilename = (name: string): string => name.replace(/[^a-z0-9_-]/gi, '-').slice(0, 60) || 'profile'
export function profileLink(card: ProfileCard): string {
  let binary = ''
  for (const byte of new TextEncoder().encode(JSON.stringify(card))) binary += String.fromCharCode(byte)
  return 'https://stick.adderall.pro/#profile=' + btoa(binary).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '')
}
export function cardFromHash(hash: string): ProfileCard | null {
  if (!hash.startsWith('#profile=')) return null
  if (hash.length > 16000) throw Error('Shared profile link is too large.')
  const raw = atob(hash.slice(9).replaceAll('-', '+').replaceAll('_', '/'))
  return parseCard(new TextDecoder().decode(Uint8Array.from(raw, char => char.charCodeAt(0))))
}
export async function downloadCardPng(card: ProfileCard): Promise<void> {
  const url = URL.createObjectURL(new Blob([cardSvg(card)], { type: 'image/svg+xml' }))
  try {
    const image = new Image()
    await new Promise<void>((resolve, reject) => { image.onload = () => resolve(); image.onerror = () => reject(Error('The card image could not be rendered. Try the SVG download.')); image.src = url })
    const canvas = document.createElement('canvas')
    canvas.width = 1800; canvas.height = 1080
    const context = canvas.getContext('2d')
    if (!context) throw Error('PNG export is unavailable. Try the SVG download.')
    context.drawImage(image, 0, 0, canvas.width, canvas.height)
    const png = await new Promise<Blob>((resolve, reject) => canvas.toBlob(blob => blob ? resolve(blob) : reject(Error('PNG export failed. Try the SVG download.')), 'image/png'))
    downloadFile(profileFilename(card.name) + '.png', png, 'image/png')
  } finally { URL.revokeObjectURL(url) }
}
