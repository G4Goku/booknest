/** 30 -> "30 min", 60 -> "1 hr", 90 -> "1 hr 30 min" */
export function formatDuration(totalMinutes: number) {
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;

  return [hours && `${hours} hr`, (minutes || !hours) && `${minutes} min`]
    .filter(Boolean)
    .join(" ");
}
