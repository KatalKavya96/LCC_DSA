import { User } from "../models/user.models.js";

// Who runs LCC DSA, for the tag beside a name: "faculty", "admin" or null. It is
// read from what set-role.js saved, so nobody can give themselves a tag. Faculty
// are admins too: the tag only changes the wording.
export const lccTagOf = ({ role, isFaculty }) => (role !== "admin" ? null : isFaculty ? "faculty" : "admin");

export async function lccTags(userIds) {
  const admins = await User.find({ _id: { $in: userIds }, role: "admin" }).select("role isFaculty").lean();
  const tags = new Map(admins.map((u) => [String(u._id), lccTagOf(u)]));
  return (id) => tags.get(String(id)) ?? null;
}
