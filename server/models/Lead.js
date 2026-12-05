// Lead model holds company details and requires an owner for data isolation.
import mongoose from "mongoose";

const statusHistorySchema = new mongoose.Schema(
  {
    status: {
      type: String,
      enum: ["New", "Contacted", "Meeting", "Won", "Lost"],
      required: true,
    },
    changedAt: {
      type: Date,
      required: true,
    },
    isInitial: {
      type: Boolean,
      default: false,
    },
  },
  { _id: false }
);

const leadSchema = new mongoose.Schema(
  {
    company: {
      type: String,
      required: true,
      trim: true,
      maxlength: 160,
    },
    contactPerson: {
      type: String,
      trim: true,
      maxlength: 120,
    },
    phone: {
      type: String,
      trim: true,
      maxlength: 40,
    },
    email: {
      type: String,
      trim: true,
      lowercase: true,
      maxlength: 254,
    },
    city: {
      type: String,
      trim: true,
      maxlength: 100,
    },
    status: {
      type: String,
      enum: ["New", "Contacted", "Meeting", "Won", "Lost"],
      default: "New",
      required: true,
    },
    statusHistory: {
      type: [statusHistorySchema],
      default: undefined,
    },
    nextFollowUpDate: {
      type: Date,
    },
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
  },
  { timestamps: true }
);

const Lead = mongoose.model("Lead", leadSchema);

export default Lead;
