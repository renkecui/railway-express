import { Component, type ReactNode } from "react";

/** Last resort for a bug in the client: the seat is safe on the server, so reloading resumes the game. React only offers this as a class. */
export class ErrorBoundary extends Component<{ children: ReactNode }, { broken: boolean }> {
  override state = { broken: false };

  static getDerivedStateFromError() {
    return { broken: true };
  }

  override render() {
    if (!this.state.broken) return this.props.children;
    return (
      <main className="crash">
        <h1>Something broke on this page</h1>
        <p>Your seat is safe. Reload to carry on where you were.</p>
        <button type="button" className="btn btn-primary" onClick={() => window.location.reload()}>Reload</button>
      </main>
    );
  }
}
