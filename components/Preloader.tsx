import {useEffect,useState} from "react";

export function HouseMark(){
  return <svg className="house-mark" viewBox="0 0 48 48" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round">
    <path d="M3 21 24 4l21 17M8 17v26h32V17M16 43V28a8 8 0 0 1 16 0v15"/>
    <circle cx="27" cy="33" r="1.4" fill="currentColor" stroke="none"/>
  </svg>;
}

// Bespoke block letters, laid out on a shared 112-unit baseline.
const glyphs={
  K:"M0 0H30V42L54 0H87L55 52L89 112H53L33 74L30 79V112H0Z",
  A:"M0 112L26 0H64L90 112H59L56 94H34L31 112ZM38 71H52L45 30Z",
  I:"M0 0H30V112H0Z",
  E:"M0 0H74V25H30V43H69V67H30V87H74V112H0Z",
  T:"M0 0H78V26H54V112H24V26H0Z",
  H:"M0 0H30V42H54V0H84V112H54V69H30V112H0Z",
  O:"M0 43A43 43 0 0 1 86 43V69A43 43 0 0 1 0 69ZM30 40A13 13 0 0 1 56 40V72A13 13 0 0 1 30 72Z",
  M:"M0 0H37L53 53L69 0H106V112H78V55L63 112H43L28 55V112H0Z"
};
const letters=[["M",0],["A",110],["K",204],["E",298],["I",409],["T",444],["H",561],["O",651],["M",742],["E",854]] as const;
function Wordmark(){
  return <svg className="wordmark" viewBox="0 0 928 112" fill="currentColor" fillRule="evenodd" aria-hidden="true">
    {letters.map(([letter,x],i)=><g key={x} transform={"translate("+x+" 0)"}>
      <path d={glyphs[letter]} style={{animationDelay:(.22+i*.14)+"s"}}/>
    </g>)}
  </svg>;
}

function Elevation(){
  return <svg className="elevation" viewBox="0 0 560 224" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinejoin="round">
    <clipPath id="skyline"><path d="M350 0H560V83H393Z"/></clipPath>
    <g clipPath="url(#skyline)"><circle className="sunrise" cx="414" cy="61" r="39" fill="var(--accent)" stroke="none"/></g>
    <g className="blueprint">
      <path pathLength="1" d="M1 223H559M111 223V114L210 31L309 114V223M92 116L210 17L328 116M210 17H347L393 83M308 114H502L470 83H290M488 114V223M133 81V37H157V62"/>
      <path pathLength="1" d="M180 223V164A30 30 0 0 1 240 164V223M189 223V164A21 21 0 0 1 231 164V223M193 95A17 17 0 1 0 227 95A17 17 0 1 0 193 95M210 78V112M193 95H227"/>
      <path pathLength="1" d="M80 223V119M80 185Q33 185 56 104Q80 15 104 104Q127 185 80 185M80 148L65 129M80 163L94 144M27 223A22 22 0 0 1 71 223M58 223A14 14 0 0 1 86 223M457 223A30 30 0 0 1 517 223M517 223A14 14 0 0 1 545 223"/>
    </g>
    <g className="glazing" stroke="var(--accent)">
      {[337,383,429].map((x,i)=><g key={x} transform={"translate("+x+" 137)"} style={{animationDelay:(2.22+i*.24)+"s"}}>
        <rect width="33" height="54" fill="currentColor" fillOpacity=".14"/>
        <path d="M16.5 0V54M0 21H33"/>
      </g>)}
      <circle cx="221" cy="188" r="2.1" fill="var(--accent)"/>
    </g>
  </svg>;
}

export default function Preloader({company,finish}:{company:string;finish:()=>void}){
  const [percent,setPercent]=useState(0);
  useEffect(()=>{
    const reduced=matchMedia("(prefers-reduced-motion: reduce)").matches;
    const start=performance.now();
    let goal=22,value=0,frame=0,exit=0,previous=start;
    const preview=new Image();
    preview.src="/rooms/0-photo.webp";
    document.fonts.ready.then(()=>{goal+=23;});
    preview.decode().catch(()=>{}).then(()=>{goal+=55;});
    function tick(now:number){
      // Smooth the startup milestones and allow slow scene initialization to catch up.
      const ready=goal===100 && (reduced||document.querySelector("canvas[data-time],canvas[data-progress],.still canvas"));
      const limit=ready||now-start>6200?100:Math.min(goal,94);
      value=Math.min(limit,reduced?100:value+Math.max(0,now-previous)*.024);
      previous=now;
      setPercent(Math.floor(value));
      if(value<100) frame=requestAnimationFrame(tick);
      else exit=window.setTimeout(finish,reduced?140:1050);
    }
    frame=requestAnimationFrame(tick);
    return ()=>{cancelAnimationFrame(frame);clearTimeout(exit);};
  },[finish]);
  return <div className="arrival" onWheel={e=>e.stopPropagation()} data-complete={percent===100}>
    <div className="intro-head">
      <span className="brand"><HouseMark/>{company}</span>
    </div>
    <div className="intro-stage">
      <div className="counter" role="progressbar" aria-label={"Loading "+company} aria-valuenow={percent}>
        {String(percent).padStart(2,"0")}<sup>%</sup>
      </div>
      <Elevation/>
      <div className="ruler"><div style={{transform:"scaleX("+percent/100+")"}}/></div>
    </div>
    <Wordmark/>
  </div>;
}


