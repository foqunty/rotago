"use client";
export function PrintButton() {
  return <button className="btn btn-primary" onClick={() => window.print()}>Yazdır ya da PDF olarak kaydet</button>;
}
