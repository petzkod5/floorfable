import type { ReactNode } from "react";

import { ROOM_SHELVES } from "../../lib/plan/furniture/shelves.ts";
import type { Units } from "../../lib/plan/units.ts";
import type { StoreCategory } from "../../lib/store-furniture.ts";
import type { StoreFilters } from "./store-filters.ts";

type StoreFiltersFormProps = {
  id: string;
  filters: StoreFilters;
  categories: StoreCategory[];
  units: Units;
  onChange: (change: Partial<StoreFilters>) => void;
};
type SelectProps = {
  label: string;
  value: string;
  choices: { value: string; label: string }[];
  onChange: (value: string) => void;
};
type AmountProps = { label: string; value: string; onChange: (value: string) => void };

const ROOMS = [
  { value: "", label: "Any room" },
  ...ROOM_SHELVES.map(({ name, kinds }) => ({ value: kinds.join(","), label: name })),
];

export function StoreFiltersForm({ id, filters, categories, units, onChange }: StoreFiltersFormProps): ReactNode {
  const small = units === "m" ? "cm" : "in";
  return (
    <div id={id} className="store-filters" role="group" aria-label="Filters">
      <Select label="Room" value={filters.room} choices={ROOMS} onChange={(room) => onChange({ room })} />
      <Select
        label="Kind"
        value={filters.category}
        choices={kindsToChoose(categories, filters.category)}
        onChange={(category) => onChange({ category })}
      />
      <Amount label="Lowest price" value={filters.minPrice} onChange={(minPrice) => onChange({ minPrice })} />
      <Amount label="Highest price" value={filters.maxPrice} onChange={(maxPrice) => onChange({ maxPrice })} />
      <Amount label={`Widest (${small})`} value={filters.maxWidth} onChange={(maxWidth) => onChange({ maxWidth })} />
      <Amount label={`Deepest (${small})`} value={filters.maxDepth} onChange={(maxDepth) => onChange({ maxDepth })} />
      <label className="store-in-stock">
        <input
          type="checkbox"
          checked={filters.isInStock}
          onChange={({ target }) => onChange({ isInStock: target.checked })}
        />
        In stock only
      </label>
    </div>
  );
}

function kindsToChoose(categories: StoreCategory[], chosen: string): SelectProps["choices"] {
  const kinds = categories.map(({ slug, label }) => ({ value: slug, label }));
  const isKnown = chosen === "" || kinds.some(({ value }) => value === chosen);
  return [
    { value: "", label: "Any kind" },
    ...(isKnown ? [] : [{ value: chosen, label: chosen.replaceAll("-", " ") }]),
    ...kinds,
  ];
}

function Select({ label, value, choices, onChange }: SelectProps): ReactNode {
  return (
    <label>
      {label}
      <select value={value} onChange={({ target }) => onChange(target.value)}>
        {choices.map((choice) => (
          <option key={choice.value} value={choice.value}>
            {choice.label}
          </option>
        ))}
      </select>
    </label>
  );
}

function Amount({ label, value, onChange }: AmountProps): ReactNode {
  return (
    <label>
      {label}
      <input
        type="number"
        min="0"
        inputMode="decimal"
        value={value}
        onChange={({ target }) => onChange(target.value)}
      />
    </label>
  );
}
