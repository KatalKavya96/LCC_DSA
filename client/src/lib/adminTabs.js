// The sections of the admin page. The one that is open is in the address, as
// `?tab=`, so Back from a profile returns to it.
export const TABS = [
  { id: "milestones", label: "Milestones" },
  { id: "attention", label: "Needs attention" },
  {
    id: "scores",
    label: "Contest scores",
    tabs: [
      { id: "contests", label: "Contests" },
      { id: "juspay", label: "Juspay readiness" },
    ],
  },
  { id: "dropoff", label: "Drop-off" },
  { id: "reviews", label: "Reviews" },
  {
    id: "students",
    label: "Students",
    tabs: [
      { id: "accounts", label: "All accounts" },
      { id: "assignments", label: "Assignments" },
    ],
  },
  {
    id: "manage",
    label: "Manage",
    tabs: [
      { id: "dates", label: "Contest dates" },
      { id: "newton", label: "Newton scores" },
      { id: "announcements", label: "Announcements" },
      { id: "report", label: "Report" },
      { id: "audit", label: "Audit log" },
      { id: "setup", label: "Setup" },
    ],
  },
];

const PAGES = TABS.flatMap((t) => t.tabs ?? [t]).map((t) => t.id);

// Google sends the admin back in the middle of a marks sync with `sheetState`.
export function openTab(params) {
  if (params.has("sheetState")) return "newton";
  const tab = params.get("tab");
  return PAGES.includes(tab) ? tab : PAGES[0];
}

export const groupOf = (tab) => TABS.find((t) => t.id === tab || t.tabs?.some((s) => s.id === tab));
