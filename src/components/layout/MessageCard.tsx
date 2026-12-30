import type { ReactNode } from "react";

/** A message in place of a page's content, inside the AMS frame. The children are its buttons. */
export default function MessageCard({ title, text, children }: { title: string; text: string; children: ReactNode }) {
  return (
    <div className="row pt-4">
      <div className="col-md-6 offset-md-3">
        <div className="card-sec text-center" role="alert">
          <h4 className="pt-3">{title}</h4>
          <p>{text}</p>
          <div className="pb-3">{children}</div>
        </div>
      </div>
    </div>
  );
}
