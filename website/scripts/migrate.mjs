import {readFile,readdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {database,env} from '@cwc/runtime';
if(!['local','staging','production'].includes(env.CWC_ENVIRONMENT))throw Error('Set CWC_ENVIRONMENT explicitly');
if(env.CWC_ENVIRONMENT==='production'&&env.CWC_MIGRATION_APPROVED!=='true')throw Error('Production migration requires explicit release approval');
const db=database(),sql=await readFile(new URL('../db/mysql.sql',import.meta.url),'utf8'),checksum=createHash('sha256').update(sql).digest('hex');
try{
 await db.execute('CREATE TABLE IF NOT EXISTS cwc_migrations (id VARCHAR(100) PRIMARY KEY,checksum CHAR(64) NOT NULL,applied_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP) ENGINE=InnoDB');
 const previous=await db.prepare('SELECT checksum FROM cwc_migrations WHERE id=?').bind('hostinger-001').first();
 if(previous){if(previous.checksum!==checksum)throw Error('Applied migration changed; add a new migration instead');console.log('MySQL schema is already current.');}
 else{for(const statement of sql.replace(/^--.*$/gm,'').split(';').map(x=>x.trim()).filter(Boolean))await db.execute(statement);await db.prepare('INSERT INTO cwc_migrations(id,checksum) VALUES(?,?)').bind('hostinger-001',checksum).run();console.log('MySQL tables created. No existing business records were removed.');}
 const files=(await readdir(new URL('../db/migrations/',import.meta.url))).filter(x=>/^\d+_[a-z0-9_-]+\.sql$/.test(x)).sort();
 for(const file of files){const id='hostinger-'+file.slice(0,3),body=await readFile(new URL('../db/migrations/'+file,import.meta.url),'utf8'),sum=createHash('sha256').update(body).digest('hex'),done=await db.prepare('SELECT checksum FROM cwc_migrations WHERE id=?').bind(id).first();if(done){if(done.checksum!==sum)throw Error('Applied migration changed; add a new migration instead');continue;}for(const statement of body.replace(/^--.*$/gm,'').split(';').map(x=>x.trim()).filter(Boolean))await db.execute(statement);await db.prepare('INSERT INTO cwc_migrations(id,checksum) VALUES(?,?)').bind(id,sum).run();console.log('Applied '+file+'. Existing business records were preserved.');}
}finally{await db.close();}
