export const bookingError = (message) => Object.assign(new Error(message), { code: "P0001" });
