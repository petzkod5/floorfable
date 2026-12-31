import type { ReactNode } from "react";

const TIMES = [
  { what: "Your account and your Fables", howLong: "Until you delete a Fable, or ask us to delete the account" },
  {
    what: "An account whose email address was never confirmed",
    howLong: "30 days after the last sign-up with that address",
  },
  {
    what: "Your conversation with the assistant about a Fable",
    howLong: "Until you press Start over, delete the Fable, or ask us to delete the account",
  },
  { what: "A plan that was read but not saved", howLong: "30 days" },
  {
    what: "What Claude answered about a plan",
    howLong:
      "30 days, or longer while an unsaved plan needs it. This is apart from your Fables, so that the same plan doesn't have to be read twice",
  },
  { what: "The pictures you upload", howLong: "About 2 days at most. Then only the picture we made from them is left" },
  {
    what: "A picture that nothing uses any more, for example after you delete a Fable",
    howLong: "7 days, in case you want it back. Its file goes a day later",
  },
  { what: "Your sign-in on a device, with its IP address", howLong: "Until you sign out, or 30 days" },
  { what: "An app you connected", howLong: "Until you disconnect it, or choose a new password" },
  { what: "The counts of wrong passwords, emails and requests", howLong: "A few hours" },
  { what: "Invites, the audit log and what we note about each question to Claude", howLong: "They have no end date" },
  { what: "Which 3D models of furniture an admin chose", howLong: "It has no end date" },
  {
    what: "What you use in Floorfable",
    howLong: "13 months. Then only counts for each day are left, without anything about you",
  },
  { what: "Brevo's record of the emails we sent you", howLong: "About 30 days" },
  { what: "Backups", howLong: "14 days. We make one every night" },
];

export function HowLong(): ReactNode {
  return (
    <section>
      <h2 id="how-long">How long we keep it</h2>
      <table>
        <thead className="sr-only">
          <tr>
            <th scope="col">What</th>
            <th scope="col">How long</th>
          </tr>
        </thead>
        <tbody>
          {TIMES.map(({ what, howLong }) => (
            <tr key={what}>
              <th scope="row">{what}</th>
              <td>{howLong}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
