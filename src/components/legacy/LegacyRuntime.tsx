"use client";

// Global behaviour the original layout got from jQuery: the preloader and NProgress bar
// during requests, and SweetAlert2 dialogs.
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { AmsRequestError, AmsSessionExpiredError } from "@/services/ams/failures";
import { AmsWriteBlockedError, WRITE_BLOCKED_TEXT, WRITE_BLOCKED_TITLE } from "@/services/ams/writeBlocked";

type TrackFn = <T>(work: Promise<T>) => Promise<T>;

const AjaxContext = createContext<TrackFn | null>(null);

/** Shows the loaders while a request runs, like the original ajaxStart/ajaxStop handlers. */
export function useAjax(): TrackFn {
  const track = useContext(AjaxContext);
  if (!track) throw new Error("useAjax must be used inside <LegacyRuntime>");
  return track;
}

function NProgressBar({ active }: { active: boolean }) {
  // Minimal NProgress: starts at 0.08, trickles, then completes and fades out.
  const [status, setStatus] = useState<number | null>(null);
  const [opacity, setOpacity] = useState(1);

  useEffect(() => {
    let trickle: ReturnType<typeof setInterval> | undefined;
    let finish: ReturnType<typeof setTimeout> | undefined;
    let remove: ReturnType<typeof setTimeout> | undefined;
    let kickoff: ReturnType<typeof setTimeout> | undefined;
    if (active) {
      kickoff = setTimeout(() => {
        setOpacity(1);
        setStatus(0.08);
      }, 0);
      trickle = setInterval(() => {
        setStatus((s) => {
          const n = s ?? 0.08;
          if (n >= 0.994) return n;
          const amount = n < 0.2 ? 0.1 : n < 0.5 ? 0.04 : n < 0.8 ? 0.02 : 0.005;
          return Math.min(n + amount, 0.994);
        });
      }, 200);
    } else {
      finish = setTimeout(() => {
        setStatus((s) => (s === null ? null : 1));
        remove = setTimeout(() => {
          setOpacity(0);
          remove = setTimeout(() => setStatus(null), 200);
        }, 200);
      }, 0);
    }
    return () => {
      if (trickle) clearInterval(trickle);
      if (finish) clearTimeout(finish);
      if (remove) clearTimeout(remove);
      if (kickoff) clearTimeout(kickoff);
    };
  }, [active]);

  if (status === null) return null;
  return (
    <div id="nprogress">
      <div
        className="bar"
        role="bar"
        style={{
          transform: `translate3d(${(-1 + status) * 100}%,0,0)`,
          transition: "all 200ms ease, opacity 200ms linear",
          opacity,
        }}
      >
        <div className="peg" />
      </div>
    </div>
  );
}

function Preloader({ active }: { active: boolean }) {
  return (
    <div className={`preloader-wrapper${active ? " active" : ""}`} id="customPreloader">
      <div id="cssload-loader">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/ams/images/fevi.png" className="slt-loading" alt="" />
        <div className="cssload-dot" />
        <div className="cssload-dot" />
        <div className="cssload-dot" />
        <div className="cssload-dot" />
        <div className="cssload-dot" />
        <div className="cssload-dot" />
        <div className="cssload-dot" />
        <div className="cssload-dot" />
      </div>
    </div>
  );
}

export type SweetAlertType = "error" | "success" | "warning" | "info" | "question";

export interface SweetAlertOptions {
  title: string;
  /** Without text the content element is hidden, as sweetalert2 does. */
  text?: string;
  type: SweetAlertType;
  showCancelButton?: boolean;
  confirmButtonColor?: string;
  confirmButtonText?: string;
  cancelButtonText?: string;
  /**
   * The page left allowEscapeKey and allowOutsideClick at their defaults (true): Esc or a click
   * outside dismisses the alert. Most alerts on the original set both to false.
   */
  dismissible?: boolean;
}

/** Resolves true when confirmed, false when cancelled or dismissed. */
type SweetAlertFn = (options: SweetAlertOptions) => Promise<boolean>;

const SweetAlertContext = createContext<SweetAlertFn | null>(null);

/** Same options as the original sweetAlert() calls. */
export function useSweetAlert(): SweetAlertFn {
  const fn = useContext(SweetAlertContext);
  if (!fn) throw new Error("useSweetAlert must be used inside <LegacyRuntime>");
  return fn;
}

interface OpenAlert extends SweetAlertOptions {
  id: number;
  closing: boolean;
  resolve: (confirmed: boolean) => void;
}

function SweetAlertDialog({ alert, onClose }: { alert: OpenAlert; onClose: (confirmed: boolean) => void }) {
  const confirmRef = useRef<HTMLButtonElement>(null);
  const modalRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    confirmRef.current?.focus();
  }, []);
  // recalculateHeight(): SweetAlert2 watches the modal and, 50ms after its content changes,
  // pins its min-height to the content height plus one pixel.
  useEffect(() => {
    const timer = window.setTimeout(() => {
      const modal = modalRef.current;
      if (!modal) return;
      modal.style.minHeight = "";
      modal.style.minHeight = `${modal.scrollHeight + 1}px`;
    }, 50);
    return () => window.clearTimeout(timer);
  }, []);
  useEffect(() => {
    if (!alert.dismissible) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose(false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [alert.dismissible, onClose]);
  const confirmColor = alert.confirmButtonColor ?? "rgb(48, 133, 214)";
  const show = (t: SweetAlertType) => ({ display: alert.type === t ? "block" : "none" });

  return (
    <div
      className={`swal2-container swal2-fade${alert.closing ? "" : " swal2-shown"}`}
      style={{ overflowY: "auto" }}
      onClick={(e) => {
        if (alert.dismissible && e.target === e.currentTarget) onClose(false);
      }}
    >
      <div
        ref={modalRef}
        role="dialog"
        aria-labelledby="swal2-title"
        aria-describedby="swal2-content"
        className={`swal2-modal ${alert.closing ? "swal2-hide" : "swal2-show"}`}
        tabIndex={-1}
        style={{ width: 500, padding: 20, background: "rgb(255, 255, 255)", display: "block" }}
      >
        <ul className="swal2-progresssteps" style={{ display: "none" }} />
        <div className="swal2-icon swal2-error swal2-animate-error-icon" style={show("error")}>
          <span className="swal2-x-mark swal2-animate-x-mark">
            <span className="swal2-x-mark-line-left" />
            <span className="swal2-x-mark-line-right" />
          </span>
        </div>
        <div className="swal2-icon swal2-question" style={show("question")}>?</div>
        <div className="swal2-icon swal2-warning" style={show("warning")}>!</div>
        <div className="swal2-icon swal2-info" style={show("info")}>i</div>
        <div className="swal2-icon swal2-success swal2-animate-success-icon" style={show("success")}>
          <div className="swal2-success-circular-line-left" style={{ background: "rgb(255, 255, 255)" }} />
          <span className="swal2-success-line-tip swal2-animate-success-line-tip" />{" "}
          <span className="swal2-success-line-long swal2-animate-success-line-long" />
          <div className="swal2-success-ring" />{" "}
          <div className="swal2-success-fix" style={{ background: "rgb(255, 255, 255)" }} />
          <div className="swal2-success-circular-line-right" style={{ background: "rgb(255, 255, 255)" }} />
        </div>
        <h2 className="swal2-title" id="swal2-title">
          {alert.title}
        </h2>
        <div id="swal2-content" className="swal2-content" style={{ display: alert.text ? "block" : "none" }}>
          {alert.text}
        </div>
        <div className="swal2-buttonswrapper" style={{ display: "block" }}>
          <button
            ref={confirmRef}
            type="button"
            className="swal2-confirm swal2-styled"
            style={{
              backgroundColor: confirmColor,
              borderLeftColor: confirmColor,
              borderRightColor: confirmColor,
            }}
            onClick={() => onClose(true)}
          >
            {alert.confirmButtonText ?? "OK"}
          </button>
          <button
            type="button"
            className="swal2-cancel swal2-styled"
            style={{ display: alert.showCancelButton ? "inline-block" : "none", backgroundColor: "rgb(170, 170, 170)" }}
            onClick={() => onClose(false)}
          >
            {alert.cancelButtonText ?? "Cancel"}
          </button>
        </div>
        <button type="button" className="swal2-close" aria-label="Close this dialog" style={{ display: "none" }}>
          ×
        </button>
      </div>
    </div>
  );
}

// Dropdowns and pickers portal into the .ams-legacy root.
const LegacyRootContext = createContext<HTMLElement | null>(null);

export function useLegacyRoot(): HTMLElement | null {
  return useContext(LegacyRootContext);
}

export default function LegacyRuntime({ children }: { children: ReactNode }) {
  const [pending, setPending] = useState(0);
  const [alerts, setAlerts] = useState<OpenAlert[]>([]);
  const [root, setRoot] = useState<HTMLElement | null>(null);
  const nextId = useRef(1);
  const sessionEnded = useRef(false);
  const failureShown = useRef(false);

  const sweetAlert = useCallback<SweetAlertFn>(
    (options) =>
      new Promise<boolean>((resolve) => {
        const id = nextId.current++;
        setAlerts((list) => [...list, { ...options, id, closing: false, resolve }]);
      }),
    [],
  );

  const track = useCallback<TrackFn>(
    async (work) => {
      const page = window.location.pathname;
      setPending((n) => n + 1);
      try {
        return await work;
      } catch (error) {
        if (error instanceof AmsSessionExpiredError) {
          // The original's message, then the login page. Said once however many requests failed.
          if (!sessionEnded.current) {
            sessionEnded.current = true;
            void sweetAlert({ title: "Error", text: error.message, type: "error" }).then(() => {
              // A full page load on purpose: it drops everything the expired session had loaded.
              // eslint-disable-next-line @next/next/no-location-assign-relative-destination
              window.location.assign("/api/auth/logout");
            });
          }
          return new Promise<never>(() => {});
        }
        if (error instanceof AmsRequestError) {
          // One message when several requests of a page fail together, and none for a page the user
          // has already left. The error still goes on, so the page stops and can be tried again.
          if (!failureShown.current && window.location.pathname === page) {
            failureShown.current = true;
            void sweetAlert({ title: error.title, text: error.message, type: "error" }).then(() => {
              failureShown.current = false;
            });
          }
          throw error;
        }
        if (!(error instanceof AmsWriteBlockedError)) throw error;
        // Said here, once for every page, because some pages show only their own wording for a
        // failure. The page's own handler must not go on: it would report an AMS error, or
        // reload and lose what was typed. So its request stays unanswered.
        void sweetAlert({ title: WRITE_BLOCKED_TITLE, text: WRITE_BLOCKED_TEXT, type: "warning" });
        return new Promise<never>(() => {});
      } finally {
        setPending((n) => n - 1);
      }
    },
    [sweetAlert],
  );

  const close = useCallback((id: number, confirmed: boolean) => {
    setAlerts((list) => list.map((a) => (a.id === id ? { ...a, closing: true } : a)));
    // Matches SweetAlert2's 150ms hide animation.
    setTimeout(() => {
      setAlerts((list) => {
        const found = list.find((a) => a.id === id);
        found?.resolve(confirmed);
        return list.filter((a) => a.id !== id);
      });
    }, 150);
  }, []);

  const current = alerts[0];
  const ajax = pending > 0;
  const alertOpen = current !== undefined;

  useEffect(() => {
    if (!alertOpen) return;
    // Same as SweetAlert2: hide the page scrollbar and pad the body so the page doesn't shift.
    const { body, documentElement: html } = document;
    const scrollbar = window.innerWidth - html.clientWidth;
    const previous = { overflowY: body.style.overflowY, paddingRight: body.style.paddingRight };
    html.classList.add("swal2-shown");
    body.classList.add("swal2-shown");
    // Not through className: React would rewrite the attribute and drop the dialogs' modal-open.
    root?.classList.add("swal2-shown");
    body.style.overflowY = "hidden";
    if (scrollbar > 0) body.style.paddingRight = `${scrollbar}px`;
    return () => {
      html.classList.remove("swal2-shown");
      body.classList.remove("swal2-shown");
      root?.classList.remove("swal2-shown");
      body.style.overflowY = previous.overflowY;
      body.style.paddingRight = previous.paddingRight;
    };
  }, [alertOpen, root]);
  const value = useMemo(() => track, [track]);

  return (
    <AjaxContext.Provider value={value}>
      <SweetAlertContext.Provider value={sweetAlert}>
        <LegacyRootContext.Provider value={root}>
          <div ref={setRoot} className="ams-legacy">
            {children}
            <Preloader active={ajax} />
            <NProgressBar active={ajax} />
            {current && <SweetAlertDialog key={current.id} alert={current} onClose={(confirmed) => close(current.id, confirmed)} />}
          </div>
        </LegacyRootContext.Provider>
      </SweetAlertContext.Provider>
    </AjaxContext.Provider>
  );
}
