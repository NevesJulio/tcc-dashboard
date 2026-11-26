import {resolve,relative} from 'node:path';
import {randomBytes} from 'node:crypto';
import {createWritingStore,WritingError} from './store.mjs';

export function writingPlugin(projectRoot){
  const token=randomBytes(32).toString('hex');const root=process.env.TCC_WRITING_ROOT||resolve(projectRoot,'escrita');const store=createWritingStore(root,relative(projectRoot,root));
  return {name:'local-writing-workspace',configureServer(server){
    server.middlewares.use(async(req,res,next)=>{
      const url=new URL(req.url||'/', 'http://localhost');
      const prefix='/__writing/';
      if(!url.pathname.startsWith(prefix))return next();
      res.setHeader('Cache-Control','no-store');res.setHeader('Content-Type','application/json; charset=utf-8');res.setHeader('X-Content-Type-Options','nosniff');
      function send(status,data){res.statusCode=status;res.end(JSON.stringify(data));}
      try{
        const address=req.socket.remoteAddress;if(!['127.0.0.1','::1','::ffff:127.0.0.1'].includes(address))throw new WritingError(403,'A escrita é acessível apenas neste computador.');
        const host=req.headers.host||'';if(!/^(localhost|127\.0\.0\.1|\[::1\])(?::\d+)?$/.test(host))throw new WritingError(403,'Host inválido.');
        if(req.headers.origin&&new URL(req.headers.origin).host!==host)throw new WritingError(403,'Origem inválida.');
        if(req.headers['sec-fetch-site']==='cross-site')throw new WritingError(403,'Acesso externo bloqueado.');
        const path=url.pathname.slice(prefix.length);
        if(req.method==='GET'&&path==='session')return send(200,{token,...await store.list()});
        if(req.headers['x-writing-token']!==token)throw new WritingError(403,'Sessão local inválida. Reabra a área de escrita.');
        if(req.method==='GET'&&path==='backup')return send(200,await store.backup());
        const match=path.match(/^topics\/([a-z0-9-]+)(\/history)?$/);if(!match)throw new WritingError(404,'Rota não encontrada.');
        if(req.method==='GET')return send(200,match[2]?await store.history(match[1]):await store.get(match[1]));
        if(req.method!=='PUT'||match[2])throw new WritingError(405,'Método não permitido.');
        if(!req.headers['content-type']?.startsWith('application/json'))throw new WritingError(415,'Envie JSON.');
        let size=0;const chunks=[];for await(const chunk of req){size+=chunk.length;if(size>8_000_000)throw new WritingError(413,'O texto ultrapassou o limite permitido.');chunks.push(chunk);}
        let data;try{data=JSON.parse(Buffer.concat(chunks).toString('utf8'));}catch{throw new WritingError(400,'JSON inválido.');}
        return send(200,await store.save(match[1],data));
      }catch(error){send(error instanceof WritingError?error.status:500,{error:error instanceof WritingError?error.message:'Não foi possível acessar os arquivos. Seu rascunho deve ser preservado; confira a pasta escrita.',...(error instanceof WritingError?error.extra:{})});}
    });
  }};
}
