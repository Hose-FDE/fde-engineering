import assert from "node:assert/strict";
import test from "node:test";
import {
  formatFileSize,
  isPreviewableImage,
  isPreviewablePdf,
  validateUploadFile,
} from "./files.ts";

test("formatFileSize formats bytes, KB, MB, and GB cleanly", () => {
  assert.equal(formatFileSize(0), "0 B");
  assert.equal(formatFileSize(512), "512 B");
  assert.equal(formatFileSize(2048), "2.0 KB");
  assert.equal(formatFileSize(5 * 1024 * 1024), "5.00 MB");
});

test("preview helpers detect image and pdf types by mime or extension", () => {
  assert.equal(isPreviewableImage("a.png"), true);
  assert.equal(isPreviewableImage("blob", "image/webp"), true);
  assert.equal(isPreviewableImage("doc.pdf"), false);
  assert.equal(isPreviewablePdf("invoice.PDF"), true);
  assert.equal(isPreviewablePdf("blob", "application/pdf"), true);
});

test("validateUploadFile enforces empty, size, and extension checks", () => {
  assert.equal(validateUploadFile({ name: "empty.pdf", size: 0 }).ok, false);
  assert.equal(
    validateUploadFile({ name: "big.zip", size: 25 * 1024 * 1024 }, { maxBytes: 10 * 1024 * 1024 })
      .ok,
    false,
  );
  assert.equal(
    validateUploadFile(
      { name: "script.exe", size: 120 },
      { acceptExtensions: [".pdf", ".xlsx", ".png"] },
    ).ok,
    false,
  );
  assert.equal(
    validateUploadFile(
      { name: "report.XLSX", size: 4096 },
      { acceptExtensions: [".pdf", ".xlsx", ".png"] },
    ).ok,
    true,
  );
});
