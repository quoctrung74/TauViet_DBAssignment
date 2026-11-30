import crypto from "node:crypto";

export const randId = (prefix, bytes = 10) =>
  prefix + crypto.randomBytes(bytes).toString("hex").toUpperCase();
