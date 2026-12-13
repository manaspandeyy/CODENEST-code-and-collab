# 🚀 Code Nest

**Live demo: [codenest-ohzw.onrender.com](https://codenest-ohzw.onrender.com)**

> Hosted on Render's free plan. If the site has been idle, the first load can take about a minute while the server wakes up.

A real-time collaborative code editor for pair programming, teaching and technical interviews. Several people can edit the same files at once, chat in the room, and run code in dozens of languages from the browser.

![Code Nest landing page](https://github.com/user-attachments/assets/65b7b185-c926-4b13-a2f1-6504d1b6ced2)

![Code Nest editor](dashboard.png)

---

## 🔧 Features

- 🧑‍💻 **Live Collaboration**: edit code with multiple users in real time over Socket.io.
- 💬 **Real-Time Chat**: talk with your team inside the coding room.
- 📁 **Multi-file Support**: create, edit, rename and delete files and folders.
- 🎨 **Syntax Highlighting**: language-aware highlighting with CodeMirror.
- ⚙️ **Code Execution**: run code in Python, JavaScript, Java, C++, Go and more through the Judge0 API, with stdin support.
- 👥 **User Presence**: see who is online and who is editing.
- 🎨 **Editor Customization**: themes, fonts and layout options.
- ⬇️ **Download Project**: export the whole codebase as a ZIP file.

---

## 📦 Tech Stack

| Layer | Technologies |
| --- | --- |
| Frontend | React, TypeScript, Vite, Tailwind CSS, CodeMirror, Socket.io client |
| Backend | Node.js, Express, Socket.io |
| Code execution | [Judge0 CE](https://ce.judge0.com) |
| Hosting | Render (static site + web service) |

---

## 🛠️ Run Locally

```bash
# 1. Server
cd server
npm install
npm run dev          # runs on http://localhost:3000

# 2. Client (new terminal)
cd client
npm install
npm run dev
```

The client connects to `http://localhost:3000` by default. To point it at another server, set `VITE_BACKEND_URL` in `client/.env`:

```
VITE_BACKEND_URL=https://your-server-url
```
