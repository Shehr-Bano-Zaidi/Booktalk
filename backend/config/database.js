const path = require('node:path');
require('dotenv').config({path:path.resolve(__dirname,'../../.env'),quiet:true});
require('dotenv').config({path:path.resolve(__dirname,'../.env'),quiet:true});
if (process.env.TURSO_DATABASE_URL && process.env.TURSO_AUTH_TOKEN) {
  module.exports = require('@libsql/client').createClient({url:process.env.TURSO_DATABASE_URL,authToken:process.env.TURSO_AUTH_TOKEN});
  console.log('Using Turso database');
} else {
  if(process.env.TURSO_DATABASE_URL || process.env.TURSO_AUTH_TOKEN) throw Error('Set both Turso credentials or remove both to use SQLite.');
  const {DatabaseSync}=require('node:sqlite');
  const db=new DatabaseSync(path.join(__dirname,'booktalk.db'));
  db.exec('PRAGMA foreign_keys=ON');
  function execute(query){
    const {sql,args=[]}=typeof query==='string'?{sql:query}:query;
    const stmt=db.prepare(sql);
    if(stmt.columns().length) return {rows:stmt.all(...args), rowsAffected:0};
    const r=stmt.run(...args);return {rows:[],rowsAffected:r.changes,lastInsertRowid:r.lastInsertRowid};
  }
  module.exports={execute:async q=>execute(q),batch:async queries=>{db.exec('BEGIN IMMEDIATE');try{const results=queries.map(execute);db.exec('COMMIT');return results}catch(e){db.exec('ROLLBACK');throw e}},close:()=>db.close()};
  console.log('Using local SQLite database');
}
