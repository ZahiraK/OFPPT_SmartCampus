/** Upload photo visage vers Cloudinary (preset unsigned). */

export function isCloudinaryConfigured(): boolean {
  return Boolean(
    import.meta.env.VITE_CLOUDINARY_CLOUD_NAME &&
      import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET
  );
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
