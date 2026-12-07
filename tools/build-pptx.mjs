import path from 'node:path';
import fs from 'node:fs';
import {slides} from './deck-data.mjs';
const {default:PptxGenJS}=await import(process.env.MEMBERDESK_PPTXGENJS_PATH || 'pptxgenjs');
const pptx=new PptxGenJS();pptx.layout='LAYOUT_WIDE';pptx.author='Yihao Wang';pptx.subject='SE499 University Club User Center';pptx.title='MemberDesk SE499';pptx.company='SE499';pptx.lang='en-GB';pptx.theme={headFontFace:'Arial',bodyFontFace:'Arial',lang:'en-GB'};
const root=path.resolve(import.meta.dirname,'..');const W=13.333333,H=7.5,C={paper:'FAFAF8',ink:'0A0A0A',blue:'002FA7',grey:'F0F0EE',muted:'525252',line:'D4D4D2',inverse:'C9CED6'};
function contain(file,x,y,w,h){const b=fs.readFileSync(file),iw=b.readUInt32BE(16),ih=b.readUInt32BE(20),r=Math.min(w/iw,h/ih);return {x:x+(w-iw*r)/2,y:y+(h-ih*r)/2,w:iw*r,h:ih*r};}
function text(slide,value,x,y,w,h,size=18,color=C.ink,more={}){slide.addText(value,{x,y,w,h,fontFace:size>=30?'Arial':'Arial',fontSize:size,color,margin:0,breakLine:false,paraSpaceAfterPt:0,fit:'shrink',...more});}
function rect(slide,x,y,w,h,color){slide.addShape(pptx.ShapeType.rect,{x,y,w,h,fill:{color},line:{color,transparency:100},radius:0});}
function line(slide,x,y,w,color=C.line){slide.addShape(pptx.ShapeType.line,{x,y,w,h:0,line:{color,width:.7}});}
function chrome(slide,s,i,dark){text(slide,`${s.section.toUpperCase()} / MEMBERDESK`,.67,.35,10,.22,10,dark?C.inverse:C.muted,{fontFace:'Courier New'});text(slide,`${String(i+1).padStart(2,'0')} / 18`,11.5,.35,1.15,.22,10,dark?C.inverse:C.muted,{align:'right',fontFace:'Courier New'});}
function title(slide,s,dark){text(slide,s.eyebrow?.toUpperCase()||'',.67,.95,12,.24,10,dark?C.inverse:C.muted,{fontFace:'Courier New'});text(slide,s.title,.67,1.35,12,1.35,42,dark?C.paper:C.ink,{breakLine:false});}
function footer(slide,s,dark){text(slide,s.foot||'',.67,7.02,12,.25,9,dark?C.inverse:C.muted);}
for(const [i,s] of slides.entries()){
 const slide=pptx.addSlide(),dark=s.theme.includes('dark');slide.background={color:dark?C.ink:C.paper};
 const notes=[s.title.replaceAll('\n',' '),`Section: ${s.section}`,s.minutes?`Suggested speaking time: ${s.minutes} minutes`:'Optional appendix; not included in the main 15-minute slot',`Purpose: ${s.purpose}`,'',...s.talk.map(x=>'• '+x),'',`Transition: ${s.transition}`];slide.addNotes(notes.join('\n'));
 if(s.layout==='SWISS-COVER-ASCII'){
  slide.background={color:C.blue};chrome(slide,s,i,true);text(slide,'SE499 · PROJECT / WEB',.67,1.2,12,.25,11,'FFFFFF',{fontFace:'Courier New'});text(slide,'MemberDesk',.67,2.5,12,1.4,88,'FFFFFF');text(slide,s.subtitle,.72,4.08,12,.55,26,'FFFFFF');line(slide,.67,5.9,12,'6E8ACF');text(slide,'Yihao Wang\n652115520',.67,6.15,4,.7,17,'FFFFFF');text(slide,'24 November 2026\nVerified local prototype',4.9,6.15,4.2,.7,17,'FFFFFF');text(slide,'Application → Approval\nAccess → Audit',9.3,6.15,3.5,.7,17,'FFFFFF');continue;
 }
 if(s.layout==='S03'||s.layout==='S10'){
  rect(slide,0,0,W/2,H,C.ink);rect(slide,W/2,0,W/2,H,C.grey);text(slide,s.section.toUpperCase(),.55,.4,5,.3,10,C.inverse,{fontFace:'Courier New'});text(slide,s.title,.55,2.1,5.6,3.3,46,C.paper);
  if(s.subtitle){text(slide,s.subtitle,7.25,2.25,5.3,2.5,27,C.ink);text(slide,s.foot,7.25,5.4,5.2,.8,16,C.muted);}
  else{s.items.forEach((v,n)=>{const y=1.4+n*1.65;line(slide,7.25,y,5.3);text(slide,`0${n+1}`,7.25,y+.17,.5,.3,11,C.blue);text(slide,v[0],7.9,y+.1,4.6,.45,25,C.ink);text(slide,v[1],7.9,y+.62,4.6,.8,17,C.muted);});text(slide,s.foot,.55,6.8,5.5,.25,11,C.inverse);}continue;
 }
 chrome(slide,s,i,dark);
 if(s.layout==='S09'){text(slide,s.eyebrow.toUpperCase(),.67,1.2,12,.25,11,C.inverse,{fontFace:'Courier New'});text(slide,s.title,.67,2.2,11.9,3.65,58,C.paper);footer(slide,s,true);continue;}
 if(s.layout==='S22'){
  text(slide,s.title,.67,.9,12,.6,32,C.ink);slide.addImage({path:root+'/ppt/images/'+s.crop+'-detail.png',...contain(root+'/ppt/images/'+s.crop+'-detail.png',.67,1.7,12,3.25)});
  s.items.forEach((v,n)=>{const x=.67+n*4.1;line(slide,x,5.3,3.8);text(slide,v[0],x,5.55,3.8,.65,36,C.ink);text(slide,v[1],x,6.3,3.8,.42,17,C.muted);});footer(slide,s,false);continue;
 }
 title(slide,s,dark);
 if(s.layout==='S08'){
  s.items.forEach((v,n)=>{const x=.67+n*6.25;text(slide,`0${n+1}`,x,3.15,5.7,.25,11,n?C.blue:C.muted,{fontFace:'Courier New'});text(slide,v[0],x,3.6,5.55,.6,28,n?C.blue:C.ink);text(slide,v[1],x,4.45,5.55,.85,18,C.muted);line(slide,x,5.65,5.5);text(slide,'— '+v[2]+'\n— '+v[3],x,5.85,5.6,.95,17,C.ink);});slide.addShape(pptx.ShapeType.line,{x:6.5,y:3.15,w:0,h:3.5,line:{color:C.line,width:.7}});
 }else if(s.layout==='S05'){
  s.items.forEach((v,n)=>{const x=.67+n*4.1;rect(slide,x,3.45,3.8,2.85,n===0?C.blue:C.grey);text(slide,`0${n+1}`,x+.22,3.7,3.3,.25,11,n===0?'FFFFFF':C.muted,{fontFace:'Courier New'});text(slide,v[0],x+.22,4.3,3.3,.65,27,n===0?'FFFFFF':C.ink);text(slide,v[1],x+.22,5.15,3.3,1.0,17,n===0?'FFFFFF':C.ink);});
 }else if(s.layout==='S19'){
  s.items.forEach((v,n)=>{const x=.67+n*3.08;rect(slide,x,3.5,2.8,2.95,C.grey);text(slide,`— 0${n+1}`,x+.2,3.73,2.4,.3,11,C.muted,{fontFace:'Courier New'});text(slide,v[0],x+.2,4.45,2.4,.6,29,C.ink);text(slide,v[1],x+.2,5.22,2.4,1.0,17,C.ink);});
 }else if(s.layout==='S04'){
  s.items.forEach((v,n)=>{const x=.67+(n%3)*4.1,y=3.2+Math.floor(n/3)*1.65;rect(slide,x,y,3.8,1.45,C.grey);text(slide,`0${n+1}`,x+.18,y+.14,.4,.2,10,C.muted,{fontFace:'Courier New'});text(slide,v[0],x+.18,y+.45,3.45,.37,20,C.ink);text(slide,v[1],x+.18,y+.9,3.45,.4,15,C.muted);});
 }else if(s.layout==='S11'){
  line(slide,1.3,4.65,10.7,dark?'737373':C.line);s.items.forEach((v,n)=>{const x=1.25+n*2.7,y=n%2?4.95:3.1;rect(slide,x-.04,4.61,.08,.08,dark?C.paper:C.blue);text(slide,v[0],x-.85,y,1.7,.25,11,dark?C.inverse:C.muted,{align:'center',fontFace:'Courier New'});text(slide,v[1],x-1,y+.38,2,.42,23,dark?C.paper:C.ink,{align:'center'});text(slide,v[2],x-1.1,y+.95,2.2,.6,15,dark?C.inverse:C.muted,{align:'center'});});
 }else if(s.layout==='S20'){
  // Compact the single-line title to reserve four equal ledger rows.
  s.items.forEach((v,n)=>{const y=2.65+n*1.02;line(slide,.67,y,12);text(slide,v[0],.67,y+.1,1.6,.8,50,C.ink);text(slide,v[1],2.5,y+.25,5.9,.55,23,C.ink);text(slide,v[2],8.8,y+.2,3.8,.65,15,C.muted);});
 }
 footer(slide,s,dark);
}
await pptx.writeFile({fileName:root+'/ppt/MemberDesk SE499.pptx'});console.log('Built editable 18-slide PPTX with notes.');
