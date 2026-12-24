import { randomInt } from "node:crypto";

/** No 0/O, 1/I/L or U, so a reference can be read out over the phone. */
export const REFERENCE_ALPHABET = "23456789ABCDEFGHJKMNPQRSTVWXYZ";

export const newReference = () =>
  `CFX-${Array.from({ length: 7 }, () => REFERENCE_ALPHABET[randomInt(REFERENCE_ALPHABET.length)]).join("")}`;

export const normalizeReference = (input: string) => {
  const raw = input.toUpperCase().replace(/[^A-Z0-9]/g, "").replace(/^CFX/, "");
  return `CFX-${raw}`;
};
