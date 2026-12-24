import Link from "next/link";
import type { ReactNode } from "react";

import styles from "./form.module.css";

export function EmailField(): ReactNode {
  return (
    <label className={styles["field"]}>
      <span>Email</span>
      <input type="email" name="email" autoComplete="username" placeholder="you@example.com" required />
    </label>
  );
}

export function PasswordField(): ReactNode {
  return (
    <label className={styles["field"]}>
      <span>Password</span>
      <input type="password" name="password" autoComplete="current-password" placeholder="Your password" required />
    </label>
  );
}

export function ForgotLink(): ReactNode {
  return (
    <p className={styles["forgot"]}>
      <Link href="/forgot-password">Forgot password?</Link>
    </p>
  );
}

export function CreateAccountLine(): ReactNode {
  return (
    <p className={styles["create"]}>
      New here? <Link href="/signup">Create an account</Link>
    </p>
  );
}

export function SignInButton(): ReactNode {
  return (
    <button className={styles["main"]} type="submit">
      Sign in
    </button>
  );
}

export function OrLine({ children }: { children: ReactNode }): ReactNode {
  return <p className={styles["or"]}>{children}</p>;
}
