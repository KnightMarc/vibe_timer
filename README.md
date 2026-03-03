# FocusTimer - Pomodoro App

> ✨ **Vibe Coded:** This entire project was built via AI-assisted "vibe coding". I focused on the creative vision, design aesthetics (glassmorphism, animations), and user experience, while the AI handled the heavy lifting of the vanilla JS and TailwindCSS.

A simple, beautifully designed Pomodoro timer focus tool to help you stay productive.

## 🎨 Design approach
- **Glassmorphism aesthetics:** Clean floating card style with semi-transparent backgrounds and background blur.
- **Modern Typography:** Uses the `Outfit` Google font for a sleek, contemporary feel.
- **Dynamic Elements:** Subtle float animations and hover states to make the interface feel alive and responsive.
- **Dark/Light Mode:** Fully implemented toggling between customized dark and light palettes.

## 🛠️ Tech Stack
- **HTML5:** Semantic structure.
- **TailwindCSS:** Used via CDN for rapid styling, utility classes, and design tokens.
- **JavaScript (Vanilla):** For theme toggling and future timer logic.

## 🚀 How to Run
Simply open `index.html` in your web browser. No local development server or build process is required for this phase.

## 📋 Features & Project Status
- [x] Create project structure
- [x] Design light/dark mode UI
- [x] Implement glassmorphism floating card layout
- [x] Add theme toggle functionality
- [x] **Accurate Timer:** Implemented `Date.now()` logic to ensure accurate countdowns even in throttled background tabs.
- [x] **Desktop Notifications:** Real-time OS notifications when a session completes.
- [x] **Tab Information:** The browser tab title updates with the remaining time and the current mode.
- [x] **Settings Modal:** Configurable durations for Pomodoro, Short Break, and Long Break using `localStorage`.
- [x] **Auto-Transition Toggles:** Optional settings to auto-switch modes and auto-start the next timer.
- [x] **Volume Control:** Toggle button to mute or unmute the completion sounds.
- [x] **Session Tracking:** Visual dots track completed Pomodoros and automatically suggest a Long Break after 4 sessions. 
- [x] **Task Management:** An integrated, persistent text input to write down the current task focus.

## 📂 File Structure
- `index.html`: The main markup, Tailwind configuration, and UI templates.
- `script.js`: Handles theme toggling, timer state, settings, notifications, and UI interactivity.
- `README.md`: Project documentation.
