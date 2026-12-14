export function formatDate(date) {
  const year = date.getFullYear();

  const month = String(
    date.getMonth() + 1
  ).padStart(2, "0");

  const day = String(
    date.getDate()
  ).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

export function formatTime(time) {
  const hours = String(
    time.getHours()
  ).padStart(2, "0");

  const minutes = String(
    time.getMinutes()
  ).padStart(2, "0");

  return `${hours}:${minutes}`;
}

export function parseVisitDateTime(date, time) {
  const [year, month, day] = date.split("-").map(Number);
  const [hours, minutes] = time.split(":").map(Number);

  return new Date(
    year,
    month - 1,
    day,
    hours,
    minutes
  );
}

export function isValidDate(value) {
  return value instanceof Date && !isNaN(value.getTime());
}