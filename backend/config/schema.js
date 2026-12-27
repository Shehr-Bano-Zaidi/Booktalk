const db=require('./database');
const q=(sql,args=[])=>db.execute({sql,args});
async function init(){
  await q('CREATE TABLE IF NOT EXISTS Users (id INTEGER PRIMARY KEY AUTOINCREMENT, username TEXT NOT NULL, email TEXT UNIQUE NOT NULL, password TEXT NOT NULL)');
  await q('CREATE TABLE IF NOT EXISTS Books (id INTEGER PRIMARY KEY AUTOINCREMENT,title TEXT NOT NULL,author TEXT NOT NULL,genre TEXT,description TEXT,cover_image TEXT)');
  await q("CREATE TABLE IF NOT EXISTS ReadingShelf (id INTEGER PRIMARY KEY AUTOINCREMENT,user_id INTEGER NOT NULL REFERENCES Users(id),book_id INTEGER NOT NULL REFERENCES Books(id),status TEXT NOT NULL CHECK(status IN ('Want to Read','Reading','Read')),UNIQUE(user_id,book_id))");
  for(const [table,column,definition] of [['Users','role',"TEXT NOT NULL DEFAULT 'user'"],['Books','pdf_url','TEXT'],['Books','downloads','INTEGER NOT NULL DEFAULT 0']]){
    if(!(await q('PRAGMA table_info('+table+')')).rows.some(r=>r.name===column)) await q('ALTER TABLE '+table+' ADD COLUMN '+column+' '+definition);
  }
  await q("CREATE TABLE IF NOT EXISTS BookRequests (id INTEGER PRIMARY KEY AUTOINCREMENT,user_id INTEGER NOT NULL REFERENCES Users(id),title TEXT NOT NULL,author TEXT NOT NULL,genre TEXT,description TEXT NOT NULL,cover_image TEXT,pdf_file TEXT,status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','approved','rejected')),reason TEXT,created_at TEXT DEFAULT CURRENT_TIMESTAMP)");
  for(const [title,file] of [['Atomic Habits','atomic-habits.pdf'],['Ikigai','ikigai.pdf'],['The Kite Runner','kite-runner.pdf'],['A Man Called Ove','a-man-called-ove.pdf']]){
    await q("UPDATE Books SET pdf_url=? WHERE title=? AND (pdf_url IS NULL OR pdf_url='')",['/pdfs/'+file,title]);
  }
}
module.exports={init,q,db};
