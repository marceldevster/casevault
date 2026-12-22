import { Inter } from "next/font/google";
import "./globals.css";
import Provider from "@/components/layout/Provider";


const inter = Inter({
  subsets: ["latin"],
  weight: ["100", "200", "300", "400", "500", "600", "700", "800", "900"],
})

export const metadata = {
  metadataBase: new URL("https://casevault-seven.vercel.app"),
  title: { default: "CaseVault", template: "%s | CaseVault" },
  description: "Organize, share and discover real-world cases.",
  openGraph: {
    title: "CaseVault",
    description: "Organize, share and discover real-world cases.",
    siteName: "CaseVault",
    type: "website",
  },
  twitter: { card: "summary_large_image" },
};

export const viewport = { themeColor: "#233D4C", viewportFit: "cover" };

export default function RootLayout({ children }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="">
        <Provider>
          {children}
        </Provider>
      </body>
    </html>
  )
}