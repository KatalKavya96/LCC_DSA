import { useSyncExternalStore } from "react";

// The New Year look: colours, a string of lights, a greeting and fireworks. It
// goes away by itself at this moment, also on a page that is already open.
// public/theme.js holds the same time, so the colours are right from the start.
export const NEW_YEAR_ENDS = Date.parse("2027-01-03T00:35:00+05:30");
const FIREWORKS_KEY = "new-year-fireworks";

export const isNewYear = (now = Date.now()) => now < NEW_YEAR_ENDS;

const paint = () => {
  if (isNewYear()) document.documentElement.dataset.season = "new-year";
  else delete document.documentElement.dataset.season;
};

function subscribe(notify) {
  paint();
  if (!isNewYear()) return () => {};
  const check = () => {
    paint();
    notify();
  };
  const timer = setTimeout(check, NEW_YEAR_ENDS - Date.now());
  // Timers stand still while a computer sleeps, so look again on return.
  document.addEventListener("visibilitychange", check);
  window.addEventListener("focus", check);
  return () => {
    clearTimeout(timer);
    document.removeEventListener("visibilitychange", check);
    window.removeEventListener("focus", check);
  };
}

export const useNewYear = () => useSyncExternalStore(subscribe, () => isNewYear());

// True once a day in each browser. Call it when the fireworks start.
export function fireworksDue() {
  const today = new Date().toDateString();
  try {
    if (localStorage.getItem(FIREWORKS_KEY) === today) return false;
    localStorage.setItem(FIREWORKS_KEY, today);
    return true;
  } catch {
    return false; // Without storage they would come back on every page load.
  }
}
