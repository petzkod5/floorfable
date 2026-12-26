export async function register(): Promise<void> {
  const { stopWithoutDatabase } = await import("./server/check-database.ts");
  await stopWithoutDatabase();
}
