import "./globals.css";
import { Shell } from "@/components/Shell";
import { origin, author } from "@/lib/pages";
export const metadata = {
  metadataBase: new URL(origin),
  authors: [{ name: author }],
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning data-scroll-behavior="smooth">
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `try{if(location.pathname==="/"&&!sessionStorage.orbitIntro&&!matchMedia("(prefers-reduced-motion: reduce)").matches){document.documentElement.dataset.intro="";sessionStorage.orbitIntro=1;setTimeout(()=>delete document.documentElement.dataset.intro,1700)}}catch{}`,
          }}
        />
      </head>
      <body>
        <Shell>{children}</Shell>
      </body>
    </html>
  );
}
