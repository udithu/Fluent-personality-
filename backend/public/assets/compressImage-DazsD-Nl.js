import{c as w}from"./index-DcDL2zNM.js";/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const I=w("Ban",[["circle",{cx:"12",cy:"12",r:"10",key:"1mglay"}],["path",{d:"m4.9 4.9 14.2 14.2",key:"1m5liu"}]]);/**
 * @license lucide-react v0.468.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const L=w("Image",[["rect",{width:"18",height:"18",x:"3",y:"3",rx:"2",ry:"2",key:"1m3agn"}],["circle",{cx:"9",cy:"9",r:"2",key:"af1f0g"}],["path",{d:"m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21",key:"1xmnt7"}]]);function R(c,{maxWidth:p=1200,maxHeight:y=1200,quality:h=.8}={}){return new Promise((a,l)=>{if(!c){a("");return}const f=()=>{const t=new FileReader;t.onloadend=()=>a(typeof t.result=="string"?t.result:""),t.onerror=()=>l(new Error("Failed to read image file.")),t.readAsDataURL(c)},m=String(c.type||"").toLowerCase();if(!m.startsWith("image/")||m==="image/svg+xml"||m==="image/gif"){f();return}const o=new FileReader;o.onerror=()=>l(new Error("Failed to read image file.")),o.onload=()=>{const t=typeof o.result=="string"?o.result:"";if(!t){a("");return}const e=new Image;e.onerror=()=>a(t),e.onload=()=>{try{let r=e.naturalWidth||e.width,n=e.naturalHeight||e.height;if(!r||!n){a(t);return}const u=Math.min(1,p/r,y/n);r=Math.max(1,Math.round(r*u)),n=Math.max(1,Math.round(n*u));const g=document.createElement("canvas");g.width=r,g.height=n;const s=g.getContext("2d");if(!s){a(t);return}s.imageSmoothingEnabled=!0,s.imageSmoothingQuality="high",s.drawImage(e,0,0,r,n);let i="";try{const d=g.toDataURL("image/webp",h);d.startsWith("data:image/webp")&&(i=d)}catch{}if(!i){const d=m==="image/png"?"image/png":"image/jpeg";i=g.toDataURL(d,h)}a(i&&i.length<t.length?i:t)}catch{a(t)}},e.src=t},o.readAsDataURL(c)})}export{I as B,L as I,R as c};
