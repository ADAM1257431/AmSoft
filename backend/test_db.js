require("dotenv").config();
const mongoose = require("mongoose");
const User = require("./models/User");

async function testDB() {
  try {
    const uri = process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/amsoft";
    await mongoose.connect(uri);
    console.log("DB Connected");

    const email = "test_write_" + Date.now() + "@example.com";
    await User.create({
      firstname: "Test",
      lastname: "Write",
      email: email,
      phone: "0000000000",
      password: "pass",
    });
    console.log("Write Success:", email);

    const check = await User.findOne({ email });
    console.log("Read Success:", check.email);

    await User.deleteOne({ email });
    console.log("Cleanup Success");

    process.exit(0);
  } catch (err) {
    console.error("DB Test Failed:", err);
    process.exit(1);
  }
}

testDB();
