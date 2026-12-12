import {DatabaseSync} from 'node:sqlite';
import {readdirSync, readFileSync} from 'node:fs';
export function localDb(filename=':memory:'){
 const sqlite=new DatabaseSync(filename);sqlite.exec('PRAGMA foreign_keys=ON; PRAGMA busy_timeout=5000;');
 const directory = new URL('../migrations/', import.meta.url);
 sqlite.exec('BEGIN IMMEDIATE');
 try {
   sqlite.exec('CREATE TABLE IF NOT EXISTS local_migrations(name TEXT PRIMARY KEY)');
   const recorded = sqlite.prepare('SELECT 1 FROM local_migrations WHERE name=?');
   const record = sqlite.prepare('INSERT INTO local_migrations(name) VALUES(?)');
   const legacy = sqlite.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='customers'").get();
   for (const name of readdirSync(directory).filter(name => /^\d+_.+\.sql$/.test(name)).sort()) {
     if (recorded.get(name)) continue;
     if (!(legacy && name === '0001_foundation.sql')) {
       sqlite.exec(readFileSync(new URL(name, directory), 'utf8'));
     }
     record.run(name);
   }
   sqlite.exec('COMMIT');
 } catch (error) {
   sqlite.exec('ROLLBACK');
   sqlite.close();
   throw error;
 }
 function prepare(sql){let params=[];const obj={bind(...p){params=p;return obj;},async all(){return {results:sqlite.prepare(sql).all(...params)};},execute(){return {results:sqlite.prepare(sql).all(...params)}},async first(){return sqlite.prepare(sql).get(...params)??null;},run(){return sqlite.prepare(sql).run(...params);}};return obj;}
 sqlite.exec('CREATE TABLE IF NOT EXISTS local_objects(key TEXT PRIMARY KEY, data BLOB NOT NULL)');
 const photos = {
   async put(key, bytes) {
     sqlite.prepare('INSERT OR IGNORE INTO local_objects(key,data) VALUES(?,?)').run(key,bytes);
   },
   async get(key) {
     const row=sqlite.prepare('SELECT data FROM local_objects WHERE key=?').get(key);
     return row ? {body:row.data} : null;
   }
 };
 return {prepare,photos,async batch(stmts){sqlite.exec('BEGIN IMMEDIATE');try{const out=stmts.map(s=>s.execute());sqlite.exec('COMMIT');return out;}catch(e){sqlite.exec('ROLLBACK');throw e;}},close(){sqlite.close();}};
}
