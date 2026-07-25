import mongoose from "mongoose";

// There is intentionally no plaintext password field anywhere in this model —
// only the bcrypt hash is ever stored. See scripts/seedAdmin.js for how the
// first admin account gets created.
const adminSchema = new mongoose.Schema(
  {
    email: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
    },
    passwordHash: {
      type: String,
      required: true,
    },
  },
  { timestamps: true }
);

export default mongoose.model("Admin", adminSchema);
