/** 30 -> "30 min", 60 -> "1 hr", 90 -> "1 hr 30 min" */
export function formatDuration(totalMinutes: number) {
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;

  return [hours && `${hours} hr`, (minutes || !hours) && `${minutes} min`]
    .filter(Boolean)
    .join(" ");
}

/** 0 -> "None", 120 -> "2 hours", 2880 -> "2 days" */
export function formatNotice(minutes: number) {
  if (minutes === 0) return "None";
  const [amount, unit] =
    minutes % 1440 === 0
      ? [minutes / 1440, "day"]
      : minutes % 60 === 0
        ? [minutes / 60, "hour"]
        : [minutes, "minute"];
  return `${amount} ${unit}${amount === 1 ? "" : "s"}`;
}
