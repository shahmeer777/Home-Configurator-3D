"use client";
import {useEffect,useRef} from "react";
import {Menu} from "lucide-react";

const links=[["How it works","/how-it-works/"],["About","/about/"],["Contact","/contact/"]] as const;

// Wide screens show the links in a row. Small screens open them from a menu button.
// Plain links load the next page normally, so a slow connection still shows progress.
export default function SiteLinks({current}:{current?:string}){
  const menu=useRef<HTMLDetailsElement>(null);
  useEffect(()=>{
    // Safari does not focus a tapped link, so watch for taps outside instead of a lost focus.
    const outside=(e:Event)=>{
      if(menu.current&&!menu.current.contains(e.target as Node)) menu.current.open=false;
    };
    document.addEventListener("pointerdown",outside,true);
    document.addEventListener("focusin",outside);
    return ()=>{
      document.removeEventListener("pointerdown",outside,true);
      document.removeEventListener("focusin",outside);
    };
  },[]);
  const list=<ul>{links.map(([label,href])=><li key={href}>
    <a href={href} aria-current={label===current?"page":undefined}>{label}</a>
  </li>)}</ul>;
  return <div className="site-links" role="navigation" aria-label="About this site">
    <div className="site-row">{list}</div>
    <details ref={menu} onKeyDown={e=>{
      if(e.key!=="Escape") return;
      e.currentTarget.open=false;
      e.currentTarget.querySelector("summary")?.focus();
    }}>
      <summary aria-label="Menu"><Menu size={24}/></summary>{list}
    </details>
  </div>;
}
