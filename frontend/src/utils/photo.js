// Same size as the server keeps (backend/app/services/photos.py), so nothing
// useful is lost and slow connections send far less.
const MAX_SIDE = 1600

// Newer Android phones offer only the gallery for a plain file input, so phones
// and tablets get one button for each. Computers need just the file picker.
export const hasTouchScreen = () => window.matchMedia('(pointer: coarse)').matches

// Returns a smaller JPEG copy, or the original when the browser cannot read
// the format. The server checks and cleans the photo again either way.
export async function shrinkPhoto(file) {
  try {
    const image = await createImageBitmap(file, { imageOrientation: 'from-image' })
    const scale = Math.min(1, MAX_SIDE / Math.max(image.width, image.height))
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(image.width * scale)
    canvas.height = Math.round(image.height * scale)
    const context = canvas.getContext('2d')
    context.fillStyle = '#fff' // transparent areas would otherwise turn black
    context.fillRect(0, 0, canvas.width, canvas.height)
    context.drawImage(image, 0, 0, canvas.width, canvas.height)
    image.close()
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.85))
    return blob ?? file
  } catch {
    return file
  }
}
