import { lazy, Suspense } from "react";
import { CODE_PATTERN } from "../shared/types.ts";
import { Backdrop } from "./Backdrop.tsx";
import { Home } from "./Home.tsx";
import { ProfilePage } from "./Profile.tsx";
import { Room } from "./Room.tsx";
import { navigate, usePath } from "./router.ts";

// The condition is constant in a build, so the mock never reaches production.
const Mock = import.meta.env.DEV ? lazy(() => import("./dev/Mock.tsx")) : null;

export function App() {
  const path = usePath();
  const mock = Mock && new URLSearchParams(window.location.search).get("mock");
  if (Mock && mock) return <Suspense><Mock name={mock} /></Suspense>;

  if (path === "/") return <Home />;
  if (path === "/profile") return <ProfilePage />;
  // A table is at /CODE. Links from before that say /r/CODE.
  const code = /^\/(?:r\/)?([^/]+)\/?$/.exec(path)?.[1]?.toUpperCase();
  if (code && CODE_PATTERN.test(code)) return <Room key={code} code={code} />;
  return (
    <Backdrop>
      <h1>{code ? "That is not a table code" : "Nothing is charted here"}</h1>
      <p>{code ? "Check the link you were sent, or enter the code by hand." : "The page you asked for does not exist."}</p>
      <button type="button" className="btn btn-primary" onClick={() => navigate("/")}>Go to the start</button>
    </Backdrop>
  );
}
