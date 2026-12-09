import "server-only";
import { createHash } from "node:crypto";

// KTP photos are private: uploaded as type "authenticated", so no public URL exists. They are only ever read by the
// server (api/ktp/[tenantId]) after an admin check. No SDK: signing is a SHA-1 over sorted params plus the secret.

export const KTP_FOLDER = "ktp";
const TYPE = "authenticated";

function config() {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;
  if (!cloudName || !apiKey || !apiSecret) {
    throw new Error(
      "Cloudinary belum dikonfigurasi (CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET).",
    );
  }
  return { cloudName, apiKey, apiSecret };
}

const sha1 = (value: string) => createHash("sha1").update(value);

function signParams(
  params: Record<string, string | number>,
  apiSecret: string,
) {
  const toSign = Object.keys(params)
    .sort()
    .map((key) => `${key}=${params[key]}`)
    .join("&");
  return sha1(toSign + apiSecret).digest("hex");
}

/** What the browser needs to upload one image straight to Cloudinary. */
export function createUploadSignature() {
  const { cloudName, apiKey, apiSecret } = config();
  const timestamp = Math.floor(Date.now() / 1000);
  const params = { folder: KTP_FOLDER, timestamp, type: TYPE };
  return {
    cloudName,
    apiKey,
    timestamp,
    folder: KTP_FOLDER,
    type: TYPE,
    signature: signParams(params, apiSecret),
  };
}

/** Only ids created by our own signed upload are accepted. */
export const isKtpPublicId = (value: string) =>
  /^ktp\/[A-Za-z0-9_-]{6,64}$/.test(value);

export async function destroyKtp(publicId: string) {
  if (!isKtpPublicId(publicId)) return;
  const { cloudName, apiKey, apiSecret } = config();
  const timestamp = Math.floor(Date.now() / 1000);
  const params = { public_id: publicId, timestamp, type: TYPE };
  const body = new URLSearchParams({
    ...Object.fromEntries(
      Object.entries(params).map(([k, v]) => [k, String(v)]),
    ),
    api_key: apiKey,
    signature: signParams(params, apiSecret),
  });
  await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/destroy`, {
    method: "POST",
    body,
  });
}

/** Fetch the image from Cloudinary with a signed delivery URL (resized, so it stays light). */
export async function fetchKtp(publicId: string) {
  if (!isKtpPublicId(publicId)) return null;
  const { cloudName, apiSecret } = config();
  const transformation = "c_limit,w_1600";
  const signature = sha1(`${transformation}/${publicId}${apiSecret}`)
    .digest("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .slice(0, 8);
  const url = `https://res.cloudinary.com/${cloudName}/image/${TYPE}/s--${signature}--/${transformation}/${publicId}`;
  const response = await fetch(url, { cache: "no-store" });
  return response.ok ? response : null;
}
