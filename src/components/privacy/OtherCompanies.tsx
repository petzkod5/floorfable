import type { ReactNode } from "react";

const TRAINING = "https://privacy.claude.com/en/articles/7996868-is-my-data-used-for-model-training";
const KEEPING = "https://privacy.claude.com/en/articles/7996866-how-long-do-you-store-my-organization-s-data";
const COVERED_MODELS = "https://support.claude.com/en/articles/15425695";

export function OtherCompanies(): ReactNode {
  return (
    <section>
      <h2 id="other-companies">Which other companies are involved</h2>
      <Anthropic />
      <h3>Brevo sends our emails</h3>
      <p>
        It gets your email address and the text of the email, such as the link that confirms your address. It keeps a
        record of the emails it sent, notes when one is opened, and deletes that record after about 30 days.
      </p>
      <h3>Cloudflare stands between you and Floorfable</h3>
      <p>
        Everything you send to Floorfable and get back passes through Cloudflare, with your IP address. It also stores
        our backups, which are encrypted before they leave the server, so Cloudflare can&apos;t read them. And it passes
        on what you write to our support address, which then arrives in an ordinary mailbox.
      </p>
      <h3>GitHub and Apple, if you sign in with them</h3>
      <p>They know that you use Floorfable, and when you sign in.</p>
      <h3>Our server</h3>
      <p>
        The app and everything it stores are on a server that we rent in the United States. The backups at Cloudflare
        are kept in North America.
      </p>
    </section>
  );
}

function Anthropic(): ReactNode {
  return (
    <>
      <h3>Anthropic makes Claude</h3>
      <p>
        It gets the pictures of your plans, what you tell the designer, what you write to the assistant with a
        description and pictures of the home, and Claude&apos;s answers. Anthropic says about this:
      </p>
      <ul>
        <li>
          <a href={TRAINING}>By default, it doesn&apos;t train its models with them.</a>
        </li>
        <li>
          <a href={KEEPING}>It deletes them within 30 days.</a> If its safety systems find that something breaks its
          rules, it keeps that for up to 2 years. It may also keep things longer if the law asks for it.
        </li>
        <li>
          <a href={COVERED_MODELS}>For some models, it keeps them for at least 30 days.</a> If its safety systems flag
          something there, a small group of approved people may look at it. One of these models is Claude Opus 5.6. We
          use it when the first reading looks wrong, or when you have a plan read again.
        </li>
      </ul>
    </>
  );
}
