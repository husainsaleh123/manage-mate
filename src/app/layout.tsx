import type { Metadata } from "next";
import "../styles.css";

export const metadata: Metadata = {
  title: "ManageMate",
  description: "A calm, professional workspace for small businesses.",
  icons: {
    icon: "/images/manage-mate-logo.png",
    shortcut: "/images/manage-mate-logo.png",
    apple: "/images/manage-mate-logo.png",
  },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
