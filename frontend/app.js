'use strict';
const $=id=>document.getElementById(id), main=$('main');
let books=[],user=null,shelf=[],page='home',genre='All',query='',authMode='login',adminTab='requests',renderNonce=0;
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const httpURL=s=>{try{let u=new URL(s,location.origin);return ['http:','https:'].includes(u.protocol)?u.href:''}catch{return ''}};
const url=s=>esc(httpURL(s));
async function api(route,options={}){
 if(location.protocol==='file:')throw Error('Start the backend with npm start, then open http://localhost:5000 rather than this HTML file.');
 let response;try{response=await fetch('/api'+route,{credentials:'same-origin',...options,headers:{'Content-Type':'application/json',...options.headers}})}catch{throw Error('Cannot connect to the server. Run npm start and refresh.')}
 let data=await response.json().catch(()=>({}));if(!response.ok)throw Error(data.message||'Request failed ('+response.status+')');return data;
}
const send=(p,body,method='POST')=>api(p,{method,body:JSON.stringify(body)});
let toastTimer;function toast(s){$('toast').textContent=s;$('toast').hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').hidden=true,4200)}
function errorView(e){main.innerHTML='<div class="panel"><h2>Something went wrong</h2><p class="error">'+esc(e.message)+'</p><button class="outline" data-action="reload">Try again</button></div>'}
function cover(b){return '<div class="cover"><span class="cover-fallback">'+esc(b.title)+'</span>'+(b.cover_image&&httpURL(b.cover_image)?'<img src="'+url(b.cover_image)+'" alt="'+esc(b.title)+' cover" loading="lazy" onerror="this.remove()">':'')+'</div>'}
function card(b,extra=''){return '<article class="book" data-book="'+Number(b.id)+'" tabindex="0" role="button" aria-label="View '+esc(b.title)+'">'+cover(b)+'<h3>'+esc(b.title)+'</h3><p>'+esc(b.author)+'</p><div class="meta"><span class="chip">'+esc(b.genre||'Other')+'</span>'+(b.pdf_url?'<small title="PDF available">PDF</small>':'')+'</div>'+extra+'</article>'}
function bookGrid(list){return '<div class="grid">'+(list.length?list.map(b=>card(b)).join(''):'<div class="empty"><h2>No books found</h2><p>Try another search or suggest a book.</p><button class="primary" data-page="suggest">Suggest a book</button></div>')+'</div>'}
function stat(v,label){return '<div class="stat"><strong>'+esc(v)+'</strong><small>'+esc(label)+'</small></div>'}
function title(t,s){return '<h1>'+esc(t)+'</h1><p class="muted">'+esc(s)+'</p>'}
function requireUser(){if(user)return true;main.innerHTML='<div class="empty"><h2>Make it yours</h2><p>Sign in to access this part of your library.</p><button class="primary" data-action="login">Sign in</button></div>';return false}
function account(){ $('greeting').textContent=user?'Hi, '+user.username:'';$('login').hidden=!!user;$('logout').hidden=!user;$('admin-nav').hidden=user?.role!=='admin'}
async function refreshBooks(){books=await api('/books')}
async function render(){
 let nonce=++renderNonce;main.innerHTML='<p class="loading">Loading…</p>';
 document.querySelectorAll('.sidebar nav button').forEach(b=>b.classList.toggle('active',b.dataset.page===page));
 try{
 if(page==='home'){
 await refreshBooks();if(nonce!==renderNonce)return;
 let featured=[...books].sort((a,b)=>(b.downloads||0)-(a.downloads||0)).slice(0,6), art=books.filter(b=>b.cover_image).slice(1,3).map(cover).join('');
 main.innerHTML='<section class="hero"><div class="hero-copy"><h1>Find your next <em>great read.</em></h1><p>Explore inspiring stories, discover new ideas and build a bookshelf that feels like yours.</p><button class="primary" data-page="explore">Explore the library →</button></div><div class="hero-art">'+art+'</div></section><div class="stats">'+stat(books.length,'Books in library')+stat(new Set(books.map(b=>b.genre).filter(Boolean)).size,'Genres to discover')+stat(books.filter(b=>b.pdf_url).length,'PDFs available')+'</div><div class="section-head"><h2>Discover your next read</h2><button class="link" data-page="explore">View all books →</button></div>'+bookGrid(featured);
 }else if(page==='explore'){
 await refreshBooks();if(nonce!==renderNonce)return;
 let genres=['All',...new Set(books.map(b=>b.genre||'Other'))].sort((a,b)=>a==='All'?-1:b==='All'?1:a.localeCompare(b));
 let list=books.filter(b=>(genre==='All'||(b.genre||'Other')===genre)&&(!query||[b.title,b.author,b.description].some(s=>String(s||'').toLowerCase().includes(query.toLowerCase()))));
 main.innerHTML=title('Explore books','Discover something new from our growing collection.')+'<div class="filters">'+genres.map(g=>'<button class="filter '+(g===genre?'active':'')+'" data-genre="'+esc(g)+'">'+esc(g)+'</button>').join('')+'</div><div class="section-head"><p class="muted">'+list.length+' books'+(query?' matching “'+esc(query)+'”':'')+'</p><button class="link" data-action="clear-search">Clear filters</button></div>'+bookGrid(list);
 }else if(page==='shelf'){
 if(!requireUser())return;shelf=await api('/shelf');if(nonce!==renderNonce)return;
 main.innerHTML=title('My bookshelf','Track your reading journey.')+(!shelf.length?'<div class="empty"><h2>Your shelf is waiting</h2><button class="primary" data-page="explore">Find a book</button></div>':['Want to Read','Reading','Read'].map(status=>'<div class="section-head"><h2>'+status+'</h2></div><div class="grid">'+(shelf.filter(b=>b.status===status).map(b=>card(b,'<div class="shelf-actions"><select class="field" aria-label="Reading status" data-shelf="'+b.shelf_id+'">'+['Want to Read','Reading','Read'].map(s=>'<option '+(s===status?'selected':'')+'>'+s+'</option>').join('')+'</select><button class="outline" data-remove="'+b.shelf_id+'">Remove</button></div>')).join('')||'<p class="muted">No books yet.</p>')+'</div>').join(''));
 }else if(page==='suggest'){
 if(!requireUser())return;main.innerHTML=title('Suggest a book','Can’t find a title? Submit it for review and help grow the library.')+'<form class="panel" id="suggest-form"><div class="form-grid">'+fields()+'<label class="span-2">Book PDF<div class="upload"><input name="pdf" type="file" accept="application/pdf,.pdf" required><small>PDF only · Maximum 15 MB</small></div></label><label class="check span-2"><input type="checkbox" name="rights" required> I have permission to share this PDF, or the book is public domain or openly licensed.</label></div><p class="notice">Your submission stays private until an administrator reviews and approves it.</p><p class="error" id="form-error"></p><button class="primary" type="submit">Submit for review →</button></form>';
 }else if(page==='requests'){
 if(!requireUser())return;let rows=await api('/requests/mine');if(nonce!==renderNonce)return;main.innerHTML=title('My submissions','Check whether your suggested books are awaiting review, approved or rejected.')+'<div class="panel table-wrap">'+(rows.length?table(['Book','Submitted','Status','Feedback'],rows.map(r=>['<b>'+esc(r.title)+'</b><br>'+esc(r.author),esc(r.created_at),badge(r.status),esc(r.reason||'—')])):'<div class="empty"><h2>No submissions yet</h2><button class="primary" data-page="suggest">Suggest a book</button></div>')+'</div>';
 }else if(page==='admin'){
 if(user?.role!=='admin'){main.innerHTML='<div class="empty">Admin access required.</div>';return}
 let stats=await api('/admin/stats');let rows=adminTab==='requests'?await api('/admin/requests'):adminTab==='users'?await api('/admin/users'):await api('/books');if(nonce!==renderNonce)return;
 main.innerHTML=title('Admin dashboard','Manage your collection, members and book submissions.')+'<div class="stats">'+stat(stats.books,'Total books')+stat(stats.users,'Members')+stat(stats.pending,'Pending review')+stat(stats.downloads,'Download clicks')+'</div><div class="admin-tabs">'+['requests','books','users'].map(t=>'<button class="filter '+(t===adminTab?'active':'')+'" data-tab="'+t+'">'+({requests:'Book submissions',books:'Manage books',users:'Members'}[t])+'</button>').join('')+'</div><div class="panel table-wrap">'+(adminTab==='requests'?table(['Book & description','Submitted by','Status','Review'],rows.map(r=>['<b>'+esc(r.title)+'</b><br>'+esc(r.author)+' · '+esc(r.genre)+'<br><small>'+esc(r.description)+'</small>',esc(r.username),badge(r.status)+(r.reason?'<br>'+esc(r.reason):''),'<div class="row-actions"><a class="outline" target="_blank" rel="noopener" href="/api/admin/requests/'+r.id+'/pdf">Preview PDF</a><a class="outline" target="_blank" rel="noopener" href="'+url(r.cover_image)+'">Cover</a>'+(r.status==='pending'?'<button class="primary" data-approve="'+r.id+'">Approve</button><button class="danger" data-reject="'+r.id+'">Reject</button>':'')+'</div>'])):adminTab==='users'?table(['Name','Email','Role'],rows.map(r=>[esc(r.username),esc(r.email),badge(r.role)])):table(['Book','Genre','Downloads','Actions'],rows.map(r=>['<b>'+esc(r.title)+'</b><br>'+esc(r.author),esc(r.genre),esc(r.downloads),'<div class="row-actions"><button class="outline" data-edit="'+r.id+'">Edit</button><button class="danger" data-delete="'+r.id+'">Remove</button></div>'])))+'</div>';
 }
 }catch(e){if(nonce===renderNonce)errorView(e)}
}
function badge(s){return '<span class="chip '+esc(s)+'">'+esc(s)+'</span>'}
function table(head,rows){return '<table><thead><tr>'+head.map(h=>'<th>'+h+'</th>').join('')+'</tr></thead><tbody>'+(rows.length?rows.map(r=>'<tr>'+r.map(c=>'<td>'+c+'</td>').join('')+'</tr>').join(''):'<tr><td colspan="'+head.length+'">No records yet.</td></tr>')+'</tbody></table>'}
function fields(b={}){return '<label>Book title<input name="title" required maxlength="180" value="'+esc(b.title)+'" placeholder="e.g. The Little Prince"></label><label>Author<input name="author" required maxlength="180" value="'+esc(b.author)+'" placeholder="Author name"></label><label>Genre<input name="genre" required maxlength="80" value="'+esc(b.genre)+'" placeholder="e.g. Fiction"></label><label>Cover image URL<input name="cover_image" required type="url" value="'+esc(b.cover_image)+'" placeholder="https://..."></label><label class="span-2">Description<textarea required name="description" maxlength="5000" placeholder="What is this book about?">'+esc(b.description)+'</textarea></label>'}
function go(p){if(!['home','explore','shelf','suggest','requests','admin'].includes(p))p='home';if(page!==p){page=p;history.replaceState(null,'','#'+p)}document.querySelector('.sidebar').classList.remove('open');render();window.scrollTo(0,0)}
function openAuth(){authMode='login';updateAuth();$('auth-dialog').showModal()}
function updateAuth(){let register=authMode==='register';$('auth-title').textContent=register?'Create your account':'Welcome back';$('name-label').hidden=!register;$('auth-form').username.required=register;$('auth-submit').textContent=register?'Create account':'Sign in';$('auth-switch').textContent=register?'Already a member? Sign in':'New to BookTalk? Create an account';$('auth-error').textContent=''}
async function detail(id){try{let b=await api('/books/'+id);$('detail').innerHTML='<div class="detail-layout">'+cover(b)+'<div><span class="chip">'+esc(b.genre||'Book')+'</span><h2>'+esc(b.title)+'</h2><p class="muted">by '+esc(b.author)+'</p><p>'+esc(b.description||'No description available.')+'</p><div class="row-actions">'+(b.pdf_url&&httpURL(b.pdf_url)?'<a class="primary" href="'+url(b.pdf_url)+'" target="_blank" rel="noopener">Read PDF ↗</a><a class="outline" href="'+url(b.pdf_url)+'" download data-download="'+id+'">Download PDF ↓</a>':'<span class="muted">PDF not available</span>')+'</div><button class="outline" data-save="'+id+'">＋ Add to my shelf</button></div></div>';if(!$('detail-dialog').open)$('detail-dialog').showModal()}catch(e){toast(e.message)}}
async function edit(id){let b=await api('/books/'+id);$('detail').innerHTML='<h2>Edit book</h2><form id="edit-form" data-id="'+id+'"><div class="form-grid">'+fields(b)+'</div><button class="primary">Save changes</button></form>';$('detail-dialog').showModal()}
document.addEventListener('click',async e=>{
 const el=e.target.closest('button,a,[data-book]');if(!el)return;
 try{
 if(el.dataset.close){$(el.dataset.close).close();return}
 if(el.dataset.page){e.preventDefault();if(el.dataset.page==='explore'){query='';genre='All';$('global-search').value=''}go(el.dataset.page);return}
 if(el.classList.contains('logo')){e.preventDefault();go('home');return}
 if(el.dataset.genre){genre=el.dataset.genre;render();return}
 if(el.dataset.tab){adminTab=el.dataset.tab;render();return}
 if(el.dataset.action==='reload'){render();return}
 if(el.dataset.action==='login'){openAuth();return}
 if(el.dataset.action==='clear-search'){query='';genre='All';$('global-search').value='';render();return}
 if(el.dataset.download){api('/download/'+el.dataset.download,{method:'POST'}).catch(()=>{});return}
 if(el.dataset.save){if(!user){$('detail-dialog').close();openAuth();return}await send('/shelf',{book_id:Number(el.dataset.save),status:'Want to Read'});toast('Added to your bookshelf');return}
 if(el.dataset.remove){await api('/shelf/'+el.dataset.remove,{method:'DELETE'});toast('Removed from shelf');render();return}
 if(el.dataset.approve||el.dataset.reject){let approved=!!el.dataset.approve;let reason=approved?'':prompt('Why is this submission rejected?');if(!approved&&!reason?.trim())return;if(approved&&!confirm('Publish this book? Confirm distribution rights and PDF quality first.'))return;let r=await send('/admin/requests/'+(el.dataset.approve||el.dataset.reject)+'/decision',{decision:approved?'approved':'rejected',reason});toast(r.message);render();return}
 if(el.dataset.delete){if(!confirm('Remove this book from the library and all user shelves?'))return;await api('/admin/books/'+el.dataset.delete,{method:'DELETE'});toast('Book removed');render();return}
 if(el.dataset.edit){await edit(el.dataset.edit);return}
 if(el.dataset.book&&!e.target.closest('select,button,a')){detail(el.dataset.book)}
 }catch(err){toast(err.message)}
});
document.addEventListener('keydown',e=>{if(e.target.matches('[data-book]')&&(e.key==='Enter'||e.key===' ')){e.preventDefault();detail(e.target.dataset.book)}});
document.addEventListener('change',async e=>{if(e.target.dataset.shelf){try{await send('/shelf/'+e.target.dataset.shelf,{status:e.target.value},'PUT');toast('Reading status updated');render()}catch(err){toast(err.message)}}});
document.addEventListener('submit',async e=>{
 let f=e.target;if(!['suggest-form','edit-form'].includes(f.id))return;e.preventDefault();let btn=f.querySelector('button[type=submit],button.primary');btn.disabled=true;
 try{let data=Object.fromEntries(new FormData(f));
 if(f.id==='suggest-form'){let file=data.pdf;if(!file?.size||file.size>15*1024*1024)throw Error('Choose a PDF of up to 15 MB.');data.pdf=await new Promise((resolve,reject)=>{let r=new FileReader();r.onload=()=>resolve(String(r.result).split(',')[1]);r.onerror=reject;r.readAsDataURL(file)});data.rights=f.rights.checked;let r=await send('/requests',data);toast(r.message);go('requests')}
 else{await send('/admin/books/'+f.dataset.id,data,'PUT');$('detail-dialog').close();toast('Book updated');render()}
 }catch(err){if($('form-error'))$('form-error').textContent=err.message;else toast(err.message)}finally{btn.disabled=false}
});
$('search-form').onsubmit=e=>{e.preventDefault();query=$('global-search').value.trim();genre='All';go('explore')};
$('login').onclick=openAuth;$('logout').onclick=async()=>{try{await api('/auth/logout',{method:'POST'});user=null;account();go('home');toast('Signed out')}catch(e){toast(e.message)}};
$('auth-switch').onclick=()=>{authMode=authMode==='login'?'register':'login';updateAuth()};
$('auth-form').onsubmit=async e=>{e.preventDefault();const form=e.target,btn=$('auth-submit');btn.disabled=true;$('auth-error').textContent='';try{const data=Object.fromEntries(new FormData(form));if(authMode==='register')await send('/auth/register',data);const r=await send('/auth/login',{email:data.email,password:data.password});user=r.user;account();form.reset();$('auth-dialog').close();toast('Welcome, '+user.username);render()}catch(err){$('auth-error').textContent=err.message}finally{btn.disabled=false}};
$('menu').onclick=()=>document.querySelector('.sidebar').classList.toggle('open');
try{document.body.classList.toggle('dark',localStorage.getItem('booktalk-theme')==='dark')}catch{}
$('theme').onclick=()=>{document.body.classList.toggle('dark');try{localStorage.setItem('booktalk-theme',document.body.classList.contains('dark')?'dark':'light')}catch{}};
(async()=>{try{user=(await api('/auth/me')).user;account();go(location.hash.slice(1)||'home')}catch(e){errorView(e)}})();
