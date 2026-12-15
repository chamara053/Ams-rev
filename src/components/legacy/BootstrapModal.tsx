"use client";

// Bootstrap 4.3.1's modal for the original's
//   <div class="modal fade" id="..." tabindex="-1" aria-labelledby="..." aria-hidden="true">
// containers, which the pages fill with HTML from the AMS server ($('#modal').html(html)) and
// then show with $('#modal').modal('show'). Keeps the fade timing, backdrop, Esc and outside
// click, and the data-dismiss / data-toggle="collapse" behaviour inside the HTML.
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type MouseEvent, type ReactNode } from "react";
import { sanitizeHtml } from "@/lib/sanitize-html";
import { useLegacyRoot } from "./LegacyRuntime";
import { toggleCollapse } from "./ServerHtml";

const TRANSITION_MS = 150;

type Phase = "hidden" | "showing" | "shown" | "hiding";

interface Props {
  id: string;
  labelledBy?: string;
  /** The element's role attribute, for modals the page writes with role="dialog". */
  role?: string;
  /** false for a plain class="modal" element: shown and hidden at once, with no transition. */
  fade?: boolean;
  /** The server HTML placed inside the modal element. */
  html?: string;
  /** Markup the page itself writes inside the modal element, instead of server HTML. */
  children?: ReactNode;
  open: boolean;
  /** Called for Esc, a click outside the dialog, or a data-dismiss="modal" button. */
  onClose: () => void;
  /** Clicks inside the HTML, after the Bootstrap behaviour, for the page's own handlers. */
  onContentClick?: (target: HTMLElement, container: HTMLElement) => void;
  /** Widgets the page mounts into the inserted HTML (e.g. a bootstrap-select), as portals. */
  enhance?: (container: HTMLElement) => ReactNode;
}

export default function BootstrapModal({
  id,
  labelledBy,
  role,
  fade = true,
  html = "",
  children,
  open,
  onClose,
  onContentClick,
  enhance,
}: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const root = useLegacyRoot();
  const [phase, setPhase] = useState<Phase>("hidden");
  const [container, setContainer] = useState<HTMLDivElement | null>(null);
  const clean = useMemo(() => (typeof document === "undefined" ? "" : sanitizeHtml(html)), [html]);
  const [previous, setPrevious] = useState({ open, clean });

  if (previous.open !== open || previous.clean !== clean) {
    if (previous.open !== open) setPhase(open ? "showing" : phase === "hidden" ? "hidden" : "hiding");
    // The HTML is replaced as a whole, as .html() does, so widgets mount again on each change.
    if (previous.clean !== clean) setContainer(null);
    setPrevious({ open, clean });
  }

  // _showElement: Util.reflow() on the now displayed modal, then .show, so the fade runs.
  useLayoutEffect(() => {
    if (phase !== "showing") return;
    void ref.current?.offsetHeight;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the class must follow the reflow above
    setPhase("shown");
  }, [phase]);

  useEffect(() => {
    if (phase === "hiding") {
      const timer = setTimeout(() => setPhase("hidden"), fade ? TRANSITION_MS : 0);
      return () => clearTimeout(timer);
    }
  }, [phase, fade]);

  useLayoutEffect(() => {
    if (!container) setContainer(ref.current);
  }, [container]);

  // body.modal-open, with the scrollbar's width kept as padding so the page doesn't shift.
  const visible = phase !== "hidden";
  // _adjustDialog: with the page's scrollbar hidden, a modal shorter than the window gets the
  // scrollbar's width as right padding (a taller one, as left padding when the page had none).
  const [dialogPadding, setDialogPadding] = useState<{ paddingLeft?: number; paddingRight?: number }>({});
  useLayoutEffect(() => {
    if (!visible || !root) return;
    const body = document.body;
    const scrollbar = window.innerWidth - document.documentElement.clientWidth;
    const bodyOverflowing = document.body.getBoundingClientRect().left + document.body.getBoundingClientRect().right < window.innerWidth;
    const element = ref.current;
    if (element) {
      const display = element.style.display;
      element.style.display = "block";
      const modalOverflowing = element.scrollHeight > document.documentElement.clientHeight;
      element.style.display = display;
      setDialogPadding(
        !bodyOverflowing && modalOverflowing
          ? { paddingLeft: scrollbar }
          : bodyOverflowing && !modalOverflowing
            ? { paddingRight: scrollbar }
            : {},
      );
    }
    const previous = { overflow: body.style.overflow, paddingRight: body.style.paddingRight };
    root.classList.add("modal-open");
    body.style.overflow = "hidden";
    if (scrollbar > 0) body.style.paddingRight = `${scrollbar}px`;
    return () => {
      root.classList.remove("modal-open");
      body.style.overflow = previous.overflow;
      body.style.paddingRight = previous.paddingRight;
    };
  }, [visible, root]);

  useEffect(() => {
    if (phase === "shown") ref.current?.focus();
  }, [phase]);

  function handleClick(event: MouseEvent<HTMLDivElement>) {
    const element = event.currentTarget;
    const target = event.target as HTMLElement;
    if (target === element) {
      onClose();
      return;
    }
    const collapse = target.closest<HTMLElement>('[data-toggle="collapse"]');
    if (collapse && element.contains(collapse)) {
      event.preventDefault();
      toggleCollapse(collapse, element);
    }
    onContentClick?.(target, element);
    const dismiss = target.closest<HTMLElement>('[data-dismiss="modal"]');
    if (dismiss && element.contains(dismiss)) onClose();
  }

  return (
    <>
      <div
        ref={ref}
        className={`modal${fade ? " fade" : ""}${phase === "shown" ? " show" : ""}`}
        id={id}
        tabIndex={-1}
        role={role}
        aria-labelledby={labelledBy}
        aria-hidden={visible ? undefined : "true"}
        aria-modal={visible ? "true" : undefined}
        style={visible ? { ...dialogPadding, display: "block" } : undefined}
        onClick={handleClick}
        onKeyDown={(e) => e.key === "Escape" && onClose()}
        {...(children === undefined ? { dangerouslySetInnerHTML: { __html: clean } } : { children })}
      />
      {container && enhance?.(container)}
      {visible && <div className={`modal-backdrop${fade ? " fade" : ""}${phase === "shown" ? " show" : ""}`} />}
    </>
  );
}
