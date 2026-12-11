/** Small formatting helpers. */
export function formatTime(ms) {
  const totalSeconds = Math.max(0, Math.ceil(ms / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

export function formatMinutes(minutes) {
  return `${minutes} دقیقه`;
}

export function pluralPlayers(count) {
  return `${count} بازیکن`;
}
