import { Search } from "lucide-react";

export default function SearchBox({ value, onChange }) {
  return (
    <label className="flex h-10 w-72 items-center gap-2 rounded-lg bg-card px-3.5 text-sm focus-within:outline-2 focus-within:outline-brand max-sm:w-full">
      <Search size={15} className="shrink-0 text-muted-foreground" aria-hidden="true" />
      <span className="sr-only">Search all students</span>
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Name or enrollment no"
        className="w-full bg-transparent outline-none placeholder:text-subtle-foreground"
      />
    </label>
  );
}
