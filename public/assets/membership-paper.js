(()=>{'use strict';
const form=document.querySelector('#paper-membership-form');if(!form)return;
const f=form.elements,amount=document.querySelector('#paper-amount'),status=document.querySelector('#paper-status'),download=document.querySelector('#paper-download'),guardian=document.querySelector('#paper-guardian-label');
const dateFmt=new Intl.DateTimeFormat('fr-FR',{timeZone:'Europe/Paris',day:'2-digit',month:'2-digit',year:'numeric'});
const today=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Paris',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
f.birth.max=today();
function update(){const opt=f.plan.selectedOptions[0];amount.value=opt?.dataset.price?opt.dataset.price+' €':'—';let age=null;if(f.birth.value){const d=today();age=Number(d.slice(0,4))-Number(f.birth.value.slice(0,4))-(d.slice(5)<f.birth.value.slice(5)?1:0)}const minor=age!==null&&age>=0&&age<18;guardian.hidden=!minor;f.guardian.disabled=!minor;f.guardian.required=minor;}
form.addEventListener('input',update);form.addEventListener('change',update);update();download.disabled=false;
const encoder=new TextEncoder();
function pdfFromJpeg(jpeg,w,h){
 const chunks=[],offsets=[0];let size=0;
 const push=x=>{const b=typeof x==='string'?encoder.encode(x):x;chunks.push(b);size+=b.length};
 const obj=(n,body)=>{offsets[n]=size;push(n+' 0 obj\n');push(body);push('\nendobj\n')};
 push('%PDF-1.4\n');obj(1,'<< /Type /Catalog /Pages 2 0 R >>');obj(2,'<< /Type /Pages /Kids [3 0 R] /Count 1 >>');obj(3,'<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595.28 841.89] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>');
 offsets[4]=size;push('4 0 obj\n<< /Type /XObject /Subtype /Image /Width '+w+' /Height '+h+' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length '+jpeg.length+' >>\nstream\n');push(jpeg);push('\nendstream\nendobj\n');
 const commands='q\n595.28 0 0 841.89 0 0 cm\n/Im0 Do\nQ\n';obj(5,'<< /Length '+encoder.encode(commands).length+' >>\nstream\n'+commands+'endstream');
 const xref=size;push('xref\n0 6\n0000000000 65535 f \n');for(let i=1;i<=5;i++)push(String(offsets[i]).padStart(10,'0')+' 00000 n \n');push('trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n'+xref+'\n%%EOF\n');return new Blob(chunks,{type:'application/pdf'});
}
function canvasPage(values){
 const c=document.createElement('canvas');c.width=1240;c.height=1754;const g=c.getContext('2d',{alpha:false});if(!g)throw Error('Canvas indisponible');
 g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);const left=76,right=1164,ink='#07191e',green='#12675e';
 function text(t,x,y,size=26,bold=false,color=ink){g.font=(bold?'700 ':'400 ')+size+'px Arial, sans-serif';g.fillStyle=color;g.fillText(t,x,y)}
 function lines(t,x,y,width,size=26,bold=false,color=ink){g.font=(bold?'700 ':'400 ')+size+'px Arial, sans-serif';const words=String(t).split(/\s+/),out=[];let line='';for(const word of words){if(g.measureText(word).width>width){if(line){out.push(line);line=''}let part='';for(const ch of Array.from(word)){if(part&&g.measureText(part+ch).width>width){out.push(part);part=''}part+=ch}line=part;continue}const next=line?line+' '+word:word;if(line&&g.measureText(next).width>width){out.push(line);line=word}else line=next}if(line)out.push(line);for(const l of out){text(l,x,y,size,bold,color);y+=size*1.3}return y}
 function rule(y){g.strokeStyle='#bdceca';g.lineWidth=2;g.beginPath();g.moveTo(left,y);g.lineTo(right,y);g.stroke()}
 g.fillStyle=green;g.fillRect(0,0,c.width,19);text('BILLARD PRESQU’ÎLE GUÉRANDE',left,95,34,true,green);text('Fiche d’adhésion papier',left,152,45,true);text('Saison '+values.season+'  |  Licence FFB comprise',left,202,25);rule(228);
 let y=280;text('01  •  Coordonnées',left,y,29,true,green);y+=46;
 function field(label,value){text(label,left,y,21,true,green);y=lines(value||'Non renseigné',left,y+31,right-left,27)+14}
 field('Nom et prénom',values.surname+' '+values.givenName);field('Date de naissance',values.birth);field('Téléphone',values.phone);field('Adresse e-mail',values.email);field('Adresse postale',values.address+', '+values.postal+' '+values.city);field('N° de licence FFB',values.licence||'Non renseigné');if(values.guardian)field('Représentant légal',values.guardian);
 rule(y);y+=45;text('02  •  Formule et règlement',left,y,29,true,green);y+=43;
 field('Formule choisie',values.plan+' — '+values.price+' €');field('Mode de règlement',values.payment);
 y=lines('Montant sous réserve de validation du club. Règlement en une seule fois.',left,y,right-left,21,false,'#435b59')+12;rule(y);y+=40;text('03  •  Signature',left,y,29,true,green);y+=37;
 y=lines('Je demande mon adhésion au club pour la saison indiquée. La validation définitive et la licence restent soumises à la réception du dossier et du règlement par le club.',left,y,right-left,22)+12;
 text('Fait à : ___________________________',left,y,22);text('Le : ___________________',680,y,22);y+=37;text(values.guardian?'Signature du représentant légal :':'Signature de l’adhérent :',left,y,22,true);y+=78;rule(y);y+=32;
 y=lines('À remettre avec le règlement au trésorier ou à un membre du comité directeur. Ce document ne constitue pas un reçu de paiement.',left,y,right-left,21,false,'#435b59');
 if(y>1700)throw Error('La fiche dépasse une page. Raccourcissez les coordonnées ou contactez le club.');
 text('BPG44.FR  •  Fiche préparée le '+dateFmt.format(new Date()),left,1722,18,false,green);
 return c;
}
form.addEventListener('submit',async e=>{e.preventDefault();update();if(!form.reportValidity())return;const opt=f.plan.selectedOptions[0],get=name=>String(f[name].value||'').trim();const values={season:form.dataset.season,surname:get('surname'),givenName:get('givenName'),birth:dateFmt.format(new Date(get('birth')+'T12:00:00Z')),phone:get('phone'),email:get('email'),address:get('address'),postal:get('postal'),city:get('city'),licence:get('licence'),guardian:f.guardian.disabled?'':get('guardian'),plan:opt.dataset.label,price:opt.dataset.price,payment:get('payment')};
 if(['surname','givenName','phone','email','address','postal','city'].some(k=>!values[k])||(!f.guardian.disabled&&!values.guardian)){status.textContent='Merci de renseigner tous les champs obligatoires.';return}
 download.disabled=true;status.textContent='Préparation de votre PDF…';try{const canvas=canvasPage(values);const jpeg=await new Promise((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(Error('Image PDF indisponible')),'image/jpeg',.92));const pdf=pdfFromJpeg(new Uint8Array(await jpeg.arrayBuffer()),canvas.width,canvas.height);const url=URL.createObjectURL(pdf),a=document.createElement('a');a.href=url;a.download='BPG44-fiche-adhesion-'+form.dataset.season.replace(/[^\d-]/g,'-')+'.pdf';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);status.textContent='PDF préparé. Imprimez-le, signez-le et remettez-le avec votre règlement.'}catch(err){status.textContent=err.message||'La création du PDF a échoué. Contactez le club.'}finally{download.disabled=false}
});
})();