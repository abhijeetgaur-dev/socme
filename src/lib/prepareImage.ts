import { MediaAttachment } from '@/types';

const MAX_BYTES = 950 * 1024; // fits the strictest network (Bluesky, about 1 MB)
const MAX_GIF_BYTES = 5 * 1024 * 1024; // GIFs can't be shrunk without losing animation
const MAX_SIDE = 2048;

function readAsDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

async function toJpeg(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  let scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  let quality = 0.9;
  for (let attempt = 0; attempt < 10; attempt++) {
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#fff'; // JPEG has no transparency
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, 'image/jpeg', quality));
    if (blob && blob.size <= MAX_BYTES) return blob;
    if (quality > 0.7) quality -= 0.1;
    else scale *= 0.8;
  }
  throw new Error(`${file.name} could not be made small enough to post.`);
}

/** Converts an image into a format and size every network accepts. */
export async function prepareImage(file: File): Promise<MediaAttachment> {
  if (!file.type.startsWith('image/')) throw new Error(`${file.name} is not an image.`);

  let blob: Blob = file;
  if (file.type === 'image/gif') {
    if (file.size > MAX_GIF_BYTES) throw new Error(`${file.name} is over the 5 MB GIF limit.`);
  } else if (!['image/jpeg', 'image/png'].includes(file.type) || file.size > MAX_BYTES) {
    try {
      blob = await toJpeg(file);
    } catch (err) {
      throw err instanceof DOMException ? new Error(`${file.name} could not be read as an image.`) : err;
    }
  }
  return {
    id: crypto.getRandomValues(new Uint32Array(2)).join('_'),
    fileName: file.name,
    fileSize: blob.size,
    mimeType: blob.type,
    dataUrl: await readAsDataUrl(blob),
  };
}
