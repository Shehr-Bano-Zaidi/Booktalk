const {q}=require('../config/schema');
module.exports=async(req,res,next)=>{
 if(!req.session.userId)return res.status(401).json({message:'Sign in first'});
 const user=(await q('SELECT role FROM Users WHERE id=?',[req.session.userId])).rows[0];
 if(user?.role!=='admin')return res.status(403).json({message:'Admin access required'});
 next();
};
