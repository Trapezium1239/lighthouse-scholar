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

export function isCloudinaryUrl(url: string): boolean {
  return url.includes("cloudinary.com") && url.includes("/upload/");
}