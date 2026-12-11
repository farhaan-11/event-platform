
import jwt from "jsonwebtoken";
import { env } from "../config/env.js";

export const TOKEN_COOKIE_NAME = "token";

const TOKEN_DAYS = 7;
const TOKEN_MAX_AGE_MS = TOKEN_DAYS * 24 * 60 * 60 * 1000;

export function createToken(organizationId) {
  const payload = { organizationId: organizationId.toString() };
  return jwt.sign(payload, env.jwtSecret, { expiresIn: `${TOKEN_DAYS}d` });
}

export function readToken(token) {
  try {
    const payload = jwt.verify(token, env.jwtSecret, { algorithms: ["HS256"] });
    return payload.organizationId;
  } catch {
    return null;
  }
}

// httpOnly: JS cannot read it. sameSite lax: blocks CSRF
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

// clearing a cookie needs the same options as setting it
export function clearAuthCookie(res) {
  res.clearCookie(TOKEN_COOKIE_NAME, getCookieOptions());
}
