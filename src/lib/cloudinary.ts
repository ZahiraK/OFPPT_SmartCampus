/** Upload Cloudinary (preset unsigned) + repli local si échec. */

const MAX_JUSTIF_BYTES = 600_000;

export function isCloudinaryConfigured(): boolean {
  return Boolean(
    import.meta.env.VITE_CLOUDINARY_CLOUD_NAME &&
      import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET
  );
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    if (file.size > MAX_JUSTIF_BYTES) {
      reject(
        new Error(
          `Fichier trop volumineux (max ${Math.round(MAX_JUSTIF_BYTES / 1024)} Ko). Compressez le PDF ou l'image.`
        )
      );
      return;
    }
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Lecture du fichier impossible'));
    reader.readAsDataURL(file);
  });
}

async function cloudinaryUpload(
  file: File,
  resource: 'image' | 'raw' | 'auto'
): Promise<string> {
  const cloud = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME as string;
  const preset = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET as string;

  const form = new FormData();
  form.append('file', file);
  form.append('upload_preset', preset);

  const endpoint =
    resource === 'auto'
      ? `https://api.cloudinary.com/v1_1/${cloud}/auto/upload`
      : `https://api.cloudinary.com/v1_1/${cloud}/${resource}/upload`;

  const res = await fetch(endpoint, { method: 'POST', body: form });
  if (!res.ok) {
    const err = await res.text();
    throw new Error(err || `HTTP ${res.status}`);
  }

  const data = (await res.json()) as { secure_url: string };
  return data.secure_url;
}

export async function uploadFacePhoto(dataUrl: string, publicId?: string): Promise<string> {
  const cloud = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME as string;
  const preset = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET as string;

  if (!cloud || !preset) {
    return dataUrl;
  }

  const blob = await (await fetch(dataUrl)).blob();
  const form = new FormData();
  form.append('file', blob);
  form.append('upload_preset', preset);
  if (publicId) form.append('public_id', publicId);

  const res = await fetch(`https://api.cloudinary.com/v1_1/${cloud}/image/upload`, {
    method: 'POST',
    body: form,
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Cloudinary: ${err}`);
  }

  const data = (await res.json()) as { secure_url: string };
  return data.secure_url;
}

/**
 * Justificatif d'absence (PDF / image).
 * Essaie Cloudinary ; si le preset refuse le PDF, enregistre en data URL (Firestore).
 */
export async function uploadJustificationFile(file: File, studentId: string): Promise<string> {
  if (!isCloudinaryConfigured()) {
    return readFileAsDataUrl(file);
  }

  const isImage = file.type.startsWith('image/');
  const attempts: Array<'auto' | 'image' | 'raw'> = isImage
    ? ['image', 'auto']
    : ['raw', 'auto', 'image'];

  let lastError = '';
  for (const resource of attempts) {
    try {
      return await cloudinaryUpload(file, resource);
    } catch (e) {
      lastError = e instanceof Error ? e.message : String(e);
    }
  }

  console.warn(
    `[justificatif] Cloudinary échoué pour ${studentId}, repli local:`,
    lastError.slice(0, 200)
  );

  try {
    return await readFileAsDataUrl(file);
  } catch (e) {
    const msg = e instanceof Error ? e.message : 'Erreur fichier';
    throw new Error(
      `Échec upload justificatif. Cloudinary : ${lastError.slice(0, 120)}. ${msg}`
    );
  }
}
