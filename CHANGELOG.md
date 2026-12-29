# Changelog

## 2.0.0

### Added

- Due dates, with due today, due tomorrow and overdue labels
- High, normal and low priorities
- Categories and a category filter
- Search
- Drag and drop reordering, with arrow buttons and keyboard controls
- Sorting by due date or priority
- Clear completed, and undo for deleting and clearing
- Task counts
- Guest mode, stored in localStorage
- Messages when tasks fail to load or save, with a retry button
- Tests for the client and server, GitHub Actions, and an MIT license

### Security

- A signed-in user could read any other user's tasks by putting their id in the URL. The API now refuses.
- A signup request with no password stopped the server process. Missing fields now get a 400 response.
- Login and task input is type-checked before it reaches the database.
- Login gives the same answer for an unknown email and a wrong password.
- New passwords are hashed with a higher bcrypt cost. Existing passwords keep working.

### Fixed

- Tasks were identified by their text, so editing one to match another made delete and complete act on both.
- Empty tasks could be added.
- "Add Todo" and the edit control could not be reached with the keyboard.
- Saves could reach the server out of order and leave an old list stored.
- Signed-in users saw the start page for a moment before their tasks.
- Logging in while the server was unreachable threw an error and showed no useful message.
- An expired session made saves fail silently. It now returns you to the login page.
- Low-contrast text in both themes

### Changed

- Tasks are added and edited in the page instead of in a pop-up.
- The API answers an invalid token with 401 instead of redirecting to `/login`.
