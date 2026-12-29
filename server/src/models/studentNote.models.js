import { Schema, model } from "mongoose";

export const MAX_NOTE_LENGTH = 500;

// What an admin or faculty member writes about talking to a student, such as
// "spoke on 29 Dec", so nobody chases the same person twice. Only admins can
// read it. Kept by email, because most students haven't joined the site yet.
const studentNoteSchema = new Schema(
  {
    email: { type: String, required: true, lowercase: true, trim: true },
    text: { type: String, required: true, trim: true, maxlength: MAX_NOTE_LENGTH },
    authorId: { type: Schema.Types.ObjectId, ref: "User", required: true },
  },
  { timestamps: true },
);

export const StudentNote = model("StudentNote", studentNoteSchema);
