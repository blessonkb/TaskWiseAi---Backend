const nodemailer = require("nodemailer");
const User = require("../models/user");
const express = require("express");
const router = express.Router();

router.post("/forgot-password", async (req, res) => {
  const { email } = req.body;
  const user = await User.findOne({ email });
  if (!user) {
    return res.status(404).json({ message: "User not found" });
  }
  const otp = Math.floor(100000 + Math.random() * 900000).toString();
  user.otp = otp;
  user.otpExpiry = Date.now() + 5 * 60 * 1000;
  await user.save();

  const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: {
      user: "nilavililla@gmail.com",
      pass: "oppikanam",
    },
  });
  await transporter.sendMail({
    from: "nilavililla@gmail.com",
    to: email,
    subject: "OTP for password reset",
    text: `Your OTP to reset password is ${otp} valid for 5 minutes `,
  });
  return res.status(200).json({ message: "OTP sent successfully" });
});

router.post("/verify", async (req, res) => {
  const { email, otp } = req.body;
  const user = await User.findOne({ email });
  if (!user) {
    return res.json({ message: "User not found" });
  }
  if (user.otp !== otp || user.otpExpiry < Date.now()) {
    return res.json({ message: "Invalid OTP" });
  }
  return res.json({ message: "OTP verified successfully" });
});

router.post("/reset-password", async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email });
  if (!user) {
    return res.json({ message: "User not found" });
  }
  user.password = password;
  user.otp = null;
  user.otpExpiry = null;
  await user.save();
  return res.json({ message: "Password reset successfully" });
});

module.exports = router;
