export type Jam = { now(): Date; sleep(ms: number): Promise<void> };

export const jamSistem: Jam = {
  now: () => new Date(),
  sleep: (ms) => new Promise<void>((resolve) => setTimeout(resolve, ms)),
};
