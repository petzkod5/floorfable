export const SERVICES = ["Google", "Apple", "GitHub"] as const;

export type ServiceName = (typeof SERVICES)[number];
