// Pure helpers for the crew feed (no database here, so tests can import them).
// Crew members are shown as a first name and a last initial, never more.

/** "Maya Lopez" → "Maya L."; one name stays as it is. Extra spaces are collapsed. */
export function crewName(full: string): string {
  const parts = full.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '';
  const first = parts[0]!;
  if (parts.length === 1) return first;
  const last = parts[parts.length - 1]!;
  return `${first} ${last[0]!.toUpperCase()}.`;
}

/** "Maya Lopez" → "Maya". */
export function firstName(full: string): string {
  return full.trim().split(/\s+/).filter(Boolean)[0] ?? '';
}

/** Two letters for an avatar: "Maya L." → "ML", "Cher" → "C". */
export function crewInitials(full: string): string {
  const parts = full.trim().split(/\s+/).filter(Boolean);
  return parts.slice(0, 2).map((p) => p[0]!.toUpperCase()).join('');
}
