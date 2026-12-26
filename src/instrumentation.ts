export async function register(): Promise<void> {
  const { checkDatabase } = await import("./server/check-database.ts");
  await checkDatabase();
}
