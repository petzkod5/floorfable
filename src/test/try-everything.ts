import { GET as readHistory } from "../app/api/admin/people/history/route.ts";
import { setLeftOut } from "./costs.ts";
import { boss, idOf, remove, setAdmin, setBlocked, setException } from "./people.ts";

export async function tryEverything(email: string, visitor = boss): Promise<number[]> {
  const id = await idOf(email);
  const address = `http://localhost/api/admin/people/history?id=${id}`;
  const history = await readHistory(new Request(address, { headers: visitor }));
  const promoted = await setAdmin(id, true, visitor);
  const spared = await setException(id, true, visitor);
  const leftOut = await setLeftOut(id, true, visitor);
  const blocked = await setBlocked(id, true, visitor);
  const deleted = await remove(id, email, visitor);
  return [history, promoted, spared, leftOut, blocked, deleted].map(({ status }) => status);
}
