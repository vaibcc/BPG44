import {cpSync,rmSync,readFileSync,writeFileSync,readdirSync} from 'node:fs';
import {join,relative,sep} from 'node:path';
const production=process.argv.includes('--production');
let origin='';
if(production){
 if(process.env.BPG44_RELEASE_APPROVED!=='yes')throw Error('Publication non autorisée');
 const u=new URL(process.env.SITE_URL||'');
 if(u.protocol!=='https:'||u.pathname!=='/'||u.search||u.hash||u.username||u.password)throw Error('SITE_URL doit être une origine HTTPS');
 origin=u.origin;
}
rmSync('dist',{recursive:true,force:true});cpSync('public','dist',{recursive:true});
function walk(dir){return readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(join(dir,e.name)):[join(dir,e.name)]);}
const esc=s=>String(s).replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
const articles=JSON.parse(readFileSync('data/articles.json','utf8'));
const rows=[];
for(const p of walk('dist').filter(p=>p.endsWith('index.html'))){
 let html=readFileSync(p,'utf8');
 const route=relative('dist',p).split(sep).slice(0,-1).map(encodeURIComponent).join('/');
 const raw=relative('dist',p).split(sep).slice(0,-1).join('/');
 const a=articles.find(x=>x.slug===raw);
 const title=html.match(/<title>(.*?)<\/title>/)?.[1]||'Billard Presqu’île Guérande';
 const desc=html.match(/<meta name="description" content="([^"]*)"/)?.[1]||'Club de billard à Guérande.';
 const metadata='<meta property="og:locale" content="fr_FR"><meta property="og:title" content="'+title.replace(/"/g,'&quot;')+'"><meta property="og:description" content="'+desc+'"><meta property="og:type" content="'+(a?'article':'website')+'">';
 if(production){
  const url=origin+'/'+(route?route+'/':'');
  const org={"@type":"SportsOrganization","@id":origin+'/#club',name:'Billard Presqu’île Guérande',url:origin+'/',sport:'Billard',areaServed:{"@type":"Place",name:'Guérande, Loire-Atlantique'}};
  const page={"@type":"WebPage","@id":url+'#page',url,name:title,inLanguage:'fr-FR',about:{"@id":org["@id"]}};
  const graph=[org,{"@type":"WebSite","@id":origin+'/#website',url:origin+'/',name:org.name,publisher:{"@id":org["@id"]},inLanguage:'fr-FR'},page];
  if(a)graph.push({"@type":"Article",headline:a.title,description:a.summary,datePublished:a.date,mainEntityOfPage:{"@id":page["@id"]},publisher:{"@id":org["@id"]},inLanguage:'fr-FR'});
  const extra='<link rel="canonical" href="'+esc(url)+'"><meta property="og:url" content="'+esc(url)+'"><script type="application/ld+json">'+JSON.stringify({"@context":"https://schema.org","@graph":graph}).replace(/</g,'\\u003c')+'</script>';
  html=html.replace('<meta name="robots" content="noindex,nofollow">','<meta name="robots" content="index,follow,max-image-preview:large">').replace('</head>',metadata+extra+'</head>');
  rows.push({url,title:a?.title||title,summary:a?.summary||desc});
 }else{html=html.replace('</head>',metadata+'</head>');}
 writeFileSync(p,html);
}
if(production){
 writeFileSync('dist/robots.txt',readFileSync('seo/robots.production.txt','utf8').replace('{{SITE_URL}}',origin));
 writeFileSync('dist/_headers',readFileSync('dist/_headers','utf8').replace(/^  X-Robots-Tag: noindex, nofollow\r?\n?/m,''));
 writeFileSync('dist/sitemap.xml','<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+rows.map(r=>'<url><loc>'+esc(r.url)+'</loc></url>').join('\n')+'\n</urlset>\n');
 writeFileSync('dist/llms.txt','# Billard Presqu’île Guérande\n\n> Club de billard à Guérande. Blackball, billard américain et français, école, loisirs et compétitions.\n\n## Pages\n'+rows.map(r=>'- ['+r.title+']('+r.url+'): '+r.summary).join('\n')+'\n');
 writeFileSync('dist/llms-full.txt',readFileSync('dist/llms.txt','utf8')+'\n## Articles\n'+articles.map(a=>'### '+a.title+'\n\n'+a.date+'\n\n'+a.body.join('\n\n')).join('\n\n')+'\n');
}
console.log(production?'Production préparée pour '+origin:'Préproduction noindex');
