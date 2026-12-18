const { MongoMemoryServer } = require('mongodb-memory-server-core');
const mongoose = require('mongoose');
const {randomBytes} = require('node:crypto');
const {createApp} = require('./src/app');
const {seed} = require('./src/db');
const {once} = require('node:events');
const fs = require('node:fs');
const path = require('node:path');
const {spawn} = require('node:child_process');
let db, server;
async function stop() {
  if(server?.listening) await new Promise(resolve=>server.close(resolve));
  await mongoose.disconnect();
  if(db) await db.stop({doCleanup:false});
}
async function start(){
  const dist=path.resolve(__dirname,'../client/dist');
  if(!fs.existsSync(path.join(dist,'index.html'))) throw Error('Build the client first with npm run build at the repository root.');
  // Detect an older running demo before trying to open a MongoDB directory.
  const probe=require('node:net').createServer();
  probe.listen(5174,'127.0.0.1');
  try { await once(probe,'listening'); }
  catch (error) { if(error.code==='EADDRINUSE') throw Error('Port 5174 is already in use. Stop the previous demo (Ctrl+C) before starting this one.'); throw error; }
  await new Promise(resolve=>probe.close(resolve));
  const dbPath=path.join(process.env.LOCALAPPDATA || require('node:os').homedir(),'CartPoolDemo','mongo-repo');
  fs.mkdirSync(dbPath,{recursive:true});
  console.log('Starting a private MongoDB demo database...');
  db=await MongoMemoryServer.create({instance:{dbPath,ip:'127.0.0.1',args:process.platform==='win32'?[]:['--nounixsocket']}});
  await mongoose.connect(db.getUri('cartpool'));
  await seed();
  const express = require('express');
  const web=express();
  const api=createApp(randomBytes(48).toString('hex'));
  web.use((req,res,next)=>req.path.startsWith('/api/')?api(req,res):next());
  web.use(express.static(dist));
  web.get('/{*route}',(_,res)=>res.sendFile(path.join(dist,'index.html')));
  server=web.listen(5174,'127.0.0.1');
  await once(server,'listening');
  const url='http://127.0.0.1:5174/api';
  const health=await (await fetch(url+'/health')).json();
  if(!health.data?.ok) throw Error('Health check failed');
  const login=await (await fetch(url+'/auth/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email:'asha@example.test',password:'CartPoolDemo1!'})})).json();
  if(!login.data?.token)throw Error('Demo login failed');
  const products=await (await fetch(url+'/products',{headers:{Authorization:'Bearer '+login.data.token}})).json();
  if(!products.data?.length)throw Error('No demo products');
  console.log('API healthy. Demo login OK. Products:',products.data.length);
  console.log('http://127.0.0.1:5174','\nKeep this window open. Press Ctrl+C to stop. Sign in again after restart.');
  if(process.platform==='win32')spawn('explorer.exe',['http://127.0.0.1:5174'],{stdio:'ignore'}).on('error',()=>console.log('Open the link above.'));
}
for(const signal of ['SIGINT','SIGTERM'])process.once(signal,()=>stop().then(()=>process.exit(0)));
start().catch(async e=>{console.error(e.message);await stop();process.exitCode=1});
