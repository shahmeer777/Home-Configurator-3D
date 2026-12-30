import type {CSSProperties,ReactNode} from "react";
import Link from "next/link";
import {ArrowRight} from "lucide-react";
import client from "../content/client.json";
import HouseMark from "./HouseMark";
import SiteLinks from "./SiteLinks";

export const mailto="mailto:"+client.email+"?subject="+encodeURIComponent("My home plan");
export const whatsapp="https://wa.me/"+client.whatsapp.replace(/\D/g,"");

export default function InfoPage({current,title,intro,children}:{current:string;title:string;intro:string;children:ReactNode}){
  return <div className="info" style={{"--accent":client.accent} as CSSProperties}>
    <a className="skip" href="#content">Skip to content</a>
    <div className="info-top">
      <header>
        <Link className="brand" href="/" prefetch={false}><HouseMark/>{client.name}</Link>
        <SiteLinks current={current}/>
        <Link className="info-action" href="/" prefetch={false}>Start designing</Link>
      </header>
      <h1>{title}</h1>
      <p>{intro}</p>
    </div>
    <main id="content">{children}</main>
    <footer>
      <div>
        <h2>Ready to try your colors?</h2>
        <Link className="info-action" href="/" prefetch={false}>Start designing<ArrowRight size={20}/></Link>
      </div>
      <p><a href={mailto}>{client.email}</a><a href={whatsapp}>WhatsApp {client.whatsapp}</a></p>
      <small>{client.note}</small>
    </footer>
  </div>;
}
