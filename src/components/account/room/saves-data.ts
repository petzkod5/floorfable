type SavingNavigator = Navigator & { connection?: { saveData?: boolean } };

export function savesData(): boolean {
  const { connection }: SavingNavigator = navigator;
  return connection?.saveData === true || matchMedia("(prefers-reduced-data: reduce)").matches;
}
