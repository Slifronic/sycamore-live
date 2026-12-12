// Pure address helpers, no server imports, so the tests can load them directly.

/**
 * The mailbox behind an address, for "is this my own inbox?" and per-recipient
 * limits. Lowercased and trimmed, with a plus tag dropped from the local part:
 * "Ana+club@Gmail.com" and "ana@gmail.com" are the same mailbox.
 */
export function normaliseMailbox(raw: string): string {
  const email = raw.trim().toLowerCase();
  const at = email.lastIndexOf('@');
  if (at < 1) return email;
  const local = email.slice(0, at);
  const bare = local.split('+')[0] || local; // "+x" alone keeps its text
  return `${bare}${email.slice(at)}`;
}
