export type TestAccount = { username: string; password: string; email: string };

export function emailFor(typed: string, testAccount: TestAccount | null): string {
  const email = typed.trim();
  return email.toLowerCase() === testAccount?.username ? testAccount.email : email;
}
