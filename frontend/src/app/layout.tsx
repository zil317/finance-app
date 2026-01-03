import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Finance App - Track Your Spending",
  description: "Connect your banks and track all your spending in one place",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="gradient-bg antialiased">
        {children}
      </body>
    </html>
  );
}

