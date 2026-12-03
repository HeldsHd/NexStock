export type ParsedImageDataUrl = {
  data: Buffer;
  mimeType: string;
};

export const maximumImageSize = 3 * 1024 * 1024;

export function parseImageDataUrl(value: unknown): ParsedImageDataUrl | null | false {
  if (value === undefined || value === null || value === "") return null;
  if (typeof value !== "string") return false;

  const match = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/]+={0,2})$/.exec(value);
  if (!match) return false;

  const data = Buffer.from(match[2], "base64");
  if (data.length === 0 || data.length > maximumImageSize || data.toString("base64") !== match[2]) {
    return false;
  }

  const hasValidSignature =
    (match[1] === "image/png" && data.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) ||
    (match[1] === "image/jpeg" && data.length >= 3 && data[0] === 255 && data[1] === 216 && data[2] === 255) ||
    (match[1] === "image/webp" && data.subarray(0, 4).toString() === "RIFF" && data.subarray(8, 12).toString() === "WEBP");

  return hasValidSignature ? { data, mimeType: match[1] } : false;
}
