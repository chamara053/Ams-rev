"use client";

import { useMemo, type MouseEvent } from "react";
import { sanitizeHtml, type HtmlContext } from "@/lib/sanitize-html";

interface Props {
  html: string | null | undefined;
  /** Element the HTML goes into. Use "tr" for the bare <td> cells some reports send. */
  as?: "div" | "tr" | "tbody";
  id?: string;
  className?: string;
  /** Called when a button with data-dismiss="modal" inside the HTML is clicked. */
  onDismiss?: () => void;
}

const contextFor: Record<NonNullable<Props["as"]>, HtmlContext> = {
  div: "block",
  tr: "row",
  tbody: "tbody",
};

// Bootstrap's collapse, for the accordions in the request details dialogs.
export function toggleCollapse(trigger: HTMLElement, container: HTMLElement) {
  const selector = trigger.getAttribute("data-target") ?? trigger.getAttribute("href");
  if (!selector?.startsWith("#")) return;
  const target = container.querySelector<HTMLElement>(selector);
  if (!target) return;

  const opening = !target.classList.contains("show");
  const parentSelector = target.getAttribute("data-parent");
  if (opening && parentSelector) {
    container.querySelectorAll<HTMLElement>(`${parentSelector} .collapse.show`).forEach((open) => {
      if (open === target) return;
      open.classList.remove("show");
      container
        .querySelectorAll(`[data-target="#${open.id}"]`)
        .forEach((t) => (t.classList.add("collapsed"), t.setAttribute("aria-expanded", "false")));
    });
  }

  target.classList.toggle("show", opening);
  trigger.classList.toggle("collapsed", !opening);
  trigger.setAttribute("aria-expanded", String(opening));
}

/**
 * Shows HTML built by the AMS server, in the same place the original inserts it, and keeps the
 * Bootstrap behaviour it relies on (close buttons and collapsible panels) working without jQuery.
 */
export default function ServerHtml({ html, as = "div", id, className, onDismiss }: Props) {
  // Server HTML only ever arrives from a request made in the browser, so there's nothing to
  // render during server rendering.
  const clean = useMemo(
    () => (html && typeof document !== "undefined" ? sanitizeHtml(html, contextFor[as]) : ""),
    [html, as],
  );

  function handleClick(event: MouseEvent<HTMLElement>) {
    const target = event.target as HTMLElement;
    const dismiss = target.closest<HTMLElement>('[data-dismiss="modal"]');
    if (dismiss && event.currentTarget.contains(dismiss)) {
      event.preventDefault();
      onDismiss?.();
      return;
    }
    const collapse = target.closest<HTMLElement>('[data-toggle="collapse"]');
    if (collapse && event.currentTarget.contains(collapse)) {
      event.preventDefault();
      toggleCollapse(collapse, event.currentTarget);
    }
  }

  const Tag = as;
  return <Tag id={id} className={className} onClick={handleClick} dangerouslySetInnerHTML={{ __html: clean }} />;
}
