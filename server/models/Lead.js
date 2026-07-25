import mongoose from "mongoose";

const BUDGET_RANGES = ["<1k", "1k-5k", "5k-20k", "20k+"];
const STATUSES = ["New", "Contacted", "Closed"];

const leadSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Name is required"],
      trim: true,
      minlength: 2,
      maxlength: 100,
    },
    email: {
      type: String,
      required: [true, "Email is required"],
      trim: true,
      lowercase: true,
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, "Enter a valid email address"],
    },
    budgetRange: {
      type: String,
      required: [true, "Budget range is required"],
      enum: {
        values: BUDGET_RANGES,
        message: "Budget range must be one of: " + BUDGET_RANGES.join(", "),
      },
    },
    message: {
      type: String,
      required: [true, "Message is required"],
      trim: true,
      minlength: 10,
      maxlength: 2000,
    },
    status: {
      type: String,
      enum: STATUSES,
      default: "New",
    },
  },
  { timestamps: true }
);

// Speeds up /api/leads search-by-name-or-email and admin sort-by-date
leadSchema.index({ name: "text", email: "text" });
leadSchema.index({ createdAt: -1 });

export const BUDGET_RANGE_VALUES = BUDGET_RANGES;
export const STATUS_VALUES = STATUSES;
export default mongoose.model("Lead", leadSchema);
