import type { ReactNode } from "react";

import { BrandMark } from "./form/BrandMark.tsx";
import { CreateAccountLine, EmailField, ForgotLink, OrLine, PasswordField, SignInButton } from "./form/Fields.tsx";
import { ServiceButtons } from "./form/ServiceButtons.tsx";
import { SignInForm } from "./form/SignInForm.tsx";
import { Sunlight } from "./sunlight/Sunlight.tsx";

import styles from "./pages.module.css";

export function SunlightPage({ isPaused }: { isPaused: boolean }): ReactNode {
  return (
    <>
      <Sunlight isPaused={isPaused} />
      <main className={styles["glass"]}>
        <BrandMark size={30} />
        <h1>Sign in to Floorfable</h1>
        <ServiceButtons layout="list" />
        <OrLine>or</OrLine>
        <SignInForm>
          <div className={styles["joined"]}>
            <EmailField />
            <PasswordField />
          </div>
          <SignInButton />
        </SignInForm>
        <footer>
          <ForgotLink />
          <CreateAccountLine />
        </footer>
      </main>
    </>
  );
}
