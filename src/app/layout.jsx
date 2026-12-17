import { AppProviders } from "@/providers/app-providers";
import "./globals.css";
const metadata = {
  title: "CRA Duct Management System",
  description: "Communications Regulatory Authority of Qatar \u2014 Duct Management System. Manage duct reservations, manhole access, infrastructure lifecycle, and regulatory review.",
  icons: {
    icon: "/favicon.ico"
  }
};
const viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#8A1538"
};
function RootLayout({
  children
}) {
  return <html lang="en" dir="ltr" suppressHydrationWarning>
      <body className="min-h-screen">
        <AppProviders>{children}</AppProviders>
      </body>
    </html>;
}
export {
  RootLayout as default,
  metadata,
  viewport
};
