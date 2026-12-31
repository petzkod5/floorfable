import type { OPS, PDFPageProxy } from "pdfjs-dist";

import { MAX_PAGES } from "../../lib/floors.ts";
import type { Box } from "../../lib/floors.ts";
import { itemAt } from "../../lib/item-at.ts";
import { publicUrl } from "../../lib/public-url.ts";
import { keepLosslessPixels } from "./lossless-webp.ts";

type Page = { overview: () => Promise<Blob>; cut: (box: Box) => Promise<Blob> };
type PictureType = "image/jpeg" | "image/png";
type DrawRequest = { box: Box; longestEdge: number; type: PictureType };
type Steps = typeof OPS;
type StepFilter = NonNullable<Parameters<PDFPageProxy["render"]>[0]["operationsFilter"]>;
type Surface = { canvas: HTMLCanvasElement; context: CanvasRenderingContext2D };

export type OpenDocument = { picture: Blob | null; pages: Page[]; pageCount: number; close: () => void };

const MAX_PDF_BYTES = 50 * 1024 * 1024;
const PDF_MARKER_SEARCH_BYTES = 1024;
const OVERVIEW_EDGE = 1500;
const PDF_FLOOR_EDGE = 1600;
const PICTURE_FLOOR_EDGE = 2576;
const MAX_PNG_BYTES = 10_000_000;
const LARGE_PNG_BYTES = 1_000_000;
const PICTURE_QUALITY = 0.92;
const LOSSLESS = 1;
const WHOLE: Box = { left: 0, top: 0, right: 1, bottom: 1 };

export class DocumentError extends Error {
  override name = "DocumentError";
}

export async function openDocument(file: File): Promise<OpenDocument> {
  const start = await file.slice(0, PDF_MARKER_SEARCH_BYTES).text();
  return start.includes("%PDF-") ? openPdf(file) : openPicture(file);
}

async function openPdf(file: File): Promise<OpenDocument> {
  if (file.size > MAX_PDF_BYTES) {
    throw new DocumentError("That PDF is over 50 MB. Save just the floor plan pages and upload those.");
  }
  const pdfjs = await import("pdfjs-dist");
  pdfjs.GlobalWorkerOptions.workerSrc = publicUrl("/pdfjs/pdf.worker.min.mjs");
  const loading = pdfjs.getDocument({
    data: await file.arrayBuffer(),
    cMapUrl: publicUrl("/pdfjs/cmaps/"),
    iccUrl: publicUrl("/pdfjs/iccs/"),
    standardFontDataUrl: publicUrl("/pdfjs/standard_fonts/"),
    wasmUrl: publicUrl("/pdfjs/wasm/"),
    isOffscreenCanvasSupported: false,
  });
  const close = (): void => {
    void loading.destroy();
  };
  try {
    const pdf = await loading.promise;
    const numbers = Array.from({ length: Math.min(pdf.numPages, MAX_PAGES) }, (_, index) => index + 1);
    const pages = await Promise.all(numbers.map(async (number) => pdf.getPage(number)));
    return { picture: null, pageCount: pdf.numPages, pages: pages.map((page) => toPdfPage(page, pdfjs.OPS)), close };
  } catch (error) {
    close();
    if (error instanceof pdfjs.PasswordException) {
      throw new DocumentError("That PDF is locked with a password. Save a copy without one and upload that.", {
        cause: error,
      });
    }
    throw new DocumentError("That PDF couldn't be opened. It may be damaged; try downloading it again.", {
      cause: error,
    });
  }
}

function toPdfPage(page: PDFPageProxy, steps: Steps): Page {
  const draw = async (request: DrawRequest): Promise<Blob> => drawPdfPage(page, steps, request);
  return {
    overview: async () => draw({ box: WHOLE, longestEdge: OVERVIEW_EDGE, type: "image/jpeg" }),
    cut: async (box) => draw({ box, longestEdge: PDF_FLOOR_EDGE, type: "image/png" }),
  };
}

async function drawPdfPage(page: PDFPageProxy, steps: Steps, { box, longestEdge, type }: DrawRequest): Promise<Blob> {
  const full = page.getViewport({ scale: 1 });
  const width = (box.right - box.left) * full.width;
  const height = (box.bottom - box.top) * full.height;
  const scale = longestEdge / Math.max(width, height);
  const { canvas, context } = createReproducibleSurface(width * scale, height * scale);
  const viewport = page.getViewport({
    scale,
    offsetX: -box.left * full.width * scale,
    offsetY: -box.top * full.height * scale,
  });
  await page.render({ canvas, viewport, operationsFilter: finishEachStep(context, steps) }).promise;
  return savePicture(canvas, type);
}

function finishEachStep(context: CanvasRenderingContext2D, steps: Steps): StepFilter {
  const drawsNothing = new Set([steps.setGState, steps.setStrokeRGBColor, steps.setFillRGBColor, steps.moveText]);
  return (index, { fnArray }) => {
    if (!drawsNothing.has(itemAt(fnArray, index))) {
      context.getImageData(0, 0, 1, 1);
    }
    return true;
  };
}

async function openPicture(file: File): Promise<OpenDocument> {
  const bitmap = await decodePicture(file);
  return {
    picture: new Blob([await file.arrayBuffer()], { type: file.type }),
    pageCount: 1,
    pages: [
      {
        overview: async () => drawPicture(bitmap, { box: WHOLE, longestEdge: OVERVIEW_EDGE, type: "image/jpeg" }),
        cut: async (box) => drawPicture(bitmap, { box, longestEdge: PICTURE_FLOOR_EDGE, type: "image/png" }),
      },
    ],
    close: () => bitmap.close(),
  };
}

async function decodePicture(file: File): Promise<ImageBitmap> {
  try {
    return await createImageBitmap(file);
  } catch (error) {
    throw new DocumentError("That file couldn't be opened. Use a PDF, JPG, PNG, WebP or GIF.", { cause: error });
  }
}

async function drawPicture(bitmap: ImageBitmap, { box, longestEdge, type }: DrawRequest): Promise<Blob> {
  const width = (box.right - box.left) * bitmap.width;
  const height = (box.bottom - box.top) * bitmap.height;
  const zoom = Math.min(1, longestEdge / Math.max(width, height));
  const { canvas, context } = createReproducibleSurface(width * zoom, height * zoom);
  context.imageSmoothingQuality = "high";
  context.drawImage(
    bitmap,
    box.left * bitmap.width,
    box.top * bitmap.height,
    width,
    height,
    0,
    0,
    canvas.width,
    canvas.height,
  );
  return savePicture(canvas, type);
}

function createReproducibleSurface(width: number, height: number): Surface {
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(width));
  canvas.height = Math.max(1, Math.round(height));
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) {
    throw new DocumentError("This browser couldn't draw the page. Close some tabs and try again.");
  }
  context.fillStyle = "#fff";
  context.fillRect(0, 0, canvas.width, canvas.height);
  return { canvas, context };
}

async function savePicture(canvas: HTMLCanvasElement, type: PictureType): Promise<Blob> {
  const picture = await encodePicture(canvas, type);
  if (picture.size > MAX_PNG_BYTES) {
    return encodePicture(canvas, "image/jpeg");
  }
  return type === "image/png" && picture.size > LARGE_PNG_BYTES ? shrinkWithoutLoss(canvas, picture) : picture;
}

async function shrinkWithoutLoss(canvas: HTMLCanvasElement, png: Blob): Promise<Blob> {
  const encoded = await toBlob(canvas, "image/webp", LOSSLESS);
  const webp = encoded && (await keepLosslessPixels(encoded));
  return webp && webp.size < png.size ? webp : png;
}

async function encodePicture(canvas: HTMLCanvasElement, type: PictureType): Promise<Blob> {
  const blob = await toBlob(canvas, type, PICTURE_QUALITY);
  if (!blob) {
    throw new DocumentError("This page is too large to draw.");
  }
  return blob;
}

async function toBlob(canvas: HTMLCanvasElement, type: string, quality: number): Promise<Blob | null> {
  const { promise, resolve } = Promise.withResolvers<Blob | null>();
  canvas.toBlob(resolve, type, quality);
  return promise;
}
