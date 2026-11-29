export function getClipboardImages(clipboard: DataTransfer): File[] {
  const images = Array.from(clipboard.files).filter((file) => file.type.startsWith('image/'))
  if (images.length) return images
  return Array.from(clipboard.items)
    .filter((item) => item.kind === 'file' && item.type.startsWith('image/'))
    .map((item) => item.getAsFile())
    .filter((file): file is File => file !== null)
}
