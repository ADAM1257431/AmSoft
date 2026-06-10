const mongoose = require("mongoose");

const requestSchema = new mongoose.Schema({
  title:       { type: String, required: true },
  start:       { type: String, required: true },
  end:         { type: String, required: true },
  status:      { type: String, default: "pending", enum: ["pending", "accepted", "rejected"] },
  phone:       { type: String, default: "" },
  color:       { type: String, default: "#e24c8f" },
  userId:      { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  companyName: { type: String, default: "" },
  problemDesc: { type: String, default: "" },
  clientName:  { type: String, default: "" },
  clientEmail: { type: String, default: "" },
}, { timestamps: true });

module.exports = mongoose.model("Request", requestSchema);
