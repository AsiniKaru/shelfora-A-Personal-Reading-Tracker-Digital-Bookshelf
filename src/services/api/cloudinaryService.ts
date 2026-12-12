// Uploads book cover images to Cloudinary.

const CLOUD_NAME = (process.env.EXPO_PUBLIC_CLOUDINARY_CLOUD_NAME || "").trim();
const UPLOAD_PRESET = (
  process.env.EXPO_PUBLIC_CLOUDINARY_UPLOAD_PRESET || ""
).trim();

export async function uploadCoverToCloudinary(
  localUri: string,
  base64Data?: string | null
): Promise<string> {
  if (!localUri && !base64Data) return "";
  if (
    localUri &&
    (localUri.startsWith("http://") || localUri.startsWith("https://"))
  ) {
    return localUri;
  }

  if (!CLOUD_NAME || !UPLOAD_PRESET) {
    throw new Error(
      `Missing Cloudinary env vars. cloudName="${CLOUD_NAME}", preset="${UPLOAD_PRESET}"`
    );
  }

  if (!base64Data) {
    throw new Error(
      "Image base64 data was not available. Please pick the image again."
    );
  }

  const filename = localUri
    ? localUri.split("/").pop() || "cover.jpg"
    : "cover.jpg";
  const extMatch = /\.(\w+)$/.exec(filename);
  const ext = extMatch ? extMatch[1].toLowerCase() : "jpg";
  const mimeType =
    ext === "png" ? "image/png" : ext === "webp" ? "image/webp" : "image/jpeg";

  const cleanBase64 = base64Data.startsWith("data:")
    ? base64Data
    : `data:${mimeType};base64,${base64Data}`;

  const endpoint = `https://api.cloudinary.com/v1_1/${encodeURIComponent(
    CLOUD_NAME
  )}/image/upload`;

  const formData = new FormData();
  formData.append("file", cleanBase64);
  formData.append("upload_preset", UPLOAD_PRESET);

  const response = await fetch(endpoint, {
    method: "POST",
    body: formData,
  });

  const rawText = await response.text();
  let result: any = null;
  try {
    result = JSON.parse(rawText);
  } catch {
    throw new Error(
      `Cloudinary returned non-JSON (${response.status}): ${rawText.slice(0, 120)}`
    );
  }

  if (!response.ok || !result?.secure_url) {
    const cloudMsg = result?.error?.message || rawText;
    throw new Error(
      `Cloudinary (${response.status}) [cloud=${CLOUD_NAME}, preset=${UPLOAD_PRESET}]: ${cloudMsg}`
    );
  }

  return String(result.secure_url);
}
