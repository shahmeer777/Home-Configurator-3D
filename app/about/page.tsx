import Image from "next/image";
import client from "../../content/client.json";
import InfoPage from "../../components/InfoPage";

export const metadata={title:"About · "+client.name,description:"Make It Home is a free tool for planning the look of your home before work starts."};

const people=[
  ["Homeowners and renters","Try a color on the whole room before you buy paint, tiles or furniture."],
  ["Families planning a safer bathroom","See how a step-free shower with grab bars and a seat could look."],
  ["Builders and designers","Ask clients to bring a plan with their colors, notes and questions already written down."],
];

export default function Page(){
  return <InfoPage current="About" title="See it before you build it."
    intro="Make It Home is a free website for planning the look of your home.">
    <section className="info-split">
      <h2>Why it exists</h2>
      <div>
        <p>It is hard to picture a finished room from a small paint card. It is even harder to explain that picture to a builder.</p>
        <p>Make It Home lets you try colors and finishes in a 3D house. Your choices then become a clear plan that you can print and share.</p>
      </div>
    </section>
    <Image className="info-wide" src="/pages/plan.webp" alt="The cover, overview and living room pages of a PDF plan" width={1600} height={695}/>
    <section className="info-split">
      <h2>Who it helps</h2>
      <dl>{people.map(([name,text])=><div key={name}><dt>{name}</dt><dd>{text}</dd></div>)}</dl>
    </section>
    <section className="info-split">
      <h2>What to expect</h2>
      <div>
        <p>The website is a planning tool. It does not sell furniture or materials, give quotes or carry out building work.</p>
        <p>You do not need an account. Your design stays in your browser, and the PDF is made on your own device. We only see your plan if you choose to send it to us.</p>
      </div>
    </section>
  </InfoPage>;
}
