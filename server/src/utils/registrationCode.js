// Makes a registration code like "REG-7KQ2MXPA" (SPEC §2).
// No I, O, 0 or 1, because people mix them up when they read the code out.

import { randomInt } from "node:crypto";

const CODE_CHARACTERS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const CODE_LENGTH = 8;

export function createRegistrationCode() {
  let code = "REG-";

  for (let index = 0; index < CODE_LENGTH; index++) {
    // randomInt is a secure random number, so codes cannot be guessed.
    const position = randomInt(CODE_CHARACTERS.length);
    code = code + CODE_CHARACTERS[position];
  }

  return code;
}
