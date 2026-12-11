// blocks e, +, - and . in number boxes
export function blockNonDigitKeys(keyEvent) {
  const blockedKeys = ["e", "E", "+", "-", "."];
  if (blockedKeys.includes(keyEvent.key)) {
    keyEvent.preventDefault();
  }
}
