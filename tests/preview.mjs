import {preview} from "./static.mjs";

const port=Number(process.argv[2]??4180);
preview().listen(port,"127.0.0.1",()=>console.log("Local tour at http://127.0.0.1:"+port));
