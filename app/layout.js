import "./globals.css";
import { Suspense } from "react";
import Navbar from "./components/Navbar";
import FooterGate from "./components/FooterGate";
import SessionProvider from "./components/SessionProvider";
import AnimatedLayout, { PageTransition } from "./components/AnimatedLayout";

export const metadata = {
  title: "Sadaqat",
  description: "Authenticate Your World with AI-powered insights",
};

const NavbarSkeleton = () => (
  <nav className="sticky top-0 z-50 w-full glass" style={{ boxShadow: "var(--nav-shadow)" }}>
    <div className="mx-auto max-w-7xl px-4 sm:px-6">
      <div className="flex h-16 items-center justify-between">
        <div className="h-9 w-[140px] bg-gray-200/50 animate-pulse rounded" />
        <div className="flex items-center gap-2">
          <div className="h-8 w-8 bg-gray-200/50 animate-pulse rounded-full" />
          <div className="h-8 w-16 bg-gray-200/50 animate-pulse rounded-full" />
        </div>
      </div>
    </div>
  </nav>
);

export default function RootLayout({ children }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        {/* Runs synchronously before first paint — prevents theme flash on load */}
        <script dangerouslySetInnerHTML={{ __html: `(function(){try{var t=localStorage.getItem('theme');if(!t||t!=='light'&&t!=='dark')t='dark';document.documentElement.dataset.theme=t;}catch(e){document.documentElement.dataset.theme='dark';}})();` }} />
      </head>
      <body className="min-h-screen sadaqat-mesh antialiased overflow-x-hidden">
        <div className="app-theme-bg" aria-hidden="true">
          <div className="app-theme-bg__art" />
          <div className="app-theme-bg__veil" />
        </div>
        <div className="fixed inset-0 -z-10 hero-backdrop" />
        <div className="fixed inset-0 -z-10 hero-dots opacity-50" />
        <div className="fixed inset-x-0 -top-24 h-72 -z-10 hero-top-gradient blur-3xl" />

        <SessionProvider>
          <AnimatedLayout>
            <Suspense fallback={<NavbarSkeleton />}>
              <Navbar />
            </Suspense>
            <PageTransition>{children}</PageTransition>
            <FooterGate />
          </AnimatedLayout>
        </SessionProvider>
      </body>
    </html>
  );
}
