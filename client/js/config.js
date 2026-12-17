
const isLocal =
  location.hostname === "localhost" ||
  location.hostname === "127.0.0.1";

export const API_BASE = isLocal
  ? "http://localhost:5000"
  : "https://neigaenterprise.onrender.com";

/**
 * Resolves MongoDB-backed image paths to the backend.
 * Leaves external URLs and local frontend assets unchanged.
 */
export function resolveImageUrl(image) {
  if (typeof image !== "string" || !image.trim()) {
    return "assets/images/placeholder.jpg";
  }

  const imagePath = image.trim();

  // Preserve absolute URLs and browser-generated URLs.
  if (/^(https?:|data:|blob:)/i.test(imagePath)) {
    return imagePath;
  }

  // MongoDB-backed uploads are served by the backend.
  if (
    imagePath.startsWith("/uploads/") ||
    imagePath.startsWith("uploads/")
  ) {
    return `${API_BASE}/${imagePath.replace(/^\/+/, "")}`;
  }

  // Preserve ordinary frontend-relative assets.
  return imagePath;
}
