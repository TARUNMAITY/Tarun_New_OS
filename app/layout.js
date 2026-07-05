import "./globals.css";

export const metadata = {
  title: "Ledger — personal life console",
  description: "Habits, activities, expenses, work, and goals — one place.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,500;9..144,600&family=Inter:wght@400;500;600&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="bg-bg text-ink font-sans min-h-screen">{children}</body>
    </html>
  );
}
