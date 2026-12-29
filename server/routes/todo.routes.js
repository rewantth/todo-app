const express = require('express')
const router = express.Router()
const User = require('../models/User.model')
const { sanitizeTodos } = require('../utils/validate')

router.get('/:userid/todos', async (req, res, next) => {
  if (req.params.userid !== req.payload._id) {
    return res.status(403).json({ message: "You can only read your own tasks" })
  }

  try {
    const foundUser = await User.findById(req.payload._id)
    if (!foundUser) return res.status(404).json({ message: "User not found" })
    res.status(200).json({ todos: foundUser.todos })
  } catch (error) {
    next(error)
  }
})

router.put('/save-todos', async (req, res, next) => {
  const { todos, error } = sanitizeTodos(req.body?.todos)
  if (error) return res.status(400).json({ message: error })

  try {
    const updatedUser = await User.findByIdAndUpdate(
      req.payload._id,
      { todos },
      { new: true, runValidators: true }
    )
    if (!updatedUser) return res.status(404).json({ message: "User not found" })
    res.status(200).json({ todos: updatedUser.todos })
  } catch (saveError) {
    next(saveError)
  }
})

module.exports = router
