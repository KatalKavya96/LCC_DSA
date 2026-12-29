import { Download } from "lucide-react";
import { batchLabel } from "../../lib/batch.js";
import { toCsv } from "../../lib/csv.js";
import { indiaDay } from "../../lib/indiaTime.js";
import { saveFile } from "../../lib/saveFile.js";
import { ghost } from "./ui.js";

const PERSON = [
  ["Name", (s) => s.name],
  ["Email", (s) => s.email],
  ["Enrollment no", (s) => s.enrollmentNo],
  ["Group", (s) => s.group],
  ["Batch", (s) => batchLabel(s.graduationYear)],
];
const fileName = (name) => `lcc-dsa-${name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}-${indiaDay(new Date())}.csv`;

// Saves the students on screen as a file that opens in Excel or Sheets: who
// they are, then `columns` as [[title, read]].
export default function DownloadList({ name, students, columns }) {
  return (
    <button
      disabled={!students.length}
      onClick={() => saveFile(new Blob([toCsv([...PERSON, ...columns], students)], { type: "text/csv" }), fileName(name))}
      className={`${ghost} inline-flex items-center gap-2`}
    >
      <Download size={14} /> Download
    </button>
  );
}
