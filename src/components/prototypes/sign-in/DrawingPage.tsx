import type { ReactNode } from "react";

import { DRAWN_HOUSES } from "./drawing/draw-house.ts";
import { BrandMark } from "./form/BrandMark.tsx";
import { CreateAccountLine, EmailField, ForgotLink, OrLine, PasswordField, SignInButton } from "./form/Fields.tsx";
import { ServiceButtons } from "./form/ServiceButtons.tsx";
import { SignInForm } from "./form/SignInForm.tsx";
import { PaintedBackdrop } from "./PaintedBackdrop.tsx";

import styles from "./pages.module.css";

export function DrawingPage({ isPaused }: { isPaused: boolean }): ReactNode {
  return (
    <>
      <PaintedBackdrop painting={DRAWN_HOUSES} isPaused={isPaused} />
      <main className={styles["sheet"]}>
        <p className={styles["brand"]}>
          <BrandMark /> Floorfable
        </p>
        <h1>Sign in</h1>
        <SignInForm>
          <EmailField />
          <div className={styles["withForgot"]}>
            <PasswordField />
            <ForgotLink />
          </div>
          <SignInButton />
        </SignInForm>
        <OrLine>or continue with</OrLine>
        <ServiceButtons layout="row" />
        <footer>
          <CreateAccountLine />
        </footer>
      </main>
    </>
  );
}
