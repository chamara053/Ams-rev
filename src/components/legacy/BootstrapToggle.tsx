"use client";

// bootstrap4-toggle 3.6.1 for <input type="checkbox" data-toggle="toggle">. The plugin sizes the
// widget once, from its labels, when the page starts. Most of the original's toggles start inside
// a hidden modal, so it measures 0 and the inline size is data-width (or 0) by 0; the .toggle.btn
// min sizes then decide how it looks. Toggles on the page itself pass measure.
import { useLayoutEffect, useRef, useState, type MouseEvent } from "react";

interface Props {
  id?: string;
  className?: string;
  /** The checkbox's checked property. */
  checked: boolean;
  /**
   * The state the widget shows. The plugin only redraws through its own on/off, so code that
   * sets .checked directly leaves the old look in place.
   */
  shownOn?: boolean;
  /** The div's click: the plugin's bootstrapToggle('toggle'). */
  onToggle: () => void;
  on?: string;
  off?: string;
  onstyle?: string;
  offstyle?: string;
  size?: "small";
  width?: number;
  /** Size from the labels on mount, as the plugin does for a toggle that starts visible. */
  measure?: boolean;
}

export default function BootstrapToggle({
  id,
  className,
  checked,
  shownOn = checked,
  onToggle,
  on = "On",
  off = "Off",
  onstyle = "primary",
  offstyle = "light",
  size,
  width,
  measure = false,
}: Props) {
  const onRef = useRef<HTMLLabelElement>(null);
  const offRef = useRef<HTMLLabelElement>(null);
  const handleRef = useRef<HTMLSpanElement>(null);
  const [measured, setMeasured] = useState<{ width: number; height: number } | null>(null);

  // Render(): the labels are measured before they get toggle-on / toggle-off.
  useLayoutEffect(() => {
    const on = onRef.current;
    const off = offRef.current;
    const handle = handleRef.current;
    if (!measure || !on || !off || !handle) return;
    on.classList.remove("toggle-on");
    off.classList.remove("toggle-off");
    const onBox = on.getBoundingClientRect();
    const offBox = off.getBoundingClientRect();
    on.classList.add("toggle-on");
    off.classList.add("toggle-off");
    setMeasured({
      width: width || Math.max(onBox.width, offBox.width) + handle.getBoundingClientRect().width / 2,
      height: Math.max(onBox.height, offBox.height),
    });
    // The plugin sizes the widget once, when it is created.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const sizeClass = size === "small" ? "btn-sm" : "";
  const look = shownOn ? `btn-${onstyle}` : `btn-${offstyle} off`;
  const onClick = (event: MouseEvent<HTMLDivElement>) => {
    event.preventDefault();
    onToggle();
  };

  return (
    <div
      className={["toggle btn", look, sizeClass].filter(Boolean).join(" ")}
      data-toggle="toggle"
      role="button"
      style={{ width: `${measured?.width ?? width ?? 0}px`, height: `${measured?.height ?? 0}px` }}
      onClick={onClick}
    >
      <input
        type="checkbox"
        id={id}
        className={className}
        checked={checked}
        readOnly
        data-toggle="toggle"
        data-width={width}
        data-on={on}
        data-off={off}
        data-size={size}
        data-onstyle={onstyle === "primary" ? undefined : onstyle}
        data-offstyle={offstyle === "light" ? undefined : offstyle}
      />
      <div className="toggle-group">
        <label ref={onRef} htmlFor={id ?? ""} className={["btn", `btn-${onstyle}`, sizeClass, "toggle-on"].filter(Boolean).join(" ")}>
          {on}
        </label>
        <label ref={offRef} htmlFor={id ?? ""} className={["btn", `btn-${offstyle}`, sizeClass, "toggle-off"].filter(Boolean).join(" ")}>
          {off}
        </label>
        <span ref={handleRef} className={["toggle-handle btn btn-light", sizeClass].filter(Boolean).join(" ")} />
      </div>
    </div>
  );
}
