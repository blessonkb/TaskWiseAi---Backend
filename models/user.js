const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
  {
    fullName: {
      type: String,
      required: true,
      trim: true,
      minlength: 3,
    },

    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },

    password: {
      type: String,
      required: true,
    },

    profilePic: {
      type: String,
      default: null,
    },

    github: {
      username: { type: String, required: true, trim: true },
      token: { type: String, required: true, trim: true },
    },
    otp: { type: String },
    otpExpiry: { type: Date },
  },
  { timestamps: true }
);
module.exports = mongoose.model("User", userSchema);
