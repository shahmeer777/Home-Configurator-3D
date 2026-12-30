import Image from "next/image";
import client from "../../content/client.json";
import InfoPage from "../../components/InfoPage";

export const metadata={title:"How it works · "+client.name,description:"Walk through six rooms, choose colors and download a free PDF plan for your builder or designer."};

const steps=[
  ["Walk through the house","Scroll or choose a room. Visit the entrance, living room, kitchen, hallway, bedroom and bathroom in any order.","/rooms/1-photo.webp","The front door, looking into the entrance"],
  ["Make it yours","Click the sofa, cabinets, tiles or bed and pick a color. You can undo any change, and your design saves as you go.","/rooms/2-photo.webp","The living room with a green sofa"],
  ["Compare a tub and a shower","In the bathroom, swap the tub for a step-free shower with grab bars and a folding seat. Swap back whenever you like.","/rooms/7-photo.webp","The bathroom with a step-free shower"],
  ["Download your plan","Open My plan, add your notes and download the free PDF. It lists every color and has space for your measurements.","/pages/plan.webp","Three pages from the PDF plan"],
] as const;
const faq=[
  ["Is it free?","Yes. You can design every room and download the PDF without paying or making an account."],
  ["Is this a model of my own house?","No. It is a sample home with six rooms. Use it to choose colors and finishes, then write your real sizes in the PDF checklist."],
  ["Where is my design saved?","In your browser, on the device you are using. Clearing your browser data removes it, so download the PDF to keep a copy."],
  ["Can I use it on my phone?","Yes. Swipe to move through the house and tap an item to change its color."],
  ["Will the colors match real paint and tiles?","Not exactly. Screens and printers show colors differently. Give your supplier the color codes and compare real samples before you order."],
  ["Can my builder work from the PDF?","Use it to explain what you want. It is not a construction drawing, so your builder still needs to measure and check your home."],
];

export default function Page(){
  return <InfoPage current="How it works" title="From first idea to a plan you can print."
    intro="Choose the look of each room, then take the plan to your builder or interior designer.">
    <ol className="info-steps">{steps.map(([title,text,src,alt])=><li key={title}>
      <Image src={src} alt={alt} width={1280} height={720}/>
      <div><h2>{title}</h2><p>{text}</p></div>
    </li>)}</ol>
    <section className="info-split">
      <h2>Common questions</h2>
      <div>{faq.map(([question,answer])=><details key={question}><summary>{question}</summary><p>{answer}</p></details>)}</div>
    </section>
  </InfoPage>;
}
