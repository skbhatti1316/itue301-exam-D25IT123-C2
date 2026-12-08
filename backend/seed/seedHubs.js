require("dotenv").config();

const mongoose = require("mongoose");
const Hub = require("../models/Hub");

const HUBS = [
  {
    name: "Anand Central Hub",
    city: "Anand",
    pincode: "388001",
    isOperational: true,
  },
  {
    name: "Ahmedabad Express Hub",
    city: "Ahmedabad",
    pincode: "380001",
    isOperational: true,
  },
  {
    name: "Surat South Hub",
    city: "Surat",
    pincode: "395001",
    isOperational: false,
  },
];

async function seedHubs() {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log("MongoDB Connected Successfully!");

    let insertedCount = 0;

    for (const hubData of HUBS) {
      const existing = await Hub.findOne({
        name: hubData.name,
        pincode: hubData.pincode,
      });

      if (!existing) {
        await Hub.create(hubData);
        insertedCount += 1;
      }
    }

    const totalHubs = await Hub.countDocuments();
    console.log(
      `Seed complete: ${insertedCount} new hub(s) inserted. Total hubs in database: ${totalHubs}.`
    );
  } catch (error) {
    console.error("Hub seed error:", error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

seedHubs();
