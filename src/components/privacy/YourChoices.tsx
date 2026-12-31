import type { ReactNode } from "react";

import { SupportLink } from "./SupportLink.tsx";

export function YourChoices(): ReactNode {
  return (
    <>
      <section>
        <h2 id="deleting">How to have it deleted</h2>
        <p>
          <strong>A Fable:</strong> delete it yourself under <strong>Your Fables</strong>, where Floorfable opens. What
          you wrote to the assistant about it goes with it.
        </p>
        <p>
          <strong>A conversation with the assistant:</strong> press <strong>Start over</strong> above it.
        </p>
        <p>
          <strong>A connected app:</strong> choose <strong>Disconnect</strong> in the settings. It can&apos;t get at
          your homes any more, but keeps what it already read.
        </p>
        <p>
          <strong>Your account:</strong> you can&apos;t delete it yourself yet. Write to <SupportLink /> from the email
          address of your account, and we delete it for you. Your account, your Fables, your conversations, your
          readings and your sign-ins are then gone at once, and the files of your pictures about a day later.
        </p>
        <p>Some things stay:</p>
        <ul>
          <li>
            The audit log keeps when you joined and what admins did about your account, with your email address and
            theirs. It also says that your account was deleted.
          </li>
          <li>Invites keep the address they were sent to, and the address of the admin who sent them.</li>
          <li>
            We still know what each question to Claude was for, how it went and what it cost, and what was used in
            Floorfable, but not whose it was.
          </li>
          <li>The backups still have what was deleted. It&apos;s gone from them about 14 days later.</li>
          <li>Photos you took stay in your browser until you delete them there or clear its site data.</li>
          <li>Copies of plan pictures stay in your browser until you sign out or clear its cache.</li>
          <li>The companies above keep what they have by their own rules.</li>
        </ul>
      </section>
      <section>
        <h2 id="asking">How to ask</h2>
        <p>
          Write to <SupportLink /> if you want to know what we have about you, if something is wrong, or if you have a
          question. You can also write if you were invited and never joined.
        </p>
        <p>When we change this page, we change the date at the top too.</p>
      </section>
    </>
  );
}
