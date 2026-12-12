import { Routes, Route } from 'react-router-dom';

export default function App() {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <Routes>
        <Route
          path="/"
          element={
            <main className="mx-auto max-w-4xl px-6 py-16">
              <h1 className="text-3xl font-bold tracking-tight">
                Event Ticket Booking System
              </h1>
              <p className="mt-2 text-slate-600">
                Frontend scaffold ready with React, Vite, Tailwind CSS, React Router, and TanStack Query.
              </p>
            </main>
          }
        />
      </Routes>
    </div>
  );
}
