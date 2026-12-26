import {build} from "esbuild";
await Promise.all([build({entryPoints:["game/play.mjs"],bundle:true,format:"esm",target:"es2022",external:["/forest.js*"],outfile:"public/play.js",minify:true,legalComments:"eof"}),build({entryPoints:["game/render.mjs"],bundle:true,format:"esm",target:"es2022",outfile:"public/forest.js",minify:true,legalComments:"eof"})]);
