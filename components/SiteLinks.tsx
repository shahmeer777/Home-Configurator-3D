"use client";
import Link from "next/link";
import {Menu} from "lucide-react";

const links=[["How it works","/how-it-works/"],["About","/about/"],["Contact","/contact/"]] as const;

// Wide screens show the links in a row. Small screens open them from a menu button.
export default function SiteLinks({current}:{current?:string}){
  const list=<ul>{links.map(([label,href])=><li key={href}>
    <Link href={href} prefetch={false} aria-current={label===current?"page":undefined}>{label}</Link>
  </li>)}</ul>;
  return <div className="site-links" role="navigation" aria-label="About this site">
    <div className="site-row">{list}</div>
    <details onKeyDown={e=>{
      if(e.key!=="Escape") return;
      e.currentTarget.open=false;
      e.currentTarget.querySelector("summary")?.focus();
    }} onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget)) e.currentTarget.open=false;}}>
      <summary aria-label="Menu"><Menu size={24}/></summary>{list}
    </details>
  </div>;
}
