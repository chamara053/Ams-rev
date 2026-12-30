import type { CSSProperties, ReactNode } from "react";

// Inline styles, because this loads with every page and must not touch the original stylesheets.
// The colours are the original's header and card.
const PAGE: CSSProperties = {
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  minHeight: "100vh",
  padding: 20,
};

const CARD: CSSProperties = {
  width: "100%",
  maxWidth: 480,
  padding: "24px 20px",
  borderBottom: "3px solid #720f11",
  borderRadius: 4,
  background: "#fff",
  boxShadow: "0 0 5px 0 rgba(0, 0, 0, 0.51)",
  textAlign: "center",
};

/** For the button or link inside a StatusPage. */
export const STATUS_BUTTON: CSSProperties = {
  display: "inline-block",
  padding: "8px 16px",
  borderRadius: 4,
  background: "#720f11",
  color: "#fff",
  cursor: "pointer",
};

/** A full-page message for the addresses outside the AMS frame. The children are its buttons. */
export default function StatusPage({ title, text, children }: { title: string; text: string; children: ReactNode }) {
  return (
    <main style={PAGE}>
      <div style={CARD}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/ams/images/fevi.png" alt="Ceylon Electricity Board" style={{ height: 60, margin: "0 auto 12px" }} />
        <h1 style={{ margin: "0 0 8px", fontSize: "1.4rem", fontWeight: 600 }}>{title}</h1>
        <p style={{ margin: "0 0 20px" }}>{text}</p>
        {children}
      </div>
    </main>
  );
}
