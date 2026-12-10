// Number inputs let people type "e", "-", "+" and ".". Seats are whole numbers,
// so we block those keys. Used as onKeyDown on a number input.
export function blockNonDigitKeys(keyEvent) {
  const blockedKeys = ["e", "E", "+", "-", "."];
  if (blockedKeys.includes(keyEvent.key)) {
    keyEvent.preventDefault();
  }
}
