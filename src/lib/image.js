// image.js: Pure HTML5 canvas image validator and compressor (no extra library).
// Resizes max side to 1280px, encodes JPEG at quality 0.8, and guarantees <= 5 MB.

const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_BYTES = 5 * 1024 * 1024;
const MAX_SIDE = 1280;

export function validateImageFile(file) {
  if (!file) return 'Please choose a photo.';
  if (!ALLOWED_TYPES.includes(file.type)) {
    return 'Please upload a JPEG, PNG, or WebP image.';
  }
  return '';
}

function loadImageElement(url) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Could not read the selected image.'));
    img.src = url;
  });
}

function canvasToBlob(canvas, quality) {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) reject(new Error('Could not compress the photo.'));
        else resolve(blob);
      },
      'image/jpeg',
      quality
    );
  });
}

export async function compressImageToJpeg(file) {
  const validationError = validateImageFile(file);
  if (validationError) {
    throw new Error(validationError);
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await loadImageElement(objectUrl);
    let { width, height } = img;

    if (width > MAX_SIDE || height > MAX_SIDE) {
      if (width >= height) {
        height = Math.round((height * MAX_SIDE) / width);
        width = MAX_SIDE;
      } else {
        width = Math.round((width * MAX_SIDE) / height);
        height = MAX_SIDE;
      }
    }

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(img, 0, 0, width, height);

    let blob = await canvasToBlob(canvas, 0.8);
    if (blob.size > MAX_BYTES) {
      blob = await canvasToBlob(canvas, 0.6);
    }
    if (blob.size > MAX_BYTES) {
      throw new Error('Compressed photo is still over 5 MB. Please choose a smaller photo.');
    }

    return new File([blob], `issue-${Date.now()}.jpg`, { type: 'image/jpeg' });
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
