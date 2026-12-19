import { cookies } from "next/headers";
import Patient from "./patient";
import "./globals.css";

const themeScript = `(function(){
  let theme;
  try { theme=localStorage.getItem("lab-theme") } catch {}
  document.documentElement.dataset.theme = theme === "light" || theme === "dark"
    ? theme : matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
})()`;

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const english = (await cookies()).get("lab-lang")?.value === "en";
  return (
    <html lang={english ? "en" : "ar"} dir={english ? "ltr" : "rtl"} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        <Patient initialArabic={!english}>{children}</Patient>
      </body>
    </html>
  );
}
