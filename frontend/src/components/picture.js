// Prepares a photo in the browser before it is sent: any size becomes a small JPEG, and the
// place and camera data that phones hide in photos stay on the reader's device.
const MAX_SIDE = 1200;
const MAX_BYTES = 900 * 1024;

export function fitInside(width, height, side = MAX_SIDE) {
  const scale = Math.min(1, side / Math.max(width, height));
  return [Math.max(1, Math.round(width * scale)), Math.max(1, Math.round(height * scale))];
}

export async function preparePicture(file) {
  let bitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new Error('This file could not be opened as a picture. Try a JPEG, PNG or WebP photo.');
  }
  const canvas = document.createElement('canvas');
  [canvas.width, canvas.height] = fitInside(bitmap.width, bitmap.height);
  const context = canvas.getContext('2d');
  // Transparent pictures would turn black in a JPEG.
  context.fillStyle = '#fff';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();

  for (const quality of [0.86, 0.72, 0.55, 0.4]) {
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', quality));
    if (blob && blob.size <= MAX_BYTES)
      return { blob, preview: canvas.toDataURL('image/jpeg', quality) };
  }
  throw new Error('This picture is too large. Please choose another one.');
}
