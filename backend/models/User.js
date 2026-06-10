const mongoose = require("mongoose");

const userSchema = new mongoose.Schema({
  firstname: { type: String, default: "" },
  lastname:  { type: String, default: "" },
  email:     { type: String, required: true, unique: true, lowercase: true },
  phone:     { type: String, required: true, unique: true },
  password:  { type: String, required: true },
  verified:  { type: Boolean, default: true },
}, { timestamps: true });

module.exports = mongoose.model("User", userSchema);
