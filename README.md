# To-Do List Web Application

A simple and elegant to-do list web application built with vanilla HTML, CSS, and JavaScript.

## Features

- Add new tasks
- Mark tasks as completed
- Delete tasks
- Filter tasks (All, Active, Completed)
- Clear all completed tasks
- Persistent storage using localStorage
- Responsive design with smooth animations

## Getting Started

### Prerequisites

- Node.js installed on your system

### Installation & Running

1. Navigate to the project directory
2. Start the server:
   ```bash
   npm start
   ```
   Or directly:
   ```bash
   node server.js
   ```

3. Open your browser and go to: `http://localhost:3000`

## Usage

- Type a task in the input field and click "Add Task" or press Enter
- Click the checkbox to mark a task as completed
- Click "Delete" to remove a task
- Use the filter buttons to view All, Active, or Completed tasks
- Click "Clear Completed" to remove all completed tasks at once

## Files

- `index.html` - Main HTML structure
- `styles.css` - Styling and animations
- `app.js` - JavaScript functionality
- `server.js` - Simple Node.js HTTP server
- `package.json` - Project configuration

## Technologies

- HTML5
- CSS3 (with animations and gradients)
- Vanilla JavaScript (ES6+)
- Node.js HTTP server
- localStorage API for data persistence

---

# Redline Log — service log for performance cars

A separate app in `garage-log/`. Run `npm start` and open `http://localhost:3000/garage-log/`.

Four tabs:
- **Home:** your car's mileage, what needs attention, and what's coming up. Reminders fire at whichever comes first: mileage or time.
- **History:** every service and track day, newest first.
- **Tires:** tread left on the current set, and old sets.
- **Plans:** Free or Pro.

Data is stored in the browser (`localStorage`). Miles or kilometres can be chosen in Settings (⚙).

## Plans

| Plan | Price | Includes |
|---|---|---|
| Free | $0 | One car, service and track day log, mileage and time reminders, tire tread tracking |
| Pro | $5/month or $48/year | Unlimited cars, reminders by number of track days, tire miles-left estimate, spending totals |

Pro starts with a 14-day free trial and can be canceled any time.

**Billing is demo-only.** No payment is taken or collected. Before charging anyone, replace `startCheckout()` in `garage-log/app.js` with a call to a backend that creates a checkout session with your payment provider, and set the plan from the provider's webhook on the server, not in the browser.
