import { CloudinaryAsset } from "@/types";

const CLOUD_NAME = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME || "demo";

export function getOptimizedUrl(
  url: string,
  options: {
    width?: number;
    height?: number;
    quality?: "auto" | number;
    format?: "auto" | "webp" | "avif" | "jpg" | "png";
    crop?: "fill" | "scale" | "fit" | "thumb";
    gravity?: "auto" | "face" | "center";
  } = {}
): string {
  if (!url || !url.includes("cloudinary.com")) return url;

  const {
    width = 800,
    quality = "auto",
    format = "auto",
    crop = "fill",
    gravity = "auto",
  } = options;

  const transformations = [
    `f_${format}`,
    `q_${quality}`,
    `w_${width}`,
    crop !== "fill" ? `c_${crop}` : "",
    crop === "fill" ? `g_${gravity}` : "",
  ].filter(Boolean).join(",");

  const uploadIndex = url.indexOf("/upload/");
  if (uploadIndex === -1) return url;

  const prefix = url.slice(0, uploadIndex + 8);
  const suffix = url.slice(uploadIndex + 8);
  return `${prefix}${transformations}/${suffix}`;
}

export function getResponsiveUrls(
  url: string,
  breakpoints: number[] = [400, 800, 1200, 1600]
): { src: string; srcSet: string; cloudinary: boolean } {
  if (!url) return { src: "", srcSet: "", cloudinary: false };

  // Only build webp/transformed srcSets for real Cloudinary assets.
  // Local (public/…) files must be served as-is, otherwise a srcSet of the
  // same .png URL declared as type="image/webp" breaks rendering.
  if (!isCloudinaryUrl(url)) return { src: url, srcSet: "", cloudinary: false };

  const src = getOptimizedUrl(url, { width: breakpoints[1] });
  const srcSet = breakpoints
    .map((w) => `${getOptimizedUrl(url, { width: w })} ${w}w`)
    .join(", ");
  return { src, srcSet, cloudinary: true };
}

export function getCloudinaryPublicId(url: string): string | null {
  if (!url || !url.includes("cloudinary.com")) return null;
  const uploadIndex = url.indexOf("/upload/");
  if (uploadIndex === -1) return null;
  const afterUpload = url.slice(uploadIndex + 8);
  const versionIndex = afterUpload.indexOf("/");
  if (versionIndex === -1) return null;
  const path = afterUpload.slice(versionIndex + 1);
  const dotIndex = path.lastIndexOf(".");
  return dotIndex > 0 ? path.slice(0, dotIndex) : path;
}

export function isCloudinaryUrl(url: string): boolean {
  return url.includes("cloudinary.com") && url.includes("/upload/");
}

export function getAssetInfo(asset: CloudinaryAsset): {
  aspectRatio: number;
  sizeKB: number;
  formattedSize: string;
  isLandscape: boolean;
  isPortrait: boolean;
} {
  const aspectRatio = asset.width / asset.height;
  const sizeKB = asset.bytes / 1024;
  return {
    aspectRatio,
    sizeKB,
    formattedSize: sizeKB < 1024 ? `${sizeKB.toFixed(1)} KB` : `${(sizeKB / 1024).toFixed(2)} MB`,
    isLandscape: aspectRatio > 1.1,
    isPortrait: aspectRatio < 0.9,
  };
}

export function buildCloudinaryUrl(
  publicId: string,
  options: {
    width?: number;
    height?: number;
    quality?: "auto" | number;
    format?: "auto" | "webp" | "avif" | "jpg" | "png";
    crop?: "fill" | "scale" | "fit" | "thumb";
    gravity?: "auto" | "face" | "center";
  } = {}
): string {
  const base = `https://res.cloudinary.com/${CLOUD_NAME}/image/upload`;
  const transformations = [
    options.format ? `f_${options.format}` : "f_auto",
    options.quality ? `q_${options.quality}` : "q_auto",
    options.width ? `w_${options.width}` : "",
    options.height ? `h_${options.height}` : "",
    options.crop ? `c_${options.crop}` : "c_fill",
    options.gravity ? `g_${options.gravity}` : "g_auto",
  ].filter(Boolean).join(",");
  return `${base}/${transformations}/${publicId}`;
}