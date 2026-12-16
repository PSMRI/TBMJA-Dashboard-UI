import type { Types } from "@cornerstonejs/core";

/** Raw intensities of a real radiograph, ready for the viewer's window, zoom and pan controls. */
export interface LoadedPixels {
  pixels: Float32Array;
  width: number;
  height: number;
  min: number;
  max: number;
  windowCenter: number;
  windowWidth: number;
  invert: boolean;
}

/** File links are short-lived, so a failed load is most often an expired one. */
const EXPIRED = "The link may have expired.";
function summarise(pixels: Float32Array, width: number, height: number, centre?: number, span?: number, invert = false): LoadedPixels {
  let min = Infinity, max = -Infinity;
  for (const value of pixels) { if (value < min) min = value; if (value > max) max = value; }
  return {
    pixels, width, height, min, max, invert,
    windowCenter: centre ?? (min + max) / 2, windowWidth: span && span > 0 ? span : Math.max(max - min, 1),
  };
}

/** PNG/JPEG: the browser decodes it; the grey channel becomes the pixel values. */
async function loadImage(url: string): Promise<LoadedPixels> {
  const image = new Image();
  image.crossOrigin = "anonymous";
  image.src = url;
  try { await image.decode(); } catch { throw new Error(`The image could not be loaded. ${EXPIRED}`); }
  const canvas = document.createElement("canvas");
  canvas.width = image.naturalWidth;
  canvas.height = image.naturalHeight;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("The image could not be loaded.");
  context.drawImage(image, 0, 0);
  let rgba: Uint8ClampedArray;
  try { rgba = context.getImageData(0, 0, canvas.width, canvas.height).data; }
  catch { throw new Error("The image host does not allow reading the picture (CORS)."); }
  const pixels = new Float32Array(canvas.width * canvas.height);
  for (let i = 0; i < pixels.length; i++) pixels[i] = 0.299 * rgba[i * 4] + 0.587 * rgba[i * 4 + 1] + 0.114 * rgba[i * 4 + 2];
  return summarise(pixels, canvas.width, canvas.height, 127.5, 255);
}

let dicomReady: Promise<void> | null = null;
/** The decoder is large, so it is loaded (and started) only when a DICOM is opened. */
function startDicom(): Promise<void> {
  dicomReady ??= (async () => {
    const [core, loader] = await Promise.all([import("@cornerstonejs/core"), import("@cornerstonejs/dicom-image-loader")]);
    await core.init();
    loader.default.init();
  })().catch((error) => { dicomReady = null; throw error; });
  return dicomReady;
}

async function loadDicom(url: string): Promise<LoadedPixels> {
  await startDicom();
  const loader = (await import("@cornerstonejs/dicom-image-loader")).default;
  const imageId = `wadouri:${url}`;
  // Loaded straight from the DICOM loader, not through Cornerstone's image cache: the cache drops the failure of
  // its own copy of the request, which surfaces as an unhandled rejection (a bare XMLHttpRequest) when a link fails.
  const loading = loader.wadouri.loadImage(imageId) as { promise: Promise<Types.IImage>; decache?: () => void };
  let image;
  try { image = await loading.promise; }
  catch {
    // A decode failure leaves the downloaded file in the loader's cache; release it.
    loading.decache?.();
    throw new Error(`The DICOM file could not be loaded. ${EXPIRED}`);
  }
  try {
    if (image.color) throw new Error("Colour DICOM images are not supported.");
    const raw = image.getPixelData();
    const pixels = new Float32Array(raw.length);
    // The loader already applies the file's rescale slope/intercept (pre-scaling); apply it only when it did not.
    const [slope, intercept] = image.preScale?.scaled ? [1, 0] : [image.slope, image.intercept];
    for (let i = 0; i < raw.length; i++) pixels[i] = raw[i] * slope + intercept;
    const centre = Array.isArray(image.windowCenter) ? image.windowCenter[0] : image.windowCenter;
    const span = Array.isArray(image.windowWidth) ? image.windowWidth[0] : image.windowWidth;
    return summarise(pixels, image.columns, image.rows, centre, span, image.invert);
  } finally {
    // The viewer keeps its own copy; do not hold the file twice.
    loading.decache?.();
  }
}

export const loadPixels = (kind: "dicom" | "image", url: string): Promise<LoadedPixels> => kind === "image" ? loadImage(url) : loadDicom(url);
