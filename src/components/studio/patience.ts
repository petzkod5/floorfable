export type Patience = { text: string; seconds: number };

export const WHILE_SEARCHING: Patience = { text: "Usually under 15 seconds.", seconds: 15 };
export const WHILE_READING: Patience = { text: "A detailed plan can take a few minutes.", seconds: 180 };
export const WHILE_OPENING: Patience = { text: "This usually takes a second or two.", seconds: 3 };

export const OPENING = { task: "Opening your Fable", patience: WHILE_OPENING, pictures: [] };
