export type Frame = { width: number; height: number; seconds: number };

export type Painting = {
  paint: (context: CanvasRenderingContext2D, frame: Frame) => void;
  stillAt: number;
  isResting: (seconds: number) => boolean;
};

export type Clock = { seconds: number };

const SHARPEST = 2;
const LONGEST_STEP = 0.1;

export function playPainting(context: CanvasRenderingContext2D, painting: Painting, clock: Clock): () => void {
  let request = 0;
  let before = performance.now();

  const paint = (): void => paintOnce(context, painting, clock.seconds);
  const step = (now: number): void => {
    clock.seconds += Math.min((now - before) / 1000, LONGEST_STEP);
    before = now;
    if (!painting.isResting(clock.seconds)) {
      paint();
    }
    request = requestAnimationFrame(step);
  };

  const stopWatching = watchSize(context.canvas, paint);
  request = requestAnimationFrame(step);
  return () => {
    cancelAnimationFrame(request);
    stopWatching();
  };
}

export function showPainting(context: CanvasRenderingContext2D, painting: Painting, seconds: number): () => void {
  const paint = (): void => paintOnce(context, painting, seconds);
  document.fonts.addEventListener("loadingdone", paint);
  const stopWatching = watchSize(context.canvas, paint);
  return () => {
    document.fonts.removeEventListener("loadingdone", paint);
    stopWatching();
  };
}

function watchSize(canvas: HTMLCanvasElement, onResize: () => void): () => void {
  const observer = new ResizeObserver(() => {
    const sharpness = Math.min(devicePixelRatio, SHARPEST);
    canvas.width = Math.round(canvas.clientWidth * sharpness);
    canvas.height = Math.round(canvas.clientHeight * sharpness);
    onResize();
  });
  observer.observe(canvas);
  return () => observer.disconnect();
}

function paintOnce(context: CanvasRenderingContext2D, painting: Painting, seconds: number): void {
  const { canvas } = context;
  const sharpness = canvas.width / Math.max(canvas.clientWidth, 1);
  context.setTransform(sharpness, 0, 0, sharpness, 0, 0);
  painting.paint(context, { width: canvas.clientWidth, height: canvas.clientHeight, seconds });
}
