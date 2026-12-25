type Work = (reportProgress: () => void) => Promise<void>;

const PATIENT_FRAMES = 600;

export async function giveUpWhenStuck(work: Work): Promise<void> {
  const { promise: stuck, reject } = Promise.withResolvers<null>();
  let framesLeft = PATIENT_FRAMES;
  let waiting = requestAnimationFrame(count);

  function count(): void {
    framesLeft -= 1;
    if (framesLeft > 0) {
      waiting = requestAnimationFrame(count);
    } else {
      reject(new Error("The shaders stopped making progress."));
    }
  }

  const done = work(() => {
    framesLeft = PATIENT_FRAMES;
  });
  try {
    await Promise.race([done, stuck]);
  } finally {
    cancelAnimationFrame(waiting);
  }
}
