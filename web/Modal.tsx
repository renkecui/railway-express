import { useId, useLayoutEffect, useRef, type ReactNode } from "react";

/** A native modal dialog, open for as long as it is mounted. Focus starts on [data-first-focus], if any. */
export function Modal({ title, onClose, children, wide }: { title: string; onClose: () => void; children: ReactNode; wide?: boolean }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const heading = useId();

  // Layout effect: closing before the element leaves the page returns focus to where it was.
  useLayoutEffect(() => {
    const element = dialog.current!;
    element.showModal();
    element.querySelector<HTMLElement>("[data-first-focus]")?.focus();
    return () => element.close();
  }, []);

  return (
    <dialog ref={dialog} className={wide ? "modal is-wide" : "modal"} aria-labelledby={heading}
      onCancel={(e) => { e.preventDefault(); onClose(); }}
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="modal-body">
        <header className="modal-head">
          <h2 id={heading}>{title}</h2>
          <button type="button" className="btn btn-quiet" onClick={onClose}>Close</button>
        </header>
        {children}
      </div>
    </dialog>
  );
}
