import "./globals.css";

export const metadata = {
  title: "Worker Task Mock",
  description: "Frontend mock for worker task superapp flows",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
