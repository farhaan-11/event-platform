// The login token (JWT) and the cookie that carries it (D13, SPEC §0 Auth cookie).

import jwt from "jsonwebtoken";
import { env } from "../config/env.js";

export const TOKEN_COOKIE_NAME = "token";

const TOKEN_DAYS = 7;
const TOKEN_MAX_AGE_MS = TOKEN_DAYS * 24 * 60 * 60 * 1000;

// The token only holds the organization id. The server signs it with JWT_SECRET,
// so nobody can change the id without the signature breaking.
export function createToken(organizationId) {
  const payload = { organizationId: organizationId.toString() };
  return jwt.sign(payload, env.jwtSecret, { expiresIn: `${TOKEN_DAYS}d` });
}

// Returns the organization id, or null if the token is broken, changed or expired.
export function readToken(token) {
  try {
    // We accept only HS256, the algorithm we sign with.
    const payload = jwt.verify(token, env.jwtSecret, { algorithms: ["HS256"] });
    return payload.organizationId;
  } catch {
    return null;
  }
}

// httpOnly: JavaScript in the page cannot read the cookie, so XSS cannot steal it.
// sameSite lax: other sites cannot send it with their forms (CSRF protection).
// secure: only sent over HTTPS in production.
function getCookieOptions() {
  return {
    httpOnly: true,
    sameSite: "lax",
    secure: env.isProduction,
    path: "/",
  };
}

export function setAuthCookie(res, token) {
  const options = getCookieOptions();
  options.maxAge = TOKEN_MAX_AGE_MS;
  res.cookie(TOKEN_COOKIE_NAME, token, options);
}

// The browser deletes a cookie only if the options match the ones used to set it.
export function clearAuthCookie(res) {
  res.clearCookie(TOKEN_COOKIE_NAME, getCookieOptions());
}
