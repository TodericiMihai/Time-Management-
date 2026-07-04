import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Time Manager",
  description: "Time Management System",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return children;
}
