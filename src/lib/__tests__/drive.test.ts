import { describe, expect, it } from "vitest";
import { getDriveDownloadUrl, validateDriveUrl } from "@/lib/drive";

describe("validateDriveUrl", () => {
  it("accepts valid HTTPS Google Drive and Docs links", () => {
    expect(
      validateDriveUrl("https://drive.google.com/file/d/1abcXYZ/view?usp=sharing")
    ).toBe("https://drive.google.com/file/d/1abcXYZ/view?usp=sharing");
    expect(
      validateDriveUrl("https://docs.google.com/document/d/1abc/edit")
    ).toBe("https://docs.google.com/document/d/1abc/edit");
  });

  it("rejects non-https, non-Google Drive, or malformed URLs", () => {
    expect(validateDriveUrl("http://drive.google.com/file/d/123/view")).toBeNull();
    expect(validateDriveUrl("https://example.com/file.pdf")).toBeNull();
    expect(validateDriveUrl("javascript:alert(1)")).toBeNull();
    expect(validateDriveUrl("")).toBeNull();
  });
});

describe("getDriveDownloadUrl", () => {
  it("converts file share links into direct download links", () => {
    expect(
      getDriveDownloadUrl("https://drive.google.com/file/d/1abcXYZ/view?usp=sharing")
    ).toBe("https://drive.google.com/uc?export=download&id=1abcXYZ");
    expect(
      getDriveDownloadUrl("https://drive.google.com/open?id=1abcXYZ")
    ).toBe("https://drive.google.com/uc?export=download&id=1abcXYZ");
  });

  it("preserves folder and Docs links as-is", () => {
    const folder = "https://drive.google.com/drive/folders/1folderId";
    const doc = "https://docs.google.com/spreadsheets/d/1sheetId/edit";
    expect(getDriveDownloadUrl(folder)).toBe(folder);
    expect(getDriveDownloadUrl(doc)).toBe(doc);
  });
});
