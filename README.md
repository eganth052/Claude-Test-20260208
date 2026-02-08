# Admin Dataset Portal

A web application for uploading, managing, and exploring datasets. Admins upload CSV/TSV files and assign them to users. Users log in to view their assigned datasets through interactive charts and tables with filtering.

## Features

### Admin
- Upload large CSV/TSV datasets (up to 500 MB)
- Create, edit, and delete user accounts
- Assign specific datasets to individual users
- Dashboard with stats overview

### Users
- View assigned datasets in sortable, paginated tables
- Visualize data with Bar, Line, and Pie charts (group-by + sum aggregation)
- Filter data by any column
- Sort by clicking column headers

## Tech Stack

- **Backend:** Node.js, Express, SQLite (better-sqlite3)
- **Frontend:** React 18, React Router, Chart.js
- **Auth:** JWT (HTTP-only cookies) + bcrypt
- **Build:** Vite

## Getting Started

```bash
# Install all dependencies
npm run install:all

# Development (runs server + client concurrently)
npm run dev

# Production build & start
npm run build
npm start
```

- Server runs on `http://localhost:3001`
- Client dev server on `http://localhost:5173` (proxies API to 3001)
- Production serves the built client from the Express server on port 3001

## Default Admin Account

```
Username: admin
Password: admin123
```

Change this immediately after first login by editing the admin user.

## Project Structure

```
server/
  index.js            Express server entry point
  db.js               SQLite schema + seed
  middleware/auth.js   JWT auth middleware
  routes/
    auth.js           Login / logout / me
    users.js          CRUD users + dataset assignment
    datasets.js       Upload, list, delete, data + chart endpoints
client/
  src/
    api.js            Fetch wrapper for all API calls
    App.jsx           Routing by role
    context/          Auth context provider
    components/       Layout / sidebar
    pages/
      LoginPage       Login form
      AdminDashboard  Stats overview
      UsersPage       User CRUD + dataset assignment
      DatasetsPage    Upload + manage datasets
      UserDashboard   User's assigned dataset list
      DatasetViewer   Table + chart views with filters
```
