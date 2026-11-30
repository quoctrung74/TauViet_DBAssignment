export const paramsRequired = (query, keys) =>
  keys.every((k) => typeof query[k] === "string" && query[k].trim());
export const dayIsValid = (day) =>
  /^\d{4}-\d{2}-\d{2}$/.test(day) && !Number.isNaN(Date.parse(`${day}T00:00:00`));
export const validId = (value, max) =>
  typeof value === "string" && value.trim() && value.length <= max;
