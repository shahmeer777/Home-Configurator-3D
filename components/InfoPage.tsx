/* eslint-disable @next/next/no-html-link-for-pages -- a normal page load shows progress on slow connections */
import type {CSSProperties,ReactNode} from "react";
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
        <a className="brand" href="/"><HouseMark/>{client.name}</a>
        <SiteLinks current={current}/>
        <a className="info-action" href="/">Start designing</a>
      </header>
      <h1>{title}</h1>
      <p>{intro}</p>
    </div>
    <main id="content">{children}</main>
    <footer>
      <div>
        <h2>Ready to try your colors?</h2>
        <a className="info-action" href="/">Start designing<ArrowRight size={20}/></a>
      </div>
      <p><a href={mailto}>{client.email}</a><a href={whatsapp}>WhatsApp {client.whatsapp}</a></p>
      <small>{client.note}</small>
    </footer>
  </div>;
}
