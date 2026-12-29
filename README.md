# Todo app

A to-do list with due dates, priorities and categories. The client is written in React, and the API uses Express and MongoDB.

You can use it with an account, which keeps your tasks on the server, or in guest mode, which keeps them in your browser's localStorage and needs no server at all.

## Features

- Add, edit, complete and delete tasks.
- Give a task a due date. The list marks tasks that are due today, due tomorrow or overdue, and counts the overdue ones.
- Set a priority of high, normal or low.
- File tasks under categories of your own, then show one category at a time.
- Filter by all, active or completed, and search task text and category names.
- Reorder by dragging the handle, with the arrow buttons, or with the up and down keys while the handle has focus.
- Sort by due date or priority. This changes what you see and leaves your own order as it was.
- Clear all completed tasks at once. Deleting and clearing can both be undone.
- Switch between light and dark themes. The choice is remembered, and the first visit follows your system setting.
- Use it from the keyboard or a screen reader, on a phone or a desktop.

## Run it locally

You need Node.js 20 or newer. To use accounts you also need MongoDB.

For guest mode only:

```sh
cd client
npm ci
npm start
```

Open http://localhost:3000 and choose "Try it without an account".

For accounts, start the API as well. Copy `server/.env.example` to `server/.env` and fill in the values, then:

```sh
cd server
npm ci
npm start
```

Copy `client/.env.example` to `client/.env` so the client knows where the API is, and restart `npm start` in `client`.

| Variable | Used by | Purpose |
| --- | --- | --- |
| `MONGO_URI` | server | MongoDB connection string |
| `TOKEN_SECRET` | server | Signs login tokens. Use a long random string. |
| `ORIGIN` | server | Address of the client, for CORS |
| `PORT` | server | API port, 5000 by default |
| `REACT_APP_API_URL` | client | Address of the API |

## Tests

```sh
cd client
npm run test:ci
```

```sh
cd server
npm test
```

The client tests cover the task logic, the interface, guest storage, saving to the API and the color contrast of both themes. The server tests run the real Express app with the database calls stubbed, so they need no MongoDB. GitHub Actions runs both on every pull request.

## Deploying

Deploy the server before the client. An older server drops due dates, priorities and categories when it saves, without reporting an error.

The client builds with `npm run build` into `client/build`. Set `REACT_APP_API_URL` at build time. The host has to serve `index.html` for unknown paths so that `/login`, `/signup` and `/guest` work when opened directly.

## Project layout

```
client/src
  components/   task list, forms and theme toggle
  hooks/        guest storage, API saving, drag and drop
  pages/        start page, log in, sign up, task page
  utils/        task logic and API calls
server
  app.js        Express app
  routes/       signup, login and task endpoints
  models/       Mongoose user model
  utils/        input validation
```

## Limits

- Guest tasks stay in one browser and are not moved into an account when you sign up.
- There is no password reset and no rate limit on login.
- If you edit the same account on two devices at once, the last save wins.
- Due dates do not send reminders.

## License

[MIT](LICENSE)
