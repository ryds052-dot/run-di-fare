// Counts plays in Vercel Web Analytics. Does nothing where analytics isn't loaded, such as the single-file copy.
// Send only the event name: never a player's name, score or answers.
export const track = (name) => globalThis.va?.('event', { name });
