const router=require('express').Router();
const {q,db}=require('../config/schema');
const auth=require('../middleware/authMiddleware'),admin=require('../middleware/adminMiddleware');
const fs=require('node:fs/promises'),path=require('node:path'),crypto=require('node:crypto');
const uploads=path.resolve(__dirname,'../uploads');
const pick=(v,n)=>typeof v==='string'?v.trim().slice(0,n):'';
function validURL(s){try{return ['http:','https:'].includes(new URL(s).protocol)}catch{return false}}
router.post('/requests',auth,async(req,res)=>{
 const {pdf,rights}=req.body;
 const title=pick(req.body.title,180),author=pick(req.body.author,180),genre=pick(req.body.genre,80),description=pick(req.body.description,5000),cover=pick(req.body.cover_image,1500);
 if(!title||!author||!description||!genre||!validURL(cover)||!rights||typeof pdf!=='string')return res.status(400).json({message:'Complete every field, enter a valid cover URL and confirm distribution rights.'});
 const data=Buffer.from(pdf,'base64');
 if(data.length>15*1024*1024||data.length<5||data.subarray(0,5).toString()!=='%PDF-')return res.status(400).json({message:'Upload a valid PDF of up to 15 MB.'});
 if((await q("SELECT id FROM Books WHERE lower(title)=lower(?) AND lower(author)=lower(?) UNION SELECT id FROM BookRequests WHERE lower(title)=lower(?) AND lower(author)=lower(?) AND status IN ('pending','approved')",[title,author,title,author])).rows.length)return res.status(409).json({message:'This title and author are already in the library or under review.'});
 const file=crypto.randomUUID()+'.pdf';await fs.mkdir(uploads,{recursive:true}); await fs.writeFile(path.join(uploads,file),data);
 try{await q('INSERT INTO BookRequests(user_id,title,author,genre,description,cover_image,pdf_file) VALUES (?,?,?,?,?,?,?)',[req.session.userId,title,author,genre,description,cover,file])}
 catch(e){await fs.unlink(path.join(uploads,file)).catch(()=>{});throw e}
 res.status(201).json({message:'Submitted for admin review.'});
});
router.get('/requests/mine',auth,async(req,res)=>res.json((await q('SELECT id,title,author,genre,cover_image,status,reason,created_at FROM BookRequests WHERE user_id=? ORDER BY id DESC',[req.session.userId])).rows));
router.get('/admin/requests',admin,async(req,res)=>res.json((await q('SELECT BookRequests.*,Users.username FROM BookRequests JOIN Users ON Users.id=BookRequests.user_id ORDER BY CASE status WHEN \'pending\' THEN 0 ELSE 1 END,id DESC')).rows));
router.get('/admin/requests/:id/pdf',admin,async(req,res)=>{
 const r=(await q('SELECT pdf_file FROM BookRequests WHERE id=?',[req.params.id])).rows[0];
 if(!r)return res.status(404).json({message:'Submission not found'});
 res.type('pdf').sendFile(path.basename(r.pdf_file),{root:uploads});
});
router.post('/admin/requests/:id/decision',admin,async(req,res)=>{
 const {decision}=req.body;const reason=pick(req.body.reason,500);
 if(!['approved','rejected'].includes(decision)||decision==='rejected'&&!reason)return res.status(400).json({message:'Choose a valid decision and provide a rejection reason.'});
 const id=req.params.id;
 if(decision==='approved'){
 const results=await db.batch([{sql:"INSERT INTO Books(title,author,genre,description,cover_image,pdf_url) SELECT title,author,genre,description,cover_image,'/api/approved-pdf/'||id FROM BookRequests WHERE id=? AND status='pending' AND NOT EXISTS (SELECT 1 FROM Books WHERE lower(Books.title)=lower(BookRequests.title) AND lower(Books.author)=lower(BookRequests.author))",args:[id]},{sql:"UPDATE BookRequests SET status='approved',reason=NULL WHERE id=? AND status='pending' AND EXISTS (SELECT 1 FROM Books WHERE pdf_url='/api/approved-pdf/'||BookRequests.id)",args:[id]}],'write');
 if(!results[0].rowsAffected)return res.status(409).json({message:'Already reviewed or book already exists.'});
 }else if(!(await q("UPDATE BookRequests SET status='rejected',reason=? WHERE id=? AND status='pending'",[reason,id])).rowsAffected)return res.status(409).json({message:'Already reviewed or not found.'});
 res.json({message:'Submission '+decision});
});
router.get('/approved-pdf/:id',async(req,res)=>{
 const r=(await q("SELECT pdf_file FROM BookRequests WHERE id=? AND status='approved' AND EXISTS (SELECT 1 FROM Books WHERE pdf_url='/api/approved-pdf/'||BookRequests.id)",[req.params.id])).rows[0];
 if(!r)return res.status(404).json({message:'PDF not available'});
 res.type('pdf').sendFile(path.basename(r.pdf_file),{root:uploads});
});
router.get('/admin/stats',admin,async(req,res)=>{
 const row=(await q("SELECT (SELECT COUNT(*) FROM Books) books,(SELECT COUNT(*) FROM Users) users,(SELECT COUNT(*) FROM BookRequests WHERE status='pending') pending,(SELECT COALESCE(SUM(downloads),0) FROM Books) downloads")).rows[0];
 res.json(row);
});
router.get('/admin/users',admin,async(req,res)=>res.json((await q('SELECT id,username,email,role FROM Users ORDER BY id DESC')).rows));
router.post('/download/:id',async(req,res)=>{await q('UPDATE Books SET downloads=downloads+1 WHERE id=? AND pdf_url IS NOT NULL',[req.params.id]);res.json({ok:true})});
router.put('/admin/books/:id',admin,async(req,res)=>{
 const title=pick(req.body.title,180),author=pick(req.body.author,180),genre=pick(req.body.genre,80),description=pick(req.body.description,5000),cover=pick(req.body.cover_image,1500);
 if(!title||!author||!genre||!description||!validURL(cover))return res.status(400).json({message:'Complete all fields with a valid cover URL.'});
 if(!(await q('UPDATE Books SET title=?,author=?,genre=?,description=?,cover_image=? WHERE id=?',[title,author,genre,description,cover,req.params.id])).rowsAffected)return res.status(404).json({message:'Book not found'});
 res.json({message:'Book updated'});
});
router.delete('/admin/books/:id',admin,async(req,res)=>{
 const id=req.params.id;await db.batch([{sql:'DELETE FROM ReadingShelf WHERE book_id=?',args:[id]},{sql:'DELETE FROM Books WHERE id=?',args:[id]}],'write');res.json({message:'Book removed'});
});
module.exports=router;
