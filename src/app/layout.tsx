import type { Metadata } from "next";
import { Cormorant_Garamond, Inter } from "next/font/google";
import "./globals.css";
import ConvexClientProvider from "@/components/ConvexClientProvider";

const inter = Inter({
  subsets: ["latin"],
  weight: ["300", "400", "500"],
  variable: "--font-inter",
});

const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  style: ["normal", "italic"],
  variable: "--font-cormorant",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://herbarium-1.netlify.app"),
  title: "Herbarium — 3D Flowers & Sealed Letters",
  description:
    "A little WebGL flower project where you can spin 3D blooms, write a note, seal it in wax, and send someone a private link.",
  keywords: [
    "Herbarium",
    "3D flowers",
    "WebGL flowers",
    "virtual bouquet",
    "wax sealed letter",
    "SaifanX",
    "creative coding",
  ],
  authors: [{ name: "Saifan", url: "https://saifan.dev" }],
  creator: "Saifan",
  alternates: {
    canonical: "/",
  },
  robots: {
    index: true,
    follow: true,
  },
  openGraph: {
    title: "Herbarium — 3D Flowers & Sealed Letters",
    description:
      "Spin 3D WebGL flowers, build a custom bouquet, write a note, seal it in wax, and send someone a private link.",
    url: "https://herbarium-1.netlify.app/",
    siteName: "Herbarium",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Herbarium — 3D Flowers & Sealed Letters",
    description:
      "Spin 3D WebGL flowers, build a custom bouquet, write a note, seal it in wax, and send someone a private link.",
  },
};

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "WebApplication",
  name: "Herbarium",
  url: "https://herbarium-1.netlify.app/",
  applicationCategory: "EntertainmentApplication",
  operatingSystem: "Web",
  description:
    "Interactive WebGL 3D flowers and wax-sealed botanical letters built with Next.js and Convex.",
  author: {
    "@type": "Person",
    name: "Saifan",
    url: "https://saifan.dev",
    sameAs: [
      "https://github.com/SaifanX",
      "https://airguard-1.netlify.app",
      "https://strategos1.netlify.app",
      "https://bbie-ai4bharat.netlify.app",
      "https://whitecellprotocol.vly.site",
    ],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${inter.variable} ${cormorant.variable}`}>
      <body className="antialiased bg-[#020205] text-[#f4f4f6] font-[family-name:var(--font-inter)]">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
        <ConvexClientProvider>{children}</ConvexClientProvider>
      </body>
    </html>
  );
}
