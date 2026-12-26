export async function register(): Promise<void> {
  const { stopUnlessReady } = await import("./server/check-start.ts");
  await stopUnlessReady();
}
