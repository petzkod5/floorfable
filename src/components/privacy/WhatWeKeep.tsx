import type { ReactNode } from "react";

export function WhatWeKeep(): ReactNode {
  return (
    <section>
      <h2 id="what-we-keep">What we keep</h2>
      <YourAccount />
      <YourHomes />
      <WhatYouUse />
      <h3>Invites and the audit log</h3>
      <p>
        An invite keeps the email address it was sent to, who sent it, when, and which account used it. A list called
        the audit log notes when someone joins, and what admins do, such as inviting, blocking or deleting someone. Each
        entry has the email addresses of the people it&apos;s about, and of the admin.
      </p>
      <p>
        If you&apos;re an admin and choose between 3D models of furniture, we keep what you chose and when, with the
        number of your account but not your name or email address.
      </p>
      <h3>The server&apos;s log</h3>
      <p>
        The server writes down errors and what each reading and each answer of the assistant cost. This log isn&apos;t
        meant to hold names, email addresses or anything from your plans.
      </p>
      <InYourBrowser />
    </section>
  );
}

function YourAccount(): ReactNode {
  return (
    <>
      <h3>Your account</h3>
      <ul>
        <li>Your email address and a name. If you sign up with an email, the name is the part before the @.</li>
        <li>Your password, but only scrambled (as a hash), so we can&apos;t read it.</li>
        <li>
          If you sign in with GitHub or Apple: the name, the email address and the account number they give us. From
          GitHub also the address of your profile picture.
        </li>
        <li>When you joined, who invited you, and when you last used Floorfable, noted about once an hour.</li>
        <li>For each device you sign in on: its IP address, and the name and version of its browser.</li>
        <li>
          For each app you connect: its name, what it may do and since when. Its keys are only kept scrambled (as a
          hash).
        </li>
        <li>
          For a short time, how often someone typed a wrong password for an email address, how many emails it was sent,
          and how many requests came from an IP address. This stops people who guess passwords.
        </li>
      </ul>
    </>
  );
}

function YourHomes(): ReactNode {
  return (
    <>
      <h3>Your homes</h3>
      <ul>
        <li>
          Each home you save, called a Fable: its name, which usually comes from the name of your file, the picture of
          each floor, a small one for your list, and your furniture, paint, flooring, roof and settings.
        </li>
        <li>Your answers about your taste, if you give any. They&apos;re kept with the home and deleted with it.</li>
        <li>
          What Claude answered about your plans, and the latest design it made. And for each question to Claude: what it
          was for, how long it took, how it ended and what it cost.
        </li>
        <li>
          If you use the assistant: what you wrote, what it answered and did, and what that cost. This belongs to the
          Fable it was about. While it works on an answer, also the description and the pictures of your home that it
          got.
        </li>
        <li>
          A PDF stays on your device. Your browser turns its first 20 pages into pictures and sends only those. A photo
          is sent as it is. We make a new picture from it without hidden details, such as the place and the camera, and
          delete the photo.
        </li>
        <li>
          If you use real sunlight: the city, the date, the time and which way your home faces. With{" "}
          <strong>Use my location</strong>, your browser rounds your place to about 10 km first. We never get the exact
          one.
        </li>
      </ul>
    </>
  );
}

function WhatYouUse(): ReactNode {
  return (
    <>
      <h3>What you use</h3>
      <p>
        We note the days you&apos;re here, and when you have a plan read, when you save, open, change or delete a home,
        and when you look through the stores. With it we keep a few facts, such as how many floors a home has, how long
        a reading took or why it failed, and which parts of a home you changed, such as paint or furniture.
      </p>
      <p>
        This shows us which parts of Floorfable people need, and which don&apos;t work well. We keep no names with it,
        nothing you type, nothing from your plans and no IP address. You can&apos;t switch it off at the moment.
      </p>
    </>
  );
}

function InYourBrowser(): ReactNode {
  return (
    <>
      <h3>What stays in your browser</h3>
      <p>
        The photos you take in Floorfable, the settings of this browser, such as graphics, shortcuts and what you keep
        at hand on a walk, where you last were in each home and which hints you&apos;ve seen are kept in your browser
        only. We never get them.
      </p>
      <p>
        Your browser also keeps copies of plan pictures you looked at, so that they open faster next time. It uses the
        small plans in your list for up to 30 days. When you sign out, Floorfable tells it to delete them. Some older
        browsers can&apos;t do that, and it doesn&apos;t happen when your sign-in runs out. The copies then stay until
        your browser drops them or you clear its cache.
      </p>
      <p>
        Floorfable&apos;s cookies are only for signing in, opening an invite and connecting an app. One keeps you signed
        in for up to 30 days, and the others last a day at most. Cloudflare, which stands in front of Floorfable, may
        set one of its own to tell people from bots.
      </p>
    </>
  );
}
