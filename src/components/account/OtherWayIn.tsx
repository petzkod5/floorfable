import Link from "next/link";
import type { ReactNode } from "react";

import type { Answer, JoinRefusal } from "../../lib/access-rules.ts";
import { JOIN_REFUSALS } from "../../lib/auth-messages.ts";
import { withNext } from "../../lib/redirect.ts";

type OtherWayInProps = { isCreating: boolean; next: string; newcomers: Answer<JoinRefusal> };

export function OtherWayIn({ isCreating, next, newcomers }: OtherWayInProps): ReactNode {
  if (!isCreating && newcomers !== "yes") {
    return <p>{JOIN_REFUSALS[newcomers].title}.</p>;
  }
  return (
    <p>
      {isCreating ? "Already have an account?" : "New here?"}{" "}
      <Link href={withNext(isCreating ? "/login" : "/signup", next)}>
        {isCreating ? "Sign in" : "Create an account"}
      </Link>
    </p>
  );
}
