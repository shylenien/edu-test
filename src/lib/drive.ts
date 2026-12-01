const ALLOWED_DRIVE_HOSTS = new Set(["drive.google.com", "docs.google.com"]);

/**
 * Validates that a URL is an HTTPS Google Drive / Docs link.
 * Returns the normalized URL string or null if invalid.
 */
export function validateDriveUrl(rawUrl: string): string | null {
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "https:") {
      return null;
    }
    if (!ALLOWED_DRIVE_HOSTS.has(parsed.hostname.toLowerCase())) {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

/**
 * Extracts a Google Drive file ID from common share links and returns a direct
 * download URL when applicable; falls back to the original URL for folders/Docs.
 */
export function getDriveDownloadUrl(driveUrl: string): string {
  try {
    const parsed = new URL(driveUrl);
    if (parsed.hostname.toLowerCase() !== "drive.google.com") {
      return driveUrl;
    }

    const fileMatch = parsed.pathname.match(/\/file\/d\/([^/]+)/);
    if (fileMatch?.[1]) {
      return `https://drive.google.com/uc?export=download&id=${encodeURIComponent(fileMatch[1])}`;
    }

    const idParam = parsed.searchParams.get("id");
    if (idParam && !parsed.pathname.includes("/folders/")) {
      return `https://drive.google.com/uc?export=download&id=${encodeURIComponent(idParam)}`;
    }

    return driveUrl;
  } catch {
    return driveUrl;
  }
}
