
import { randomInt } from "node:crypto";

const CODE_CHARACTERS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const CODE_LENGTH = 8;

export function createRegistrationCode() {
  let code = "REG-";

  for (let index = 0; index < CODE_LENGTH; index++) {
    // randomInt is secure, codes cannot be guessed
    const position = randomInt(CODE_CHARACTERS.length);
    code = code + CODE_CHARACTERS[position];
  }

  return code;
}
