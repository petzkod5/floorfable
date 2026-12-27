import type { ReactNode } from "react";

export function WhatWeKeep(): ReactNode {
  return (
    <section>
      <h2 id="what-we-keep">What we keep</h2>
      <YourAccount />
      <YourHomes />
      <h3>Invites and the audit log</h3>
      <p>
        An invite keeps the email address it was sent to, who sent it, when, and which account used it. A list called
        the audit log notes when someone joins, and what admins do, such as inviting, blocking or deleting someone. Each
        entry has the email addresses of the people it&apos;s about, and of the admin.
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
        <li>When you joined, who invited you, and when you last used Floorfable, noted at most once an hour.</li>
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
          each floor, a small one for your list, and your furniture, paint, roof and settings.
        </li>
        <li>What Claude answered about your plans, and what that cost.</li>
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

function InYourBrowser(): ReactNode {
  return (
    <>
      <h3>What stays in your browser</h3>
      <p>
        The photos you take in Floorfable, the settings of this browser, such as graphics and shortcuts, where you last
        were in each home and which hints you&apos;ve seen are kept in your browser only. We never get them.
      </p>
      <p>
        Floorfable&apos;s cookies are only for signing in, opening an invite and connecting an app. One keeps you signed
        in for up to 30 days, and the others last a day at most. Cloudflare, which stands in front of Floorfable, may
        set one of its own to tell people from bots.
      </p>
    </>
  );
}
