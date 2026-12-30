import "@fontsource/fraunces/latin-400.css";
import "@fontsource/fraunces/latin-400-italic.css";
import "@fontsource/hanken-grotesk/latin-500.css";
import client from "../content/client.json";
import "./style.css";
import "./pages.css";

export const metadata = {
  title: client.name+" · "+client.headline,
  description: client.intro,
  icons:{icon:"/mini/home.webp"},
};
export const viewport = {themeColor:"#122f27"};
export default function Layout({children}:{children:React.ReactNode}){
  return <html lang="en"><body>{children}</body></html>;
}
