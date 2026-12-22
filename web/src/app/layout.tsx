import type { Metadata } from "next";
import { Barlow_Semi_Condensed, Newsreader, Public_Sans } from "next/font/google";
import { AutoRefresh } from "@/components/auto-refresh";
import { SiteHeader, SiteTabBar } from "@/components/site-nav";
import "./globals.css";

const newsreader = Newsreader({
  variable: "--font-newsreader",
  subsets: ["latin"],
  axes: ["opsz"],
});

const publicSans = Public_Sans({
  variable: "--font-public-sans",
  subsets: ["latin"],
});

const barlow = Barlow_Semi_Condensed({
  variable: "--font-barlow",
  subsets: ["latin"],
  weight: ["500", "600", "700"],
});

export const metadata: Metadata = {
  title: "NHL Forecast",
  description: "Pre-game win probabilities for every NHL game, logged before puck drop.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${newsreader.variable} ${publicSans.variable} ${barlow.variable} h-full antialiased`}
    >
      {/* Room for the phone tab bar (about 3.5rem) plus the iPhone home-indicator inset. */}
      <body className="flex min-h-full flex-col pb-[calc(4rem+env(safe-area-inset-bottom))] md:pb-0">
        <SiteHeader />
        {children}
        <SiteTabBar />
        <AutoRefresh />
      </body>
    </html>
  );
}
