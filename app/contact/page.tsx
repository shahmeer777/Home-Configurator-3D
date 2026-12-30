import {Mail,MessageCircle} from "lucide-react";
import client from "../../content/client.json";
import InfoPage,{mailto,whatsapp} from "../../components/InfoPage";

export const metadata={title:"Contact · "+client.name,description:"Email or message Make It Home on WhatsApp."};

export default function Page(){
  return <InfoPage current="Contact" title="Talk to us."
    intro="Ask a question, report a problem or share an idea for the website.">
    <div className="info-contact">
      <a href={whatsapp}><MessageCircle size={34}/><h2>WhatsApp</h2><span>{client.whatsapp}</span></a>
      <a href={mailto}><Mail size={34}/><h2>Email</h2><span>{client.email}</span></a>
    </div>
    <section className="info-split">
      <h2>Asking about your plan?</h2>
      <div>
        <p>Download the PDF first, then attach it to your message. We cannot see your design unless you send it.</p>
        <p>If something is not working, tell us which phone or computer you use and what happened. A screenshot helps.</p>
      </div>
    </section>
  </InfoPage>;
}
