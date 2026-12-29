import mongoose from "mongoose";
import { RosterEntry } from "../models/roster.models.js";
import { MAX_NOTE_LENGTH, StudentNote } from "../models/studentNote.models.js";
import { User } from "../models/user.models.js";
import { ApiError } from "../utils/api-error.js";
import { ApiResponse } from "../utils/api-response.js";
import { asyncHandler } from "../utils/async-handler.js";
import { recordAudit } from "../utils/audit.js";

export const addStudentNote = asyncHandler(async (req, res) => {
  const email = typeof req.body?.email === "string" ? req.body.email.trim().toLowerCase() : "";
  const text = typeof req.body?.text === "string" ? req.body.text.trim() : "";
  if (!text) throw new ApiError(400, "Write the note first");
  if (text.length > MAX_NOTE_LENGTH) throw new ApiError(400, `Keep it to ${MAX_NOTE_LENGTH} characters`);
  const known = email && ((await RosterEntry.exists({ email })) || (await User.exists({ email })));
  if (!known) throw new ApiError(404, "Student not found");
  const note = await StudentNote.create({ email, text, authorId: req.user._id });
  // The audit log can't be edited, so it never holds the words: a removed note
  // has to be gone.
  await recordAudit({ req, action: "note.create", targetType: "note", targetId: note._id, after: { email } });
  return res.status(201).json(new ApiResponse(201, {}, "Note saved"));
});

export const deleteStudentNote = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.noteId)) throw new ApiError(400, "Invalid note id");
  const note = await StudentNote.findByIdAndDelete(req.params.noteId).lean();
  if (!note) throw new ApiError(404, "Note not found");
  await recordAudit({ req, action: "note.delete", targetType: "note", targetId: note._id, before: { email: note.email } });
  return res.status(200).json(new ApiResponse(200, {}, "Note removed"));
});
