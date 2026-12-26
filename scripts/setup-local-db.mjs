// Set up the local multiplayer database only. No remote commands or credentials.
import {mkdirSync,readFileSync,writeFileSync,existsSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

process.chdir(fileURLToPath(new URL('../',import.meta.url)));
const built='dist/server/wrangler.json';
if(!existsSync(built))throw Error('Run npm run build before initializing the local database.');
const {d1_databases}=JSON.parse(readFileSync(built,'utf8'));
const db=d1_databases?.find(d=>d.binding==='DB');
if(!db)throw Error('DB binding missing. Check .openai/hosting.json and rebuild.');
mkdirSync('.wrangler',{recursive:true});
const config='.wrangler/afterlight-local.json';
writeFileSync(config, JSON.stringify({
  name:'afterlight-local',
  d1_databases:[{binding:'DB',database_id:db.database_id,database_name:db.database_name,migrations_dir:'../drizzle'}]
},null,2));
const result=spawnSync(process.execPath,[
  '--import','./scripts/sites-env.mjs','./node_modules/wrangler/bin/wrangler.js',
  'd1','migrations','apply','DB','--local','--config',config,'--persist-to','.wrangler/state'
],{stdio:'inherit'});
if(result.error)throw result.error;
process.exitCode=result.status??1;
