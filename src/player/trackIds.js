export const EPHEMERAL_PREFIXES = ['external:', 'picked:'];

export const isEphemeralId = (id) =>
  EPHEMERAL_PREFIXES.some((prefix) => String(id ?? '').startsWith(prefix));

export const isEphemeralTrack = (track) => isEphemeralId(track?.id);
