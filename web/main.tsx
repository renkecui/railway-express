import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./styles.css"; // before the themes, which override it
import { App } from "./App.tsx";
import { ErrorBoundary } from "./ErrorBoundary.tsx";

createRoot(document.getElementById("root")!).render(<StrictMode><ErrorBoundary><App /></ErrorBoundary></StrictMode>);
