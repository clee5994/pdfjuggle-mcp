import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { registerAppResource, registerAppTool, RESOURCE_MIME_TYPE } from '@modelcontextprotocol/ext-apps/server';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js';
import { z } from 'zod';
const require = createRequire(import.meta.url);
const read = name => readFileSync(new URL(name, import.meta.url),'utf8');
const library = readFileSync(require.resolve('pdf-lib/dist/pdf-lib.min.js'),'utf8');
const parser = read('./pages.mjs').replace('export function','function');
const html = read('./widget.html').replace('/* PDF_LIBRARY */',()=>library.replace(/<\/script/gi,'<\\/script')).replace('/* PAGE_PARSER */',()=>parser).replace('/* WIDGET_CODE */',()=>read('./widget.js'));
const uri = 'ui://pdfjuggle/editor.html';
const operations = {
  merge_pdf: ['Merge PDF files','merge','Open a local PDF editor to combine two or more user-selected PDFs in order.'],
  split_pdf: ['Split PDF','split','Open a local PDF editor to split out selected page ranges (e.g. 1,3-5) into one new PDF.'],
  compress_pdf: ['Compress PDF','compress','Open a local PDF editor for basic PDF compression (re-saves the file with compressed object streams; size reduction varies by file).'],
  rotate_pdf: ['Rotate PDF pages','rotate','Open a local PDF editor to rotate all pages or selected pages by 90, 180 or 270 degrees.'],
  remove_pdf_pages: ['Remove PDF pages','remove','Open a local PDF editor to remove selected pages and save a new copy.']
};
function makeServer(){
  const server = new McpServer({name:'pdfjuggle',version:'0.3.0'});
  registerAppResource(server,'PDFJuggle editor',uri,{},async()=>({contents:[{uri,mimeType:RESOURCE_MIME_TYPE,text:html,_meta:{ui:{prefersBorder:true,csp:{connectDomains:[],resourceDomains:[]}}}}]}));
  for(const [name,[title,operation,description]] of Object.entries(operations)){
    const inputSchema = ['split','remove','rotate'].includes(operation) ? {pages:z.string().max(250).optional(),...(operation==='rotate'?{angle:z.enum(['90','180','270']).optional()}: {})} : {};
    registerAppTool(server,name,{title,description:description+' The user selects files and confirms processing in the editor. No PDF is uploaded to this MCP server. This tool only opens the editor, not a completed PDF.',inputSchema,annotations:{readOnlyHint:true,destructiveHint:false,openWorldHint:false,idempotentHint:true},_meta:{ui:{resourceUri:uri},'openai/toolInvocation/invoking':'Opening PDFJuggle…','openai/toolInvocation/invoked':'PDFJuggle editor opened'}},async args=>({structuredContent:{operation,pages:args?.pages??'',angle:args?.angle??'90'},content:[{type:'text',text:'PDFJuggle editor opened. Select local PDF files, check the settings, and click Process. The tool has not processed any files yet.'}]}));
  }
  return server;
}
const port=Number(process.env.PORT||8787);
const challenge=process.env.OPENAI_CHALLENGE_TOKEN;
createServer(async(req,res)=>{
  const path = new URL(req.url,'http://localhost').pathname;
  if(req.method==='GET'&&path==='/'){res.writeHead(200,{'Content-Type':'text/plain'}).end('PDFJuggle MCP server');return;}
  if(req.method==='GET'&&path==='/editor'){res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store','Content-Security-Policy':"default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:; connect-src 'none'; base-uri 'none'; form-action 'none'"}).end(html);return;}
  if(req.method==='GET'&&path==='/.well-known/openai-apps-challenge'&&challenge){res.writeHead(200,{'Content-Type':'text/plain'}).end(challenge);return;}
  if(path!=='/mcp'){res.writeHead(404).end('Not found');return;}
  if(!['GET','POST','DELETE'].includes(req.method)){res.writeHead(405).end();return;}
  // The endpoint is intentionally unauthenticated and exposes no user data or file storage.
  const server=makeServer(); const transport=new StreamableHTTPServerTransport({sessionIdGenerator:undefined,enableJsonResponse:true});
  res.on('close',()=>{void transport.close();void server.close();});
  try{await server.connect(transport);await transport.handleRequest(req,res);}catch(e){console.error('MCP request failed');if(!res.headersSent)res.writeHead(500).end('Server error');}
}).listen(port,'0.0.0.0',()=>console.log(`PDFJuggle listening on ${port}`));
