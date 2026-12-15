// bootstrap-select 1.13.1 setMenuSize() with size "auto" and dropupAuto, for the 32px rows the
// original's CSS gives. The menu's padding and extras come from its computed style, as the
// plugin's liHeight() reads them; with 1px borders they are 18 and 22.
const LI_HEIGHT = 32;

const toInteger = (value: string) => parseInt(value, 10) || 0;

export interface MenuMetrics {
  /** menuPadding.vert: padding and (whole-pixel) borders of the menu. */
  padding: number;
  /** menuExtras.vert: the padding plus the menu's margins and 2. */
  extras: number;
}

export function menuMetrics(menu: HTMLElement | null): MenuMetrics {
  if (!menu) return { padding: 18, extras: 22 };
  const style = getComputedStyle(menu);
  const padding =
    toInteger(style.paddingTop) +
    toInteger(style.paddingBottom) +
    toInteger(style.borderTopWidth) +
    toInteger(style.borderBottomWidth);
  return { padding, extras: padding + toInteger(style.marginTop) + toInteger(style.marginBottom) + 2 };
}

export interface MenuSize {
  dropup: boolean;
  /** The menu's max-height; the list inside gets this minus the search box, actions and padding. */
  maxHeight: number;
  metrics: MenuMetrics;
}

/** itemCount is the plugin's current.elements: every <li> in the list. */
export function measureMenu(root: HTMLElement, itemCount: number, dropupAuto = true): MenuSize {
  const metrics = menuMetrics(root.querySelector<HTMLElement>(":scope > .dropdown-menu"));
  const top = root.getBoundingClientRect().top;
  const bottom = document.documentElement.clientHeight - top - root.offsetHeight;
  const dropup = dropupAuto && top - bottom > metrics.extras && LI_HEIGHT * itemCount + metrics.padding + metrics.extras + 50 > bottom;
  return { dropup, maxHeight: (dropup ? top : bottom) - metrics.extras, metrics };
}

/** The list's min-height before the menu padding comes off: three rows, when there are more. */
export const listMinHeight = (count: number, metrics: MenuMetrics) =>
  count > 3 ? LI_HEIGHT * 3 + metrics.extras - 2 : 0;

// ---------------------------------------------------------------------------------------------
// Popper 1.x as Bootstrap 4's dropdown runs it: preventOverflow inside the toggle's scroll
// parent, keepTogether, then flip (checked against the viewport) to the opposite side.

const BOUNDARY_PADDING = 5;

interface Box {
  top: number;
  left: number;
  bottom: number;
  right: number;
}

const bordersOf = (style: CSSStyleDeclaration, axis: "x" | "y") =>
  axis === "x"
    ? parseFloat(style.borderLeftWidth) + parseFloat(style.borderRightWidth)
    : parseFloat(style.borderTopWidth) + parseFloat(style.borderBottomWidth);

/** Popper's getBoundingClientRect(): the box without scrollbars. */
function popperRect(element: HTMLElement) {
  const rect = element.getBoundingClientRect();
  let width = rect.width;
  let height = rect.height;
  const horizontal = element.offsetWidth - (element.clientWidth || rect.width);
  const vertical = element.offsetHeight - (element.clientHeight || rect.height);
  if (horizontal || vertical) {
    const style = getComputedStyle(element);
    width -= horizontal - bordersOf(style, "x");
    height -= vertical - bordersOf(style, "y");
  }
  return { top: rect.top, left: rect.left, width, height };
}

// The .ams-legacy root stands in for the original's <body>, which Popper treats as the document.
const isPageRoot = (node: HTMLElement) =>
  node === document.body || node === document.documentElement || node.classList.contains("ams-legacy");

function scrollParent(element: HTMLElement): HTMLElement {
  let node: HTMLElement | null = element;
  while (node && !isPageRoot(node)) {
    const style = getComputedStyle(node);
    if (/(auto|scroll|overlay)/.test(style.overflow + style.overflowY + style.overflowX)) return node;
    node = node.parentElement;
  }
  return document.documentElement;
}

const root_ = (element: HTMLElement) => element.closest<HTMLElement>(".ams-legacy");

/** preventOverflow's boundaries, in viewport coordinates. */
function scrollParentBoundary(element: HTMLElement): Box {
  const parent = scrollParent(element);
  let box: Box;
  if (parent === document.documentElement) {
    const rect = parent.getBoundingClientRect();
    const { body } = document;
    // The page root clips sideways, so what sticks out of the page is only in its scroll size.
    const root = root_(element);
    const height = Math.max(body.scrollHeight, parent.scrollHeight, body.offsetHeight, parent.offsetHeight, parent.clientHeight, root?.scrollHeight ?? 0);
    const width = Math.max(body.scrollWidth, parent.scrollWidth, body.offsetWidth, parent.offsetWidth, parent.clientWidth, root?.scrollWidth ?? 0);
    box = { top: rect.top, left: rect.left, bottom: rect.top + height, right: rect.left + width };
  } else {
    const rect = popperRect(parent);
    box = { top: rect.top, left: rect.left, bottom: rect.top + rect.height, right: rect.left + rect.width };
  }
  return {
    top: box.top + BOUNDARY_PADDING,
    left: box.left + BOUNDARY_PADDING,
    bottom: box.bottom - BOUNDARY_PADDING,
    right: box.right - BOUNDARY_PADDING,
  };
}

export interface PopperPosition {
  /** translate3d offsets, relative to the wrapper. */
  x: number;
  y: number;
  placement: "top-start" | "bottom-start";
}

/** Where Popper puts a dropdown menu, given whether Bootstrap asked for top-start (dropup). */
export function popperPosition(root: HTMLElement, button: HTMLElement, menu: HTMLElement, preferTop: boolean): PopperPosition {
  const rootRect = root.getBoundingClientRect();
  const rootStyle = getComputedStyle(root);
  const originX = rootRect.left + (parseFloat(rootStyle.borderLeftWidth) || 0);
  const originY = rootRect.top + (parseFloat(rootStyle.borderTopWidth) || 0);

  const ref = popperRect(button);
  const menuStyle = getComputedStyle(menu);
  const width = menu.offsetWidth + parseFloat(menuStyle.marginLeft) + parseFloat(menuStyle.marginRight);
  const height = menu.offsetHeight + parseFloat(menuStyle.marginTop) + parseFloat(menuStyle.marginBottom);
  const bounds = scrollParentBoundary(root);
  const viewport: Box = {
    top: BOUNDARY_PADDING,
    left: BOUNDARY_PADDING,
    bottom: document.documentElement.clientHeight - BOUNDARY_PADDING,
    right: document.documentElement.clientWidth - BOUNDARY_PADDING,
  };

  const place = (top: boolean) => {
    let y = top ? ref.top - height : ref.top + ref.height;
    let x = ref.left;
    // preventOverflow, priority left, right, top, bottom. Each check reads the offsets as they
    // were before the pass, so a menu taller than the boundary keeps the top edge.
    const right = x + width;
    const bottom = y + height;
    if (x < bounds.left) x = Math.max(x, bounds.left);
    if (right > bounds.right) x = Math.min(x, bounds.right - width);
    if (y < bounds.top) y = Math.max(y, bounds.top);
    if (bottom > bounds.bottom) y = Math.min(y, bounds.bottom - height);
    // keepTogether
    if (x + width < Math.floor(ref.left)) x = Math.floor(ref.left) - width;
    if (x > Math.floor(ref.left + ref.width)) x = Math.floor(ref.left + ref.width);
    return { x, y };
  };

  let top = preferTop;
  let p = place(top);
  const overlapsReference = top
    ? Math.floor(p.y + height) > Math.floor(ref.top)
    : Math.floor(p.y) < Math.floor(ref.top + ref.height);
  const overflowsViewport = top
    ? Math.floor(p.y) < Math.floor(viewport.top)
    : Math.floor(p.y + height) > Math.floor(viewport.bottom);
  if (overlapsReference || overflowsViewport) {
    top = !top;
    p = place(top);
  }
  return {
    x: Math.round(p.x - originX),
    y: Math.round(p.y - originY),
    placement: top ? "top-start" : "bottom-start",
  };
}
