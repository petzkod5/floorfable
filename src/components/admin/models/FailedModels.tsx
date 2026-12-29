import type { ReactNode } from "react";

import type { FailedModel, ModelReviewsReply } from "../../../lib/model-reviews.ts";
import { Moment } from "../Moment.tsx";
import { RetryButton } from "./RetryButton.tsx";
import type { ModelChoices } from "./use-model-choices.ts";

type FailedModelsProps = { failed: ModelReviewsReply["failed"]; choices: ModelChoices };

export function FailedModels({ failed: { total, items }, choices }: FailedModelsProps): ReactNode {
  if (items.length === 0) {
    return <p className="desk-empty">Nothing has failed.</p>;
  }
  return (
    <>
      <table className="desk-table models-failed">
        <thead>
          <tr>
            <th scope="col">Product</th>
            <th scope="col">What went wrong</th>
            <th scope="col">When</th>
            <th scope="col">
              <span className="sr-only">Actions</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {items.map((model) => (
            <FailedRow key={model.job} model={model} choices={choices} />
          ))}
        </tbody>
      </table>
      {total > items.length && <p className="models-more">These are the first {items.length}.</p>}
    </>
  );
}

function FailedRow({ model, choices }: { model: FailedModel; choices: ModelChoices }): ReactNode {
  const { job, title, store, reason, attempts, failedAt } = model;
  return (
    <tr>
      <td>
        {title} <span>{store}</span>
      </td>
      <td>
        {reason}{" "}
        {attempts > 0 && (
          <span>
            After {attempts} {attempts === 1 ? "try" : "tries"}
          </span>
        )}
      </td>
      <td>
        <Moment at={failedAt} />
      </td>
      <td>
        <RetryButton
          title={title}
          isWorking={choices.isWorking}
          onRetry={() => {
            void choices.choose({ choice: "again", job }, { title, done: `${title} is lined up again.` });
          }}
        />
      </td>
    </tr>
  );
}
