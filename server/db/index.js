const mongoose = require("mongoose")

mongoose.connect(process.env.MONGO_URI).catch(error => {
  console.error("Could not connect to MongoDB:", error.message)
  process.exit(1)
})

module.exports = mongoose
