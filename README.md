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

- **Service log** for fluids (oil, brake fluid, trans, diff, coolant, PS), brakes, plugs, filters, alignment and mods, with product, cost and notes.
- **Reminders** on mileage and time, whichever comes first, with an estimated date from your average monthly mileage. Intervals can be edited per car.
- **Track days**: sessions, track distance, conditions, entry fee, best lap and personal bests per track.
- **Tires**: tread depth per corner, heat cycles from track days, age warnings and front/rear wear differences.
- Miles with 32nds or kilometres with mm; switching converts existing data. Everything is stored in `localStorage`.

## Subscription tiers

| Plan | Price | Adds |
|---|---|---|
| Street | Free | 1 car and all the core logging and reminders |
| Paddock | $5/mo or $48/yr | Unlimited cars, track-day based intervals, tire wear charts and life projection, CSV/JSON export, browser alerts |
| Pit Crew | $10/mo or $96/yr | Cost analytics (cost per mile and per track day), printable service history for resale, custom service items |

New subscribers get a 14-day trial. Users can cancel (access lasts to the end of the period), resume, change plans and switch between monthly and yearly billing.

**Billing is demo-only.** Plans activate locally and no payment is taken or collected. Before charging anyone, replace `startCheckout()` in `garage-log/app.js` with a call to a backend that creates a checkout session with your payment provider, and set the plan from the provider's webhook on the server, not in the browser.
