import type { Metadata } from "next";
import { Roboto, Saira_Extra_Condensed, Germania_One, Crimson_Pro } from "next/font/google";
import "./globals.css";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import Splash from "@/components/Splash";
import { site } from "@/lib/site";

// Body text.
const roboto = Roboto({
  variable: "--font-roboto",
  subsets: ["latin"],
  weight: ["300", "400", "500"],
});

// Thin condensed capitals for headings, close to Valheim's "Norse" title face.
const saira = Saira_Extra_Condensed({
  variable: "--font-saira",
  subsets: ["latin"],
  weight: ["300", "400", "500"],
});

// Storybook serif for the long paragraphs on the home page.
const crimson = Crimson_Pro({
  variable: "--font-crimson",
  subsets: ["latin"],
  weight: ["400", "500"],
});

// Angular face used only for the VALHAVEN wordmark.
const germania = Germania_One({
  variable: "--font-logo",
  subsets: ["latin"],
  weight: "400",
});

export const metadata: Metadata = {
  title: `${site.name} | Valheim Server`,
  description: site.description,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${roboto.variable} ${saira.variable} ${germania.variable} ${crimson.variable} h-full antialiased`}
    >
      <body className="relative flex min-h-full flex-col" suppressHydrationWarning>
        <Splash />
        <Navbar />
        {children}
        <Footer />
      </body>
    </html>
  );
}
