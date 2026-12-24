import type { ReactNode } from "react";

import { BrandMark } from "./form/BrandMark.tsx";
import { CreateAccountLine, EmailField, ForgotLink, OrLine, PasswordField, SignInButton } from "./form/Fields.tsx";
import { ServiceButtons } from "./form/ServiceButtons.tsx";
import { SignInForm } from "./form/SignInForm.tsx";
import { Room } from "./room/Room.tsx";

import styles from "./pages.module.css";

export function DoorwayPage({ isPaused }: { isPaused: boolean }): ReactNode {
  return (
    <>
      <Room isPaused={isPaused} />
      <main className={styles["door"]}>
        <h1>
          <BrandMark size={26} /> Floorfable
        </h1>
        <SignInForm>
          <EmailField />
          <PasswordField />
          <SignInButton />
          <ForgotLink />
        </SignInForm>
        <OrLine>or</OrLine>
        <ServiceButtons layout="icons" />
        <CreateAccountLine />
      </main>
    </>
  );
}
