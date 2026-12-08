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
        <img src="/reports/images/fevi.png" className="slt-loading" alt="" />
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
  text: string;
  type: SweetAlertType;
}

type SweetAlertFn = (options: SweetAlertOptions) => Promise<void>;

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
  resolve: () => void;
}

function SweetAlertDialog({ alert, onConfirm }: { alert: OpenAlert; onConfirm: () => void }) {
  const confirmRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    confirmRef.current?.focus();
  }, []);
  const show = (t: SweetAlertType) => ({ display: alert.type === t ? "block" : "none" });

  return (
    <div
      className={`swal2-container swal2-fade${alert.closing ? "" : " swal2-shown"}`}
      style={{ overflowY: "auto" }}
    >
      <div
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
        <div id="swal2-content" className="swal2-content" style={{ display: "block" }}>
          {alert.text}
        </div>
        <div className="swal2-buttonswrapper" style={{ display: "block" }}>
          <button
            ref={confirmRef}
            type="button"
            className="swal2-confirm swal2-styled"
            style={{
              backgroundColor: "rgb(48, 133, 214)",
              borderLeftColor: "rgb(48, 133, 214)",
              borderRightColor: "rgb(48, 133, 214)",
            }}
            onClick={onConfirm}
          >
            OK
          </button>
          <button
            type="button"
            className="swal2-cancel swal2-styled"
            style={{ display: "none", backgroundColor: "rgb(170, 170, 170)" }}
          >
            Cancel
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

  const track = useCallback<TrackFn>(async (work) => {
    setPending((n) => n + 1);
    try {
      return await work;
    } finally {
      setPending((n) => n - 1);
    }
  }, []);

  const sweetAlert = useCallback<SweetAlertFn>(
    (options) =>
      new Promise<void>((resolve) => {
        const id = nextId.current++;
        setAlerts((list) => [...list, { ...options, id, closing: false, resolve }]);
      }),
    [],
  );

  const confirm = useCallback((id: number) => {
    setAlerts((list) => list.map((a) => (a.id === id ? { ...a, closing: true } : a)));
    // Matches SweetAlert2's 150ms hide animation.
    setTimeout(() => {
      setAlerts((list) => {
        const found = list.find((a) => a.id === id);
        found?.resolve();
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
    body.style.overflowY = "hidden";
    if (scrollbar > 0) body.style.paddingRight = `${scrollbar}px`;
    return () => {
      html.classList.remove("swal2-shown");
      body.classList.remove("swal2-shown");
      body.style.overflowY = previous.overflowY;
      body.style.paddingRight = previous.paddingRight;
    };
  }, [alertOpen]);
  const value = useMemo(() => track, [track]);

  return (
    <AjaxContext.Provider value={value}>
      <SweetAlertContext.Provider value={sweetAlert}>
        <LegacyRootContext.Provider value={root}>
          <div ref={setRoot} className={`ams-legacy${current ? " swal2-shown" : ""}`}>
            {children}
            <Preloader active={ajax} />
            <NProgressBar active={ajax} />
            {current && <SweetAlertDialog key={current.id} alert={current} onConfirm={() => confirm(current.id)} />}
          </div>
        </LegacyRootContext.Provider>
      </SweetAlertContext.Provider>
    </AjaxContext.Provider>
  );
}
