import { lazy, Suspense } from "react";
import { Routes, Route, Navigate, useLocation } from "react-router";
import Gate from "./pages/Gate";
import Hall from "./pages/Hall";
import Glossary from "./pages/Glossary";
import LessonPage from "./pages/LessonPage";
import Stone from "./pages/Stone";
import Desk from "./pages/Desk";
import Register from "./pages/Register";
import Teacher from "./pages/Teacher";
import NotFound from "./pages/NotFound";

// The road is three.js, so it is fetched only when the garden is entered.
const Journey = lazy(() => import("./pages/Journey"));

const Almanac = lazy(() => import("./pages/Almanac"));

// The Purple Star palaces carry their own engine, fetched only when the neighbour is visited.
const ZiWei = lazy(() => import("./pages/ZiWei"));

export default function App() {
  const location = useLocation();
  if (location.pathname === "/" && new URLSearchParams(location.search).get("room") === "almanac") {
    return <Navigate replace to={{pathname:"/almanac", search:location.search, hash:location.hash}} />;
  }
  return (
    <Routes>
      <Route path="/" element={<Gate />} />
      <Route path="/almanac" element={<Suspense fallback={null}><Almanac /></Suspense>} />
      <Route path="/hall" element={<Hall />} />
      <Route path="/glossary" element={<Glossary />} />
      <Route path="/scroll/:lessonId" element={<LessonPage />} />
      <Route path="/stone" element={<Stone />} />
      <Route path="/desk" element={<Desk />} />
      <Route path="/register" element={<Register />} />
      <Route path="/teacher" element={<Teacher />} />
      <Route path="/ziwei" element={<Suspense fallback={null}><ZiWei /></Suspense>} />
      <Route path="/journey" element={<Suspense fallback={null}><Journey /></Suspense>} />
      <Route path="/login" element={<Navigate to="/" replace />} />
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
