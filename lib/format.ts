const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

export const inr = (value: number): string =>
  `₹${value.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const parts = (iso: string): [number, number, number] => {
  const [year = 0, month = 1, day = 1] = iso.slice(0, 10).split('-').map(Number);
  return [year, month, day];
};

export const monthLabel = (iso: string): string => {
  const [year, month] = parts(iso);
  return `${MONTHS[month - 1]} ${year}`;
};

export const longDate = (iso: string): string => {
  const [year, month, day] = parts(iso);
  const weekday = new Date(Date.UTC(year, month - 1, day)).toLocaleDateString('en-IN', { weekday: 'short', timeZone: 'UTC' });
  return `${weekday}, ${day} ${MONTHS[month - 1]?.slice(0, 3)} ${year}`;
};

export const monthName = (iso: string): string => MONTHS[parts(iso)[1] - 1] ?? '';
