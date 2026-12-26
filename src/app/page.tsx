import type { Metadata } from "next";
import { AppList } from "@/components/AppList";
import { Arches } from "@/components/company/Arches";
import { Shell } from "@/components/company/Shell";
import { Values } from "@/components/company/Values";
import { COMPANY, EMAIL, FOUNDER, SUMMARY } from "@/lib/company";
import { ROOT } from "@/lib/hosts";

const title = `${COMPANY}: useful apps that stay out of your way`;
export const metadata: Metadata = {
  title,
  description: SUMMARY,
  alternates: { canonical: "/" },
  openGraph: { title, description: SUMMARY, url: "/", siteName: COMPANY, images: { url: "/arcs/share.jpg", width: 1200, height: 630 } },
  twitter: { card: "summary_large_image" },
};

const about = {
  "@context": "https://schema.org", "@type": "Organization", name: COMPANY, url: `https://${ROOT}`, logo: `https://${ROOT}/arcs/logo.png`,
  email: EMAIL, founder: { "@type": "Person", name: "Mahmudul Mashrafe", url: FOUNDER },
  address: { "@type": "PostalAddress", addressLocality: "Dhaka", addressCountry: "BD" },
};

export default function Home() {
  return (
    <Shell>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(about) }} />
      <Arches className="cohero">
        <div className="wrap over">
          <h1>Useful apps that stay out of your way</h1>
          <p>App4Arc is a small software company in Dhaka. We make apps that do one job, then leave you to yours.</p>
          <div className="dls"><a className="btn big" href="#apps">See our apps</a><a className="btn big plain" href="/about">About App4Arc</a></div>
        </div>
      </Arches>
      <section className="wrap cosec" id="apps"><h2>Our apps</h2><AppList level="h3" /></section>
      <section className="wrap cosec"><h2>Four things we hold every app to</h2><Values /></section>
      <section className="wrap cosec ask">
        <h2>Need help, or found a bug?</h2>
        <div><p>Write to us and tell us which app you use. The person who made it will read your message.</p><a className="btn big" href="/contact">Contact us</a></div>
      </section>
    </Shell>
  );
}
