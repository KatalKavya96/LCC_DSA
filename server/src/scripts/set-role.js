// Grant or remove the admin role. Roles can't be set through the API.
// `faculty` is an admin whose tag reads "LCC Faculty".
//   node src/scripts/set-role.js someone@nst.rishihood.edu.in admin
//   node src/scripts/set-role.js someone@nst.rishihood.edu.in faculty
//   node src/scripts/set-role.js someone@nst.rishihood.edu.in student
import "dotenv/config";
import mongoose from "mongoose";
import { User } from "../models/user.models.js";
import { recordAudit } from "../utils/audit.js";

const [email, role] = process.argv.slice(2);
if (!email || !["admin", "faculty", "student"].includes(role)) {
  console.error("Usage: node src/scripts/set-role.js <email> <admin|faculty|student>");
  process.exit(1);
}
// What the account gets, and the word for what it has now.
const saved = { role: role === "student" ? "student" : "admin", isFaculty: role === "faculty" };
const nameOf = (user) => (user.role === "admin" && user.isFaculty ? "faculty" : user.role);

await mongoose.connect(process.env.MONGO_URL);
const user = await User.findOne({ email: email.toLowerCase() });
if (!user) {
  console.log(`No user with email ${email}. They must sign in to the site once first.`);
  process.exitCode = 1;
} else if (nameOf(user) === role) {
  console.log(`${email} is already ${role}`);
} else {
  const before = nameOf(user);
  await User.updateOne({ _id: user._id }, { $set: saved });
  await recordAudit({
    actorType: "script",
    action: "role.change",
    targetType: "user",
    targetId: user._id,
    before: { role: before },
    after: { role },
  });
  console.log(`Set ${email} to ${role}`);
}
await mongoose.disconnect();
