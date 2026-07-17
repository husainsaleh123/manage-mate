import type { Metadata } from "next";
import "../styles.css";

export const metadata: Metadata = {
  title: "ManageMate",
  description: "A calm, professional workspace for small businesses.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
