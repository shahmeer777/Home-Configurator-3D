import {createServer} from "node:http";
import {createReadStream} from "node:fs";
import {createGzip} from "node:zlib";
import {pipeline} from "node:stream";
import serve from "serve-handler";

// Keep local preview and performance tests on the same static export.
export function preview(){
  return createServer((req,res)=>{
    const chunk=req.url.split("?")[0];
    if(req.method==="GET" && /^\/_next\/static\/chunks\/[\w-]+\.js$/.test(chunk)
      && /\bgzip\b/.test(req.headers["accept-encoding"]??"")){
      const source=createReadStream("out"+chunk);
      source.once("error",()=>{ if(!res.headersSent){res.writeHead(404);res.end();} });
      source.once("open",()=>{
        res.writeHead(200,{"Content-Type":"text/javascript","Content-Encoding":"gzip",Vary:"Accept-Encoding"});
        pipeline(source,createGzip({level:4}),res,()=>{});
      });
      return;
    }
    return serve(req,res,{public:"out"});
  });
}
