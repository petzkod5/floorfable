import type { ReactNode } from "react";

import { describeNumber } from "../describe-number.ts";

type ShareTableProps = {
  heads: [name: string, amount: string];
  rows: { name: string; amount: number }[];
  whole: number;
};

const shareFormat = new Intl.NumberFormat("en-US", { style: "percent" });

export function ShareTable({ heads: [nameHead, amountHead], rows, whole }: ShareTableProps): ReactNode {
  return (
    <table className="desk-table usage-table">
      <thead>
        <tr>
          <th scope="col">{nameHead}</th>
          <th scope="col">{amountHead}</th>
          <th scope="col">Share</th>
        </tr>
      </thead>
      <tbody>
        {rows.map(({ name, amount }) => (
          <tr key={name}>
            <th scope="row">{name}</th>
            <td data-head={amountHead}>{describeNumber(amount)}</td>
            <td>
              <div className="share-bar" data-some={amount > 0 || undefined}>
                <span style={{ width: `${(amount / whole) * 100}%` }} />
              </div>
              {shareFormat.format(amount / whole)}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
