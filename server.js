const http=require('http'),fs=require('fs'),path=require('path'),{WebSocketServer}=require('ws');
const server=http.createServer((q,r)=>{r.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});fs.createReadStream(path.join(__dirname,'index.html')).pipe(r)});
const wss=new WebSocketServer({server,maxPayload:4096}),rooms={};let nid=1;
const send=(w,m)=>w.readyState===1&&w.send(JSON.stringify(m));
const roster=r=>r.p.forEach(w=>send(w,{t:'room',you:w.id,host:r.p[0].id,players:r.p.map(x=>({id:x.id,name:x.name,cls:x.cls,ready:!!x.ready}))}));
wss.on('connection',w=>{w.id=nid++;let code,r;
w.on('message',raw=>{let m;try{m=JSON.parse(raw)}catch{return}if(!m)return;
if(m.t==='join'){if(r)return;code=String(m.room).toUpperCase().slice(0,8);const x=Object.hasOwn(rooms,'#'+code)?rooms['#'+code]:{p:[],on:false};
if(x.on||x.p.length>=4)return send(w,{t:'end',why:'Sala cheia ou partida já começou.'});
w.name=String(m.name).replace(/[<>&]/g,'').slice(0,12)||'Jogador';w.cls=['guerreiro','arqueiro','mago','clerigo','berserker','invocador','ladino','druida'].includes(m.cls)?m.cls:'guerreiro';
r=rooms['#'+code]=x;r.p.push(w);return roster(r)}
if(!r)return;const host=r.p[0]===w;
if(m.t==='ready'||m.t==='cls'){if(r.on)return;if(m.t==='ready')w.ready=!w.ready;else if(['guerreiro','arqueiro','mago','clerigo','berserker','invocador','ladino','druida'].includes(m.cls))w.cls=m.cls;return roster(r)}
if(m.t==='start'){if(!host||r.on||!r.p.slice(1).every(x=>x.ready))return;r.on=true;return r.p.forEach(o=>send(o,m))}
m.from=w.id;r.p.forEach(o=>o!==w&&send(o,m))});
w.on('close',()=>{if(!r)return;const host=r.p[0]===w;r.p=r.p.filter(o=>o!==w);
if(host&&r.on){r.p.forEach(o=>send(o,{t:'end',why:'O dono da sala saiu.'}));r.p=[]}
if(!r.p.length)delete rooms['#'+code];else if(r.on)r.p.forEach(o=>send(o,{t:'left',id:w.id}));else roster(r)})});
server.listen(process.env.PORT||3000,()=>console.log('Torre online'));
