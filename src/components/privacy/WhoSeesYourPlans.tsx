import type { ReactNode } from "react";

export function WhoSeesYourPlans(): ReactNode {
  return (
    <section>
      <h2 id="who-sees-your-plans">Who sees your plans</h2>
      <p>
        <strong>You.</strong> Nobody else can open your homes in Floorfable, and there are no links to share them.
      </p>
      <p>
        <strong>Claude.</strong> It gets the pictures of the pages or floors, and our instructions for reading them. We
        don&apos;t send your name, your email address or the name of your file. But Claude sees whatever is printed on
        the plan, such as a name or a street. If you let it design your home, it also gets your answers, the names and
        shapes of your rooms and the names of furniture that stays.
      </p>
      <p>
        If you write to the assistant, Claude also gets your messages, what was said before, and a description of the
        open home: its name, rooms, sizes, furniture, paint, flooring, sunlight with its city, and where in it you are.
        If it needs to see more, it gets a picture of a floor that your browser draws. If you ask about your other
        Fables, it gets their names.
      </p>
      <p>
        <strong>Apps you connect.</strong> If you connect Claude or another app to your account, it sees all your homes:
        their names, plans, furniture and settings. If you allow it, it can change and delete them too. It doesn&apos;t
        get the pictures you uploaded. Whoever makes the app gets what it reads and handles it by their own rules.
        Without your consent no app sees anything.
      </p>
      <p>
        <strong>Not the admins.</strong> Admins look after the accounts. They see your email address, when you joined
        and were last here, how you sign in, who invited you, whether you&apos;re an admin or blocked, whether
        you&apos;re left out of the totals of what people use, and how many homes you saved. They also see what your
        readings and the assistant cost this month and last month, the invites and the audit log. They can&apos;t see
        your homes, their names, your plans, what you write to the assistant, your password or your IP address. They see
        totals of what everyone uses, but not what a single person does.
      </p>
      <p>
        <strong>Whoever runs the server</strong> could technically get at what is stored on it, as with any online
        service.
      </p>
    </section>
  );
}
