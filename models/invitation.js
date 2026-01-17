const mongoose = require("mongoose");

const invitationSchema = new mongoose.Schema(
  {
    projectId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Project",
      required: true,
    },

    projectName: {
      type: String,
      required: true,
    },

    inviterEmail: {
      type: String,
      required: true,
    },

    inviterName: {
      type: String,
      required: true,
    },

    inviteeEmail: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
    },

    role: {
      type: String,
      required: true,
    },

    status: {
      type: String,
      enum: ["pending", "accepted", "rejected"],
      default: "pending",
    },

    invitedAt: {
      type: Date,
      default: Date.now,
    },

    respondedAt: {
      type: Date,
    },
  },
  { timestamps: true }
);

// Index for faster queries
invitationSchema.index({ inviteeEmail: 1, status: 1 });
invitationSchema.index({ projectId: 1 });

module.exports = mongoose.model("Invitation", invitationSchema);
