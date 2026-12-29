const mongoose = require("mongoose")
const Schema = mongoose.Schema

const userSchema = new Schema({
  firstname: {
    type: String,
    required: true
  },
  lastname: {
    type: String,
    required: true
  },
  email: {
    type: String,
    required: true,
    unique: true
  },
  password: {
    type: String,
    required: true,
    trim: true
  },
  // Array order is the order the user arranged the tasks in.
  todos: [{
    task: {
      type: String,
      required: true,
      trim: true
    },
    isCompleted: Boolean,
    dueDate: { type: String, default: '' },
    priority: { type: String, enum: ['low', 'normal', 'high'], default: 'normal' },
    category: { type: String, default: '', trim: true }
  }]
})
const User = mongoose.model("User", userSchema)
module.exports = User
