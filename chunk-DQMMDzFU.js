import{a as y,i as x,n as N,r as h,t as D}from"./chunk-COMCYRs0.js";import{t as E}from"./chunk-BYWcM_xj.js";import{_ as re,d as fe,f as he,g as pe$1,l as de$1,o as P,r as H,s as Y}from"./chunk-BAFtVsrL.js";import{d as st$1}from"./chunk-DiFvPCRE.js";import"./chunk-CmkDl6K1.js";import{n as g,r as p,t as c}from"./chunk-BVbeRR-X.js";import"./chunk-C09FJn09.js";import{t as V}from"./chunk-B2IVN-Ye.js";import{t as r}from"./chunk-BM-IeVB4.js";import{t as B}from"./chunk-C8zd5LBa.js";import{$t as nc,A as np,B as Bf,Cn as k,Ct as ZE,En as d,Et as ac,F as ts,Ft as iE,Gt as km,H as DI,Ht as jl,I as $n$1,J as GE,Kt as lE,L as Af,Mt as ep,Nt as gE,Ot as cE,P as tp,Q as IR,U as DR,V as DE,Vt as jf,Wt as kf,Xt as mE,Y as Gf,Yt as le,an as py,bn as wE,bt as Xf,c as f,d as r$1,et as KE,g as Gt,h as Ge,ln as rp,lt as Qo,mn as sp,on as rE,ot as Of,pt as Sl,rn as op,rt as Nl,tt as Lv,un as sE,ut as RE,v as Ue$1,vt as Wf,wn as l,wt as aE,xt as YE,yn as w}from"./main-XU4UBFJB.js";import{n as _,t as I}from"./chunk-BRsmaeOy.js";function ue(i){return(i.includes(`.`)&&i.split(`.`).pop()||i).replace(/([a-z])([A-Z])/g,`$1 $2`).replace(/[_-]+/g,` `).replace(/^\w/,e=>e.toUpperCase())}function ht(i,t){if(!(i===void 0||i===``)){if(t===`boolean`)return i===`true`;if(t===`number`||t===`integer`||t===`decimal`){let e=Number(i);return Number.isFinite(e)?e:void 0}return i}}function cn(i){return i?i.defaultValue!==void 0?i.defaultValue:i.type===`boolean`?!1:i.type===`number`||i.type===`integer`||i.type===`decimal`?0:i.type===`enum`?i.enumValues?.[0]??``:i.type===`date`?`2026-01-15`:i.type===`datetime`?`2026-01-15T10:30:00Z`:i.type===`time`?`10:30`:i.type===`guid`?``:i.type===`array`?[]:i.type===`object`?{}:``:``}function oe(i){let t={};for(let e of i)t[e.id]=cn(e);return t}function On(i,t){let e=t.split(`.`),n=i;for(let a of e){if(!n||typeof n!=`object`||!(a in n))return;n=n[a]}return n}function un(i){let t=[],e=(n,a)=>{let r=a?`${a}.${n.name}`:n.name;if(n.type===`object`&&n.children.length>0){for(let s of n.children)e(s,n.id===i.root.id?``:r);return}let o=`string`,u=(n.format||``).toLowerCase();n.enumValues&&n.enumValues.length>0?o=`enum`:n.type===`boolean`?o=`boolean`:n.type===`integer`?o=`integer`:n.type===`number`?o=u===`decimal`?`decimal`:`number`:n.type===`array`?o=`array`:n.type===`object`?o=`object`:u===`date-time`||u===`datetime`?o=`datetime`:u===`time`?o=`time`:u===`uuid`||u===`guid`?o=`guid`:u===`date`&&(o=`date`),t.push({id:r,name:r,label:ue(n.name),type:o,format:n.format||void 0,required:n.required,enumValues:n.enumValues?.length?[...n.enumValues]:void 0,defaultValue:ht(n.defaultValue,o),description:n.description})};return e(i.root,``),t}function Fe(i){let e=un(re(i).doc);if(e.length===0)throw new Error(`No leaf properties found to turn into form fields.`);let n=oe(e);try{let a=JSON.parse(i);if(a&&typeof a==`object`&&!Array.isArray(a)&&!(`properties`in a)&&!(`$schema`in a))for(let r of e){let o=On(a,r.id);o!==void 0&&(n[r.id]=o)}}catch{}return{fields:e,testValues:n}}function qn(i){if(i.enumValues&&i.enumValues.length>0)return`enum`;if(i.isArray)return`array`;let t=(i.type||``).toUpperCase();return/BOOL|^BIT$/.test(t)?`boolean`:/\b(?:BIGINT|SMALLINT|TINYINT|INTEGER|INT|SERIAL|BIGSERIAL)\b/.test(t)?`integer`:/\b(?:DECIMAL|NUMERIC|MONEY|FLOAT|DOUBLE|REAL|NUMBER)\b/.test(t)?`number`:/\b(?:DATETIME|DATETIME2|DATETIMEOFFSET|TIMESTAMP|TIMESTAMPTZ)\b/.test(t)?`datetime`:/\bTIME\b/.test(t)?`time`:/\bDATE\b/.test(t)?`date`:/\b(?:UNIQUEIDENTIFIER|UUID|GUID)\b/.test(t)?`guid`:/\b(?:JSON|JSONB)\b/.test(t)?`object`:`string`}function Bn(i,t){if(i===void 0||i===``)return;let e=i.trim().replace(/^['"]|['"]$/g,``);if(!/^(NULL|NOW\(\)|CURRENT_TIMESTAMP|GETDATE\(\)|SYSUTCDATETIME\(\))$/i.test(e))return ht(e,t)}function se(i,t,e=`{`,n=`}`){if(t<0||i[t]!==e)return null;let a=0,r=null,o=!1,u=!1;for(let s=t;s<i.length;s++){let f=i[s],y=i[s+1]??``;if(o){f===`
`&&(o=!1);continue}if(u){f===`*`&&y===`/`&&(u=!1,s++);continue}if(r){if(f===`\\`){s++;continue}f===r&&(r=null);continue}if(f===`/`&&y===`/`){o=!0,s++;continue}if(f===`/`&&y===`*`){u=!0,s++;continue}if(f===`"`||f===`'`||f==="`"){r=f;continue}if(f===e)a++;else if(f===n&&(a--,a===0))return{body:i.slice(t+1,s),endIdx:s}}return null}function Pe(i,t,e=!1){let n=[],a=0,r=0,o=0,u=0,s=null,f=!1,y=!1,h=0;for(let g=0;g<i.length;g++){let w=i[g],R=i[g+1]??``;if(f){w===`
`&&(f=!1,t.includes(`
`)&&a===0&&r===0&&o===0&&u===0&&(n.push(i.slice(h,g)),h=g+1));continue}if(y){w===`*`&&R===`/`&&(y=!1,g++);continue}if(s){if(w===`\\`){g++;continue}w===s&&(s=null);continue}if(w===`/`&&R===`/`){f=!0,g++;continue}if(w===`/`&&R===`*`){y=!0,g++;continue}if(w===`"`||w===`'`||w==="`"){s=w;continue}if(w===`{`)a++;else if(w===`}`){if(e&&a===0)break;a=Math.max(0,a-1)}else w===`[`?r++:w===`]`?r=Math.max(0,r-1):w===`(`?o++:w===`)`?o=Math.max(0,o-1):w===`<`?u++:w===`>`&&i[g-1]!==`=`&&(u=Math.max(0,u-1));a===0&&r===0&&o===0&&u===0&&t.includes(w)&&(n.push(i.slice(h,g)),h=g+1)}let _=i.slice(h);return _.trim()&&n.push(_),n}function me(i){let t=[],e=``,n=null;for(let a=0;a<i.length;a++){let r=i[a],o=i[a+1]??``;if(n){if(r===`\\`){e+=r+o,a++;continue}r===n&&(n=null),e+=r;continue}if(r===`"`||r===`'`||r==="`"){n=r,e+=r;continue}if(r===`/`&&o===`/`){let u=i.indexOf(`
`,a+2),s=u===-1?i.length:u,f=i.slice(a+2,s).trim();f&&t.push(f),a=s-1;continue}if(r===`/`&&o===`*`){let u=i.indexOf(`*/`,a+2),s=u===-1?i.length:u,f=i.slice(a+2,s).replace(/^\s*\*\s?/gm,``).trim();f&&t.push(f),a=u===-1?i.length:u+1;continue}e+=r}return{clean:e.trim(),comment:t.length?t.join(` `).trim():void 0}}function gt(i){let t=Pe(i,[`|`]).map(a=>a.trim()).filter(Boolean),e=!1,n=[];for(let a of t)/^(null|undefined|None|nil|void)$/i.test(a)?e=!0:n.push(a);return{parts:n,nullable:e}}function yt(i){let t=i.trim().replace(/!+$/,``),e=!1,n=!1;t.endsWith(`?`)&&(n=!0,t=t.slice(0,-1).trim()),t.startsWith(`readonly `)&&(t=t.slice(9).trim());let a=/^(?:Nullable|Optional|std::optional)<\s*(.+)\s*>$/i.exec(t);if(a&&(n=!0,t=a[1].trim()),t.startsWith(`*`)&&(n=!0,t=t.slice(1).trim()),t.endsWith(`[]`))e=!0,t=t.slice(0,-2).trim();else if(t.startsWith(`[]`)&&t.length>2)e=!0,t=t.slice(2).trim();else if(t.startsWith(`[`)&&t.endsWith(`]`))e=!0,t=t.slice(1,-1).trim().replace(/!+$/,``);else{let r=/^(?:Array|ReadonlyArray|List|IList|IEnumerable|ICollection|IReadOnlyList|IReadOnlyCollection|HashSet|Set|Collection)\s*<\s*(.+)\s*>$/i.exec(t),o=/^(?:list|Sequence|Iterable|FrozenSet|set)\s*\[\s*(.+)\s*\]$/i.exec(t);r?(e=!0,t=r[1].trim()):o&&(e=!0,t=o[1].trim())}return t.startsWith(`(`)&&t.endsWith(`)`)&&(t=t.slice(1,-1).trim()),t=t.replace(/!+$/,``),t.endsWith(`?`)&&(n=!0,t=t.slice(0,-1).trim()),{elementType:t,isArray:e,isNullableWrapper:n}}function fn(i){let e=i.trim().replace(/^.*\./,``).toLowerCase();return/^(bool|boolean)$/.test(e)?`boolean`:/^(int|int16|int32|int64|integer|long|short|byte|sbyte|uint|uint32|uint64|ulong|ushort|bigint|biginteger|smallint)$/.test(e)?`integer`:/^(number|float|float32|float64|double|decimal|bigdecimal|numeric)$/.test(e)?`number`:/^(datetime|datetimeoffset|localdatetime|offsetdatetime|zoneddatetime|instant|timestamp|timestamptz)$/.test(e)?`datetime`:/^(time|timeonly|localtime)$/.test(e)?`time`:/^(date|dateonly|localdate)$/.test(e)?`date`:/^(uuid|guid)$/.test(e)?`guid`:/^(object|record|dict|map)$/.test(e)?`object`:`string`}function Pn(i,t){if(t)return t;let e=i.toLowerCase();if(e.includes(`email`))return`email`;if(/(website|avatar|homepage|callback|redirect).*url|\burl\b/.test(e))return`url`}function bt(i){if(i.length<2)return;let t=[];for(let e of i){let n=/^(['"])(.*)\1$/.exec(e.trim());if(!n)return;t.push(n[2])}return t}function Be(i,t,e,n,a,r){return{id:i,name:i,label:ue(t),type:n,format:Pn(t,n===`date`?`date`:e.formatHint),required:!e.optional&&!e.nullable,enumValues:a?.length?[...a]:void 0,defaultValue:ht(e.defaultValue,n),description:r??e.description}}function pe(i){let t=Array.from(i.values()).filter(s=>s.kind===`object`&&s.props.length>0);if(t.length===0)throw new Error(`No properties or fields found in the pasted class or interface.`);let e=/* @__PURE__ */ new Set;for(let s of t)for(let f of s.props){let{parts:y}=gt(f.rawType);for(let h of y){let{elementType:_}=yt(h);_&&_!==s.name&&i.has(_)&&e.add(_)}}let n=t.find(s=>s.name===`Root`)??t.find(s=>!e.has(s.name))??t[0],a=[],r=/* @__PURE__ */ new Set,o=s=>{r.has(s.id)||(r.add(s.id),a.push(s))},u=(s,f,y,h)=>{for(let _ of s.props){let g=f?`${f}.${_.name}`:_.name,{parts:w,nullable:R}=gt(_.rawType),v=_.enumValues??bt(w),T=yt(w[0]??_.rawType),B=_.nullable||R||T.isNullableWrapper,E=l(k({},_),{nullable:B});if(v&&v.length>0){o(Be(g,_.name,E,`enum`,v));continue}let F=!!(_.isArray||T.isArray),q=i.get(T.elementType);if(q?.kind===`enum`){o(Be(g,_.name,E,F?`array`:`enum`,F?void 0:q.enumValues,F?`${T.elementType}[]`:_.description));continue}if(q?.kind===`object`&&q.props.length>0&&!y.has(q.name)&&h<3){let V=new Set(y);V.add(q.name),F?(o(Be(g,_.name,E,`array`,void 0,_.description??`${T.elementType}[]`)),u(q,`${g}[*]`,V,h+1)):u(q,g,V,h+1);continue}if(F){o(Be(g,_.name,E,`array`,void 0,_.description??_.rawType.trim()));continue}let G=fn(T.elementType);o(Be(g,_.name,E,G))}};if(u(n,``,/* @__PURE__ */ new Set([n.name]),0),a.length===0)throw new Error(`Could not extract any fields from the pasted model.`);return a}function vt(i,t,e){let n=[],a=Pe(i,[`;`,`,`,`
`]);for(let r of a){let{clean:o,comment:u}=me(r);if(!o||/^(?:index\s*:|\[.*\]:)/.test(o)||/^[A-Za-z_$][\w$]*\s*(?:<[^>]+>)?\s*\([^)]*\)\s*(?::|\{)/.test(o))continue;let s=o.replace(/(?:@\w+(?:\([^)]*\))?\s*)+/g,``).replace(/^(?:public|private|protected|readonly|override|static|declare|abstract)\s+/g,``).trim(),f=/^([A-Za-z_$][\w$]*|['"][^'"]+['"])\s*(\?)?\s*(?:!)?\s*:\s*([\s\S]+)$/.exec(s);if(!f)continue;let y=f[1].replace(/^['"]|['"]$/g,``),h=!!f[2],_=f[3].trim(),g,w=Un(_);if(w!==-1&&_[w+1]!==`>`&&(g=_.slice(w+1).trim(),_=_.slice(0,w).trim()),_.startsWith(`{`)&&_.endsWith(`}`)){let v=`${e}_${y}`,x=vt(_.slice(1,-1),t,v);x.length>0&&(t.set(v,{kind:`object`,name:v,props:x}),_=v)}let R=/@IsEmail\b/i.test(o)?`email`:/@IsUrl\b/i.test(o)?`url`:void 0;n.push({name:y,rawType:_,optional:h,nullable:!1,defaultValue:g?.replace(/^['"]|['"]$/g,``),description:u,formatHint:R})}return n}function Un(i){let t=0,e=null;for(let n=0;n<i.length;n++){let a=i[n];if(e){if(a===`\\`){n++;continue}a===e&&(e=null);continue}if(a===`"`||a===`'`||a==="`"){e=a;continue}if(a===`{`||a===`(`||a===`[`||a===`<`)t++;else if(a===`}`||a===`)`||a===`]`||a===`>`&&i[n-1]!==`=`)t=Math.max(0,t-1);else if(a===`=`&&i[n+1]!==`>`&&t===0)return n}return-1}function jn(i){let t=/* @__PURE__ */ new Map,e=/\b(?:export\s+)?(?:const\s+)?enum\s+([A-Za-z_$][\w$]*)\s*\{/g,n;for(;(n=e.exec(i))!==null;){let s=se(i,n.index+n[0].length-1);if(!s)continue;let f=s.body.split(`,`).map(y=>me(y).clean).filter(Boolean).map(y=>{let h=y.indexOf(`=`);return(h!==-1?y.slice(h+1):y).trim().replace(/^['"]|['"]$/g,``)}).filter(Boolean);f.length&&t.set(n[1],{kind:`enum`,name:n[1],props:[],enumValues:f})}let a=/\b(?:export\s+)?type\s+([A-Za-z_$][\w$]*)\s*(?:<[^>]+>)?\s*=\s*([^;{}\n]+)/g,r;for(;(r=a.exec(i))!==null;){let f=bt(Pe(r[2],[`|`]).map(y=>y.trim()).filter(Boolean));f&&t.set(r[1],{kind:`enum`,name:r[1],props:[],enumValues:f})}let o=/\b(?:export\s+)?(?:abstract\s+)?(?:declare\s+)?(?:interface|class|type)\s+([A-Za-z_$][\w$]*)(?:\s*<[^>]+>)?(?:\s+extends\s+[^{=]+|\s+implements\s+[^{]+|\s*=\s*)?\s*\{/g,u;for(;(u=o.exec(i))!==null;){let s=u[1],y=se(i,u.index+u[0].length-1);if(!y)continue;let h=vt(y.body,t,s),_=/\bconstructor\s*\(/.exec(y.body);if(_){let g=_.index+_[0].length-1,w=se(y.body,g,`(`,`)`);if(w){let R=vt(w.body,t,s);for(let v of R)h.some(x=>x.name===v.name)||h.push(v)}}h.length>0&&t.set(s,{kind:`object`,name:s,props:h}),o.lastIndex=y.endIdx+1}return t}function ln(i){let t=/* @__PURE__ */ new Map,e=/\b(?:public|internal|private|protected)?\s*enum\s+([A-Za-z_]\w*)\s*(?::\s*\w+\s*)?\{/g,n;for(;(n=e.exec(i))!==null;){let s=se(i,n.index+n[0].length-1);if(!s)continue;let f=s.body.split(`,`).map(y=>me(y).clean.split(`=`)[0].trim()).filter(Boolean);f.length&&t.set(n[1],{kind:`enum`,name:n[1],props:[],enumValues:f})}let a=/\b(?:public|internal|private|protected)?\s*(?:sealed\s+|partial\s+|readonly\s+)?(?:record(?:\s+struct|\s+class)?|class)\s+([A-Za-z_]\w*)(?:<[^>]+>)?\s*\(/g,r;for(;(r=a.exec(i))!==null;){let f=se(i,r.index+r[0].length-1,`(`,`)`);if(!f)continue;let y=pn(f.body);y.length>0&&t.set(r[1],{kind:`object`,name:r[1],props:y})}let o=/\b(?:public|internal|private|protected|file)?\s*(?:sealed\s+|abstract\s+|partial\s+|static\s+|readonly\s+)*(?:class|record(?:\s+struct|\s+class)?|struct)\s+([A-Za-z_]\w*)(?:<[^>]+>)?(?:\s*:\s*[^{]+)?\s*\{/g,u;for(;(u=o.exec(i))!==null;){let s=u[1],f=se(i,u.index+u[0].length-1);if(!f)continue;let y=t.get(s)?.props??[],h=Hn(f.body),_=[...y];for(let g of h)_.some(w=>w.name===g.name)||_.push(g);_.length>0&&t.set(s,{kind:`object`,name:s,props:_}),o.lastIndex=f.endIdx+1}return t}function Hn(i){let t=[],e=i.replace(/\r\n?/g,`
`).split(`
`),n=[];for(let a of e){let{clean:r,comment:o}=me(a);if(!r)continue;let u=r;for(;u.startsWith(`[`);){let y=u.indexOf(`]`);if(y===-1)break;n.push(u.slice(1,y)),u=u.slice(y+1).trim()}if(!u)continue;if(u.split(`=`)[0].includes(`(`)||/^(?:return|if|for|while|switch|get|set)\b/.test(u)){n=[];continue}let f=/^(?:(?:public|internal|private|protected|required|virtual|override|readonly|new|static)\s+)*([A-Za-z_][A-Za-z0-9_<>\[\]?,.\s]*?)\s+([A-Za-z_]\w*)\s*(?:\{[^}]*\}(?:\s*=\s*([^;]+);)?|\s*(?:=\s*([^;]+))?;)/.exec(u);if(f){let y=f[1].trim(),h=f[2],_=n.join(` `),w=!(/\bRequired\b/.test(_)||/\brequired\b/.test(u.split(y)[0]??``))&&y.endsWith(`?`),R=/JsonPropertyName\s*\(\s*"([^"]+)"/.exec(_)?.[1],v=(f[3]??f[4])?.trim(),x=v&&!/^(string\.Empty|new\b|default\b|null\b)/i.test(v)?v.replace(/^['"]|['"]$/g,``).replace(/[mfdsul]+$/i,``):void 0;t.push({name:R??h,rawType:y,optional:!1,nullable:w,defaultValue:x,description:o,formatHint:/\bEmailAddress\b/.test(_)?`email`:/\bUrl\b/.test(_)?`url`:void 0})}n=[]}return t}function pn(i){let t=[],e=Pe(i,[`,`]);for(let n of e){let{clean:a,comment:r}=me(n);if(!a)continue;let u=a.replace(/\[[^\]]+\]\s*/g,``).replace(/(?:@\w+(?:\([^)]*\))?\s*)+/g,``).replace(/^(?:val|var|readonly)\s+/,``).trim().split(`=`),s=u[0].trim(),f=u[1]?.trim().replace(/^['"]|['"]$/g,``),y=/^([A-Za-z_][A-Za-z0-9_<>\[\]?,.\s]*?)\s+([A-Za-z_]\w*)$/.exec(s);if(!y)continue;let h=y[1].trim(),_=h.endsWith(`?`)||/@Nullable\b/.test(a),g=/@Email\b|EmailAddress/i.test(a)?`email`:void 0;t.push({name:y[2],rawType:h,optional:!1,nullable:_,defaultValue:f,description:r,formatHint:g})}return t}function sn(i){let t=/* @__PURE__ */ new Map,e=/\b(?:public|protected|private)?\s*enum\s+([A-Za-z_]\w*)\s*\{/g,n;for(;(n=e.exec(i))!==null;){let s=se(i,n.index+n[0].length-1);if(!s)continue;let y=(s.body.split(`;`)[0]??``).split(`,`).map(h=>me(h).clean.split(`(`)[0].trim()).filter(Boolean);y.length&&t.set(n[1],{kind:`enum`,name:n[1],props:[],enumValues:y})}let a=/\b(?:public|protected|private)?\s*record\s+([A-Za-z_]\w*)(?:<[^>]+>)?\s*\(/g,r;for(;(r=a.exec(i))!==null;){let f=se(i,r.index+r[0].length-1,`(`,`)`);if(!f)continue;let y=pn(f.body);y.length>0&&t.set(r[1],{kind:`object`,name:r[1],props:y})}let o=/\b(?:public|protected|private)?\s*(?:static\s+|final\s+|abstract\s+)*(?:class|interface|record)\s+([A-Za-z_]\w*)(?:<[^>]+>)?(?:\s*\([^)]*\))?(?:\s+(?:extends|implements)\s+[^{]+)?\s*\{/g,u;for(;(u=o.exec(i))!==null;){let s=u[1],f=se(i,u.index+u[0].length-1);if(!f)continue;let y=t.get(s)?.props??[],h=Wn(f.body),_=[...y];for(let g of h)_.some(w=>w.name===g.name)||_.push(g);_.length>0&&t.set(s,{kind:`object`,name:s,props:_}),o.lastIndex=f.endIdx+1}return t}function Wn(i){let t=[],e=i.replace(/\r\n?/g,`
`).split(`
`),n=[];for(let a of e){let{clean:r,comment:o}=me(a);if(!r)continue;let u=r;for(;u.startsWith(`@`);){let y=/^@([A-Za-z_]\w*(?:\s*\([^)]*\))?)\s*/.exec(u);if(!y)break;n.push(y[1]),u=u.slice(y[0].length).trim()}if(!u)continue;if(/\b(?:class|interface|enum|record)\b/.test(u)){n=[];continue}if(u.split(`=`)[0].includes(`(`)||u.startsWith(`{`)||u.startsWith(`}`)){n=[];continue}let f=/^(?:(?:private|protected|public|static|final|transient|volatile)\s+)*([A-Za-z_][A-Za-z0-9_<>\[\],.\s?]*?)\s+([A-Za-z_]\w*)\s*(?:=\s*([^;]+))?;/.exec(u);if(f){let y=f[1].trim(),h=f[2],_=n.join(` `),w=!/\b(?:NotNull|NotBlank|NotEmpty|NonNull)\b/.test(_)&&/\bNullable\b/.test(_),R=/JsonProperty\s*\(\s*"([^"]+)"/.exec(_)?.[1],v=f[3]?.trim(),x=v&&!/^(null|List\.of|Set\.of|new\b|Collections\.)/i.test(v)?v.replace(/^['"]|['"]$/g,``).replace(/[fFdDlL]+$/,``):void 0;t.push({name:R??h,rawType:y,optional:!1,nullable:w,defaultValue:x,description:o,formatHint:/\bEmail\b/.test(_)?`email`:/\bURL\b/.test(_)?`url`:void 0})}n=[]}return t}function Kn(i){let t=/* @__PURE__ */ new Map,e=/\btype\s+([A-Za-z_]\w*)\s+struct\s*\{/g,n;for(;(n=e.exec(i))!==null;){let a=se(i,n.index+n[0].length-1);if(!a)continue;let r=[];for(let o of a.body.split(/\r?\n/)){let{clean:u,comment:s}=me(o);if(!u)continue;let f=/^([A-Za-z_]\w*)\s+(\*?\[\][A-Za-z0-9_.*\[\]]+|\*?[A-Za-z0-9_.*\[\]]+)(?:\s+`([^`]*)`)?/.exec(u);if(!f)continue;let y=f[3]??``,h=/json:"([^"]+)"/.exec(y)?.[1];if(h===`-`)continue;let _=h?h.split(`,`):[],g=(_[0]&&_[0]!==`omitempty`?_[0]:f[1]).trim(),w=f[2].trim();r.push({name:g,rawType:w,optional:_.includes(`omitempty`),nullable:w.startsWith(`*`),description:s})}r.length>0&&t.set(n[1],{kind:`object`,name:n[1],props:r}),e.lastIndex=a.endIdx+1}return t}function Gn(i){let t=/* @__PURE__ */ new Map,e=i.replace(/\r\n?/g,`
`).split(`
`),n=null,a=()=>{n&&(n.props.length>0||(n.enumValues?.length??0)>0)&&t.set(n.name,n),n=null};for(let r of e){let o=/^class\s+([A-Za-z_]\w*)\s*(?:\(([^)]*)\))?\s*:/.exec(r.trim());if(o&&!r.startsWith(` `)&&!r.startsWith(`	`)){a();let v=o[2]??``;n=/\bEnum\b/.test(v)?{kind:`enum`,name:o[1],props:[],enumValues:[]}:{kind:`object`,name:o[1],props:[]};continue}if(!n)continue;let u=r.trim();if(!u||u.startsWith(`#`)||u.startsWith(`def `)||u.startsWith(`@`))continue;if(n.kind===`enum`){let v=/^[A-Za-z_]\w*\s*=\s*(['"]?)([^'"#\n]+)\1/.exec(u);v&&n.enumValues?.push(v[2].trim());continue}let s=/^([a-zA-Z_]\w*)\s*:\s*([^=#]+?)(?:\s*=\s*([^#]+))?(?:\s*#\s*(.*))?$/.exec(u);if(!s)continue;let f=s[2].trim(),y=!1,h=/^Optional\s*\[\s*(.+)\s*\]$/.exec(f);h&&(y=!0,f=h[1].trim());let _,g=/^Literal\s*\[\s*(.+)\s*\]$/.exec(f);g&&(_=g[1].split(`,`).map(v=>v.trim().replace(/^['"]|['"]$/g,``)).filter(Boolean));let w=s[3]?.trim();w&&/\bNone\b/.test(w)&&(y=!0);let R=w&&!/^(None|Field\(|default_factory)/.test(w)?w.replace(/^['"]|['"]$/g,``):void 0;n.props.push({name:s[1],rawType:f,optional:y,nullable:!1,enumValues:_,defaultValue:R,description:s[4]?.trim()})}return a(),t}function Jn(i){let t=/* @__PURE__ */ new Map,e=/\b(?:type|input|interface|enum)\s+([A-Za-z_]\w*)(?:\s+implements\s+[^{]+)?\s*\{/g,n;for(;(n=e.exec(i))!==null;){let a=n[0].trim().split(/\s+/)[0],r=n[1],o=se(i,n.index+n[0].length-1);if(o){if(a===`enum`){let u=o.body.split(/[\r\n,]+/).map(s=>s.replace(/#.*$/,``).trim()).filter(Boolean);u.length&&t.set(r,{kind:`enum`,name:r,props:[],enumValues:u})}else{let u=[];for(let s of o.body.split(/\r?\n/)){let f=s.replace(/#.*$/,``).trim();if(!f)continue;let y=/^([A-Za-z_]\w*)(?:\([^)]*\))?\s*:\s*([^\s=]+)(?:\s*=\s*(.+))?$/.exec(f);if(!y)continue;let h=y[2].trim(),_=h.endsWith(`!`);u.push({name:y[1],rawType:h===`ID!`||h===`ID`?`string`:h,optional:!_,nullable:!_,defaultValue:y[3]?.trim().replace(/^['"]|['"]$/g,``)})}u.length>0&&t.set(r,{kind:`object`,name:r,props:u})}e.lastIndex=o.endIdx+1}}return t}function zn(i){let t=/* @__PURE__ */ new Map,e=/\b(?:model|enum)\s+([A-Za-z_]\w*)\s*\{/g,n;for(;(n=e.exec(i))!==null;){let a=n[0].trim().startsWith(`enum`),r=n[1],o=se(i,n.index+n[0].length-1);if(o){if(a){let u=o.body.split(/\r?\n/).map(s=>s.replace(/\/\/.*$/,``).trim()).filter(Boolean);u.length&&t.set(r,{kind:`enum`,name:r,props:[],enumValues:u})}else{let u=[];for(let s of o.body.split(/\r?\n/)){let f=me(s).clean;if(!f||f.startsWith(`@@`))continue;let y=/^([A-Za-z_]\w*)\s+([A-Za-z_]\w*(?:\[\]|\?)?)(?:\s+(.*))?$/.exec(f);if(!y)continue;let h=y[2].trim(),_=y[3]??``;_.includes(`@relation`);let g=/@default\(([^)]+)\)/.exec(_)?.[1],w=g&&!/^(autoincrement|uuid|cuid|now)\(/i.test(g)?g.replace(/^['"]|['"]$/g,``):void 0;u.push({name:y[1],rawType:h.replace(/\bDateTime\b/,`Date`).replace(/\bJson\b/,`string`),optional:h.endsWith(`?`),nullable:!1,defaultValue:w})}u.length>0&&t.set(r,{kind:`object`,name:r,props:u})}e.lastIndex=o.endIdx+1}}return t}function Yn(i){let t=/* @__PURE__ */ new Map,e=/(?:(?:export\s+)?(?:const|let)\s+([A-Za-z_$][\w$]*)\s*=\s*)?z\.object\s*\(\s*\{/g,n=0,a;for(;(a=e.exec(i))!==null;){n++;let r=a[1]||(n===1?`Root`:`Model${n}`),o=se(i,a.index+a[0].length-1);if(!o)continue;let u=[];for(let s of Pe(o.body,[`,`,`
`])){let{clean:f,comment:y}=me(s);if(!f)continue;let h=/^([A-Za-z_$][\w$]*|['"][^'"]+['"])\s*:\s*([\s\S]+)$/.exec(f);if(!h)continue;let _=h[1].replace(/^['"]|['"]$/g,``),g=h[2].trim(),w=/\.optional\(\)|\.nullish\(\)/.test(g),R=/\.nullable\(\)/.test(g),v=`string`,x;/z\.enum\s*\(\s*\[([^\]]+)\]/.test(g)?(x=/z\.enum\s*\(\s*\[([^\]]+)\]/.exec(g)[1].split(`,`).map(E=>E.trim().replace(/^['"]|['"]$/g,``)).filter(Boolean),v=`enum`):/z\.array\s*\(/.test(g)||/\.array\(\)/.test(g)?v=`unknown[]`:/z\.boolean\s*\(/.test(g)?v=`boolean`:/z\.number\s*\([^)]*\).*\.int\(\)/.test(g)?v=`integer`:/z\.number\s*\(/.test(g)?v=`number`:(/z\.date\s*\(/.test(g)||/\.datetime\(\)/.test(g))&&(v=`date`);let T=/\.default\s*\(([^)]+)\)/.exec(g);u.push({name:_,rawType:v,optional:w,nullable:R,enumValues:x,defaultValue:T?T[1].trim().replace(/^['"]|['"]$/g,``):void 0,description:y,formatHint:/\.email\(\)/.test(g)?`email`:/\.url\(\)/.test(g)?`url`:void 0})}u.length>0&&t.set(r,{kind:`object`,name:r,props:u}),e.lastIndex=o.endIdx+1}return t}function dn(i){let t=i.components?.schemas??i.definitions;if(!t||typeof t!=`object`||Array.isArray(t))return null;let e=t,n=Object.keys(e).filter(u=>e[u]&&typeof e[u]==`object`);if(!n.length)return null;let r=e[n.find(u=>/^(Root|Order|Request|Create|Payload)/i.test(u))??n[0]];return JSON.stringify(l(k({$schema:`https://json-schema.org/draft/2020-12/schema`},r),{$defs:e})).replace(/#\/components\/schemas\//g,`#/$defs/`)}function Xn(i){let t=p(i),e=c(i,t);if(e.length===0||e[0].length<2)return null;let n=e[0].map(o=>o.trim()).filter(Boolean);if(n.length<2||n.some(o=>o.includes(`{`)||o.includes(`;`)))return null;let a=e[1]??[],r=n.map((o,u)=>{let s=o.replace(/\s+/g,`_`),f=a[u],y=f!==void 0?g(f):void 0,h=`string`;return typeof y==`boolean`?h=`boolean`:typeof y==`number`?h=Number.isInteger(y)?`integer`:`number`:typeof y==`string`&&/^\d{4}-\d{2}-\d{2}/.test(y)&&(h=`date`),{id:s,name:s,label:ue(o),type:h,required:!0,defaultValue:y??void 0}});return{fields:r,testValues:oe(r)}}var Qn=/^(?:string|str|text|varchar|char|uuid|guid|email|url|number|num|float|float32|float64|double|decimal|bigdecimal|numeric|int|int16|int32|int64|integer|long|short|byte|bigint|biginteger|bool|boolean|date|datetime|datetimeoffset|dateonly|localdate|localdatetime|instant|timestamp|time|any|unknown|object|[\w$.]+\[\]|Array<.+>|List<.+>|list\[.+\]|Optional<.+>|Nullable<.+>|(?:string|number|boolean|Date)\s*\|\s*(?:null|undefined)|['"][^'"]+['"](?:\s*\|\s*['"][^'"]+['"])+)$/i;function Zn(i){let t=i.replace(/\r\n?/g,`
`).split(`
`).map(a=>a.trim().replace(/[;,]+$/,``).trim()).filter(a=>a&&!a.startsWith(`//`)&&!a.startsWith(`#`)&&!a.startsWith(`/*`));if(!t.length)return null;let e=[],n=/* @__PURE__ */ new Set;for(let a of t){let r=/^([A-Za-z_$][\w$.-]*)\s*(\?)?\s*:\s*(.+)$/.exec(a);if(r){let o=r[3].trim();if(!Qn.test(o))return null;let u=r[1];if(n.has(u))continue;n.add(u);let{parts:s,nullable:f}=gt(o),y=bt(s),h=yt(s[0]??o),_=y?`enum`:h.isArray?`array`:fn(h.elementType);e.push({id:u,name:u,label:ue(u),type:_,enumValues:y,required:!r[2]&&!f&&!h.isNullableWrapper});continue}if(/^[A-Za-z_$][\w$.-]*$/.test(a)){if(n.has(a))continue;n.add(a),e.push({id:a,name:a,label:ue(a),type:`string`,required:!0});continue}return null}return e.length?e:null}function ei(i){return/\b(?:export\s+)?interface\s+[A-Za-z_$][\w$]*/.test(i)||/\b(?:export\s+)?type\s+[A-Za-z_$][\w$]*\s*(?:<[^>]+>)?\s*=/.test(i)||/\b(?:export\s+)?class\s+[A-Za-z_$][\w$]*[\s\S]*?:\s*(?:string|number|boolean|Date|Array<|Record<|[A-Za-z_$]\w*\[\])/.test(i)}function ti(i){return/\{\s*get\s*;/.test(i)||/\bnamespace\s+[A-Za-z_][\w.]*\s*[;{]/.test(i)||/\busing\s+System\b/.test(i)||/\[(?:Required|EmailAddress|StringLength|MaxLength|MinLength|Range|Phone|Url|JsonPropertyName)\b/.test(i)||/\b(?:public|internal)\s+(?:sealed\s+|partial\s+)?record\s+[A-Za-z_]\w*\s*\(/.test(i)||/\b(?:class|record|struct)\s+[A-Za-z_]\w*/.test(i)&&/\b(?:decimal|bool|DateTime|DateTimeOffset|Guid|IReadOnlyList<|IEnumerable<|ICollection<|Task<)\b/.test(i)}function ni(i){return/^\s*package\s+[A-Za-z_][\w.]*\s*;/m.test(i)||/^\s*import\s+(?:java|jakarta|javax)\./m.test(i)||/@(?:NotNull|NotBlank|NotEmpty|Size|Email|Data|Getter|Setter|Entity|JsonProperty)\b/.test(i)||/\b(?:class|interface|record)\s+[A-Za-z_]\w*/.test(i)&&/\b(?:String|BigDecimal|BigInteger|LocalDate|LocalDateTime|Instant|OffsetDateTime|ArrayList<|List<|Set<|Map<|boolean|double)\b/.test(i)}function Qe(i){let t=i.trim();if(!t)throw new Error(`Paste TypeScript, C#, Java, SQL DDL, JSON, JSON Schema, YAML, GraphQL, Zod, or CSV first.`);if(/\bCREATE\s+TABLE\b|\bALTER\s+TABLE\b/i.test(t)&&!t.startsWith(`{`)&&!t.startsWith(`[`)){let o=st$1(t).tables.filter(y=>y.columns.length>0);if(o.length===0)throw new Error(`No table columns found in SQL DDL.`);let u=o.length>1,s=[],f=/* @__PURE__ */ new Set;for(let y of o)for(let h of y.columns){let _=u?`${y.name}.${h.name}`:h.name,g=f.has(_)?`${y.name}_${h.name}`:_;f.add(g);let w=qn(h);s.push({id:g,name:g,label:u?`${ue(y.name)} ${ue(h.name)}`:ue(h.name),type:w,required:!h.nullable&&!h.autoIncrement,enumValues:h.enumValues?.length?[...h.enumValues]:void 0,defaultValue:Bn(h.defaultValue,w),description:h.comment})}return{fields:s,testValues:oe(s),sourceKind:`sql-ddl`}}if(t.startsWith(`{`)||t.startsWith(`[`)){try{let o=JSON.parse(t);if(o&&typeof o==`object`&&!Array.isArray(o)){let u=dn(o);if((typeof o.openapi==`string`||typeof o.swagger==`string`)&&u){let y=Fe(u);return l(k({},y),{sourceKind:`openapi`})}let s=Fe(t),f=`properties`in o||`$schema`in o;return l(k({},s),{sourceKind:f?`json-schema`:`json`})}}catch{}let r=Fe(t);return l(k({},r),{sourceKind:`json`})}if(/\bz\.object\s*\(/.test(t)){let r=Yn(t);if(r.size>0){let o=pe(r);return{fields:o,testValues:oe(o),sourceKind:`zod`}}}if(/^\s*model\s+[A-Za-z_]\w*\s*\{/m.test(t)){let r=zn(t);if(r.size>0){let o=pe(r);return{fields:o,testValues:oe(o),sourceKind:`prisma`}}}if(/\btype\s+[A-Za-z_]\w*\s+struct\s*\{/.test(t)){let r=Kn(t);if(r.size>0){let o=pe(r);return{fields:o,testValues:oe(o),sourceKind:`go`}}}if(ti(t)){let r=ln(t);if(r.size>0){let o=pe(r);return{fields:o,testValues:oe(o),sourceKind:`csharp`}}}if(ni(t)){let r=sn(t);if(r.size>0){let o=pe(r);return{fields:o,testValues:oe(o),sourceKind:`java`}}}if(/^\s*(?:@dataclass\b|class\s+[A-Za-z_]\w*\s*(?:\([^)]*\))?\s*:)/m.test(t)){let r=Gn(t);if(r.size>0){let o=pe(r);return{fields:o,testValues:oe(o),sourceKind:`python`}}}if(ei(t)){let r=jn(t);if(r.size>0){let o=pe(r);return{fields:o,testValues:oe(o),sourceKind:`typescript`}}}if(/^\s*(?:type|input|interface|enum)\s+[A-Za-z_]\w*(?:\s+implements\s+[^{]+)?\s*\{/m.test(t)){let r=Jn(t);if(r.size>0){let o=pe(r);return{fields:o,testValues:oe(o),sourceKind:`graphql`}}}if(/\b(?:class|record|struct)\s+[A-Za-z_]\w*/.test(t)){let r=ln(t);if(r.size>0){let u=pe(r);return{fields:u,testValues:oe(u),sourceKind:`csharp`}}let o=sn(t);if(o.size>0){let u=pe(o);return{fields:u,testValues:oe(u),sourceKind:`java`}}}let n=Zn(t);if(n)return{fields:n,testValues:oe(n),sourceKind:`field-list`};if(/^[\s-]*[A-Za-z_][\w-]*\s*:/m.test(t)&&!/[{};]/.test(t))try{let r=E(t,2,!1),o=JSON.parse(r);if(o&&typeof o==`object`&&!Array.isArray(o)){let u=dn(o);if((typeof o.openapi==`string`||typeof o.swagger==`string`)&&u){let f=Fe(u);return l(k({},f),{sourceKind:`openapi`})}let s=Fe(r);return l(k({},s),{sourceKind:`yaml`})}}catch{}let a=Xn(t);if(a)return l(k({},a),{sourceKind:`csv`});throw new Error(`Could not parse input. Supported formats: TypeScript interface/class, C# class/record, Java class/record, SQL DDL, JSON/JSON Schema, OpenAPI/YAML, Go, Python, GraphQL, Prisma, Zod, or CSV.`)}var tt=[{value:`equals`,label:`equals (=)`,needsValue:!0},{value:`notEquals`,label:`does not equal (≠)`,needsValue:!0},{value:`in`,label:`is one of (in)`,needsValue:!0,types:[`string`,`enum`,`number`,`integer`,`decimal`,`date`,`datetime`,`time`,`guid`,`array`]},{value:`notIn`,label:`is not one of`,needsValue:!0,types:[`string`,`enum`,`number`,`integer`,`decimal`,`date`,`datetime`,`time`,`guid`,`array`]},{value:`contains`,label:`contains`,needsValue:!0,types:[`string`,`enum`,`guid`,`array`,`object`]},{value:`notContains`,label:`does not contain`,needsValue:!0,types:[`string`,`enum`,`guid`,`array`,`object`]},{value:`startsWith`,label:`starts with`,needsValue:!0,types:[`string`,`enum`,`guid`]},{value:`endsWith`,label:`ends with`,needsValue:!0,types:[`string`,`enum`,`guid`]},{value:`gt`,label:`greater than (>)`,needsValue:!0,types:[`number`,`integer`,`decimal`,`date`,`datetime`,`time`]},{value:`gte`,label:`greater or equal (≥)`,needsValue:!0,types:[`number`,`integer`,`decimal`,`date`,`datetime`,`time`]},{value:`lt`,label:`less than (<)`,needsValue:!0,types:[`number`,`integer`,`decimal`,`date`,`datetime`,`time`]},{value:`lte`,label:`less or equal (≤)`,needsValue:!0,types:[`number`,`integer`,`decimal`,`date`,`datetime`,`time`]},{value:`between`,label:`between (min, max)`,needsValue:!0,types:[`number`,`integer`,`decimal`,`date`,`datetime`,`time`]},{value:`lengthGt`,label:`length greater than`,needsValue:!0,types:[`string`,`guid`,`array`]},{value:`lengthLt`,label:`length less than`,needsValue:!0,types:[`string`,`guid`,`array`]},{value:`isEmpty`,label:`is empty / blank`,needsValue:!1},{value:`isNotEmpty`,label:`is provided / not empty`,needsValue:!1},{value:`isTrue`,label:`is true`,needsValue:!1,types:[`boolean`]},{value:`isFalse`,label:`is false`,needsValue:!1,types:[`boolean`]},{value:`matchesRegex`,label:`matches regex`,needsValue:!0,types:[`string`,`guid`]}];var Ee=216;var rt=44;function Ue(i){let t=tt.find(e=>e.value===i);return t?t.needsValue:!0}function Ae(i){return i?tt.filter(t=>!t.types||t.types.includes(i.type)):tt}function hn(i,t){if(!t)return!0;let e=tt.find(n=>n.value===i);return!e?.types||e.types.includes(t)}function je(i,t,e,n,a=!1){if(e===n)return{ok:!1,reason:`Cannot connect a block to itself.`};let r=i.find(s=>s.id===e),o=i.find(s=>s.id===n);return!r||!o?{ok:!1,reason:`Block not found.`}:t.some(s=>s.fromNodeId===e&&s.toNodeId===n)?{ok:!1,reason:`Wire already exists.`}:r.kind===`condition`&&(o.kind===`group`||o.kind===`effect`)||r.kind===`group`&&(o.kind===`group`||o.kind===`effect`)||r.kind===`effect`&&o.kind===`target`?!a&&y(i,t,e,n,!1)?{ok:!1,reason:`Wiring this connection creates a circular dependency.`}:{ok:!0}:{ok:!1,reason:`Cannot wire ${r.kind} output into ${o.kind} input (expected Condition/Group \u2192 Group/Effect \u2192 Target).`}}var Ct=6;var ii=512;function nt(i){if(typeof i!=`string`||i.length===0||i.length>ii)return!1;let t=!1,e=[];for(let n=0;n<i.length;n++){let a=i[n];if(a===`\\`){n++;continue}if(a===`[`&&!t){t=!0;continue}if(a===`]`&&t){t=!1;continue}if(!t){if(a===`(`){e.push(!1);continue}if(a===`)`){let r=e.pop()??!1,o=i[n+1]??``;if(o===`+`||o===`*`||o===`{`){if(r)return!1;e.length>0&&(e[e.length-1]=!0)}continue}(a===`+`||a===`*`||a===`{`)&&e.length>0&&(e[e.length-1]=!0)}}try{return new RegExp(i),!0}catch{return!1}}function de(i){if(typeof i==`number`)return Number.isFinite(i)?i:null;if(typeof i!=`string`)return null;let t=i.trim().replace(/[\s\u00A0\u202F']/g,``);if(!t)return null;let e=/^[+-]/.exec(t),n=e?e[0]:``;if(n&&(t=t.slice(1)),!t)return null;let a=t.lastIndexOf(`.`),r=t.lastIndexOf(`,`);if(a!==-1&&r!==-1)r>a?t=t.replace(/\./g,``).replace(`,`,`.`):t=t.replace(/,/g,``);else if(r!==-1)if((t.match(/,/g)||[]).length>1){if(!/^\d{1,3}(,\d{3})+$/.test(t))return null;t=t.replace(/,/g,``)}else/^[1-9]\d{0,2},\d{3}$/.test(t)?t=t.replace(`,`,``):t=t.replace(`,`,`.`);else if(a!==-1&&(t.match(/\./g)||[]).length>1){if(!/^\d{1,3}(\.\d{3})+$/.test(t))return null;t=t.replace(/\./g,``)}if(!/^(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?$/.test(t))return null;let o=Number(n+t);return Number.isFinite(o)?o:null}function it(i){if(i instanceof Date)return Number.isNaN(i.getTime())?null:i.getUTCHours()===0&&i.getUTCMinutes()===0&&i.getUTCSeconds()===0&&i.getUTCMilliseconds()===0&&(i.getHours()!==0||i.getMinutes()!==0)?Date.UTC(i.getUTCFullYear(),i.getUTCMonth(),i.getUTCDate()):Date.UTC(i.getFullYear(),i.getMonth(),i.getDate());if(typeof i!=`string`)return null;let t=i.trim();if(!t)return null;let e=/^(\d{4})-(\d{2})-(\d{2})(?:$|[T\s])/.exec(t);if(!e)return null;let n=Number(e[1]),a=Number(e[2]),r=Number(e[3]);if(a<1||a>12||r<1||r>31)return null;let o=new Date(Date.UTC(n,a-1,r));return o.getUTCFullYear()!==n||o.getUTCMonth()!==a-1||o.getUTCDate()!==r?null:o.getTime()}function bn(i){if(i instanceof Date)return Number.isNaN(i.getTime())?null:i.getTime();if(typeof i!=`string`)return null;let t=i.trim();if(!t)return null;if(/^(\d{4})-(\d{2})-(\d{2})$/.exec(t))return it(t);let n=/^(\d{4})-(\d{2})-(\d{2})(?:T|\s)(\d{2}):(\d{2})(?::(\d{2})(?:\.(\d{1,9}))?)?(Z|[+-]\d{2}:?\d{2})?$/.exec(t);if(!n||it(`${n[1]}-${n[2]}-${n[3]}`)===null)return null;let a=Number(n[4]),r=Number(n[5]),o=Number(n[6]??`0`);if(a>23||r>59||o>59)return null;let u=t.includes(` `)?t.replace(` `,`T`):t,s=Date.parse(u);return Number.isFinite(s)?s:null}function xn(i){if(i instanceof Date)return Number.isNaN(i.getTime())?null:((i.getHours()*60+i.getMinutes())*60+i.getSeconds())*1e3+i.getMilliseconds();if(typeof i!=`string`)return null;let t=i.trim();if(!t)return null;let e=/^(\d{2}):(\d{2})(?::(\d{2})(?:\.(\d{1,3})\d*)?)?$/.exec(t),n=/^(?:\d{4}-\d{2}-\d{2}(?:T|\s))(\d{2}):(\d{2})(?::(\d{2})(?:\.(\d{1,3})\d*)?)?(?:Z|[+-]\d{2}:?\d{2})?$/.exec(t),a=e??n;if(!a)return null;let r=Number(a[1]),o=Number(a[2]),u=Number(a[3]??`0`),s=Number((a[4]??`0`).padEnd(3,`0`));return r>23||o>59||u>59?null:((r*60+o)*60+u)*1e3+s}function at(i){if(typeof i==`boolean`)return i;if(typeof i==`number`)return i===1?!0:i===0?!1:null;if(typeof i!=`string`)return null;let t=i.trim().toLowerCase();return t===`true`||t===`1`||t===`yes`||t===`on`?!0:t===`false`||t===`0`||t===`no`||t===`off`?!1:null}function Cn(i){if(typeof i!=`string`)return null;let t=i.trim().replace(/^[{(\s]+|[})\s]+$/g,``);if(!t)return null;if(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(t))return t.toLowerCase();if(/^[0-9a-f]{32}$/i.test(t)){let e=t.toLowerCase();return`${e.slice(0,8)}-${e.slice(8,12)}-${e.slice(12,16)}-${e.slice(16,20)}-${e.slice(20)}`}return null}function ye(i){if(i==null||i===-1||i===`-1`)return[];if(Array.isArray(i))return i.filter(t=>t!==-1&&t!==`-1`);if(typeof i==`string`){let t=i.trim();if(!t)return[];if(t.startsWith(`[`)&&t.endsWith(`]`))try{let e=JSON.parse(t);if(Array.isArray(e))return e.filter(n=>n!==-1&&n!==`-1`)}catch{}return Tt(t).filter(e=>e!==`-1`)}return[i]}function Tt(i){let t=(i??``).trim();if(!t)return[];if(t.startsWith(`[`)&&t.endsWith(`]`))try{let o=JSON.parse(t);if(Array.isArray(o))return o.map(u=>String(u).trim()).filter(Boolean)}catch{}let e=[],n=``,a=null;for(let o=0;o<t.length;o++){let u=t[o];if((u===`"`||u===`'`)&&t[o-1]!==`\\`){a===u?a=null:a?n+=u:a=u;continue}if(!a&&(u===`,`||u===`;`||u===`|`)){let s=n.trim();s&&e.push(s),n=``;continue}n+=u}let r=n.trim();return r&&e.push(r),e}function Le(i,t){if(i==null)return!0;if(t===`boolean`)return typeof i==`boolean`?!1:typeof i==`string`?i.trim()===``:typeof i==`number`?!Number.isFinite(i):!1;if(t===`number`||t===`integer`||t===`decimal`)return typeof i==`number`?!Number.isFinite(i):typeof i==`string`?i.trim()===``:!1;if(t===`array`||Array.isArray(i))return ye(i).length===0;if(t===`object`){if(typeof i==`string`)return i.trim()===``||i.trim()===`{}`;if(typeof i==`object`&&!(i instanceof Date))return Object.keys(i).length===0}return i instanceof Date?Number.isNaN(i.getTime()):typeof i==`number`?!Number.isFinite(i):typeof i==`boolean`?!1:typeof i==`string`?i.trim()===``:typeof i==`object`?Object.keys(i).length===0:!1}function et(i,t){return i==null?``:i instanceof Date?Number.isNaN(i.getTime())?``:i.toISOString():t===`array`||Array.isArray(i)?ye(i).map(e=>String(e)).join(`,`):typeof i==`object`?JSON.stringify(i):String(i).trim()}function Se(i,t){return t===`date`?it(i):t===`datetime`?bn(i):t===`time`?xn(i):de(i)}function Ze(i,t,e=!1){let n=t?.type;if(Le(i,n))return{ok:!1,empty:!0,kind:`string`,val:null};if(n===`date`){let r=it(i);return r!==null?{ok:!0,empty:!1,kind:`number`,val:r}:{ok:!1,empty:!1,kind:`number`,val:null}}if(n===`datetime`){let r=bn(i);return r!==null?{ok:!0,empty:!1,kind:`number`,val:r}:{ok:!1,empty:!1,kind:`number`,val:null}}if(n===`time`){let r=xn(i);return r!==null?{ok:!0,empty:!1,kind:`number`,val:r}:{ok:!1,empty:!1,kind:`number`,val:null}}if(n===`number`||n===`integer`||n===`decimal`){let r=de(i);return r!==null?{ok:!0,empty:!1,kind:`number`,val:r}:{ok:!1,empty:!1,kind:`number`,val:null}}if(n===`boolean`){let r=at(i);return r!==null?{ok:!0,empty:!1,kind:`boolean`,val:r}:{ok:!1,empty:!1,kind:`boolean`,val:null}}if(n===`guid`){let r=Cn(String(i));return r!==null?{ok:!0,empty:!1,kind:`guid`,val:r}:{ok:!1,empty:!1,kind:`guid`,val:null}}if(n===`enum`){let r=String(i).trim();if(e&&t?.enumValues?.length){let o=t.enumValues.find(u=>u.toLowerCase()===r.toLowerCase());return o!==void 0?{ok:!0,empty:!1,kind:`enum`,val:o.toLowerCase()}:{ok:!1,empty:!1,kind:`enum`,val:null}}return{ok:!0,empty:!1,kind:`enum`,val:r.toLowerCase()}}if(n===`array`){let r=ye(i);return r.length>0?{ok:!0,empty:!1,kind:`array`,val:r.map(o=>String(o).trim().toLowerCase())}:{ok:!1,empty:!0,kind:`array`,val:[]}}if(n===`object`){if(typeof i==`object`&&!Array.isArray(i)&&!(i instanceof Date))return Object.keys(i).length>0?{ok:!0,empty:!1,kind:`object`,val:i}:{ok:!1,empty:!0,kind:`object`,val:null};if(typeof i==`string`)try{let r=JSON.parse(i);if(r&&typeof r==`object`&&!Array.isArray(r))return Object.keys(r).length>0?{ok:!0,empty:!1,kind:`object`,val:r}:{ok:!1,empty:!0,kind:`object`,val:null}}catch{return{ok:!1,empty:!1,kind:`object`,val:null}}return{ok:!1,empty:!1,kind:`object`,val:null}}return{ok:!0,empty:!1,kind:`string`,val:et(i).toLowerCase()}}function ve(i){let t=i.match(/^([A-Za-z0-9_$.-]+?)\[(?:\*|\s*)\]\.(.+)$/);return t?{arrayKey:t[1],itemPath:t[2]}:null}function Te(i,t){if(t in i)return i[t];if(!t.includes(`.`))return;let e=t.split(`.`).filter(Boolean),n=i;for(let a of e){if(!n||typeof n!=`object`||!(a in n))return;n=n[a]}return n}function ai(i){if(Array.isArray(i)&&i.length>=2)return[i[0],i[1]];let t=String(i??``).trim();if(!t)return null;if(t.includes(`..`)){let n=t.split(`..`).map(a=>a.trim()).filter(Boolean);if(n.length>=2)return[n[0],n[1]]}if(/\s+to\s+/i.test(t)){let n=t.split(/\s+to\s+/i).map(a=>a.trim()).filter(Boolean);if(n.length>=2)return[n[0],n[1]]}let e=Tt(t);return e.length>=2?[e[0],e[1]]:null}function ri(i,t,e,n){if(e&&!hn(i.operator,e.type))return{active:!1,reason:`Operator "${i.operator}" is incompatible with ${e.type}`};let a=Te(t,i.fieldId),r=i.compareMode===`field`&&!!i.compareFieldId,o=r?n??e:e,u=r?Te(t,i.compareFieldId):i.value??``,s=u instanceof Date?u.toISOString():u==null?``:typeof u==`object`?JSON.stringify(u):String(u),f=e?.label??i.fieldId,y=Le(a,e?.type),h=y?`<empty>`:a instanceof Date?a.toISOString():Array.isArray(a)?JSON.stringify(a):String(a);switch(i.operator){case`isEmpty`:return{active:y,reason:`${f} = ${h} (${y?`empty`:`filled`})`};case`isNotEmpty`:return{active:!y,reason:`${f} = ${h} (${y?`empty`:`filled`})`};case`isTrue`:{let _=at(a);return{active:_===!0,reason:`${f} is ${_===!0?`true`:String(a)}`}}case`isFalse`:{let _=at(a);return{active:_===!1,reason:`${f} is ${_===!1?`false`:String(a)}`}}case`equals`:case`notEquals`:{let _=Ze(a,e,!1),g=Ze(u,o,!r),w=_.empty&&g.empty,R=!1;if(_.ok&&g.ok)if(_.kind===`array`&&Array.isArray(_.val)&&Array.isArray(g.val)){let x=_.val,T=g.val;R=x.length===T.length&&x.every((B,E)=>B===T[E])}else _.kind===`object`?R=JSON.stringify(_.val)===JSON.stringify(g.val):R=_.val===g.val;return{active:i.operator===`equals`?R:!w&&!R,reason:`${f} (${h}) ${i.operator===`equals`?`==`:`!=`} "${s}"`}}case`in`:case`notIn`:{let g=(Array.isArray(u)?u.map(String):Tt(s)).map(x=>Ze(x,o,!r)).filter(x=>x.ok),w=Ze(a,e,!1),R=!1;if(w.ok&&g.length>0)if(e?.type===`array`&&Array.isArray(w.val)){let x=w.val,T=g.flatMap(B=>Array.isArray(B.val)?B.val:[String(B.val)]);R=x.some(B=>T.includes(B))}else R=g.some(x=>x.val===w.val);return{active:i.operator===`in`?R:!R,reason:`${f} (${h}) ${i.operator} [${s}]`}}case`contains`:case`notContains`:{if(Le(u))return{active:!1,reason:`${f} (${h}) ${i.operator} "${s}"`};if(y)return{active:i.operator===`notContains`,reason:`${f} (${h}) ${i.operator} "${s}"`};let _=s.trim().toLowerCase(),g=!1;return e?.type===`array`||Array.isArray(a)?g=ye(a).some(v=>String(v).trim().toLowerCase().includes(_)):e?.type===`object`&&typeof a==`object`&&a!==null?g=Object.keys(a).some(R=>R.toLowerCase()===_)||JSON.stringify(a).toLowerCase().includes(_):g=et(a,e?.type).toLowerCase().includes(_),{active:i.operator===`contains`?g:!g,reason:`${f} (${h}) ${i.operator} "${s}"`}}case`startsWith`:case`endsWith`:{if(y||Le(u))return{active:!1,reason:`${f} (${h}) ${i.operator} "${s}"`};let _=et(a,e?.type).toLowerCase(),g=s.trim().toLowerCase();return{active:g.length>0&&(i.operator===`startsWith`?_.startsWith(g):_.endsWith(g)),reason:`${f} (${h}) ${i.operator} "${s}"`}}case`gt`:case`gte`:case`lt`:case`lte`:{let _=e?.type===`date`||e?.type===`datetime`||e?.type===`time`?e.type:`number`,g=o?.type===`date`||o?.type===`datetime`||o?.type===`time`?o.type:_,w=Se(a,_),R=Se(u,g);return w===null||R===null?{active:!1,reason:`${f} (${h}) not comparable to "${s}"`}:{active:i.operator===`gt`?w>R:i.operator===`gte`?w>=R:i.operator===`lt`?w<R:w<=R,reason:`${f} (${h}) ${i.operator} ${s}`}}case`between`:{let _=e?.type===`date`||e?.type===`datetime`||e?.type===`time`?e.type:`number`,g=ai(u),w=Se(a,_);if(!g||w===null)return{active:!1,reason:`${f} (${h}) between "${s}"`};let R=Se(g[0],_),v=Se(g[1],_);if(R===null||v===null)return{active:!1,reason:`${f} (${h}) between "${s}"`};return{active:w>=Math.min(R,v)&&w<=Math.max(R,v),reason:`${f} (${h}) between ${g[0]} and ${g[1]}`}}case`lengthGt`:case`lengthLt`:{if(y)return{active:!1,reason:`${f} (${h}) ${i.operator} ${s}`};let _=e?.type===`array`||Array.isArray(a)?ye(a).length:String(a).length,g=de(u);return g===null?{active:!1,reason:`${f} length not comparable to "${s}"`}:{active:i.operator===`lengthGt`?_>g:_<g,reason:`${f} length (${_}) ${i.operator===`lengthGt`?`>`:`<`} ${g}`}}case`matchesRegex`:return y||!s||!nt(s)?{active:!1,reason:`Invalid or empty regex /${s}/`}:{active:new RegExp(s).test(et(a,e?.type)),reason:`${f} /${s}/`}}}function ge(i,t,e){return(i&&i.trim()?i.trim():t).replace(/\{label\}/g,e.label).replace(/\{value\}/g,e.value??``).replace(/\{otherLabel\}/g,e.otherLabel??``)}function xt(i,t){return i==null?``:i instanceof Date?Number.isNaN(i.getTime())?``:i.toISOString():t?.type===`array`||Array.isArray(i)?ye(i).join(`, `):typeof i==`object`?JSON.stringify(i):String(i)}function oi(i,t){let e=i??``;if(!t)return e;if(t.type===`boolean`)return at(e)??!1;if(t.type===`number`||t.type===`integer`||t.type===`decimal`){if(e.trim()===``)return``;let n=de(e);return n===null?e:t.type===`integer`?Math.trunc(n):n}if(t.type===`guid`)return Cn(e)??e.trim();if(t.type===`array`)return ye(e);if(t.type===`object`)try{let n=JSON.parse(e);if(n&&typeof n==`object`&&!Array.isArray(n))return n}catch{return e}return e}function li(i,t,e,n,a){let r=ot(i,e,a);for(let u of r)if(u.condition?.compareMode===`field`&&u.condition.compareFieldId)return n.get(u.condition.compareFieldId)?.label??u.condition.compareFieldId;for(let u of r){let s=u.condition?.fieldId;if(s&&s!==t)return n.get(s)?.label??s}let o=r[0]?.condition?.fieldId;return o?n.get(o)?.label??o:``}function Ce(i,t){let e=i?.type;return e===`date`||e===`datetime`||e===`time`?Se(t,e):de(t)}function mn(i,t,e,n){let a=i?.type;if(a===`date`||a===`datetime`||a===`time`){let u=Se(t,a),s=Se(e,a);return u===null||s===null?null:n===`min`?u<s:u>s}let r=de(e);if(r===null)return null;if(a===`string`||a===`guid`){let u=String(t).length;return n===`min`?u<r:u>r}if(a===`array`){let u=ye(t).length;return n===`min`?u<r:u>r}let o=de(t);return o===null?null:n===`min`?o<r:o>r}function _n(i,t,e,n){let a=i?.type;return a===`string`||a===`guid`?n===`min`?`${t} must be at least ${e} characters.`:`${t} must be at most ${e} characters.`:a===`array`?n===`min`?`${t} must have at least ${e} items.`:`${t} must have at most ${e} items.`:a===`date`||a===`datetime`||a===`time`?n===`min`?`${t} must be on or after ${e}.`:`${t} must be on or before ${e}.`:n===`min`?`${t} must be \u2265 ${e}.`:`${t} must be \u2264 ${e}.`}function gn(i,t,e,n,a,r){let o=k({},t),u={},s={},f=0,y=!1;for(let h=0;h<Ct;h++){u={};let _=(T,B)=>{if(u[T])return u[T];if(B.has(T))return{nodeId:T,evaluated:!1,active:!1,inCycle:!0,reason:`Circular dependency detected`};let E=e.get(T);if(!E)return{nodeId:T,evaluated:!1,active:!1,reason:`Missing block`};if(r.has(T)){let V={nodeId:T,evaluated:!1,active:!1,inCycle:!0,reason:`Involved in a cycle`};return u[T]=V,V}let F=new Set(B);F.add(T);let q=a.get(T)??[],G;if(E.kind===`condition`&&E.condition){let V=n.get(E.condition.fieldId),W=E.condition.compareMode===`field`&&E.condition.compareFieldId?n.get(E.condition.compareFieldId):void 0,U=ri(E.condition,o,V,W);G={nodeId:T,evaluated:!0,active:U.active,reason:U.reason}}else if(E.kind===`group`&&E.group)if(q.length===0)G={nodeId:T,evaluated:!1,active:!1,reason:`Connect at least 1 Condition or Group`};else{let V=q.map(O=>_(O,F)),W=E.group.combinator,U=W===`AND`?V.every(O=>O.evaluated&&O.active):V.some(O=>O.evaluated&&O.active),X=E.group.negate?!U:U,J=V.filter(O=>O.active).length;G={nodeId:T,evaluated:!0,active:X,reason:`${E.group.negate?`NOT ${W}`:W}: ${J}/${V.length} inputs true`}}else if(E.kind===`effect`&&E.effect)if(E.effect.enabled===!1)G={nodeId:T,evaluated:!0,active:!1,reason:`Muted (disabled rule)`};else if(q.length===0)G={nodeId:T,evaluated:!1,active:!1,reason:`Connect an upstream Condition or Group`};else{let W=q.map(U=>_(U,F)).some(U=>U.evaluated&&U.active);G={nodeId:T,evaluated:!0,active:W,reason:W?`Fires "${E.effect.effectType}"`:`Condition not met`}}else if(E.kind===`target`&&E.target){let V=q.map(X=>_(X,F)),W=V.some(X=>X.evaluated),U=V.some(X=>X.evaluated&&X.active);G={nodeId:T,evaluated:W,active:U,reason:q.length===0?`Connect an Effect block`:U?`Rule applied`:`Normal default state`}}else G={nodeId:T,evaluated:!1,active:!1,reason:`Unconfigured block`};return u[T]=G,G};for(let T of i.nodes)_(T.id,/* @__PURE__ */ new Set);s={};for(let T of i.fields)s[T.id]={fieldId:T.id,baseRequired:!!T.required,required:!!T.required,disabled:!1,readonly:!1,hidden:!1,hasValueOverride:!1,customErrors:[],warnings:[],patterns:[],validationErrors:[],structuredErrors:[],activeEffects:[],messages:[],conflict:!1};f=0;let g=/* @__PURE__ */ new Map,w=/* @__PURE__ */ new Map,R=k({},t),v=[];for(let T of i.nodes){if(T.kind!==`effect`||!T.effect||T.effect.enabled===!1)continue;let B=u[T.id],E=T.effect.priority??100;B?.active?v.push({node:T,effectType:T.effect.effectType,setValue:T.effect.setValue,message:T.effect.message,onlyIfEmpty:T.effect.onlyIfEmpty,resetOnFalse:T.effect.resetOnFalse,priority:E}):B?.evaluated&&T.effect.elseEffectType&&v.push({node:T,effectType:T.effect.elseEffectType,setValue:T.effect.elseSetValue,message:T.effect.elseMessage,onlyIfEmpty:T.effect.onlyIfEmpty,resetOnFalse:T.effect.resetOnFalse,priority:E})}v.sort((T,B)=>T.priority-B.priority);for(let T of v){let B=T.node,E=i.edges.filter(F=>F.fromNodeId===B.id).map(F=>e.get(F.toNodeId)).filter(F=>!!(F&&F.kind===`target`&&F.target));for(let F of E){let q=F.target.fieldId,G=n.get(q),V=s[q]??{fieldId:q,baseRequired:!1,required:!1,disabled:!1,readonly:!1,hidden:!1,hasValueOverride:!1,customErrors:[],warnings:[],patterns:[],validationErrors:[],structuredErrors:[],activeEffects:[],messages:[],conflict:!1};s[q]=V;let W=T.effectType,U=T.setValue,X=T.message,J=li(B.id,q,e,n,a);if(!V.otherLabel&&J&&(V.otherLabel=J),f++,V.activeEffects.includes(W)||V.activeEffects.push(W),W===`required`&&(V.required=!0,X?.trim()&&(V.requiredMessage=X.trim())),W===`optional`&&(V.required=!1,V.requiredMessage=void 0),W===`disabled`&&(V.disabled=!0),W===`readonly`&&(V.readonly=!0),W===`hidden`&&(V.hidden=!0),W===`min`&&U!==void 0&&U.trim()!==``){let I=U.trim(),O=Ce(G,I),ne=V.minBound!==void 0?Ce(G,V.minBound):null;if(V.minBound===void 0||O!==null&&(ne===null||O>ne)){V.minBound=I;let ae=de(I);ae!==null&&(V.minValue=ae),X?.trim()&&(V.minMessage=X.trim())}}if(W===`max`&&U!==void 0&&U.trim()!==``){let I=U.trim(),O=Ce(G,I),ne=V.maxBound!==void 0?Ce(G,V.maxBound):null;if(V.maxBound===void 0||O!==null&&(ne===null||O<ne)){V.maxBound=I;let ae=de(I);ae!==null&&(V.maxValue=ae),X?.trim()&&(V.maxMessage=X.trim())}}if(W===`minLength`&&U!==void 0&&U.trim()!==``){let I=de(U.trim());if(I!==null){let O=Math.max(0,Math.trunc(I));(V.minLength===void 0||O>V.minLength)&&(V.minLength=O,X?.trim()&&(V.minLengthMessage=X.trim()))}}if(W===`maxLength`&&U!==void 0&&U.trim()!==``){let I=de(U.trim());if(I!==null){let O=Math.max(0,Math.trunc(I));(V.maxLength===void 0||O<V.maxLength)&&(V.maxLength=O,X?.trim()&&(V.maxLengthMessage=X.trim()))}}if(W===`pattern`&&U){let I=X?.trim()||void 0;V.patterns||(V.patterns=[]),V.patterns.some(O=>O.regex===U)||V.patterns.push({regex:U,message:I}),V.pattern||(V.pattern=U,I&&(V.patternMessage=I))}if(W===`customError`){let I=X?.trim()||U?.trim()||``,O=w.get(q)??[];O.push({raw:I,otherLabel:J}),w.set(q,O)}if(W===`warning`){let I=X?.trim()||U?.trim()||``;if(I){let ae=ge(I,I,{label:G?.label??q,value:xt(Te(R,q),G),otherLabel:J});V.warnings.includes(ae)||V.warnings.push(ae),V.messages.includes(ae)||V.messages.push(ae)}}if(W===`setValue`){let I=Le(Te(t,q),G?.type),O=!!T.onlyIfEmpty;if(!O||I){let ne=oi(U,G);V.hasValueOverride=!0,V.onlyIfEmpty=O,V.resetOnFalse=!!T.resetOnFalse,V.assignedValue=ne,R[q]=ne;let ae=g.get(q)??[];ae.push(`set:${String(ne)}`),g.set(q,ae)}}if(W===`clearValue`){let I=G?.type===`boolean`?!1:G?.type===`array`?[]:G?.type===`object`?{}:``;V.hasValueOverride=!0,V.resetOnFalse=!!T.resetOnFalse,V.assignedValue=I,R[q]=I;let O=g.get(q)??[];O.push(`clear`),g.set(q,O)}if(W!==`customError`&&W!==`warning`&&X?.trim()){let ne=ge(X,X,{label:G?.label??q,value:U??xt(Te(R,q),G),otherLabel:J});V.messages.includes(ne)||V.messages.push(ne)}}}for(let T of Object.values(s)){let B=n.get(T.fieldId),E=B?.label??T.fieldId,F=Te(R,T.fieldId),q=xt(F,B),G=Le(F,B?.type),V=[];if(!T.disabled&&!T.hidden){let ne=B?.type===`boolean`&&B.format===`checkbox`&&F!==!0;if(T.required&&(G||ne)){let re=ge(T.requiredMessage,`${E} is required.`,{label:E,value:q,otherLabel:T.otherLabel});V.push({kind:`required`,message:re})}if(T.minBound!==void 0&&!G&&mn(B,F,T.minBound,`min`)===!0){let le=ge(T.minMessage,_n(B,E,T.minBound,`min`),{label:E,value:T.minBound,otherLabel:T.otherLabel});V.push({kind:`min`,message:le})}if(T.maxBound!==void 0&&!G&&mn(B,F,T.maxBound,`max`)===!0){let le=ge(T.maxMessage,_n(B,E,T.maxBound,`max`),{label:E,value:T.maxBound,otherLabel:T.otherLabel});V.push({kind:`max`,message:le})}if((T.minLength!==void 0||T.maxLength!==void 0)&&!G){let re=B?.type===`array`||Array.isArray(F),le=re?ye(F).length:String(F).length,$e=re?`items`:`characters`;if(T.minLength!==void 0&&le<T.minLength){let ct=ge(T.minLengthMessage,`${E} must have at least ${T.minLength} ${$e}.`,{label:E,value:String(T.minLength),otherLabel:T.otherLabel});V.push({kind:`minLength`,message:ct})}if(T.maxLength!==void 0&&le>T.maxLength){let ct=ge(T.maxLengthMessage,`${E} must have at most ${T.maxLength} ${$e}.`,{label:E,value:String(T.maxLength),otherLabel:T.otherLabel});V.push({kind:`maxLength`,message:ct})}}let ae=T.patterns?.length?T.patterns:T.pattern?[{regex:T.pattern,message:T.patternMessage}]:[];for(let re of ae)if(!G){if(!nt(re.regex))V.some(le=>le.kind===`pattern`&&le.message===`Invalid or unsafe regex pattern configured.`)||V.push({kind:`pattern`,message:`Invalid or unsafe regex pattern configured.`});else if(!new RegExp(re.regex).test(String(F))){let le=ge(re.message??T.patternMessage,`${E} does not match pattern /${re.regex}/.`,{label:E,value:q,otherLabel:T.otherLabel});V.some($e=>$e.kind===`pattern`&&$e.message===le)||V.push({kind:`pattern`,message:le})}}for(let re of w.get(T.fieldId)??[]){let le=ge(re.raw,`${E} failed custom validation.`,{label:E,value:q,otherLabel:re.otherLabel});T.customErrors.includes(le)||T.customErrors.push(le),V.push({kind:`customError`,message:le})}}T.structuredErrors=V,T.validationErrors=V.map(ne=>ne.message);let W=T.activeEffects.includes(`required`),U=T.activeEffects.includes(`hidden`),X=T.activeEffects.includes(`disabled`),J=Array.from(new Set(g.get(T.fieldId)??[])),I=T.minBound!==void 0?Ce(B,T.minBound):null,O=T.maxBound!==void 0?Ce(B,T.maxBound):null;T.required&&U||W&&U?(T.conflict=!0,T.conflictDetail=`Contradiction: field is both required and hidden at runtime.`):W&&X?(T.conflict=!0,T.conflictDetail=`Contradiction: field is dynamically required while disabled.`):I!==null&&O!==null&&I>O?(T.conflict=!0,T.conflictDetail=`Contradiction: minimum (${T.minBound}) exceeds maximum (${T.maxBound}).`):T.minLength!==void 0&&T.maxLength!==void 0&&T.minLength>T.maxLength?(T.conflict=!0,T.conflictDetail=`Contradiction: min length (${T.minLength}) exceeds max length (${T.maxLength}).`):J.length>1&&(T.conflict=!0,T.conflictDetail=`Contradiction: multiple active rules assign conflicting values (${J.join(` vs `)}).`)}let x=JSON.stringify(R)!==JSON.stringify(o);if(o=R,!x)break;h===Ct-1&&(y=!0)}return k({nodeStates:u,fieldStates:s,effectiveValues:o,activeEffectCount:f},y?{passLimitReached:!0}:{})}function Ne(i){let t=new Map(i.fields.map(y=>[y.id,y])),e=new Map(i.nodes.map(y=>[y.id,y])),n=/* @__PURE__ */ new Map;for(let y of i.nodes)n.set(y.id,[]);for(let y of i.edges)e.has(y.fromNodeId)&&e.has(y.toNodeId)&&n.get(y.toNodeId).push(y.fromNodeId);let a=h(i.nodes,i.edges),r=new Set(a.cycleNodes),o=gn(i,i.testValues,e,t,n,r),u=i.fields.map(y=>({field:y,parsed:ve(y.id)})).filter(y=>!!y.parsed);if(u.length===0)return o;let s=Array.from(new Set(u.map(y=>y.parsed.arrayKey))),f={};for(let y of s){let h=Te(i.testValues,y);if(!Array.isArray(h))continue;let _=u.filter(w=>w.parsed.arrayKey===y),g=[];for(let w of h){let R=w&&typeof w==`object`?w:{},v=k({},i.testValues);for(let B of _)v[B.field.id]=Te(R,B.parsed.itemPath);let x=gn(i,v,e,t,n,r),T={};for(let B of _)x.fieldStates[B.field.id]&&(T[B.field.id]=x.fieldStates[B.field.id]);g.push(T)}f[y]=g}return Object.keys(f).length>0?l(k({},o),{arrayRowStates:f}):o}function ot(i,t,e,n=/* @__PURE__ */ new Set){if(n.has(i))return[];n.add(i);let a=t.get(i);if(!a)return[];if(a.kind===`condition`)return[a];let r=[];for(let o of e.get(i)??[])r.push(...ot(o,t,e,n));return r}function Ve(i,t,e=/* @__PURE__ */ new Set){if(e.has(i))return`[Cycle]`;let n=new Set(e);n.add(i);let a=t.nodes.find(s=>s.id===i);if(!a)return`?`;let r=new Map(t.fields.map(s=>[s.id,s]));if(a.kind===`condition`&&a.condition){let f=r.get(a.condition.fieldId)?.label??a.condition.fieldId,y=a.condition.operator,h=a.condition.compareMode===`field`&&a.condition.compareFieldId?r.get(a.condition.compareFieldId):void 0,_=h?h.label:a.condition.value,g=h?h.label:`"${_}"`;switch(y){case`isEmpty`:return`${f} is empty`;case`isNotEmpty`:return`${f} is provided`;case`isTrue`:return`${f} is checked`;case`isFalse`:return`${f} is unchecked`;case`equals`:return`${f} is ${g}`;case`notEquals`:return`${f} is not ${g}`;case`in`:return`${f} is one of [${_}]`;case`notIn`:return`${f} is none of [${_}]`;case`contains`:return`${f} contains ${g}`;case`notContains`:return`${f} does not contain ${g}`;case`startsWith`:return`${f} starts with ${g}`;case`endsWith`:return`${f} ends with ${g}`;case`gt`:return`${f} > ${_}`;case`gte`:return`${f} \u2265 ${_}`;case`lt`:return`${f} < ${_}`;case`lte`:return`${f} \u2264 ${_}`;case`between`:return`${f} between ${_}`;case`lengthGt`:return`${f} length > ${_}`;case`lengthLt`:return`${f} length < ${_}`;case`matchesRegex`:return`${f} matches /${_}/`}}let o=t.edges.filter(s=>s.toNodeId===i).map(s=>s.fromNodeId);if(o.length===0)return a.kind===`group`?`(Empty Group)`:a.kind===`effect`?`(Unwired Effect)`:`(Unwired Target)`;let u=o.map(s=>Ve(s,t,n));if(a.kind===`group`&&a.group){let s=u.length===1?u[0]:`(${u.join(` ${a.group.combinator} `)})`;return a.group.negate?`NOT ${s}`:s}return u.length===1?u[0]:u.join(` OR `)}function yn(i){return i.effectType===`required`?`make required`:i.effectType===`optional`?`make optional`:i.effectType===`disabled`?`disable`:i.effectType===`readonly`?`make read-only`:i.effectType===`hidden`?`hide`:i.effectType===`clearValue`?`clear value of`:i.effectType===`min`?`enforce min ${i.setValue??`0`} on`:i.effectType===`max`?`enforce max ${i.setValue??`0`} on`:i.effectType===`minLength`?`enforce min length ${i.setValue??`0`} on`:i.effectType===`maxLength`?`enforce max length ${i.setValue??`0`} on`:i.effectType===`pattern`?`enforce regex /${i.setValue??``}/ on`:i.effectType===`warning`?`warn ("${i.message||i.setValue||`Check value`}") on`:i.effectType===`customError`?`fail validation ("${i.message||i.setValue||`Invalid`}") on`:`set value to "${i.setValue??``}" on`}function ke(i,t){let e=t??Ne(i),n=new Map(i.fields.map(u=>[u.id,u])),a=new Map(i.nodes.map(u=>[u.id,u])),r=/* @__PURE__ */ new Map;for(let u of i.nodes)r.set(u.id,[]);for(let u of i.edges)a.has(u.fromNodeId)&&a.has(u.toNodeId)&&r.get(u.toNodeId).push(u.fromNodeId);let o=[];for(let u of i.edges){let s=a.get(u.fromNodeId),f=a.get(u.toNodeId);if(!s||s.kind!==`effect`||!s.effect||!f||f.kind!==`target`||!f.target)continue;let h=n.get(f.target.fieldId)?.label??f.target.fieldId,_=Ve(s.id,i),g=ot(s.id,a,r),w=/* @__PURE__ */ new Set;for(let E of g)E.condition?.fieldId&&w.add(E.condition.fieldId),E.condition?.compareMode===`field`&&E.condition.compareFieldId&&w.add(E.condition.compareFieldId);let R=Array.from(w),v=!!e.nodeStates[s.id]?.active,x=e.fieldStates[f.target.fieldId],T=s.effect.message?.trim()?` \u2014 "${s.effect.message.trim()}"`:``,B=s.effect.elseEffectType?` (else ${yn({effectType:s.effect.elseEffectType,setValue:s.effect.elseSetValue,message:s.effect.elseMessage})} ${h})`:``;o.push({id:`${s.id}__${f.id}`,effectNodeId:s.id,targetNodeId:f.id,targetFieldId:f.target.fieldId,targetFieldLabel:h,effectType:s.effect.effectType,conditionText:_,sentence:`When ${_}, ${yn(s.effect)} ${h}${B}${T}.`,active:v,drivingFieldIds:R,hasConflict:!!x?.conflict})}return o}function Sn(i,t){let e=t??Ne(i),n=[],a=new Map(i.fields.map(v=>[v.id,v])),r=new Map(i.nodes.map(v=>[v.id,v])),o=/* @__PURE__ */ new Map,u=/* @__PURE__ */ new Map;for(let v of i.nodes)o.set(v.id,[]),u.set(v.id,[]);for(let v of i.edges)r.has(v.fromNodeId)&&r.has(v.toNodeId)&&(o.get(v.toNodeId).push(v.fromNodeId),u.get(v.fromNodeId).push(v.toNodeId));let s=h(i.nodes,i.edges);s.hasCycle&&n.push({id:`diag-graph-cycle`,severity:`error`,kind:`graph-cycle`,title:`Graph cycle detected (${s.cycleNodes.length} blocks)`,detail:`Blocks ${s.cycleNodes.join(`, `)} form a circular wire loop and cannot evaluate cleanly.`,nodeIds:s.cycleNodes,fieldIds:[]});let f=/* @__PURE__ */ new Map,y=/* @__PURE__ */ new Map;for(let v of i.edges){let x=r.get(v.fromNodeId),T=r.get(v.toNodeId);if(!x||x.kind!==`effect`||!x.effect||!T||T.kind!==`target`||!T.target)continue;let B=T.target.fieldId,E=y.get(B)??[];E.push({effectType:x.effect.effectType,setValue:x.effect.setValue,effectNodeId:x.id,targetNodeId:T.id,active:!!e.nodeStates[x.id]?.active}),y.set(B,E);let F=ot(x.id,r,o);for(let q of F){let G=[q.condition?.fieldId,q.condition?.compareMode===`field`?q.condition.compareFieldId:void 0].filter(V=>!!V);for(let V of G)if(V===B){let W=a.get(V)?.label??V;n.push({id:`diag-self-${q.id}-${T.id}-${V}`,severity:`warning`,kind:`self-dependency`,title:`Self-referential rule on ${W}`,detail:`A condition reading "${W}" drives an "${x.effect.effectType}" effect on "${W}" itself.`,nodeIds:[q.id,x.id,T.id],fieldIds:[V]})}else f.has(V)||f.set(V,/* @__PURE__ */ new Set),f.get(V).add(B)}}let h$1=/* @__PURE__ */ new Set,_=/* @__PURE__ */ new Set,g=[],w=/* @__PURE__ */ new Set,R=v=>{h$1.add(v),_.add(v),g.push(v);for(let x of f.get(v)??[])if(_.has(x)){let T=g.indexOf(x),B=[...g.slice(T),x],E=[...B].slice(0,-1).sort().join(`|`);if(!w.has(E)){w.add(E);let F=B.map(q=>a.get(q)?.label??q);n.push({id:`diag-fcycle-${E}`,severity:`error`,kind:`field-cycle`,title:`Circular field dependency: ${F.join(` → `)}`,detail:`Fields form a mutually dependent loop (${F.join(` → `)}), causing ambiguous UI state.`,nodeIds:[],fieldIds:B.slice(0,-1)})}}else h$1.has(x)||R(x);g.pop(),_.delete(v)};for(let v of f.keys())h$1.has(v)||R(v);for(let[v,x]of y.entries()){let T=a.get(v)?.label??v,B=x.filter(I=>I.effectType===`required`),E=x.filter(I=>I.effectType===`hidden`),F=x.filter(I=>I.effectType===`disabled`);if(B.length>0&&E.length>0){let I=B.some(O=>O.active)&&E.some(O=>O.active);n.push({id:`diag-conflict-req-hidden-${v}`,severity:I?`error`:`warning`,kind:`contradiction`,title:I?`Active conflict on ${T}: Required + Hidden`:`Potential conflict on ${T}: Required vs Hidden`,detail:I?`"${T}" is simultaneously marked Required and Hidden under the current test values.`:`"${T}" has rules that can make it both Required and Hidden; verify conditions stay mutually exclusive.`,nodeIds:[...B,...E].flatMap(O=>[O.effectNodeId,O.targetNodeId]),fieldIds:[v]})}if(B.length>0&&F.length>0){let I=B.some(O=>O.active)&&F.some(O=>O.active);n.push({id:`diag-conflict-req-disabled-${v}`,severity:I?`error`:`warning`,kind:`contradiction`,title:I?`Active conflict on ${T}: Required + Disabled`:`Potential conflict on ${T}: Required vs Disabled`,detail:I?`"${T}" is simultaneously Required and Disabled under the current test values, blocking form submission.`:`"${T}" has both Required and Disabled effects targeting it.`,nodeIds:[...B,...F].flatMap(O=>[O.effectNodeId,O.targetNodeId]),fieldIds:[v]})}let q=x.filter(I=>I.active&&(I.effectType===`setValue`||I.effectType===`clearValue`));new Set(q.map(I=>I.effectType===`clearValue`?`__clear__`:String(I.setValue??``))).size>1&&n.push({id:`diag-conflict-value-${v}`,severity:`error`,kind:`contradiction`,title:`Conflicting value assignment on ${T}`,detail:`Multiple active rules assign incompatible values to "${T}" under the current test values.`,nodeIds:q.flatMap(I=>[I.effectNodeId,I.targetNodeId]),fieldIds:[v]});let V=a.get(v),W=x.filter(I=>I.effectType===`min`&&I.setValue!==void 0&&I.setValue.trim()!==``),U=x.filter(I=>I.effectType===`max`&&I.setValue!==void 0&&I.setValue.trim()!==``);if(W.length>0&&U.length>0)for(let I of W)for(let O of U){let ne=Ce(V,I.setValue.trim()),ae=Ce(V,O.setValue.trim());if(ne!==null&&ae!==null&&ne>ae){let re=I.active&&O.active;n.push({id:`diag-conflict-minmax-${v}-${I.effectNodeId}-${O.effectNodeId}`,severity:re?`error`:`warning`,kind:`contradiction`,title:re?`Impossible min/max range on ${T}`:`Potential min > max conflict on ${T}`,detail:`"${T}" has min (${I.setValue}) greater than max (${O.setValue}).`,nodeIds:[I.effectNodeId,O.effectNodeId,I.targetNodeId],fieldIds:[v]})}}let X=x.filter(I=>I.effectType===`minLength`&&I.setValue!==void 0&&I.setValue.trim()!==``),J=x.filter(I=>I.effectType===`maxLength`&&I.setValue!==void 0&&I.setValue.trim()!==``);if(X.length>0&&J.length>0)for(let I of X)for(let O of J){let ne=de(I.setValue.trim()),ae=de(O.setValue.trim());if(ne!==null&&ae!==null&&ne>ae){let re=I.active&&O.active;n.push({id:`diag-conflict-len-${v}-${I.effectNodeId}-${O.effectNodeId}`,severity:re?`error`:`warning`,kind:`contradiction`,title:re?`Impossible length range on ${T}`:`Potential minLength > maxLength conflict on ${T}`,detail:`"${T}" has minLength (${I.setValue}) greater than maxLength (${O.setValue}).`,nodeIds:[I.effectNodeId,O.effectNodeId,I.targetNodeId],fieldIds:[v]})}}}for(let v of i.nodes){let x=o.get(v.id)?.length??0,T=u.get(v.id)?.length??0;v.kind===`condition`&&T===0?n.push({id:`diag-orphan-${v.id}`,severity:`info`,kind:`unconnected`,title:`Unwired Condition block`,detail:`Condition "${Ve(v.id,i)}" is not wired to any Group or Effect.`,nodeIds:[v.id],fieldIds:v.condition?.fieldId?[v.condition.fieldId]:[]}):v.kind===`group`&&(x===0||T===0)?n.push({id:`diag-orphan-${v.id}`,severity:`info`,kind:`unconnected`,title:`Incomplete Logic Group`,detail:`Logic Group (${v.group?.combinator??`AND`}) needs both incoming Conditions and an outgoing Effect/Group wire.`,nodeIds:[v.id],fieldIds:[]}):v.kind===`effect`&&(x===0||T===0)?n.push({id:`diag-orphan-${v.id}`,severity:`info`,kind:`unconnected`,title:`Incomplete Effect block`,detail:`Effect (${v.effect?.effectType??`required`}) needs an incoming Condition/Group and an outgoing Target field wire.`,nodeIds:[v.id],fieldIds:[]}):v.kind===`target`&&x===0&&n.push({id:`diag-orphan-${v.id}`,severity:`info`,kind:`unconnected`,title:`Unwired Target Field block`,detail:`Target "${a.get(v.target?.fieldId??``)?.label??v.target?.fieldId??``}" has no incoming Effect wire.`,nodeIds:[v.id],fieldIds:v.target?.fieldId?[v.target.fieldId]:[]})}for(let v of i.nodes)if(v.kind===`condition`&&v.condition){let x=a.get(v.condition.fieldId);v.condition.fieldId&&!x&&n.push({id:`diag-unmapped-cond-${v.id}`,severity:`warning`,kind:`unmapped-field`,title:`Missing schema field "${v.condition.fieldId}"`,detail:`Condition block references "${v.condition.fieldId}", which is not in the current schema fields.`,nodeIds:[v.id],fieldIds:[v.condition.fieldId]}),v.condition.compareMode===`field`&&v.condition.compareFieldId&&!a.has(v.condition.compareFieldId)&&n.push({id:`diag-unmapped-cmp-${v.id}`,severity:`warning`,kind:`unmapped-field`,title:`Missing comparison field "${v.condition.compareFieldId}"`,detail:`Condition compares against "${v.condition.compareFieldId}", which is not in the current schema fields.`,nodeIds:[v.id],fieldIds:[v.condition.compareFieldId]}),x&&!hn(v.condition.operator,x.type)&&n.push({id:`diag-op-${v.id}`,severity:`warning`,kind:`invalid-operator`,title:`Incompatible operator "${v.condition.operator}" on ${x.label}`,detail:`Operator "${v.condition.operator}" is not valid for field type "${x.type}".`,nodeIds:[v.id],fieldIds:[x.id]}),v.condition.operator===`matchesRegex`&&v.condition.value&&!nt(v.condition.value)&&n.push({id:`diag-regex-${v.id}`,severity:`error`,kind:`invalid-regex`,title:`Invalid or unsafe regex pattern`,detail:`Regex /${v.condition.value}/ failed syntax or nested-quantifier safety validation.`,nodeIds:[v.id],fieldIds:v.condition.fieldId?[v.condition.fieldId]:[]})}else v.kind===`effect`&&v.effect?.effectType===`pattern`&&v.effect.setValue&&!nt(v.effect.setValue)?n.push({id:`diag-regex-${v.id}`,severity:`error`,kind:`invalid-regex`,title:`Invalid or unsafe pattern effect`,detail:`Regex /${v.effect.setValue}/ failed syntax or nested-quantifier safety validation.`,nodeIds:[v.id],fieldIds:[]}):v.kind===`target`&&v.target?.fieldId&&!a.has(v.target.fieldId)&&n.push({id:`diag-unmapped-tgt-${v.id}`,severity:`warning`,kind:`unmapped-field`,title:`Missing target field "${v.target.fieldId}"`,detail:`Target block references "${v.target.fieldId}", which is not in the current schema fields.`,nodeIds:[v.id],fieldIds:[v.target.fieldId]});return e.passLimitReached&&n.push({id:`diag-pass-limit`,severity:`warning`,kind:`pass-limit`,title:`Evaluation pass limit reached (oscillating setValue/clearValue rules)`,detail:`Rule propagation did not stabilize within ${Ct} passes. Check mutually triggering setValue/clearValue rules.`,nodeIds:[],fieldIds:[]}),n}function Tn(i,t,e){let n=ke(i,t),a=new Map(i.nodes.map(o=>[o.id,o])),r=new Map(i.fields.map(o=>[o.id,o]));return n.map(o=>{let u=a.get(o.effectNodeId),s=e.filter(h=>h.severity!==`info`&&(h.nodeIds.includes(o.effectNodeId)||h.nodeIds.includes(o.targetNodeId)||h.fieldIds.includes(o.targetFieldId))),f=i.edges.filter(h=>h.toNodeId===o.effectNodeId).map(h=>a.get(h.fromNodeId)).filter(h=>!!h),y=f.length===1&&f[0].kind===`condition`?f[0]:void 0;return k({id:o.id,effectNodeId:o.effectNodeId,targetNodeId:o.targetNodeId,conditionText:o.conditionText,drivingFields:o.drivingFieldIds.map(h=>r.get(h)?.label??h),effectType:o.effectType,effectValue:u?.effect?.setValue??``,targetFieldId:o.targetFieldId,targetFieldLabel:o.targetFieldLabel,message:u?.effect?.message??``,active:o.active,warningCount:s.length,warningText:s.map(h=>h.title).join(`; `),isSingleCondition:!!y,primaryConditionNodeId:y?.id,primaryFieldId:y?.condition?.fieldId,primaryOperator:y?.condition?.operator,primaryValue:y?.condition?.value??``,primaryCompareMode:y?.condition?.compareMode??`constant`,primaryCompareFieldId:y?.condition?.compareFieldId??``,enabled:u?.effect?.enabled!==!1,priority:u?.effect?.priority??100},u?.effect?.elseEffectType?{elseEffectType:u.effect.elseEffectType,elseEffectValue:u.effect.elseSetValue??``,elseMessage:u.effect.elseMessage??``}:{})})}function si(i){if(i.kind===`condition`)return 0}function En(i){let t=D(i.nodes,i.edges,{colGap:248,rowGap:138,startX:20,startY:20,fixedLayerFn:si}),e=1;for(let f of t)if(f.kind===`group`){let y=Math.round((f.x-20)/248);y>e&&(e=y)}let a=20+(t.some(f=>f.kind===`group`)?e+1:1)*248,r=a+248,o=t.map(f=>f.kind===`effect`&&f.x<a?l(k({},f),{x:a}):f.kind===`target`&&f.x<r?l(k({},f),{x:r}):f),u=/* @__PURE__ */ new Map;for(let f of o){let y=Math.round(f.x/20)*20,h=u.get(y)??[];h.push(f),u.set(y,h)}let s=/* @__PURE__ */ new Map;for(let f of u.values())f.sort((y,h)=>y.y-h.y),f.forEach((y,h)=>{s.set(y.id,l(k({},y),{y:Math.max(y.y,20+h*138)}))});return l(k({},i),{nodes:o.map(f=>s.get(f.id)??f)})}function _e(i){return JSON.stringify(i,null,2)}function we(i){let t=JSON.parse(i);if(!t||typeof t!=`object`)throw new Error(`Rules JSON must be an object.`);if(!Array.isArray(t.fields)||t.fields.length===0)throw new Error(`Rules JSON must include a non-empty "fields" array.`);if(!Array.isArray(t.nodes)||!Array.isArray(t.edges))throw new Error(`Rules JSON must include "nodes" and "edges" arrays.`);let e=t.fields.map((s,f)=>({id:String(s.id||s.name||`field_${f}`),name:String(s.name||s.id||`field_${f}`),label:String(s.label||ue(String(s.name||s.id||`field_${f}`))),type:s.type||`string`,format:s.format,required:!!s.required,enumValues:Array.isArray(s.enumValues)?s.enumValues.map(String):void 0,defaultValue:s.defaultValue,description:s.description})),n=e[0].id,a=t.nodes.map((s,f)=>({id:String(s.id||`node_${f}`),kind:s.kind||`condition`,x:typeof s.x==`number`&&Number.isFinite(s.x)?s.x:40+f%4*260,y:typeof s.y==`number`&&Number.isFinite(s.y)?s.y:40+Math.floor(f/4)*140,condition:s.kind===`condition`?k(k({fieldId:s.condition?.fieldId||n,operator:s.condition?.operator||`equals`,value:String(s.condition?.value??``)},s.condition?.compareMode?{compareMode:s.condition.compareMode}:{}),s.condition?.compareFieldId?{compareFieldId:s.condition.compareFieldId}:{}):s.condition,group:s.kind===`group`?{combinator:s.group?.combinator===`OR`?`OR`:`AND`,negate:!!s.group?.negate,label:s.group?.label}:s.group,effect:s.kind===`effect`?k(k(k(k(k(k(k({effectType:s.effect?.effectType||`required`,setValue:s.effect?.setValue!==void 0?String(s.effect.setValue):void 0,message:s.effect?.message},s.effect?.enabled!==void 0?{enabled:s.effect.enabled!==!1}:{}),typeof s.effect?.priority==`number`?{priority:s.effect.priority}:{}),s.effect?.onlyIfEmpty!==void 0?{onlyIfEmpty:!!s.effect.onlyIfEmpty}:{}),s.effect?.resetOnFalse!==void 0?{resetOnFalse:!!s.effect.resetOnFalse}:{}),s.effect?.elseEffectType?{elseEffectType:s.effect.elseEffectType}:{}),s.effect?.elseSetValue!==void 0?{elseSetValue:String(s.effect.elseSetValue)}:{}),s.effect?.elseMessage!==void 0?{elseMessage:String(s.effect.elseMessage)}:{}):s.effect,target:s.kind===`target`?{fieldId:s.target?.fieldId||n}:s.target})),r=t.edges.filter(s=>s&&typeof s.fromNodeId==`string`&&typeof s.toNodeId==`string`).map((s,f)=>({id:String(s.id||`edge_${f}`),fromNodeId:s.fromNodeId,toNodeId:s.toNodeId})),o=k(k({},oe(e)),t.testValues&&typeof t.testValues==`object`?t.testValues:{}),u=Array.isArray(t.scenarios)?t.scenarios.filter(s=>s&&typeof s==`object`).map((s,f)=>({id:String(s.id||`sc_${f+1}`),name:String(s.name||`Scenario ${f+1}`),values:s.values&&typeof s.values==`object`?k({},s.values):{}})):void 0;return k({version:1,name:String(t.name||`Imported Validation Rules`),fields:e,nodes:a,edges:r,testValues:o},u?.length?{scenarios:u}:{})}var He=[{id:`enterprise-checkout`,name:`Enterprise Checkout & Tax`,description:`Nested (OR + AND) rules across accountType, country & orderTotal driving required, hidden & disabled fields`,doc:{version:1,name:`Enterprise Checkout Rules`,fields:[{id:`accountType`,name:`accountType`,label:`Account Type`,type:`enum`,enumValues:[`personal`,`business`,`enterprise`],defaultValue:`enterprise`,required:!0},{id:`billingCountry`,name:`billingCountry`,label:`Billing Country`,type:`enum`,enumValues:[`US`,`DE`,`FR`,`UK`,`IN`],defaultValue:`DE`,required:!0},{id:`orderTotal`,name:`orderTotal`,label:`Order Total`,type:`number`,defaultValue:2500},{id:`taxExempt`,name:`taxExempt`,label:`Tax Exempt`,type:`boolean`,defaultValue:!1},{id:`vatNumber`,name:`vatNumber`,label:`VAT / Tax ID`,type:`string`,defaultValue:``},{id:`poNumber`,name:`poNumber`,label:`Purchase Order #`,type:`string`,defaultValue:``},{id:`promoCode`,name:`promoCode`,label:`Promo Code`,type:`string`,defaultValue:``}],nodes:[{id:`c1`,kind:`condition`,x:20,y:20,condition:{fieldId:`accountType`,operator:`in`,value:`business, enterprise`}},{id:`c2`,kind:`condition`,x:20,y:158,condition:{fieldId:`billingCountry`,operator:`in`,value:`DE, FR, UK`}},{id:`c3`,kind:`condition`,x:20,y:296,condition:{fieldId:`orderTotal`,operator:`gte`,value:`1000`}},{id:`c4`,kind:`condition`,x:20,y:434,condition:{fieldId:`taxExempt`,operator:`isTrue`,value:``}},{id:`c5`,kind:`condition`,x:20,y:572,condition:{fieldId:`accountType`,operator:`equals`,value:`enterprise`}},{id:`g_or`,kind:`group`,x:268,y:220,group:{combinator:`OR`,label:`EU or High Value`}},{id:`g_and`,kind:`group`,x:516,y:110,group:{combinator:`AND`,label:`VAT Mandate`}},{id:`e_req_vat`,kind:`effect`,x:764,y:110,effect:{effectType:`required`,message:`VAT ID required for EU or ≥ $1,000 B2B orders`}},{id:`e_dis_po`,kind:`effect`,x:516,y:434,effect:{effectType:`disabled`,message:`Purchase Order # locked when Tax Exempt is checked`}},{id:`e_hide_promo`,kind:`effect`,x:516,y:572,effect:{effectType:`hidden`,message:`Enterprise contracts use negotiated pricing instead of promos`}},{id:`t_vat`,kind:`target`,x:1012,y:110,target:{fieldId:`vatNumber`}},{id:`t_po`,kind:`target`,x:764,y:434,target:{fieldId:`poNumber`}},{id:`t_promo`,kind:`target`,x:764,y:572,target:{fieldId:`promoCode`}}],edges:[{id:`e1`,fromNodeId:`c2`,toNodeId:`g_or`},{id:`e2`,fromNodeId:`c3`,toNodeId:`g_or`},{id:`e3`,fromNodeId:`c1`,toNodeId:`g_and`},{id:`e4`,fromNodeId:`g_or`,toNodeId:`g_and`},{id:`e5`,fromNodeId:`g_and`,toNodeId:`e_req_vat`},{id:`e6`,fromNodeId:`e_req_vat`,toNodeId:`t_vat`},{id:`e7`,fromNodeId:`c4`,toNodeId:`e_dis_po`},{id:`e8`,fromNodeId:`e_dis_po`,toNodeId:`t_po`},{id:`e9`,fromNodeId:`c5`,toNodeId:`e_hide_promo`},{id:`e10`,fromNodeId:`e_hide_promo`,toNodeId:`t_promo`}],testValues:{accountType:`enterprise`,billingCountry:`DE`,orderTotal:2500,taxExempt:!1,vatNumber:``,poNumber:``,promoCode:``}}},{id:`account-tax-exempt`,name:`Account Current / Saving & Tax Exempt`,description:`billingCountry required when accountType = current; auto-set taxExempt = true when accountType = saving and orderTotal has value`,doc:{version:1,name:`Account Type Tax Rules`,fields:[{id:`accountType`,name:`accountType`,label:`Account Type`,type:`enum`,enumValues:[`current`,`saving`,`business`],defaultValue:`saving`,required:!0},{id:`billingCountry`,name:`billingCountry`,label:`Billing Country`,type:`string`,defaultValue:``},{id:`orderTotal`,name:`orderTotal`,label:`Order Total`,type:`number`,defaultValue:500},{id:`taxExempt`,name:`taxExempt`,label:`Tax Exempt`,type:`boolean`,defaultValue:!1}],nodes:[{id:`ac_c1`,kind:`condition`,x:20,y:20,condition:{fieldId:`accountType`,operator:`equals`,value:`current`}},{id:`ac_e1`,kind:`effect`,x:516,y:20,effect:{effectType:`required`,message:`Billing country is required for Current accounts`}},{id:`ac_t1`,kind:`target`,x:764,y:20,target:{fieldId:`billingCountry`}},{id:`ac_c2`,kind:`condition`,x:20,y:170,condition:{fieldId:`orderTotal`,operator:`isNotEmpty`,value:``}},{id:`ac_c3`,kind:`condition`,x:20,y:310,condition:{fieldId:`accountType`,operator:`equals`,value:`saving`}},{id:`ac_g1`,kind:`group`,x:268,y:235,group:{combinator:`AND`,label:`Saving + Order Total`}},{id:`ac_e2`,kind:`effect`,x:516,y:235,effect:{effectType:`setValue`,setValue:`true`,message:`Saving accounts with an order total are automatically marked tax exempt`}},{id:`ac_t2`,kind:`target`,x:764,y:235,target:{fieldId:`taxExempt`}}],edges:[{id:`ae1`,fromNodeId:`ac_c1`,toNodeId:`ac_e1`},{id:`ae2`,fromNodeId:`ac_e1`,toNodeId:`ac_t1`},{id:`ae3`,fromNodeId:`ac_c2`,toNodeId:`ac_g1`},{id:`ae4`,fromNodeId:`ac_c3`,toNodeId:`ac_g1`},{id:`ae5`,fromNodeId:`ac_g1`,toNodeId:`ac_e2`},{id:`ae6`,fromNodeId:`ac_e2`,toNodeId:`ac_t2`}],testValues:{accountType:`saving`,billingCountry:``,orderTotal:500,taxExempt:!1}}},{id:`conflict-cycle-demo`,name:`Conflict & Cycle Audit Demo`,description:`Pre-wired contradiction (Required + Hidden) and A → B → A field cycle to preview diagnostics`,doc:{version:1,name:`Conflict & Cycle Demo`,fields:[{id:`employmentType`,name:`employmentType`,label:`Employment Type`,type:`enum`,enumValues:[`full_time`,`contractor`,`intern`],defaultValue:`contractor`},{id:`requiresSecurityReview`,name:`requiresSecurityReview`,label:`Security Review`,type:`boolean`,defaultValue:!0},{id:`agencyName`,name:`agencyName`,label:`Agency Name`,type:`string`,defaultValue:``}],nodes:[{id:`c1`,kind:`condition`,x:28,y:28,condition:{fieldId:`employmentType`,operator:`equals`,value:`contractor`}},{id:`c2`,kind:`condition`,x:28,y:174,condition:{fieldId:`requiresSecurityReview`,operator:`isTrue`,value:``}},{id:`c3`,kind:`condition`,x:28,y:320,condition:{fieldId:`agencyName`,operator:`isEmpty`,value:``}},{id:`g1`,kind:`group`,x:304,y:96,group:{combinator:`AND`,label:`Contractor + Review`}},{id:`e1`,kind:`effect`,x:580,y:28,effect:{effectType:`required`,message:`Contractors must supply Agency Name`}},{id:`e2`,kind:`effect`,x:580,y:174,effect:{effectType:`hidden`,message:`Hide Agency Name during security review (contradicts Required!)`}},{id:`e3`,kind:`effect`,x:580,y:320,effect:{effectType:`disabled`,message:`Creates cycle Agency Name → Security Review → Agency Name`}},{id:`t1`,kind:`target`,x:856,y:96,target:{fieldId:`agencyName`}},{id:`t2`,kind:`target`,x:856,y:320,target:{fieldId:`requiresSecurityReview`}}],edges:[{id:`ed1`,fromNodeId:`c1`,toNodeId:`g1`},{id:`ed2`,fromNodeId:`c2`,toNodeId:`g1`},{id:`ed3`,fromNodeId:`c1`,toNodeId:`e1`},{id:`ed4`,fromNodeId:`g1`,toNodeId:`e2`},{id:`ed5`,fromNodeId:`e1`,toNodeId:`t1`},{id:`ed6`,fromNodeId:`e2`,toNodeId:`t1`},{id:`ed7`,fromNodeId:`c3`,toNodeId:`e3`},{id:`ed8`,fromNodeId:`e3`,toNodeId:`t2`}],testValues:{employmentType:`contractor`,requiresSecurityReview:!0,agencyName:``}}},{id:`order-line-items`,name:`Line Items, Cross-Field & Constraints`,description:`Showcases FormArray rows (items[*].qty → discountCode required), cross-field < check, min constraint, and saved test scenarios`,doc:{version:1,name:`Order Line-Item Rules`,fields:[{id:`startTotal`,name:`startTotal`,label:`Min Order Total`,type:`number`,defaultValue:100},{id:`endTotal`,name:`endTotal`,label:`Submitted Total`,type:`number`,defaultValue:80},{id:`promoCode`,name:`promoCode`,label:`Promo Code`,type:`string`,defaultValue:`SAVE10`},{id:`items[*].qty`,name:`items[*].qty`,label:`Line Qty`,type:`integer`,defaultValue:12},{id:`items[*].discountCode`,name:`items[*].discountCode`,label:`Row Discount Code`,type:`string`,defaultValue:``}],nodes:[{id:`li_c1`,kind:`condition`,x:20,y:20,condition:{fieldId:`endTotal`,operator:`lt`,value:``,compareMode:`field`,compareFieldId:`startTotal`}},{id:`li_e1`,kind:`effect`,x:516,y:20,effect:{effectType:`customError`,setValue:`Below min`,message:`Submitted Total cannot be less than Min Order Total`,enabled:!0,priority:50}},{id:`li_t1`,kind:`target`,x:764,y:20,target:{fieldId:`endTotal`}},{id:`li_c2`,kind:`condition`,x:20,y:170,condition:{fieldId:`promoCode`,operator:`isNotEmpty`,value:``}},{id:`li_e2`,kind:`effect`,x:516,y:170,effect:{effectType:`pattern`,setValue:`^[A-Z0-9-]{4,}$`,message:`Promo code must be 4+ uppercase characters`,enabled:!0,priority:100}},{id:`li_t2`,kind:`target`,x:764,y:170,target:{fieldId:`promoCode`}},{id:`li_c3`,kind:`condition`,x:20,y:320,condition:{fieldId:`items[*].qty`,operator:`gte`,value:`10`}},{id:`li_e3`,kind:`effect`,x:516,y:320,effect:{effectType:`required`,message:`Bulk orders (qty ≥ 10) require a row discount code`,enabled:!0,priority:100}},{id:`li_t3`,kind:`target`,x:764,y:320,target:{fieldId:`items[*].discountCode`}}],edges:[{id:`le1`,fromNodeId:`li_c1`,toNodeId:`li_e1`},{id:`le2`,fromNodeId:`li_e1`,toNodeId:`li_t1`},{id:`le3`,fromNodeId:`li_c2`,toNodeId:`li_e2`},{id:`le4`,fromNodeId:`li_e2`,toNodeId:`li_t2`},{id:`le5`,fromNodeId:`li_c3`,toNodeId:`li_e3`},{id:`le6`,fromNodeId:`li_e3`,toNodeId:`li_t3`}],testValues:{startTotal:100,endTotal:80,promoCode:`SAVE10`,"items[*].qty":12,"items[*].discountCode":``,items:[{qty:12,discountCode:``},{qty:2,discountCode:``}]},scenarios:[{id:`sc_failing`,name:`Under Minimum Total`,values:{startTotal:100,endTotal:80,promoCode:`bad`,"items[*].qty":12,"items[*].discountCode":``}},{id:`sc_valid`,name:`Valid Order`,values:{startTotal:100,endTotal:150,promoCode:`SAVE10`,"items[*].qty":4,"items[*].discountCode":``}}]}}];function St(i,t){let e=i.toLowerCase().replace(/[^a-z0-9]+/g,` `).trim(),n=null;for(let a of t){let r=[a.id,a.name,a.label].map(u=>u.toLowerCase().replace(/[^a-z0-9]+/g,` `).trim()).filter(Boolean),o=a.id.replace(/([a-z])([A-Z])/g,`$1 $2`).toLowerCase().trim();o&&r.push(o);for(let u of r)if(e.includes(u)){let s=u.length;(!n||s>n.score)&&(n={field:a,score:s})}}return n?.field}function di(i,t){let e=St(i,t);if(!e)return{ok:!1,error:`Could not match a driving field in "${i}".`};let n=e.type===`boolean`?`isTrue`:`equals`,a=``;if(/\bis\s+(?:not\s+empty|provided|present|filled)\b|\bhas\s+(?:a\s+)?value\b/i.test(i))n=`isNotEmpty`;else if(/\bis\s+(?:empty|blank|missing)\b/i.test(i))n=`isEmpty`;else if(/\bis\s+false\b/i.test(i))n=`isFalse`;else if(/\bis\s+true\b/i.test(i))n=`isTrue`;else{let s=i.match(/\bbetween\s+['"]?([^\s'"]+)['"]?\s+(?:and|to|\.\.)\s+['"]?([^\s'"]+)['"]?$/i)||i.match(/\bbetween\s+['"]?(.+?\.\..+?)['"]?$/i),f=i.match(/\blength\s*(>|>=|<|<=|is\s+(?:greater|more)\s+than|is\s+less\s+than)\s*(-?\d+)\s*$/i),y=i.match(/\bmatches(?:\s+regex)?\s+\/?(.+?)\/?$/i),h=i.match(/(?:\bis\s+not\s+one\s+of\b|\bnot\s+in\b|\bis\s+one\s+of\b|\bin\b)\s*\[?(.+?)\]?$/i),_=i.match(/(?:\bstarts\s+with\b|\bends\s+with\b|\bdoes\s+not\s+contain\b|\bdoesn't\s+contain\b|\bnot\s+contains?\b)\s*['"]?(.+?)['"]?$/i);if(s)n=`between`,a=s.length>=3&&s[2]?`${s[1].trim()}..${s[2].trim()}`:s[1].trim();else if(f){let g=f[1].toLowerCase();n=g.includes(`<`)||g.includes(`less`)?`lengthLt`:`lengthGt`,a=f[2].trim()}else if(y)n=`matchesRegex`,a=y[1].trim();else if(h)n=h[0].toLowerCase().includes(`not`)?`notIn`:`in`,a=h[1].replace(/\]$/,``).trim();else if(_){let g=_[0].toLowerCase();n=g.startsWith(`starts`)?`startsWith`:g.startsWith(`ends`)?`endsWith`:`notContains`,a=_[1].trim()}else{let g=i.match(/(?:\bdoes\s+not\s+equal\b|\bis\s+not\b|!=|<>|\bequals?\b|\bis\b|>=|<=|>|<|\bcontains?\b|=)\s*['"]?(.+?)['"]?$/i);if(g){let w=g[0].toLowerCase();a=g[1].trim(),w.startsWith(`does not`)||w.startsWith(`is not`)||w.startsWith(`!=`)||w.startsWith(`<>`)?n=`notEquals`:w.startsWith(`>=`)?n=`gte`:w.startsWith(`<=`)?n=`lte`:w.startsWith(`>`)?n=`gt`:w.startsWith(`<`)?n=`lt`:w.startsWith(`contain`)?n=`contains`:n=`equals`}}}let r=a?St(a,t):void 0,o=r&&r.id!==e.id?`field`:`constant`,u=o===`field`?r.id:void 0;return{ok:!0,cond:{sourceFieldId:e.id,operator:n,value:o===`field`?``:a,compareMode:o,compareFieldId:u}}}function Vn(i,t){let e=i.trim();if(!e)return{ok:!1,error:`Type a rule sentence first.`};if(t.length===0)return{ok:!1,error:`Add at least one schema field first.`};let n=e,a=e,r=e.match(/^(?:when|if)\s+(.+?)(?:\s+then\s+|,\s*)(.+)$/i),o=e.match(/^(.+?)\s+(?:when|if)\s+(.+)$/i);if(r)n=r[1],a=r[2];else if(o)a=o[1],n=o[2];else return{ok:!1,error:`Include "when" or "if" — e.g. "billingCountry is required when accountType is current".`};let u=n.replace(/(\bbetween\s+\S+)\s+and\s+(\S+)/gi,`$1..$2`),s=/\s+or\s+/i.test(u),f=s?`OR`:`AND`,y=u.split(s?/\s+or\s+/i:/\s+and\s+/i).map(v=>v.trim()).filter(Boolean),h=[];for(let v of y){let x=di(v,t);if(!x.ok)return{ok:!1,error:x.error};h.push(x.cond)}if(h.length===0)return{ok:!1,error:`Could not parse condition in "${n}".`};let _=h[0],g=St(a,t)??t.find(v=>v.id===_.sourceFieldId);if(!g)return{ok:!1,error:`Could not match a target field in "${a}".`};let w=`required`,R;if(/\b(?:read\s*-?\s*only|readonly)\b/i.test(a))w=`readonly`;else if(/\b(?:disabled?|locked)\b/i.test(a))w=`disabled`;else if(/\b(?:hidden|hide)\b/i.test(a))w=`hidden`;else if(/\boptional\b/i.test(a))w=`optional`;else if(/\b(?:clear|reset|empty)\b/i.test(a))w=`clearValue`;else if(/\b(?:warn(?:ing)?)\b/i.test(a))w=`warning`,R=a.replace(/^.*?\bwarn(?:ing)?\s*(?::|with)?\s*/i,``).trim()||`Check this field`;else if(/\b(?:error|fail|reject|invalid)\b/i.test(a))w=`customError`,R=a.replace(/^.*?(?:error|fail|reject|invalid)\s*(?::|with)?\s*/i,``).trim()||`Rule validation failed`;else if(/\bmin(?:imum)?\s*length\s*(?:=|is|of)?\s*(\d+)/i.test(a))w=`minLength`,R=a.match(/\bmin(?:imum)?\s*length\s*(?:=|is|of)?\s*(\d+)/i)?.[1]??`1`;else if(/\bmax(?:imum)?\s*length\s*(?:=|is|of)?\s*(\d+)/i.test(a))w=`maxLength`,R=a.match(/\bmax(?:imum)?\s*length\s*(?:=|is|of)?\s*(\d+)/i)?.[1]??`50`;else if(/\bmin(?:imum)?\s*(?:=|is|of)?\s*(-?\d+(?:\.\d+)?)/i.test(a))w=`min`,R=a.match(/\bmin(?:imum)?\s*(?:=|is|of)?\s*(-?\d+(?:\.\d+)?)/i)?.[1]??`0`;else if(/\bmax(?:imum)?\s*(?:=|is|of)?\s*(-?\d+(?:\.\d+)?)/i.test(a))w=`max`,R=a.match(/\bmax(?:imum)?\s*(?:=|is|of)?\s*(-?\d+(?:\.\d+)?)/i)?.[1]??`0`;else if(/\brequired?\b/i.test(a))w=`required`;else{let v=a.match(/(?:\bhas\s+value(?:\s+as|\s+of)?|\bset\s+(?:value\s+)?(?:to|=)|\bdefaults?\s+to|=|\bis)\s*['"]?(.+?)['"]?$/i);v&&(w=`setValue`,R=v[1].trim())}return{ok:!0,spec:l(k({sourceFieldId:_.sourceFieldId,operator:_.operator,value:_.value,compareMode:_.compareMode,compareFieldId:_.compareFieldId},h.length>1?{additionalConditions:h.slice(1),combinator:f}:{}),{effectType:w,setValue:R,targetFieldId:g.id})}}function Et(i,t,e){let n=i.nodes.reduce((w,R)=>Math.max(w,R.y),-110),a=i.nodes.length===0?28:n+138,r=[{sourceFieldId:t.sourceFieldId,operator:t.operator,value:t.value,compareMode:t.compareMode,compareFieldId:t.compareFieldId},...t.additionalConditions??[]],o=[],u=[],s=[];r.forEach((w,R)=>{let v=e();s.push(v),o.push({id:v,kind:`condition`,x:20,y:a+R*138,condition:k({fieldId:w.sourceFieldId,operator:w.operator,value:w.value},w.compareMode===`field`&&w.compareFieldId?{compareMode:`field`,compareFieldId:w.compareFieldId}:{})})});let f=e(),y=e(),h=a+Math.round((r.length-1)*138/2),_;if(r.length>1){_=e();let w=t.combinator??`AND`;o.push({id:_,kind:`group`,x:268,y:h,group:{combinator:w,label:`${w} (${r.length} rules)`}});for(let R of s)u.push({id:e(),fromNodeId:R,toNodeId:_});u.push({id:e(),fromNodeId:_,toNodeId:f})}else u.push({id:e(),fromNodeId:s[0],toNodeId:f});let g=[`setValue`,`min`,`max`,`minLength`,`maxLength`,`pattern`,`customError`,`warning`].includes(t.effectType);return o.push({id:f,kind:`effect`,x:516,y:h,effect:l(k({effectType:t.effectType},g?{setValue:t.setValue??``}:{}),{message:t.effectType===`customError`?t.message||t.setValue||`Rule failed`:t.effectType===`warning`?t.message||t.setValue||`Check value`:t.message??``,enabled:!0,priority:100})}),o.push({id:y,kind:`target`,x:764,y:h,target:{fieldId:t.targetFieldId}}),u.push({id:e(),fromNodeId:f,toNodeId:y}),{doc:l(k({},i),{nodes:[...i.nodes,...o],edges:[...i.edges,...u]}),ids:k({conditionId:s[0],effectId:f,targetId:y},_?{groupId:_}:{})}}function wn(i,t,e){let n=new Map(i.nodes.map(f=>[f.id,f]));if(!n.has(t))return{doc:i};let a=/* @__PURE__ */ new Set([t]),r=[t];for(;r.length>0;){let f=r.shift();for(let y of i.edges)y.toNodeId===f&&!a.has(y.fromNodeId)&&(a.add(y.fromNodeId),r.push(y.fromNodeId))}for(let f of i.edges)f.fromNodeId===t&&a.add(f.toNodeId);let o=/* @__PURE__ */ new Map,u=[];for(let f of a){let y=n.get(f);if(!y)continue;let h=e();o.set(f,h),u.push(l(k({},JSON.parse(JSON.stringify(y))),{id:h,y:y.y+138}))}let s=[];for(let f of i.edges)if(a.has(f.fromNodeId)&&a.has(f.toNodeId)){let y=o.get(f.fromNodeId),h=o.get(f.toNodeId);y&&h&&s.push({id:e(),fromNodeId:y,toNodeId:h})}return{doc:l(k({},i),{nodes:[...i.nodes,...u],edges:[...i.edges,...s]}),clonedEffectId:o.get(t)}}function vn(i){let t=ke(i),e=new Map(i.nodes.map(a=>[a.id,a])),n=/* @__PURE__ */ new Map;for(let a of t){let r=e.get(a.effectNodeId),o=`${a.effectNodeId}__${a.targetNodeId}`;n.set(o,{key:o,targetFieldId:a.targetFieldId,targetLabel:a.targetFieldLabel,effectType:a.effectType,setValue:r?.effect?.setValue??``,conditionText:a.conditionText,enabled:r?.effect?.enabled!==!1,priority:r?.effect?.priority??100,message:r?.effect?.message??``,sentence:a.sentence})}return n}function Rn(i,t){let e=[],n=new Map(i.fields.map(s=>[s.id,s])),a=new Map(t.fields.map(s=>[s.id,s]));for(let[s,f]of a){let y=n.get(s);if(!y){e.push({id:`fld-add-${s}`,scope:`field`,changeType:`added`,severity:f.required?`breaking`:`non-breaking`,target:s,title:`Added field "${f.label}"${f.required?` (required)`:``}`,detail:f.required?`New required field "${s}" (${f.type}) will reject older payloads that omit it.`:`New optional field "${s}" (${f.type}) added to schema.`});continue}y.type!==f.type&&e.push({id:`fld-type-${s}`,scope:`field`,changeType:`modified`,severity:`breaking`,target:s,title:`Changed type of "${f.label}": ${y.type} -> ${f.type}`,detail:`Field "${s}" type changed from ${y.type} to ${f.type}.`}),!y.required&&f.required?e.push({id:`fld-req-on-${s}`,scope:`field`,changeType:`modified`,severity:`breaking`,target:s,title:`"${f.label}" became baseline required`,detail:`Baseline required toggled from false to true on "${s}".`}):y.required&&!f.required&&e.push({id:`fld-req-off-${s}`,scope:`field`,changeType:`modified`,severity:`non-breaking`,target:s,title:`"${f.label}" became optional`,detail:`Baseline required relaxed from true to false on "${s}".`})}for(let[s,f]of n)a.has(s)||e.push({id:`fld-rem-${s}`,scope:`field`,changeType:`removed`,severity:`breaking`,target:s,title:`Removed field "${f.label}"`,detail:`Field "${s}" existed in baseline schema and was removed.`});let r=vn(i),o=vn(t),u=/* @__PURE__ */ new Set([`required`,`min`,`max`,`minLength`,`maxLength`,`pattern`,`customError`]);for(let[s,f]of o){let y=r.get(s);if(!y){let g=f.enabled&&u.has(f.effectType);e.push({id:`rule-add-${s}`,scope:`rule`,changeType:`added`,severity:g?`breaking`:`non-breaking`,target:f.targetFieldId,title:`Added ${f.effectType} rule on "${f.targetLabel}"`,detail:f.sentence});continue}let h=[],_=!1;y.conditionText!==f.conditionText&&(h.push(`Condition: "${y.conditionText}" -> "${f.conditionText}"`),_=!0),y.targetFieldId!==f.targetFieldId&&(h.push(`Target: ${y.targetFieldId} -> ${f.targetFieldId}`),_=!0),y.effectType!==f.effectType&&(h.push(`Effect: ${y.effectType} -> ${f.effectType}`),_=!0),y.setValue!==f.setValue&&(h.push(`Value/Constraint: "${y.setValue}" -> "${f.setValue}"`),(f.effectType===`min`&&Number(f.setValue)>Number(y.setValue)||f.effectType===`max`&&Number(f.setValue)<Number(y.setValue)||f.effectType===`pattern`||f.effectType===`customError`)&&(_=!0)),y.enabled!==f.enabled&&(h.push(`Enabled: ${y.enabled} -> ${f.enabled}`),f.enabled&&u.has(f.effectType)&&(_=!0)),y.priority!==f.priority&&h.push(`Priority: ${y.priority} -> ${f.priority}`),y.message!==f.message&&f.effectType===`customError`&&h.push(`Message: "${y.message}" -> "${f.message}"`),h.length>0&&e.push({id:`rule-mod-${s}`,scope:`rule`,changeType:`modified`,severity:_?`breaking`:`info`,target:f.targetFieldId,title:`Modified ${f.effectType} rule on "${f.targetLabel}"`,detail:h.join(` | `)})}for(let[s,f]of r)o.has(s)||e.push({id:`rule-rem-${s}`,scope:`rule`,changeType:`removed`,severity:f.enabled&&u.has(f.effectType)?`non-breaking`:`info`,target:f.targetFieldId,title:`Removed ${f.effectType} rule from "${f.targetLabel}"`,detail:f.sentence});return{baseName:i.name,targetName:t.name,breakingCount:e.filter(s=>s.severity===`breaking`).length,nonBreakingCount:e.filter(s=>s.severity===`non-breaking`).length,infoCount:e.filter(s=>s.severity===`info`).length,items:e}}var pi=(i,t)=>t.id;function mi(i,t){if(i&1){let e=gE();Qo(0,`input`,28),jf(`input`,function(a){Sl(e);let r=mE(2);return Nl(r.newFieldEnumCsv.set(a.target.value))}),nc()}if(i&2){let e=mE(2);Af(`value`,e.newFieldEnumCsv())}}function _i(i,t){if(i&1){let e=gE();Qo(0,`div`,4)(1,`div`,8)(2,`input`,9),jf(`input`,function(a){Sl(e);let r=mE();return Nl(r.newFieldName.set(a.target.value))}),nc(),Qo(3,`select`,10),jf(`change`,function(a){Sl(e);let r=mE();return Nl(r.newFieldType.set(a.target.value))}),Qo(4,`option`,11),GE(5,`string`),nc(),Qo(6,`option`,12),GE(7,`number`),nc(),Qo(8,`option`,13),GE(9,`integer`),nc(),Qo(10,`option`,14),GE(11,`decimal`),nc(),Qo(12,`option`,15),GE(13,`boolean`),nc(),Qo(14,`option`,16),GE(15,`enum`),nc(),Qo(16,`option`,17),GE(17,`date`),nc(),Qo(18,`option`,18),GE(19,`datetime`),nc(),Qo(20,`option`,19),GE(21,`time`),nc(),Qo(22,`option`,20),GE(23,`guid`),nc(),Qo(24,`option`,21),GE(25,`array`),nc(),Qo(26,`option`,22),GE(27,`object`),nc()()(),rE(28,mi,1,1,`input`,23),Qo(29,`label`,24)(30,`input`,25),jf(`change`,function(a){Sl(e);let r=mE();return Nl(r.newFieldRequired.set(a.target.checked))}),nc(),Qo(31,`span`),GE(32,`Always required`),nc()(),Qo(33,`div`,26)(34,`button`,27),jf(`click`,function(){Sl(e);let a=mE();return Nl(a.submitNewField())}),GE(35,`Add to Schema`),nc(),Qo(36,`button`,27),jf(`click`,function(){Sl(e);let a=mE();return Nl(a.addOpen.set(!1))}),GE(37,`Cancel`),nc()()()}if(i&2){let e=mE();py(2),Af(`value`,e.newFieldName()),py(),Af(`value`,e.newFieldType()),py(25),iE(e.newFieldType()===`enum`?28:-1),py(2),Af(`checked`,e.newFieldRequired())}}function gi(i,t){i&1&&(Qo(0,`em`,34),GE(1,`*`),nc())}function yi(i,t){if(i&1){let e=gE();Qo(0,`button`,42),jf(`click`,function(){Sl(e);let a=mE().$implicit,r=mE();return Nl(r.removeField.emit(a.id))}),Qo(1,`mat-icon`),GE(2,`close`),nc()()}}function vi(i,t){if(i&1&&(Qo(0,`span`,43),GE(1),nc()),i&2){let e=mE(2).$implicit;py(),ac(`enum(`,e.enumValues.length,`)`)}}function hi(i,t){i&1&&(Qo(0,`span`,44),GE(1,`Required`),nc())}function bi(i,t){i&1&&(Qo(0,`span`,45),GE(1,`Disabled`),nc())}function xi(i,t){i&1&&(Qo(0,`span`,45),GE(1,`Read-Only`),nc())}function Ci(i,t){i&1&&(Qo(0,`span`,46),GE(1,`Hidden`),nc())}function Si(i,t){i&1&&(Qo(0,`span`,44),GE(1,`Auto-Set`),nc())}function Ti(i,t){i&1&&(Qo(0,`span`,45),GE(1,`Warn`),nc())}function Ei(i,t){i&1&&(Qo(0,`span`,47),GE(1,`Conflict`),nc())}function Vi(i,t){if(i&1&&(Qo(0,`div`,37),rE(1,vi,2,1,`span`,43),rE(2,hi,2,0,`span`,44),rE(3,bi,2,0,`span`,45),rE(4,xi,2,0,`span`,45),rE(5,Ci,2,0,`span`,46),rE(6,Si,2,0,`span`,44),rE(7,Ti,2,0,`span`,45),rE(8,Ei,2,0,`span`,47),nc()),i&2){let e=mE().$implicit,n=KE(0);py(),iE(e.enumValues?.length?1:-1),py(),iE(n?.required?2:-1),py(),iE(n?.disabled?3:-1),py(),iE(n?.readonly?4:-1),py(),iE(n?.hidden?5:-1),py(),iE(n?.hasValueOverride?6:-1),py(),iE(n?.warnings?.length?7:-1),py(),iE(n?.conflict?8:-1)}}function wi(i,t){if(i&1){let e=gE();Qo(0,`input`,51),jf(`input`,function(a){Sl(e);let r=mE(3);return Nl(r.editEnumCsv.set(a.target.value))}),nc()}if(i&2){let e=mE(3);Af(`value`,e.editEnumCsv())}}function Ri(i,t){if(i&1){let e=gE();Qo(0,`div`,38)(1,`div`,8)(2,`input`,48),jf(`input`,function(a){Sl(e);let r=mE(2);return Nl(r.editLabel.set(a.target.value))}),nc(),Qo(3,`select`,49),jf(`change`,function(a){Sl(e);let r=mE(2);return Nl(r.editType.set(a.target.value))}),Qo(4,`option`,11),GE(5,`string`),nc(),Qo(6,`option`,12),GE(7,`number`),nc(),Qo(8,`option`,13),GE(9,`integer`),nc(),Qo(10,`option`,14),GE(11,`decimal`),nc(),Qo(12,`option`,15),GE(13,`boolean`),nc(),Qo(14,`option`,16),GE(15,`enum`),nc(),Qo(16,`option`,17),GE(17,`date`),nc(),Qo(18,`option`,18),GE(19,`datetime`),nc(),Qo(20,`option`,19),GE(21,`time`),nc(),Qo(22,`option`,20),GE(23,`guid`),nc(),Qo(24,`option`,21),GE(25,`array`),nc(),Qo(26,`option`,22),GE(27,`object`),nc()()(),rE(28,wi,1,1,`input`,50),Qo(29,`label`,24)(30,`input`,25),jf(`change`,function(a){Sl(e);let r=mE(2);return Nl(r.editRequired.set(a.target.checked))}),nc(),Qo(31,`span`),GE(32,`Always required`),nc()(),Qo(33,`div`,26)(34,`button`,27),jf(`click`,function(){Sl(e);let a=mE().$implicit,r=mE();return Nl(r.saveFieldEdit(a))}),GE(35,`Save`),nc(),Qo(36,`button`,27),jf(`click`,function(){Sl(e);let a=mE(2);return Nl(a.editingFieldId.set(null))}),GE(37,`Cancel`),nc()()()}if(i&2){let e=mE(2);py(2),Af(`value`,e.editLabel()),py(),Af(`value`,e.editType()),py(25),iE(e.editType()===`enum`?28:-1),py(2),Af(`checked`,e.editRequired())}}function Ni(i,t){if(i&1){let e=gE();sp(0),Qo(1,`div`,29),jf(`contextmenu`,function(a){let r=Sl(e).$implicit,o=mE();return Nl(o.fieldContextMenu.emit({event:a,field:r}))}),Qo(2,`div`,30)(3,`button`,31),jf(`click`,function(){let a=Sl(e).$implicit,r=mE();return Nl(r.fieldSelected.emit(a.id))}),Qo(4,`span`,32),GE(5),nc(),Qo(6,`span`,33),GE(7),rE(8,gi,2,0,`em`,34),nc()(),Qo(9,`button`,35),jf(`click`,function(){let a=Sl(e).$implicit,r=mE();return Nl(r.startEditField(a))}),Qo(10,`mat-icon`),GE(11,`edit`),nc()(),rE(12,yi,3,0,`button`,36),nc(),rE(13,Vi,9,8,`div`,37),rE(14,Ri,38,4,`div`,38),Qo(15,`div`,39)(16,`button`,40),jf(`click`,function(){let a=Sl(e).$implicit,r=mE();return Nl(r.addConditionForField.emit(a.id))}),GE(17,` + Condition `),nc(),Qo(18,`button`,41),jf(`click`,function(){let a=Sl(e).$implicit,r=mE();return Nl(r.addTargetForField.emit(a.id))}),GE(19,` + Target `),nc()()()}if(i&2){let e=t.$implicit,n=mE(),a=YE(n.fieldStates()[e.id]);py(),Wf(`selected`,n.selectedFieldId()===e.id)(`is-hidden`,a?.hidden)(`is-conflict`,a?.conflict),py(2),kf(`title`,e.label+` (`+e.name+`)`),py(2),Xf(e.type),py(),kf(`title`,e.name),py(),ac(` `,e.name),py(),iE(a?.required??e.required?8:-1),py(4),iE(n.fields().length>1?12:-1),py(),iE(e.enumValues?.length||a?.required||a?.disabled||a?.readonly||a?.hidden||a?.hasValueOverride||a?.warnings?.length||a?.conflict?13:-1),py(),iE(n.editingFieldId()===e.id?14:-1)}}function ki(i,t){i&1&&(Qo(0,`div`,7),GE(1,`No matching fields. Add a field or import JSON / Schema.`),nc())}var lt=class i{fields=DR.required();fieldStates=DR({});selectedFieldId=DR(null);fieldSelected=IR();addConditionForField=IR();addTargetForField=IR();createField=IR();updateField=IR();removeField=IR();fieldContextMenu=IR();filterQuery=$n$1(``);addOpen=$n$1(!1);newFieldName=$n$1(``);newFieldType=$n$1(`string`);newFieldEnumCsv=$n$1(``);newFieldRequired=$n$1(!1);editingFieldId=$n$1(null);editLabel=$n$1(``);editType=$n$1(`string`);editEnumCsv=$n$1(``);editRequired=$n$1(!1);filteredFields=DI(()=>{let t=this.filterQuery().trim().toLowerCase(),e=this.fields();return t?e.filter(n=>n.name.toLowerCase().includes(t)||n.label.toLowerCase().includes(t)||n.type.toLowerCase().includes(t)):e});submitNewField(){let t=this.newFieldName().trim();if(!t)return;let e=t.replace(/\s+/g,`_`),n=this.newFieldType(),a=n===`enum`?this.newFieldEnumCsv().split(`,`).map(r=>r.trim()).filter(Boolean):void 0;this.createField.emit({id:e,name:e,label:ue(e),type:n,required:this.newFieldRequired(),enumValues:a&&a.length>0?a:n===`enum`?[`optionA`,`optionB`]:void 0,defaultValue:n===`boolean`?!1:n===`number`||n===`integer`||n===`decimal`?0:n===`array`?[]:n===`object`?{}:a?.[0]??``}),this.newFieldName.set(``),this.newFieldEnumCsv.set(``),this.newFieldRequired.set(!1),this.addOpen.set(!1)}startEditField(t){if(this.editingFieldId()===t.id){this.editingFieldId.set(null);return}this.editingFieldId.set(t.id),this.editLabel.set(t.label),this.editType.set(t.type),this.editEnumCsv.set(t.enumValues?.join(`, `)??``),this.editRequired.set(!!t.required)}saveFieldEdit(t){let e=this.editType(),n=e===`enum`?this.editEnumCsv().split(`,`).map(a=>a.trim()).filter(Boolean):void 0;this.updateField.emit(l(k({},t),{label:this.editLabel().trim()||t.label,type:e,required:this.editRequired(),enumValues:n&&n.length>0?n:e===`enum`?[`optionA`,`optionB`]:void 0,defaultValue:e===`boolean`?!!t.defaultValue:e===`number`||e===`integer`||e===`decimal`?typeof t.defaultValue==`number`?t.defaultValue:0:n?.[0]??(typeof t.defaultValue==`string`?t.defaultValue:``)})),this.editingFieldId.set(null)}static ɵfac=function(e){return new(e||i)};static ɵcmp=Lv({type:i,selectors:[[`app-schema-field-panel`]],inputs:{fields:[1,`fields`],fieldStates:[1,`fieldStates`],selectedFieldId:[1,`selectedFieldId`]},outputs:{fieldSelected:`fieldSelected`,addConditionForField:`addConditionForField`,addTargetForField:`addTargetForField`,createField:`createField`,updateField:`updateField`,removeField:`removeField`,fieldContextMenu:`fieldContextMenu`},decls:13,vars:3,consts:[[1,`sfp-panel`],[1,`sfp-search-row`],[`type`,`search`,`placeholder`,`Filter fields…`,`aria-label`,`Filter schema fields`,1,`sfp-search-input`,3,`input`,`value`],[`type`,`button`,`aria-label`,`Add custom field`,`title`,`Add a new schema field`,1,`sfp-action-btn`,3,`click`],[1,`sfp-add-drawer`],[1,`sfp-list`],[1,`sfp-row`,3,`selected`,`is-hidden`,`is-conflict`],[1,`sfp-empty`],[1,`sfp-add-grid`],[`type`,`text`,`placeholder`,`fieldName or items[*].qty`,`aria-label`,`New field name`,3,`input`,`value`],[`aria-label`,`New field type`,3,`change`,`value`],[`value`,`string`],[`value`,`number`],[`value`,`integer`],[`value`,`decimal`],[`value`,`boolean`],[`value`,`enum`],[`value`,`date`],[`value`,`datetime`],[`value`,`time`],[`value`,`guid`],[`value`,`array`],[`value`,`object`],[`type`,`text`,`placeholder`,`Enum choices: basic, pro, enterprise`,`aria-label`,`Enum values comma separated`,1,`sfp-search-input`,3,`value`],[1,`sfp-check-line`],[`type`,`checkbox`,3,`change`,`checked`],[1,`sfp-add-actions`],[`type`,`button`,1,`sfp-action-btn`,3,`click`],[`type`,`text`,`placeholder`,`Enum choices: basic, pro, enterprise`,`aria-label`,`Enum values comma separated`,1,`sfp-search-input`,3,`input`,`value`],[1,`sfp-row`,3,`contextmenu`],[1,`sfp-row-head`],[`type`,`button`,1,`sfp-select-btn`,3,`click`],[1,`sfp-type-badge`],[1,`sfp-name`],[1,`sfp-req-star`],[`type`,`button`,`aria-label`,`Edit field`,`title`,`Edit field label, type & enum choices`,1,`sfp-action-btn`,3,`click`],[`type`,`button`,`aria-label`,`Remove field`,`title`,`Remove field from schema`,1,`sfp-action-btn`,`danger`],[1,`sfp-badges`],[1,`sfp-edit-box`],[1,`sfp-row-actions`],[`type`,`button`,`title`,`Add Condition block driven by this field`,1,`sfp-action-btn`,3,`click`],[`type`,`button`,`title`,`Add Target block affected by rules`,1,`sfp-action-btn`,3,`click`],[`type`,`button`,`aria-label`,`Remove field`,`title`,`Remove field from schema`,1,`sfp-action-btn`,`danger`,3,`click`],[1,`sfp-chip`],[1,`sfp-chip`,`req`],[1,`sfp-chip`,`dis`],[1,`sfp-chip`,`hid`],[1,`sfp-chip`,`conflict`],[`type`,`text`,`placeholder`,`Display label`,`aria-label`,`Edit field label`,3,`input`,`value`],[`aria-label`,`Edit field type`,3,`change`,`value`],[`type`,`text`,`placeholder`,`current, saving, business`,`aria-label`,`Edit enum values comma separated`,1,`sfp-search-input`,3,`value`],[`type`,`text`,`placeholder`,`current, saving, business`,`aria-label`,`Edit enum values comma separated`,1,`sfp-search-input`,3,`input`,`value`]],template:function(e,n){e&1&&(Qo(0,`div`,0)(1,`div`,1)(2,`input`,2),jf(`input`,function(r){return n.filterQuery.set(r.target.value)}),nc(),Qo(3,`button`,3),jf(`click`,function(){return n.addOpen.set(!n.addOpen())}),Qo(4,`mat-icon`),GE(5,`add`),nc(),Qo(6,`span`),GE(7,`Field`),nc()()(),rE(8,_i,38,4,`div`,4),Qo(9,`div`,5),cE(10,Ni,20,15,`div`,6,pi,!1,ki,2,0,`div`,7),nc()()),e&2&&(py(2),Af(`value`,n.filterQuery()),py(6),iE(n.addOpen()?8:-1),py(2),lE(n.filteredFields()))},dependencies:[Ue$1,Ge],styles:[`[_nghost-%COMP%]{display:flex;flex-direction:column;min-height:0;height:100%}.sfp-panel[_ngcontent-%COMP%]{display:flex;flex-direction:column;height:100%;min-height:0;background:var(--%NS%dt-surface)}.sfp-search-row[_ngcontent-%COMP%]{display:flex;align-items:center;gap:6px;padding:8px 10px;border-bottom:1px solid var(--%NS%dt-border);background:var(--%NS%dt-surface-header)}.sfp-search-input[_ngcontent-%COMP%]{flex:1 1 auto;min-width:0;min-height:30px;padding:4px 10px;border-radius:var(--%NS%dt-radius-pill);border:1px solid var(--%NS%dt-border);background:var(--%NS%dt-surface-2);color:var(--%NS%dt-text);font-family:var(--%NS%dt-font);font-size:var(--%NS%dt-font-xs)}.sfp-search-input[_ngcontent-%COMP%]:focus{outline:none;border-color:var(--%NS%dt-accent)}.sfp-add-drawer[_ngcontent-%COMP%]{display:flex;flex-direction:column;gap:6px;padding:8px 10px;border-bottom:1px solid var(--%NS%dt-border);background:var(--%NS%dt-surface-2)}.sfp-add-grid[_ngcontent-%COMP%]{display:grid;grid-template-columns:1fr 100px;gap:6px}.sfp-add-grid[_ngcontent-%COMP%]   input[_ngcontent-%COMP%], .sfp-add-grid[_ngcontent-%COMP%]   select[_ngcontent-%COMP%]{min-width:0;min-height:30px;padding:4px 8px;border-radius:var(--%NS%dt-radius-sm);border:1px solid var(--%NS%dt-border);background:var(--%NS%dt-surface);color:var(--%NS%dt-text);font-family:var(--%NS%dt-font);font-size:var(--%NS%dt-font-xs)}.sfp-add-actions[_ngcontent-%COMP%]{display:flex;align-items:center;gap:6px;flex-wrap:wrap}.sfp-edit-box[_ngcontent-%COMP%]{display:flex;flex-direction:column;gap:6px;padding:8px;border-radius:var(--%NS%dt-radius-sm);border:1px solid var(--%NS%dt-border);background:var(--%NS%dt-surface-2)}.sfp-check-line[_ngcontent-%COMP%]{display:inline-flex;align-items:center;gap:6px;font-size:var(--%NS%dt-font-xs);color:var(--%NS%dt-text);cursor:pointer}.sfp-list[_ngcontent-%COMP%]{flex:1 1 auto;min-height:0;overflow-y:auto;padding:6px;display:flex;flex-direction:column;gap:6px;background:var(--%NS%dt-surface-2)}.sfp-row[_ngcontent-%COMP%]{display:flex;flex-direction:column;gap:6px;padding:8px 10px;border-radius:var(--%NS%dt-radius-md);border:1px solid var(--%NS%dt-border);background:var(--%NS%dt-surface);color:var(--%NS%dt-text)}.sfp-row.selected[_ngcontent-%COMP%]{border-color:var(--%NS%dt-accent);box-shadow:0 0 0 1px var(--%NS%dt-focus-ring)}.sfp-row.is-hidden[_ngcontent-%COMP%]{border-style:dashed;background:var(--%NS%dt-surface-header)}.sfp-row.is-conflict[_ngcontent-%COMP%]{border-color:var(--%NS%dt-error)}.sfp-row-head[_ngcontent-%COMP%]{display:flex;align-items:center;gap:6px;min-width:0}.sfp-select-btn[_ngcontent-%COMP%]{flex:1 1 auto;min-width:0;display:flex;align-items:center;gap:6px;padding:0;border:0;background:transparent;color:inherit;font:inherit;text-align:left;cursor:pointer}@media(max-width:760px){.sfp-select-btn[_ngcontent-%COMP%]{min-height:var(--%NS%dt-touch-min)}}.sfp-type-badge[_ngcontent-%COMP%]{font-size:var(--%NS%dt-font-xs);font-weight:700;padding:1px 6px;border-radius:var(--%NS%dt-radius-xs);font-family:var(--%NS%dt-code-font);background:var(--%NS%dt-surface-2);border:1px solid var(--%NS%dt-border);color:var(--%NS%dt-text);flex-shrink:0}.sfp-name[_ngcontent-%COMP%]{flex:1 1 auto;min-width:0;font-size:var(--%NS%dt-font-xs);font-weight:600;font-family:var(--%NS%dt-code-font);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.sfp-req-star[_ngcontent-%COMP%]{color:var(--%NS%dt-diagram-req-star);font-style:normal;font-weight:700;margin-left:2px}.sfp-badges[_ngcontent-%COMP%]{display:flex;align-items:center;flex-wrap:wrap;gap:4px}.sfp-chip[_ngcontent-%COMP%]{font-size:var(--%NS%dt-font-xs);font-weight:700;padding:1px 6px;border-radius:var(--%NS%dt-radius-pill);border:1px solid var(--%NS%dt-border);background:var(--%NS%dt-surface-2);color:var(--%NS%dt-text-muted)}.sfp-chip.req[_ngcontent-%COMP%]{border-color:var(--%NS%dt-accent-border);background:var(--%NS%dt-accent-soft);color:var(--%NS%dt-accent-text)}.sfp-chip.dis[_ngcontent-%COMP%]{border-color:var(--%NS%dt-warning-border);background:var(--%NS%dt-warning-bg);color:var(--%NS%dt-warning)}.sfp-chip.hid[_ngcontent-%COMP%]{border-color:var(--%NS%dt-border-strong);background:var(--%NS%dt-surface-header);color:var(--%NS%dt-text-muted)}.sfp-chip.conflict[_ngcontent-%COMP%]{border-color:var(--%NS%dt-error-border);background:var(--%NS%dt-error-bg);color:var(--%NS%dt-error)}.sfp-row-actions[_ngcontent-%COMP%]{display:flex;align-items:center;flex-wrap:wrap;gap:4px}.sfp-action-btn[_ngcontent-%COMP%]{display:inline-flex;align-items:center;gap:3px;min-height:24px;padding:2px 8px;border-radius:var(--%NS%dt-radius-pill);border:1px solid var(--%NS%dt-border);background:var(--%NS%dt-surface-2);color:var(--%NS%dt-text);font-family:var(--%NS%dt-font);font-size:var(--%NS%dt-font-xs);font-weight:600;cursor:pointer}.sfp-action-btn[_ngcontent-%COMP%]   mat-icon[_ngcontent-%COMP%]{font-size:14px;width:14px;height:14px}.sfp-action-btn[_ngcontent-%COMP%]:hover{border-color:var(--%NS%dt-accent-border);background:var(--%NS%dt-accent-soft);color:var(--%NS%dt-accent-text)}.sfp-action-btn.danger[_ngcontent-%COMP%]:hover{border-color:var(--%NS%dt-error-border);background:var(--%NS%dt-error-bg);color:var(--%NS%dt-error)}@media(max-width:760px){.sfp-action-btn[_ngcontent-%COMP%]{min-height:var(--%NS%dt-touch-min)}}.sfp-empty[_ngcontent-%COMP%]{padding:20px 12px;text-align:center;font-size:var(--%NS%dt-font-xs);color:var(--%NS%dt-text-muted)}`]})};function L(i){return`'${(i??``).replace(/'/g,`''`)}'`}function Ie(i){return i.toLowerCase().replace(/[^a-z0-9]+/g,`-`).replace(/^-+|-+$/g,``)||`validation-rule-set`}function Vt(i,t,e=/* @__PURE__ */ new Set){if(e.has(i))return{kind:`unwired`};let n=new Set(e);n.add(i);let a=t.nodes.find(u=>u.id===i);if(!a)return{kind:`unwired`};if(a.kind===`condition`&&a.condition)return k({kind:`condition`,fieldId:a.condition.fieldId,operator:a.condition.operator,value:a.condition.value},a.condition.compareMode===`field`&&a.condition.compareFieldId?{compareMode:`field`,compareFieldId:a.condition.compareFieldId}:{});let o=t.edges.filter(u=>u.toNodeId===i).map(u=>u.fromNodeId).map(u=>Vt(u,t,n));return a.kind===`group`&&a.group?{kind:`group`,combinator:a.group.combinator,negate:!!a.group.negate,children:o}:o.length===1?o[0]:{kind:`group`,combinator:`OR`,negate:!1,children:o}}var st=/* @__PURE__ */ new Set([`setValue`,`min`,`max`,`minLength`,`maxLength`,`pattern`,`customError`,`warning`]);function Ii(i){let t=new Map(i.nodes.map(a=>[a.id,a])),e=new Map(i.fields.map(a=>[a.id,a])),n=[];for(let a of i.edges){let r=t.get(a.fromNodeId),o=t.get(a.toNodeId);if(!r||r.kind!==`effect`||!r.effect||!o||o.kind!==`target`||!o.target)continue;let u=Vt(r.id,i),s=Ve(r.id,i),f=e.get(o.target.fieldId)?.label??o.target.fieldId,y=r.effect.effectType,h=st.has(y)?r.effect.setValue??``:y===`clearValue`?``:null,_=r.effect.elseEffectType??null,g=_&&st.has(_)?r.effect.elseSetValue??``:_===`clearValue`?``:null,w=r.effect.elseMessage??null,R=typeof r.effect.priority==`number`&&Number.isFinite(r.effect.priority)?Math.round(r.effect.priority):100,v=r.effect.enabled!==!1;n.push({compiledId:`${r.id}__${o.id}`,targetFieldId:o.target.fieldId,effectType:y,effectValue:h,elseEffectType:_,elseEffectValue:g,elseEffectMessage:w,conditionExprJson:JSON.stringify(u),englishSummary:`When ${s} -> ${y}${h!==null?` (${h})`:``} ${f}`,effectMessage:r.effect.message??``,priority:R,isActive:v})}return n.sort((a,r)=>a.priority-r.priority||a.compiledId.localeCompare(r.compiledId)),n}function Nn(i){return i===`sqlserver`?`-- ============================================================================
-- Validation Rule Engine Schema (SQL Server / T-SQL)
-- Stores visual rule sets, Condition/Group/Effect/Target blocks, edges & compiled rules
-- ============================================================================
IF OBJECT_ID('dbo.vr_rule_sets', 'U') IS NULL
BEGIN
  CREATE TABLE dbo.vr_rule_sets (
    rule_set_key        NVARCHAR(120) NOT NULL PRIMARY KEY,
    name                NVARCHAR(200) NOT NULL,
    version             INT           NOT NULL DEFAULT 1,
    schema_fields_json  NVARCHAR(MAX) NOT NULL,
    scenarios_json      NVARCHAR(MAX) NULL,
    is_active           BIT           NOT NULL DEFAULT 1,
    created_at          DATETIME2     NOT NULL DEFAULT SYSUTCDATETIME(),
    updated_at          DATETIME2     NOT NULL DEFAULT SYSUTCDATETIME()
  );
END;

IF OBJECT_ID('dbo.vr_rule_blocks', 'U') IS NULL
BEGIN
  CREATE TABLE dbo.vr_rule_blocks (
    rule_set_key     NVARCHAR(120) NOT NULL,
    block_id         NVARCHAR(80)  NOT NULL,
    block_kind       NVARCHAR(20)  NOT NULL CHECK (block_kind IN ('condition', 'group', 'effect', 'target')),
    field_id         NVARCHAR(120) NULL,
    operator         NVARCHAR(40)  NULL,
    compare_value    NVARCHAR(MAX) NULL,
    compare_mode     NVARCHAR(20)  NULL CHECK (compare_mode IS NULL OR compare_mode IN ('constant', 'field')),
    compare_field_id NVARCHAR(120) NULL,
    combinator       NVARCHAR(10)  NULL CHECK (combinator IS NULL OR combinator IN ('AND', 'OR')),
    negate_flag      BIT           NOT NULL DEFAULT 0,
    effect_type      NVARCHAR(24)  NULL CHECK (effect_type IS NULL OR effect_type IN ('required', 'optional', 'disabled', 'readonly', 'hidden', 'setValue', 'clearValue', 'customError', 'warning', 'min', 'max', 'minLength', 'maxLength', 'pattern')),
    effect_value     NVARCHAR(MAX) NULL,
    effect_message   NVARCHAR(500) NULL,
    else_effect_type NVARCHAR(24)  NULL,
    else_effect_value NVARCHAR(MAX) NULL,
    else_effect_message NVARCHAR(500) NULL,
    is_enabled       BIT           NOT NULL DEFAULT 1,
    priority         INT           NOT NULL DEFAULT 100,
    only_if_empty    BIT           NOT NULL DEFAULT 0,
    reset_on_false   BIT           NOT NULL DEFAULT 0,
    label            NVARCHAR(200) NULL,
    pos_x            INT           NOT NULL DEFAULT 0,
    pos_y            INT           NOT NULL DEFAULT 0,
    CONSTRAINT PK_vr_rule_blocks PRIMARY KEY (rule_set_key, block_id),
    CONSTRAINT FK_vr_blocks_ruleset FOREIGN KEY (rule_set_key) REFERENCES dbo.vr_rule_sets (rule_set_key) ON DELETE CASCADE
  );
END;

IF OBJECT_ID('dbo.vr_rule_edges', 'U') IS NULL
BEGIN
  CREATE TABLE dbo.vr_rule_edges (
    rule_set_key   NVARCHAR(120) NOT NULL,
    edge_id        NVARCHAR(80)  NOT NULL,
    from_block_id  NVARCHAR(80)  NOT NULL,
    to_block_id    NVARCHAR(80)  NOT NULL,
    CONSTRAINT PK_vr_rule_edges PRIMARY KEY (rule_set_key, edge_id),
    CONSTRAINT FK_vr_edges_ruleset FOREIGN KEY (rule_set_key) REFERENCES dbo.vr_rule_sets (rule_set_key) ON DELETE CASCADE
  );
END;

IF OBJECT_ID('dbo.vr_compiled_rules', 'U') IS NULL
BEGIN
  CREATE TABLE dbo.vr_compiled_rules (
    rule_set_key         NVARCHAR(120) NOT NULL,
    compiled_rule_id     NVARCHAR(160) NOT NULL,
    target_field_id      NVARCHAR(120) NOT NULL,
    effect_type          NVARCHAR(24)  NOT NULL CHECK (effect_type IN ('required', 'optional', 'disabled', 'readonly', 'hidden', 'setValue', 'clearValue', 'customError', 'warning', 'min', 'max', 'minLength', 'maxLength', 'pattern')),
    effect_value         NVARCHAR(MAX) NULL,
    condition_expr_json  NVARCHAR(MAX) NOT NULL,
    english_summary      NVARCHAR(500) NOT NULL,
    effect_message       NVARCHAR(500) NULL,
    priority             INT           NOT NULL DEFAULT 100,
    is_active            BIT           NOT NULL DEFAULT 1,
    CONSTRAINT PK_vr_compiled_rules PRIMARY KEY (rule_set_key, compiled_rule_id),
    CONSTRAINT FK_vr_compiled_ruleset FOREIGN KEY (rule_set_key) REFERENCES dbo.vr_rule_sets (rule_set_key) ON DELETE CASCADE
  );
END;`:i===`postgresql`?`-- ============================================================================
-- Validation Rule Engine Schema (PostgreSQL)
-- Stores visual rule sets, Condition/Group/Effect/Target blocks, edges & compiled rules
-- ============================================================================
CREATE TABLE IF NOT EXISTS vr_rule_sets (
  rule_set_key        VARCHAR(120) PRIMARY KEY,
  name                VARCHAR(200) NOT NULL,
  version             INTEGER      NOT NULL DEFAULT 1,
  schema_fields_json  JSONB        NOT NULL,
  scenarios_json      JSONB,
  is_active           BOOLEAN      NOT NULL DEFAULT TRUE,
  created_at          TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  updated_at          TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS vr_rule_blocks (
  rule_set_key     VARCHAR(120) NOT NULL REFERENCES vr_rule_sets (rule_set_key) ON DELETE CASCADE,
  block_id         VARCHAR(80)  NOT NULL,
  block_kind       VARCHAR(20)  NOT NULL CHECK (block_kind IN ('condition', 'group', 'effect', 'target')),
  field_id         VARCHAR(120),
  operator         VARCHAR(40),
  compare_value    TEXT,
  compare_mode     VARCHAR(20)  CHECK (compare_mode IS NULL OR compare_mode IN ('constant', 'field')),
  compare_field_id VARCHAR(120),
  combinator       VARCHAR(10)  CHECK (combinator IS NULL OR combinator IN ('AND', 'OR')),
  negate_flag      BOOLEAN      NOT NULL DEFAULT FALSE,
  effect_type      VARCHAR(24)  CHECK (effect_type IS NULL OR effect_type IN ('required', 'optional', 'disabled', 'readonly', 'hidden', 'setValue', 'clearValue', 'customError', 'warning', 'min', 'max', 'minLength', 'maxLength', 'pattern')),
  effect_value     TEXT,
  effect_message   VARCHAR(500),
  else_effect_type VARCHAR(24),
  else_effect_value TEXT,
  else_effect_message VARCHAR(500),
  is_enabled       BOOLEAN      NOT NULL DEFAULT TRUE,
  priority         INTEGER      NOT NULL DEFAULT 100,
  only_if_empty    BOOLEAN      NOT NULL DEFAULT FALSE,
  reset_on_false   BOOLEAN      NOT NULL DEFAULT FALSE,
  label            VARCHAR(200),
  pos_x            INTEGER      NOT NULL DEFAULT 0,
  pos_y            INTEGER      NOT NULL DEFAULT 0,
  PRIMARY KEY (rule_set_key, block_id)
);

CREATE TABLE IF NOT EXISTS vr_rule_edges (
  rule_set_key   VARCHAR(120) NOT NULL REFERENCES vr_rule_sets (rule_set_key) ON DELETE CASCADE,
  edge_id        VARCHAR(80)  NOT NULL,
  from_block_id  VARCHAR(80)  NOT NULL,
  to_block_id    VARCHAR(80)  NOT NULL,
  PRIMARY KEY (rule_set_key, edge_id)
);

CREATE TABLE IF NOT EXISTS vr_compiled_rules (
  rule_set_key         VARCHAR(120) NOT NULL REFERENCES vr_rule_sets (rule_set_key) ON DELETE CASCADE,
  compiled_rule_id     VARCHAR(160) NOT NULL,
  target_field_id      VARCHAR(120) NOT NULL,
  effect_type          VARCHAR(24)  NOT NULL CHECK (effect_type IN ('required', 'optional', 'disabled', 'readonly', 'hidden', 'setValue', 'clearValue', 'customError', 'warning', 'min', 'max', 'minLength', 'maxLength', 'pattern')),
  effect_value         TEXT,
  condition_expr_json  JSONB        NOT NULL,
  english_summary      VARCHAR(500) NOT NULL,
  effect_message       VARCHAR(500),
  priority             INTEGER      NOT NULL DEFAULT 100,
  is_active            BOOLEAN      NOT NULL DEFAULT TRUE,
  PRIMARY KEY (rule_set_key, compiled_rule_id)
);`:`-- ============================================================================
-- Validation Rule Engine Schema (MySQL 8+)
-- Stores visual rule sets, Condition/Group/Effect/Target blocks, edges & compiled rules
-- ============================================================================
CREATE TABLE IF NOT EXISTS vr_rule_sets (
  rule_set_key        VARCHAR(120) NOT NULL PRIMARY KEY,
  name                VARCHAR(200) NOT NULL,
  version             INT          NOT NULL DEFAULT 1,
  schema_fields_json  JSON         NOT NULL,
  scenarios_json      JSON         NULL,
  is_active           TINYINT(1)   NOT NULL DEFAULT 1,
  created_at          DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at          DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3)
);

CREATE TABLE IF NOT EXISTS vr_rule_blocks (
  rule_set_key     VARCHAR(120) NOT NULL,
  block_id         VARCHAR(80)  NOT NULL,
  block_kind       VARCHAR(20)  NOT NULL,
  field_id         VARCHAR(120) NULL,
  operator         VARCHAR(40)  NULL,
  compare_value    TEXT         NULL,
  compare_mode     VARCHAR(20)  NULL,
  compare_field_id VARCHAR(120) NULL,
  combinator       VARCHAR(10)  NULL,
  negate_flag      TINYINT(1)   NOT NULL DEFAULT 0,
  effect_type      VARCHAR(24)  NULL,
  effect_value     TEXT         NULL,
  effect_message   VARCHAR(500) NULL,
  else_effect_type VARCHAR(24)  NULL,
  else_effect_value TEXT        NULL,
  else_effect_message VARCHAR(500) NULL,
  is_enabled       TINYINT(1)   NOT NULL DEFAULT 1,
  priority         INT          NOT NULL DEFAULT 100,
  only_if_empty    TINYINT(1)   NOT NULL DEFAULT 0,
  reset_on_false   TINYINT(1)   NOT NULL DEFAULT 0,
  label            VARCHAR(200) NULL,
  pos_x            INT          NOT NULL DEFAULT 0,
  pos_y            INT          NOT NULL DEFAULT 0,
  PRIMARY KEY (rule_set_key, block_id),
  CONSTRAINT fk_vr_blocks_ruleset FOREIGN KEY (rule_set_key) REFERENCES vr_rule_sets (rule_set_key) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS vr_rule_edges (
  rule_set_key   VARCHAR(120) NOT NULL,
  edge_id        VARCHAR(80)  NOT NULL,
  from_block_id  VARCHAR(80)  NOT NULL,
  to_block_id    VARCHAR(80)  NOT NULL,
  PRIMARY KEY (rule_set_key, edge_id),
  CONSTRAINT fk_vr_edges_ruleset FOREIGN KEY (rule_set_key) REFERENCES vr_rule_sets (rule_set_key) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS vr_compiled_rules (
  rule_set_key         VARCHAR(120) NOT NULL,
  compiled_rule_id     VARCHAR(160) NOT NULL,
  target_field_id      VARCHAR(120) NOT NULL,
  effect_type          VARCHAR(24)  NOT NULL,
  effect_value         TEXT         NULL,
  condition_expr_json  JSON         NOT NULL,
  english_summary      VARCHAR(500) NOT NULL,
  effect_message       VARCHAR(500) NULL,
  priority             INT          NOT NULL DEFAULT 100,
  is_active            TINYINT(1)   NOT NULL DEFAULT 1,
  PRIMARY KEY (rule_set_key, compiled_rule_id),
  CONSTRAINT fk_vr_compiled_ruleset FOREIGN KEY (rule_set_key) REFERENCES vr_rule_sets (rule_set_key) ON DELETE CASCADE
);`}function kn(i,t,e){let n=L(e),a=L(JSON.stringify(i.fields)),r=i.scenarios?.length?L(JSON.stringify(i.scenarios)):`NULL`,o=Ii(i),u=i.nodes.map(_=>{let g=_.condition?.fieldId??_.target?.fieldId??null,w=_.condition?.operator??null,R=_.condition?_.condition.value:null,v=_.condition?.compareMode??(_.kind===`condition`?`constant`:null),x=_.condition?.compareMode===`field`?_.condition.compareFieldId??null:null,T=_.group?.combinator??null,B=_.group?.negate?1:0,E=_.effect?.effectType??null,F=E&&st.has(E)?_.effect.setValue??``:E===`clearValue`?``:null,q=_.effect?.message??null,G=_.effect?.elseEffectType??null,V=G&&st.has(G)?_.effect.elseSetValue??``:G===`clearValue`?``:null,W=_.effect?.elseMessage??null,U=_.effect?.enabled===!1?0:1,X=typeof _.effect?.priority==`number`?Math.round(_.effect.priority):100,J=_.effect?.onlyIfEmpty?1:0,I=_.effect?.resetOnFalse?1:0,O=_.group?.label??null;return{id:_.id,kind:_.kind,fieldId:g,op:w,val:R,compareMode:v,compareFieldId:x,comb:T,neg:B,effType:E,effVal:F,effMsg:q,elseEffType:G,elseEffVal:V,elseEffMsg:W,isEnabled:U,priority:X,onlyIfEmpty:J,resetOnFalse:I,label:O,x:Math.round(_.x),y:Math.round(_.y)}});if(t===`sqlserver`){let _=u.map(v=>L(v.id)).join(`, `),g=i.edges.map(v=>L(v.id)).join(`, `),w=o.map(v=>L(v.compiledId)).join(`, `),R=[`-- ============================================================================`,`-- Dynamic Save / Update Query (INSERT + UPDATE via MERGE) for: ${i.name}`,`-- Nodes: ${i.nodes.length} | Wires: ${i.edges.length} | Compiled Rules: ${o.length}`,`-- ============================================================================`,`BEGIN TRANSACTION;`,``,`-- 1. Insert or update rule set metadata`,`MERGE INTO dbo.vr_rule_sets AS target`,`USING (VALUES (${n}, ${L(i.name)}, ${i.version}, ${a}, ${r})) AS src (rule_set_key, name, version, schema_fields_json, scenarios_json)`,`ON target.rule_set_key = src.rule_set_key`,`WHEN MATCHED THEN`,`  UPDATE SET name = src.name, version = target.version + 1, schema_fields_json = src.schema_fields_json, scenarios_json = src.scenarios_json, updated_at = SYSUTCDATETIME()`,`WHEN NOT MATCHED THEN`,`  INSERT (rule_set_key, name, version, schema_fields_json, scenarios_json) VALUES (src.rule_set_key, src.name, src.version, src.schema_fields_json, src.scenarios_json);`,``,`-- 2. Remove deleted edges / blocks / compiled rules for this rule set`,i.edges.length?`DELETE FROM dbo.vr_rule_edges WHERE rule_set_key = ${n} AND edge_id NOT IN (${g});`:`DELETE FROM dbo.vr_rule_edges WHERE rule_set_key = ${n};`,u.length?`DELETE FROM dbo.vr_rule_blocks WHERE rule_set_key = ${n} AND block_id NOT IN (${_});`:`DELETE FROM dbo.vr_rule_blocks WHERE rule_set_key = ${n};`,o.length?`DELETE FROM dbo.vr_compiled_rules WHERE rule_set_key = ${n} AND compiled_rule_id NOT IN (${w});`:`DELETE FROM dbo.vr_compiled_rules WHERE rule_set_key = ${n};`];if(u.length>0){R.push(``,`-- 3. Upsert visual blocks (Condition / Group / Effect / Target)`);let v=u.map(x=>`  (${n}, ${L(x.id)}, ${L(x.kind)}, ${x.fieldId?L(x.fieldId):`NULL`}, ${x.op?L(x.op):`NULL`}, ${x.val!==null?L(x.val):`NULL`}, ${x.compareMode?L(x.compareMode):`NULL`}, ${x.compareFieldId?L(x.compareFieldId):`NULL`}, ${x.comb?L(x.comb):`NULL`}, ${x.neg}, ${x.effType?L(x.effType):`NULL`}, ${x.effVal!==null?L(x.effVal):`NULL`}, ${x.effMsg?L(x.effMsg):`NULL`}, ${x.elseEffType?L(x.elseEffType):`NULL`}, ${x.elseEffVal!==null?L(x.elseEffVal):`NULL`}, ${x.elseEffMsg?L(x.elseEffMsg):`NULL`}, ${x.isEnabled}, ${x.priority}, ${x.onlyIfEmpty}, ${x.resetOnFalse}, ${x.label?L(x.label):`NULL`}, ${x.x}, ${x.y})`).join(`,
`);R.push(`MERGE INTO dbo.vr_rule_blocks AS target`,`USING (VALUES
${v}
) AS src (rule_set_key, block_id, block_kind, field_id, operator, compare_value, compare_mode, compare_field_id, combinator, negate_flag, effect_type, effect_value, effect_message, else_effect_type, else_effect_value, else_effect_message, is_enabled, priority, only_if_empty, reset_on_false, label, pos_x, pos_y)`,`ON target.rule_set_key = src.rule_set_key AND target.block_id = src.block_id`,`WHEN MATCHED THEN`,`  UPDATE SET block_kind = src.block_kind, field_id = src.field_id, operator = src.operator, compare_value = src.compare_value, compare_mode = src.compare_mode, compare_field_id = src.compare_field_id, combinator = src.combinator, negate_flag = src.negate_flag, effect_type = src.effect_type, effect_value = src.effect_value, effect_message = src.effect_message, else_effect_type = src.else_effect_type, else_effect_value = src.else_effect_value, else_effect_message = src.else_effect_message, is_enabled = src.is_enabled, priority = src.priority, only_if_empty = src.only_if_empty, reset_on_false = src.reset_on_false, label = src.label, pos_x = src.pos_x, pos_y = src.pos_y`,`WHEN NOT MATCHED THEN`,`  INSERT (rule_set_key, block_id, block_kind, field_id, operator, compare_value, compare_mode, compare_field_id, combinator, negate_flag, effect_type, effect_value, effect_message, else_effect_type, else_effect_value, else_effect_message, is_enabled, priority, only_if_empty, reset_on_false, label, pos_x, pos_y)`,`  VALUES (src.rule_set_key, src.block_id, src.block_kind, src.field_id, src.operator, src.compare_value, src.compare_mode, src.compare_field_id, src.combinator, src.negate_flag, src.effect_type, src.effect_value, src.effect_message, src.else_effect_type, src.else_effect_value, src.else_effect_message, src.is_enabled, src.priority, src.only_if_empty, src.reset_on_false, src.label, src.pos_x, src.pos_y);`)}if(i.edges.length>0){R.push(``,`-- 4. Upsert block connection wires`);let v=i.edges.map(x=>`  (${n}, ${L(x.id)}, ${L(x.fromNodeId)}, ${L(x.toNodeId)})`).join(`,
`);R.push(`MERGE INTO dbo.vr_rule_edges AS target`,`USING (VALUES
${v}
) AS src (rule_set_key, edge_id, from_block_id, to_block_id)`,`ON target.rule_set_key = src.rule_set_key AND target.edge_id = src.edge_id`,`WHEN MATCHED THEN`,`  UPDATE SET from_block_id = src.from_block_id, to_block_id = src.to_block_id`,`WHEN NOT MATCHED THEN`,`  INSERT (rule_set_key, edge_id, from_block_id, to_block_id) VALUES (src.rule_set_key, src.edge_id, src.from_block_id, src.to_block_id);`)}if(o.length>0){R.push(``,`-- 5. Upsert compiled runtime rules (for fast API/backend lookup)`);let v=o.map(x=>`  (${n}, ${L(x.compiledId)}, ${L(x.targetFieldId)}, ${L(x.effectType)}, ${x.effectValue!==null?L(x.effectValue):`NULL`}, ${L(x.conditionExprJson)}, ${L(x.englishSummary)}, ${x.effectMessage?L(x.effectMessage):`NULL`}, ${x.priority}, ${x.isActive?1:0})`).join(`,
`);R.push(`MERGE INTO dbo.vr_compiled_rules AS target`,`USING (VALUES
${v}
) AS src (rule_set_key, compiled_rule_id, target_field_id, effect_type, effect_value, condition_expr_json, english_summary, effect_message, priority, is_active)`,`ON target.rule_set_key = src.rule_set_key AND target.compiled_rule_id = src.compiled_rule_id`,`WHEN MATCHED THEN`,`  UPDATE SET target_field_id = src.target_field_id, effect_type = src.effect_type, effect_value = src.effect_value, condition_expr_json = src.condition_expr_json, english_summary = src.english_summary, effect_message = src.effect_message, priority = src.priority, is_active = src.is_active`,`WHEN NOT MATCHED THEN`,`  INSERT (rule_set_key, compiled_rule_id, target_field_id, effect_type, effect_value, condition_expr_json, english_summary, effect_message, priority, is_active)`,`  VALUES (src.rule_set_key, src.compiled_rule_id, src.target_field_id, src.effect_type, src.effect_value, src.condition_expr_json, src.english_summary, src.effect_message, src.priority, src.is_active);`)}return R.push(``,`COMMIT TRANSACTION;`,``,`-- Verify saved rules:`,`SELECT target_field_id, effect_type, effect_value, priority, is_active, english_summary, condition_expr_json FROM dbo.vr_compiled_rules WHERE rule_set_key = ${n} ORDER BY priority;`),R.join(`
`)}if(t===`postgresql`){let _=u.map(v=>L(v.id)).join(`, `),g=i.edges.map(v=>L(v.id)).join(`, `),w=o.map(v=>L(v.compiledId)).join(`, `),R=[`-- ============================================================================`,`-- Dynamic Save / Update Query (INSERT ... ON CONFLICT DO UPDATE) for: ${i.name}`,`-- Nodes: ${i.nodes.length} | Wires: ${i.edges.length} | Compiled Rules: ${o.length}`,`-- ============================================================================`,`BEGIN;`,``,`INSERT INTO vr_rule_sets (rule_set_key, name, version, schema_fields_json, scenarios_json)`,`VALUES (${n}, ${L(i.name)}, ${i.version}, ${a}::jsonb, ${r===`NULL`?`NULL`:`${r}::jsonb`})`,`ON CONFLICT (rule_set_key) DO UPDATE SET`,`  name = EXCLUDED.name,`,`  version = vr_rule_sets.version + 1,`,`  schema_fields_json = EXCLUDED.schema_fields_json,`,`  scenarios_json = EXCLUDED.scenarios_json,`,`  updated_at = NOW();`,``,i.edges.length?`DELETE FROM vr_rule_edges WHERE rule_set_key = ${n} AND edge_id NOT IN (${g});`:`DELETE FROM vr_rule_edges WHERE rule_set_key = ${n};`,u.length?`DELETE FROM vr_rule_blocks WHERE rule_set_key = ${n} AND block_id NOT IN (${_});`:`DELETE FROM vr_rule_blocks WHERE rule_set_key = ${n};`,o.length?`DELETE FROM vr_compiled_rules WHERE rule_set_key = ${n} AND compiled_rule_id NOT IN (${w});`:`DELETE FROM vr_compiled_rules WHERE rule_set_key = ${n};`];if(u.length>0){let v=u.map(x=>`  (${n}, ${L(x.id)}, ${L(x.kind)}, ${x.fieldId?L(x.fieldId):`NULL`}, ${x.op?L(x.op):`NULL`}, ${x.val!==null?L(x.val):`NULL`}, ${x.compareMode?L(x.compareMode):`NULL`}, ${x.compareFieldId?L(x.compareFieldId):`NULL`}, ${x.comb?L(x.comb):`NULL`}, ${x.neg?`TRUE`:`FALSE`}, ${x.effType?L(x.effType):`NULL`}, ${x.effVal!==null?L(x.effVal):`NULL`}, ${x.effMsg?L(x.effMsg):`NULL`}, ${x.elseEffType?L(x.elseEffType):`NULL`}, ${x.elseEffVal!==null?L(x.elseEffVal):`NULL`}, ${x.elseEffMsg?L(x.elseEffMsg):`NULL`}, ${x.isEnabled?`TRUE`:`FALSE`}, ${x.priority}, ${x.onlyIfEmpty?`TRUE`:`FALSE`}, ${x.resetOnFalse?`TRUE`:`FALSE`}, ${x.label?L(x.label):`NULL`}, ${x.x}, ${x.y})`).join(`,
`);R.push(``,`INSERT INTO vr_rule_blocks (rule_set_key, block_id, block_kind, field_id, operator, compare_value, compare_mode, compare_field_id, combinator, negate_flag, effect_type, effect_value, effect_message, else_effect_type, else_effect_value, else_effect_message, is_enabled, priority, only_if_empty, reset_on_false, label, pos_x, pos_y)`,`VALUES
${v}`,`ON CONFLICT (rule_set_key, block_id) DO UPDATE SET`,`  block_kind = EXCLUDED.block_kind, field_id = EXCLUDED.field_id, operator = EXCLUDED.operator,`,`  compare_value = EXCLUDED.compare_value, compare_mode = EXCLUDED.compare_mode, compare_field_id = EXCLUDED.compare_field_id,`,`  combinator = EXCLUDED.combinator, negate_flag = EXCLUDED.negate_flag, effect_type = EXCLUDED.effect_type,`,`  effect_value = EXCLUDED.effect_value, effect_message = EXCLUDED.effect_message,`,`  else_effect_type = EXCLUDED.else_effect_type, else_effect_value = EXCLUDED.else_effect_value, else_effect_message = EXCLUDED.else_effect_message,`,`  is_enabled = EXCLUDED.is_enabled,`,`  priority = EXCLUDED.priority, only_if_empty = EXCLUDED.only_if_empty, reset_on_false = EXCLUDED.reset_on_false,`,`  label = EXCLUDED.label, pos_x = EXCLUDED.pos_x, pos_y = EXCLUDED.pos_y;`)}if(i.edges.length>0){let v=i.edges.map(x=>`  (${n}, ${L(x.id)}, ${L(x.fromNodeId)}, ${L(x.toNodeId)})`).join(`,
`);R.push(``,`INSERT INTO vr_rule_edges (rule_set_key, edge_id, from_block_id, to_block_id)`,`VALUES
${v}`,`ON CONFLICT (rule_set_key, edge_id) DO UPDATE SET`,`  from_block_id = EXCLUDED.from_block_id, to_block_id = EXCLUDED.to_block_id;`)}if(o.length>0){let v=o.map(x=>`  (${n}, ${L(x.compiledId)}, ${L(x.targetFieldId)}, ${L(x.effectType)}, ${x.effectValue!==null?L(x.effectValue):`NULL`}, ${L(x.conditionExprJson)}::jsonb, ${L(x.englishSummary)}, ${x.effectMessage?L(x.effectMessage):`NULL`}, ${x.priority}, ${x.isActive?`TRUE`:`FALSE`})`).join(`,
`);R.push(``,`INSERT INTO vr_compiled_rules (rule_set_key, compiled_rule_id, target_field_id, effect_type, effect_value, condition_expr_json, english_summary, effect_message, priority, is_active)`,`VALUES
${v}`,`ON CONFLICT (rule_set_key, compiled_rule_id) DO UPDATE SET`,`  target_field_id = EXCLUDED.target_field_id, effect_type = EXCLUDED.effect_type, effect_value = EXCLUDED.effect_value,`,`  condition_expr_json = EXCLUDED.condition_expr_json, english_summary = EXCLUDED.english_summary,`,`  effect_message = EXCLUDED.effect_message, priority = EXCLUDED.priority, is_active = EXCLUDED.is_active;`)}return R.push(``,`COMMIT;`,``,`SELECT target_field_id, effect_type, effect_value, priority, is_active, english_summary, condition_expr_json FROM vr_compiled_rules WHERE rule_set_key = ${n} ORDER BY priority;`),R.join(`
`)}let s=u.map(_=>L(_.id)).join(`, `),f=i.edges.map(_=>L(_.id)).join(`, `),y=o.map(_=>L(_.compiledId)).join(`, `),h=[`-- ============================================================================`,`-- Dynamic Save / Update Query (INSERT ... ON DUPLICATE KEY UPDATE) for: ${i.name}`,`-- Nodes: ${i.nodes.length} | Wires: ${i.edges.length} | Compiled Rules: ${o.length}`,`-- ============================================================================`,`START TRANSACTION;`,``,`INSERT INTO vr_rule_sets (rule_set_key, name, version, schema_fields_json, scenarios_json)`,`VALUES (${n}, ${L(i.name)}, ${i.version}, ${a}, ${r})`,`ON DUPLICATE KEY UPDATE`,`  name = VALUES(name),`,`  version = version + 1,`,`  schema_fields_json = VALUES(schema_fields_json),`,`  scenarios_json = VALUES(scenarios_json);`,``,i.edges.length?`DELETE FROM vr_rule_edges WHERE rule_set_key = ${n} AND edge_id NOT IN (${f});`:`DELETE FROM vr_rule_edges WHERE rule_set_key = ${n};`,u.length?`DELETE FROM vr_rule_blocks WHERE rule_set_key = ${n} AND block_id NOT IN (${s});`:`DELETE FROM vr_rule_blocks WHERE rule_set_key = ${n};`,o.length?`DELETE FROM vr_compiled_rules WHERE rule_set_key = ${n} AND compiled_rule_id NOT IN (${y});`:`DELETE FROM vr_compiled_rules WHERE rule_set_key = ${n};`];if(u.length>0){let _=u.map(g=>`  (${n}, ${L(g.id)}, ${L(g.kind)}, ${g.fieldId?L(g.fieldId):`NULL`}, ${g.op?L(g.op):`NULL`}, ${g.val!==null?L(g.val):`NULL`}, ${g.compareMode?L(g.compareMode):`NULL`}, ${g.compareFieldId?L(g.compareFieldId):`NULL`}, ${g.comb?L(g.comb):`NULL`}, ${g.neg}, ${g.effType?L(g.effType):`NULL`}, ${g.effVal!==null?L(g.effVal):`NULL`}, ${g.effMsg?L(g.effMsg):`NULL`}, ${g.elseEffType?L(g.elseEffType):`NULL`}, ${g.elseEffVal!==null?L(g.elseEffVal):`NULL`}, ${g.elseEffMsg?L(g.elseEffMsg):`NULL`}, ${g.isEnabled}, ${g.priority}, ${g.onlyIfEmpty}, ${g.resetOnFalse}, ${g.label?L(g.label):`NULL`}, ${g.x}, ${g.y})`).join(`,
`);h.push(``,`INSERT INTO vr_rule_blocks (rule_set_key, block_id, block_kind, field_id, operator, compare_value, compare_mode, compare_field_id, combinator, negate_flag, effect_type, effect_value, effect_message, else_effect_type, else_effect_value, else_effect_message, is_enabled, priority, only_if_empty, reset_on_false, label, pos_x, pos_y)`,`VALUES
${_}`,`ON DUPLICATE KEY UPDATE`,`  block_kind = VALUES(block_kind), field_id = VALUES(field_id), operator = VALUES(operator),`,`  compare_value = VALUES(compare_value), compare_mode = VALUES(compare_mode), compare_field_id = VALUES(compare_field_id),`,`  combinator = VALUES(combinator), negate_flag = VALUES(negate_flag), effect_type = VALUES(effect_type),`,`  effect_value = VALUES(effect_value), effect_message = VALUES(effect_message),`,`  else_effect_type = VALUES(else_effect_type), else_effect_value = VALUES(else_effect_value), else_effect_message = VALUES(else_effect_message),`,`  is_enabled = VALUES(is_enabled),`,`  priority = VALUES(priority), only_if_empty = VALUES(only_if_empty), reset_on_false = VALUES(reset_on_false),`,`  label = VALUES(label), pos_x = VALUES(pos_x), pos_y = VALUES(pos_y);`)}if(i.edges.length>0){let _=i.edges.map(g=>`  (${n}, ${L(g.id)}, ${L(g.fromNodeId)}, ${L(g.toNodeId)})`).join(`,
`);h.push(``,`INSERT INTO vr_rule_edges (rule_set_key, edge_id, from_block_id, to_block_id)`,`VALUES
${_}`,`ON DUPLICATE KEY UPDATE`,`  from_block_id = VALUES(from_block_id), to_block_id = VALUES(to_block_id);`)}if(o.length>0){let _=o.map(g=>`  (${n}, ${L(g.compiledId)}, ${L(g.targetFieldId)}, ${L(g.effectType)}, ${g.effectValue!==null?L(g.effectValue):`NULL`}, ${L(g.conditionExprJson)}, ${L(g.englishSummary)}, ${g.effectMessage?L(g.effectMessage):`NULL`}, ${g.priority}, ${g.isActive?1:0})`).join(`,
`);h.push(``,`INSERT INTO vr_compiled_rules (rule_set_key, compiled_rule_id, target_field_id, effect_type, effect_value, condition_expr_json, english_summary, effect_message, priority, is_active)`,`VALUES
${_}`,`ON DUPLICATE KEY UPDATE`,`  target_field_id = VALUES(target_field_id), effect_type = VALUES(effect_type), effect_value = VALUES(effect_value),`,`  condition_expr_json = VALUES(condition_expr_json), english_summary = VALUES(english_summary),`,`  effect_message = VALUES(effect_message), priority = VALUES(priority), is_active = VALUES(is_active);`)}return h.push(``,`COMMIT;`,``,`SELECT target_field_id, effect_type, effect_value, priority, is_active, english_summary, condition_expr_json FROM vr_compiled_rules WHERE rule_set_key = ${n} ORDER BY priority;`),h.join(`
`)}function Fi(i,t){let e=L(t),n=L(`${t},secondary-rules`);return i===`sqlserver`?`-- ============================================================================
-- API Endpoint Stored Procedure (SQL Server / T-SQL)
-- Supports fetching ONE rule set, MULTIPLE comma-separated rule sets, or ALL active rule sets
-- ============================================================================
CREATE OR ALTER PROCEDURE dbo.usp_GetValidationRules
  @RuleSetKeys   NVARCHAR(MAX) = NULL, -- e.g. NULL (all), 'my-rule' (one), 'rule-1,rule-2' (multiple)
  @OnlyActive    BIT           = 1,
  @IncludeGraph  BIT           = 1
AS
BEGIN
  SET NOCOUNT ON;

  DECLARE @HasFilter BIT = CASE
    WHEN @RuleSetKeys IS NOT NULL AND LEN(LTRIM(RTRIM(@RuleSetKeys))) > 0 THEN 1
    ELSE 0
  END;

  CREATE TABLE #RequestedKeys (
    rule_set_key NVARCHAR(120) NOT NULL PRIMARY KEY
  );

  IF @HasFilter = 1
  BEGIN
    INSERT INTO #RequestedKeys (rule_set_key)
    SELECT DISTINCT LTRIM(RTRIM(value))
    FROM STRING_SPLIT(@RuleSetKeys, ',')
    WHERE LTRIM(RTRIM(value)) <> '';
  END;

  -- Result Set 1: Matching Rule Set Metadata (supports 1 or multiple rule sets)
  SELECT
    rs.rule_set_key,
    rs.name,
    rs.version,
    rs.schema_fields_json,
    rs.scenarios_json,
    rs.is_active,
    rs.created_at,
    rs.updated_at
  FROM dbo.vr_rule_sets AS rs
  WHERE (@OnlyActive = 0 OR rs.is_active = 1)
    AND (@HasFilter = 0 OR EXISTS (
      SELECT 1 FROM #RequestedKeys AS rk WHERE rk.rule_set_key = rs.rule_set_key
    ))
  ORDER BY rs.rule_set_key;

  -- Result Set 2: Compiled Rules for Runtime / API Evaluation
  SELECT
    cr.rule_set_key,
    cr.compiled_rule_id,
    cr.target_field_id,
    cr.effect_type,
    cr.effect_value,
    cr.condition_expr_json,
    cr.english_summary,
    cr.effect_message,
    cr.priority,
    cr.is_active
  FROM dbo.vr_compiled_rules AS cr
  INNER JOIN dbo.vr_rule_sets AS rs ON rs.rule_set_key = cr.rule_set_key
  WHERE cr.is_active = 1
    AND (@OnlyActive = 0 OR rs.is_active = 1)
    AND (@HasFilter = 0 OR EXISTS (
      SELECT 1 FROM #RequestedKeys AS rk WHERE rk.rule_set_key = cr.rule_set_key
    ))
  ORDER BY cr.rule_set_key, cr.priority;

  IF @IncludeGraph = 1
  BEGIN
    -- Result Set 3: Visual Designer Blocks (to reload graph in UI)
    SELECT
      rb.rule_set_key,
      rb.block_id,
      rb.block_kind,
      rb.field_id,
      rb.operator,
      rb.compare_value,
      rb.compare_mode,
      rb.compare_field_id,
      rb.combinator,
      rb.negate_flag,
      rb.effect_type,
      rb.effect_value,
      rb.effect_message,
      rb.else_effect_type,
      rb.else_effect_value,
      rb.else_effect_message,
      rb.is_enabled,
      rb.priority,
      rb.only_if_empty,
      rb.reset_on_false,
      rb.label,
      rb.pos_x,
      rb.pos_y
    FROM dbo.vr_rule_blocks AS rb
    INNER JOIN dbo.vr_rule_sets AS rs ON rs.rule_set_key = rb.rule_set_key
    WHERE (@OnlyActive = 0 OR rs.is_active = 1)
      AND (@HasFilter = 0 OR EXISTS (
        SELECT 1 FROM #RequestedKeys AS rk WHERE rk.rule_set_key = rb.rule_set_key
      ))
    ORDER BY rb.rule_set_key, rb.block_id;

    -- Result Set 4: Visual Connection Wires
    SELECT
      re.rule_set_key,
      re.edge_id,
      re.from_block_id,
      re.to_block_id
    FROM dbo.vr_rule_edges AS re
    INNER JOIN dbo.vr_rule_sets AS rs ON rs.rule_set_key = re.rule_set_key
    WHERE (@OnlyActive = 0 OR rs.is_active = 1)
      AND (@HasFilter = 0 OR EXISTS (
        SELECT 1 FROM #RequestedKeys AS rk WHERE rk.rule_set_key = re.rule_set_key
      ))
    ORDER BY re.rule_set_key, re.edge_id;
  END;
END;
GO

-- API Endpoint Call Examples:
-- 1) Fetch ONE rule set:
EXEC dbo.usp_GetValidationRules @RuleSetKeys = ${e}, @IncludeGraph = 1;
-- 2) Fetch MULTIPLE rule sets:
EXEC dbo.usp_GetValidationRules @RuleSetKeys = ${n}, @IncludeGraph = 0;
-- 3) Fetch ALL active rule sets:
EXEC dbo.usp_GetValidationRules @RuleSetKeys = NULL, @OnlyActive = 1, @IncludeGraph = 1;`:i===`postgresql`?`-- ============================================================================
-- API Endpoint Function (PostgreSQL)
-- Supports fetching ONE rule set, MULTIPLE rule sets (TEXT[]), or ALL active rule sets
-- Returns 1 structured row per matching rule set (ready for JSON API responses)
-- ============================================================================
CREATE OR REPLACE FUNCTION fn_get_validation_rules(
  p_rule_set_keys TEXT[]  DEFAULT NULL, -- NULL = all, ARRAY['key'] = one, ARRAY['k1','k2'] = multi
  p_only_active   BOOLEAN DEFAULT TRUE,
  p_include_graph BOOLEAN DEFAULT TRUE
)
RETURNS TABLE (
  rule_set_key        VARCHAR(120),
  name                VARCHAR(200),
  version             INTEGER,
  schema_fields_json  JSONB,
  is_active           BOOLEAN,
  updated_at          TIMESTAMPTZ,
  compiled_rules      JSONB,
  blocks              JSONB,
  edges               JSONB
)
LANGUAGE sql
STABLE
AS $$
  SELECT
    rs.rule_set_key,
    rs.name,
    rs.version,
    rs.schema_fields_json,
    rs.is_active,
    rs.updated_at,
    COALESCE((
      SELECT jsonb_agg(
        jsonb_build_object(
          'compiledRuleId', cr.compiled_rule_id,
          'targetFieldId', cr.target_field_id,
          'effectType', cr.effect_type,
          'effectValue', cr.effect_value,
          'conditionExpr', cr.condition_expr_json,
          'englishSummary', cr.english_summary,
          'effectMessage', cr.effect_message,
          'priority', cr.priority
        )
        ORDER BY cr.priority
      )
      FROM vr_compiled_rules cr
      WHERE cr.rule_set_key = rs.rule_set_key AND cr.is_active = TRUE
    ), '[]'::jsonb) AS compiled_rules,
    CASE WHEN p_include_graph THEN COALESCE((
      SELECT jsonb_agg(
        jsonb_build_object(
          'id', rb.block_id,
          'kind', rb.block_kind,
          'fieldId', rb.field_id,
          'operator', rb.operator,
          'value', rb.compare_value,
          'compareMode', rb.compare_mode,
          'compareFieldId', rb.compare_field_id,
          'combinator', rb.combinator,
          'negate', rb.negate_flag,
          'effectType', rb.effect_type,
          'setValue', rb.effect_value,
          'message', rb.effect_message,
          'elseEffectType', rb.else_effect_type,
          'elseSetValue', rb.else_effect_value,
          'elseMessage', rb.else_effect_message,
          'enabled', rb.is_enabled,
          'priority', rb.priority,
          'onlyIfEmpty', rb.only_if_empty,
          'resetOnFalse', rb.reset_on_false,
          'label', rb.label,
          'x', rb.pos_x,
          'y', rb.pos_y
        )
        ORDER BY rb.block_id
      )
      FROM vr_rule_blocks rb
      WHERE rb.rule_set_key = rs.rule_set_key
    ), '[]'::jsonb) ELSE '[]'::jsonb END AS blocks,
    CASE WHEN p_include_graph THEN COALESCE((
      SELECT jsonb_agg(
        jsonb_build_object(
          'id', re.edge_id,
          'fromNodeId', re.from_block_id,
          'toNodeId', re.to_block_id
        )
        ORDER BY re.edge_id
      )
      FROM vr_rule_edges re
      WHERE re.rule_set_key = rs.rule_set_key
    ), '[]'::jsonb) ELSE '[]'::jsonb END AS edges
  FROM vr_rule_sets rs
  WHERE (NOT p_only_active OR rs.is_active = TRUE)
    AND (p_rule_set_keys IS NULL OR cardinality(p_rule_set_keys) = 0 OR rs.rule_set_key = ANY(p_rule_set_keys))
  ORDER BY rs.rule_set_key;
$$;

-- API Endpoint Call Examples:
-- 1) Fetch ONE rule set:
SELECT * FROM fn_get_validation_rules(ARRAY[${e}], TRUE, TRUE);
-- 2) Fetch MULTIPLE rule sets:
SELECT * FROM fn_get_validation_rules(ARRAY[${e}, 'secondary-rules'], TRUE, FALSE);
-- 3) Fetch ALL active rule sets:
SELECT * FROM fn_get_validation_rules(NULL, TRUE, TRUE);`:`-- ============================================================================
-- API Endpoint Stored Procedure (MySQL 8+)
-- Supports fetching ONE rule set, MULTIPLE comma-separated rule sets, or ALL active rule sets
-- ============================================================================
DROP PROCEDURE IF EXISTS sp_get_validation_rules;
DELIMITER $$
CREATE PROCEDURE sp_get_validation_rules(
  IN p_rule_set_keys  TEXT,       -- NULL or '' = all, 'key' = one, 'key1,key2' = multiple
  IN p_only_active    TINYINT(1), -- 1 = active only, 0 = include inactive
  IN p_include_graph  TINYINT(1)  -- 1 = return blocks + edges too, 0 = metadata + compiled rules only
)
BEGIN
  DECLARE v_keys TEXT DEFAULT REPLACE(IFNULL(p_rule_set_keys, ''), ' ', '');
  DECLARE v_has_filter TINYINT(1) DEFAULT IF(CHAR_LENGTH(v_keys) > 0, 1, 0);

  -- Result Set 1: Matching Rule Set Metadata (supports 1 or multiple rule sets)
  SELECT
    rs.rule_set_key,
    rs.name,
    rs.version,
    rs.schema_fields_json,
    rs.is_active,
    rs.created_at,
    rs.updated_at
  FROM vr_rule_sets rs
  WHERE (p_only_active = 0 OR rs.is_active = 1)
    AND (v_has_filter = 0 OR FIND_IN_SET(rs.rule_set_key, v_keys) > 0)
  ORDER BY rs.rule_set_key;

  -- Result Set 2: Compiled Rules for Runtime / API Evaluation
  SELECT
    cr.rule_set_key,
    cr.compiled_rule_id,
    cr.target_field_id,
    cr.effect_type,
    cr.effect_value,
    cr.condition_expr_json,
    cr.english_summary,
    cr.effect_message,
    cr.priority
  FROM vr_compiled_rules cr
  INNER JOIN vr_rule_sets rs ON rs.rule_set_key = cr.rule_set_key
  WHERE cr.is_active = 1
    AND (p_only_active = 0 OR rs.is_active = 1)
    AND (v_has_filter = 0 OR FIND_IN_SET(cr.rule_set_key, v_keys) > 0)
  ORDER BY cr.rule_set_key, cr.priority;

  IF p_include_graph = 1 THEN
    -- Result Set 3: Visual Designer Blocks
    SELECT
      rb.rule_set_key,
      rb.block_id,
      rb.block_kind,
      rb.field_id,
      rb.operator,
      rb.compare_value,
      rb.compare_mode,
      rb.compare_field_id,
      rb.combinator,
      rb.negate_flag,
      rb.effect_type,
      rb.effect_value,
      rb.effect_message,
      rb.else_effect_type,
      rb.else_effect_value,
      rb.else_effect_message,
      rb.is_enabled,
      rb.priority,
      rb.only_if_empty,
      rb.reset_on_false,
      rb.label,
      rb.pos_x,
      rb.pos_y
    FROM vr_rule_blocks rb
    INNER JOIN vr_rule_sets rs ON rs.rule_set_key = rb.rule_set_key
    WHERE (p_only_active = 0 OR rs.is_active = 1)
      AND (v_has_filter = 0 OR FIND_IN_SET(rb.rule_set_key, v_keys) > 0)
    ORDER BY rb.rule_set_key, rb.block_id;

    -- Result Set 4: Visual Connection Wires
    SELECT
      re.rule_set_key,
      re.edge_id,
      re.from_block_id,
      re.to_block_id
    FROM vr_rule_edges re
    INNER JOIN vr_rule_sets rs ON rs.rule_set_key = re.rule_set_key
    WHERE (p_only_active = 0 OR rs.is_active = 1)
      AND (v_has_filter = 0 OR FIND_IN_SET(re.rule_set_key, v_keys) > 0)
    ORDER BY re.rule_set_key, re.edge_id;
  END IF;
END$$
DELIMITER ;

-- API Endpoint Call Examples:
-- 1) Fetch ONE rule set:
CALL sp_get_validation_rules(${e}, 1, 1);
-- 2) Fetch MULTIPLE rule sets:
CALL sp_get_validation_rules(${n}, 1, 0);
-- 3) Fetch ALL active rule sets:
CALL sp_get_validation_rules(NULL, 1, 1);`}function Fn(i,t){let e=(t.ruleSetKey||Ie(i.name)).trim();Ne(i);return t.mode===`ddl`?Nn(t.dialect):t.mode===`upsert`?kn(i,t.dialect,e):t.mode===`sp`?Fi(t.dialect,e):`${Nn(t.dialect)}

${kn(i,t.dialect,e)}`}function Ln(i,t){let e=(t?.serviceName||`DynamicValidationRuleService`).replace(/[^a-zA-Z0-9_]/g,``)||`DynamicValidationRuleService`,n=t?.includePresetRules!==!1,a=`DEFAULT_VALIDATION_RULE_SET`;return`import {
  AfterContentInit,
  ChangeDetectorRef,
  DestroyRef,
  Directive,
  ElementRef,
  forwardRef,
  Injectable,
  Input,
  OnChanges,
  Optional,
  Renderer2,
  signal,
  SimpleChanges,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  AbstractControl,
  FormArray,
  FormGroup,
  NG_VALIDATORS,
  NgForm,
  ValidationErrors,
  Validator,
  ValidatorFn,
  Validators,
} from '@angular/forms';

export type RuleFieldType =
  | 'string'
  | 'number'
  | 'integer'
  | 'decimal'
  | 'boolean'
  | 'enum'
  | 'date'
  | 'datetime'
  | 'time'
  | 'guid'
  | 'array'
  | 'object';
export type RuleOperator =
  | 'equals' | 'notEquals' | 'in' | 'notIn' | 'contains' | 'notContains' | 'startsWith' | 'endsWith'
  | 'gt' | 'gte' | 'lt' | 'lte' | 'between' | 'lengthGt' | 'lengthLt'
  | 'isEmpty' | 'isNotEmpty' | 'isTrue' | 'isFalse' | 'matchesRegex';
export type RuleEffectKind =
  | 'required' | 'optional' | 'disabled' | 'readonly' | 'hidden' | 'setValue' | 'clearValue'
  | 'customError' | 'warning' | 'min' | 'max' | 'minLength' | 'maxLength' | 'pattern';
export type ValidationBlockKind = 'condition' | 'group' | 'effect' | 'target';
export type ValidationErrorKind = 'required' | 'min' | 'max' | 'minLength' | 'maxLength' | 'pattern' | 'customError';

export interface RuleFieldDef {
  id: string;
  name: string;
  label: string;
  type: RuleFieldType;
  format?: string;
  required?: boolean;
  enumValues?: string[];
  defaultValue?: unknown;
  description?: string;
}

export interface ValidationBlockNode {
  id: string;
  kind: ValidationBlockKind;
  x: number;
  y: number;
  condition?: { fieldId: string; operator: RuleOperator; value: string; compareMode?: 'constant' | 'field'; compareFieldId?: string };
  group?: { combinator: 'AND' | 'OR'; negate?: boolean; label?: string };
  effect?: {
    effectType: RuleEffectKind;
    setValue?: string;
    message?: string;
    enabled?: boolean;
    priority?: number;
    onlyIfEmpty?: boolean;
    resetOnFalse?: boolean;
    elseEffectType?: RuleEffectKind;
    elseSetValue?: string;
    elseMessage?: string;
  };
  target?: { fieldId: string };
}

export interface ValidationEdge {
  id: string;
  fromNodeId: string;
  toNodeId: string;
}

export interface ValidationRuleDocument {
  version: number;
  name: string;
  fields: RuleFieldDef[];
  nodes: ValidationBlockNode[];
  edges: ValidationEdge[];
  testValues?: Record<string, unknown>;
}

export interface ValidationModelError {
  field: string;
  label: string;
  kind: ValidationErrorKind;
  message: string;
  rowIndex?: number;
}

export interface ValidationModelResult {
  isValid: boolean;
  errors: ValidationModelError[];
  byField: Record<string, ValidationModelError[]>;
  fieldStates: Record<string, FieldRuleState>;
  assignedValues: Record<string, unknown>;
  arrayRowStates?: Record<string, Array<Record<string, FieldRuleState>>>;
}

export interface FieldRuleState {
  fieldId: string;
  required: boolean;
  disabled: boolean;
  readonly: boolean;
  hidden: boolean;
  hasValueOverride: boolean;
  assignedValue?: unknown;
  onlyIfEmpty?: boolean;
  resetOnFalse?: boolean;
  minValue?: number;
  maxValue?: number;
  minBound?: string;
  maxBound?: string;
  minLength?: number;
  maxLength?: number;
  requiredMessage?: string;
  minMessage?: string;
  maxMessage?: string;
  minLengthMessage?: string;
  maxLengthMessage?: string;
  patternMessage?: string;
  otherLabel?: string;
  pattern?: string;
  patterns?: Array<{ regex: string; message?: string }>;
  customErrors: string[];
  warnings: string[];
  validationErrors?: string[];
  structuredErrors?: Array<{ kind: ValidationErrorKind; message: string }>;
  messages: string[];
  conflict: boolean;
}

export interface RuleEvaluationResult {
  nodeStates: Record<string, boolean>;
  fieldStates: Record<string, FieldRuleState>;
  arrayRowStates?: Record<string, Array<Record<string, FieldRuleState>>>;
  hiddenFields: Record<string, boolean>;
  requiredFields: Record<string, boolean>;
  disabledFields: Record<string, boolean>;
  readonlyFields: Record<string, boolean>;
  assignedValues: Record<string, unknown>;
  messages: Record<string, string[]>;
  warnings: Record<string, string[]>;
  passLimitReached?: boolean;
}
${n?`
/** Exported rule graph ready to load or seed from your API/DB */
export const ${a}: ValidationRuleDocument = ${_e(i)};
`:``}
const MAX_EVAL_PASSES = 6;
const MAX_REGEX_LENGTH = 512;

const OPERATOR_ALLOWED_TYPES: Partial<Record<RuleOperator, RuleFieldType[]>> = {
  in: ['string', 'enum', 'number', 'integer', 'decimal', 'date', 'datetime', 'time', 'guid', 'array'],
  notIn: ['string', 'enum', 'number', 'integer', 'decimal', 'date', 'datetime', 'time', 'guid', 'array'],
  contains: ['string', 'enum', 'guid', 'array', 'object'],
  notContains: ['string', 'enum', 'guid', 'array', 'object'],
  startsWith: ['string', 'enum', 'guid'],
  endsWith: ['string', 'enum', 'guid'],
  gt: ['number', 'integer', 'decimal', 'date', 'datetime', 'time'],
  gte: ['number', 'integer', 'decimal', 'date', 'datetime', 'time'],
  lt: ['number', 'integer', 'decimal', 'date', 'datetime', 'time'],
  lte: ['number', 'integer', 'decimal', 'date', 'datetime', 'time'],
  between: ['number', 'integer', 'decimal', 'date', 'datetime', 'time'],
  lengthGt: ['string', 'guid', 'array'],
  lengthLt: ['string', 'guid', 'array'],
  isTrue: ['boolean'],
  isFalse: ['boolean'],
  matchesRegex: ['string', 'guid'],
};

function isOperatorCompatible(op: RuleOperator, fieldType?: RuleFieldType): boolean {
  if (!fieldType) return true;
  const allowed = OPERATOR_ALLOWED_TYPES[op];
  return !allowed || allowed.includes(fieldType);
}

function isSafeRegexPattern(pattern: string): boolean {
  if (typeof pattern !== 'string' || pattern.length === 0 || pattern.length > MAX_REGEX_LENGTH) return false;
  let inCharClass = false;
  const groupHasQuantifier: boolean[] = [];
  for (let i = 0; i < pattern.length; i++) {
    const ch = pattern[i];
    if (ch === '\\\\') { i++; continue; }
    if (ch === '[' && !inCharClass) { inCharClass = true; continue; }
    if (ch === ']' && inCharClass) { inCharClass = false; continue; }
    if (inCharClass) continue;
    if (ch === '(') { groupHasQuantifier.push(false); continue; }
    if (ch === ')') {
      const innerHadQuant = groupHasQuantifier.pop() ?? false;
      const next = pattern[i + 1] ?? '';
      const hasOuterQuant = next === '+' || next === '*' || next === '{';
      if (hasOuterQuant) {
        if (innerHadQuant) return false;
        if (groupHasQuantifier.length > 0) groupHasQuantifier[groupHasQuantifier.length - 1] = true;
      }
      continue;
    }
    if ((ch === '+' || ch === '*' || ch === '{') && groupHasQuantifier.length > 0) {
      groupHasQuantifier[groupHasQuantifier.length - 1] = true;
    }
  }
  try {
    new RegExp(pattern);
    return true;
  } catch {
    return false;
  }
}

function parseLocaleNumber(val: unknown): number | null {
  if (typeof val === 'number') return Number.isFinite(val) ? val : null;
  if (typeof val !== 'string') return null;
  let s = val.trim().replace(/[\\s\\u00A0\\u202F']/g, '');
  if (!s) return null;
  const signMatch = /^[+-]/.exec(s);
  const sign = signMatch ? signMatch[0] : '';
  if (sign) s = s.slice(1);
  if (!s) return null;

  const lastDot = s.lastIndexOf('.');
  const lastComma = s.lastIndexOf(',');
  if (lastDot !== -1 && lastComma !== -1) {
    s = lastComma > lastDot ? s.replace(/\\./g, '').replace(',', '.') : s.replace(/,/g, '');
  } else if (lastComma !== -1) {
    const commas = (s.match(/,/g) || []).length;
    if (commas > 1) {
      if (!/^\\d{1,3}(,\\d{3})+$/.test(s)) return null;
      s = s.replace(/,/g, '');
    } else if (/^[1-9]\\d{0,2},\\d{3}$/.test(s)) {
      s = s.replace(',', '');
    } else {
      s = s.replace(',', '.');
    }
  } else if (lastDot !== -1) {
    const dots = (s.match(/\\./g) || []).length;
    if (dots > 1) {
      if (!/^\\d{1,3}(\\.\\d{3})+$/.test(s)) return null;
      s = s.replace(/\\./g, '');
    }
  }
  if (!/^(?:\\d+\\.?\\d*|\\.\\d+)(?:[eE][+-]?\\d+)?$/.test(s)) return null;
  const n = Number(sign + s);
  return Number.isFinite(n) ? n : null;
}

function parseDateYmdMs(val: unknown): number | null {
  if (val instanceof Date) {
    if (Number.isNaN(val.getTime())) return null;
    if (
      val.getUTCHours() === 0 && val.getUTCMinutes() === 0 && val.getUTCSeconds() === 0 &&
      val.getUTCMilliseconds() === 0 && (val.getHours() !== 0 || val.getMinutes() !== 0)
    ) {
      return Date.UTC(val.getUTCFullYear(), val.getUTCMonth(), val.getUTCDate());
    }
    return Date.UTC(val.getFullYear(), val.getMonth(), val.getDate());
  }
  if (typeof val !== 'string') return null;
  const s = val.trim();
  const m = /^(\\d{4})-(\\d{2})-(\\d{2})(?:$|[T\\s])/.exec(s);
  if (!m) return null;
  const y = Number(m[1]), mo = Number(m[2]), d = Number(m[3]);
  if (mo < 1 || mo > 12 || d < 1 || d > 31) return null;
  const dt = new Date(Date.UTC(y, mo - 1, d));
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== mo - 1 || dt.getUTCDate() !== d) return null;
  return dt.getTime();
}

function parseDateTimeMs(val: unknown): number | null {
  if (val instanceof Date) return Number.isNaN(val.getTime()) ? null : val.getTime();
  if (typeof val !== 'string') return null;
  const s = val.trim();
  if (!s) return null;
  if (/^\\d{4}-\\d{2}-\\d{2}$/.test(s)) return parseDateYmdMs(s);
  const iso = /^(\\d{4})-(\\d{2})-(\\d{2})(?:T|\\s)(\\d{2}):(\\d{2})(?::(\\d{2})(?:\\.(\\d{1,9}))?)?(Z|[+-]\\d{2}:?\\d{2})?$/.exec(s);
  if (!iso || parseDateYmdMs(\`\${iso[1]}-\${iso[2]}-\${iso[3]}\`) === null) return null;
  const hh = Number(iso[4]), mm = Number(iso[5]), ss = Number(iso[6] ?? '0');
  if (hh > 23 || mm > 59 || ss > 59) return null;
  const parsed = Date.parse(s.includes(' ') ? s.replace(' ', 'T') : s);
  return Number.isFinite(parsed) ? parsed : null;
}

function parseTimeMs(val: unknown): number | null {
  if (val instanceof Date) {
    return Number.isNaN(val.getTime())
      ? null
      : ((val.getHours() * 60 + val.getMinutes()) * 60 + val.getSeconds()) * 1000 + val.getMilliseconds();
  }
  if (typeof val !== 'string') return null;
  const s = val.trim();
  const bare = /^(\\d{2}):(\\d{2})(?::(\\d{2})(?:\\.(\\d{1,3})\\d*)?)?$/.exec(s);
  const iso = /^(?:\\d{4}-\\d{2}-\\d{2}(?:T|\\s))(\\d{2}):(\\d{2})(?::(\\d{2})(?:\\.(\\d{1,3})\\d*)?)?(?:Z|[+-]\\d{2}:?\\d{2})?$/.exec(s);
  const m = bare ?? iso;
  if (!m) return null;
  const hh = Number(m[1]), mm = Number(m[2]), ss = Number(m[3] ?? '0'), ms = Number((m[4] ?? '0').padEnd(3, '0'));
  if (hh > 23 || mm > 59 || ss > 59) return null;
  return ((hh * 60 + mm) * 60 + ss) * 1000 + ms;
}

function parseBooleanConstant(val: unknown): boolean | null {
  if (typeof val === 'boolean') return val;
  if (typeof val === 'number') return val === 1 ? true : val === 0 ? false : null;
  if (typeof val !== 'string') return null;
  const t = val.trim().toLowerCase();
  if (t === 'true' || t === '1' || t === 'yes' || t === 'on') return true;
  if (t === 'false' || t === '0' || t === 'no' || t === 'off') return false;
  return null;
}

function normalizeGuidValue(val: unknown): string | null {
  if (typeof val !== 'string') return null;
  const cleaned = val.trim().replace(/^[{(\\s]+|[})\\s]+$/g, '');
  if (!cleaned) return null;
  if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(cleaned)) return cleaned.toLowerCase();
  if (/^[0-9a-f]{32}$/i.test(cleaned)) {
    const h = cleaned.toLowerCase();
    return \`\${h.slice(0, 8)}-\${h.slice(8, 12)}-\${h.slice(12, 16)}-\${h.slice(16, 20)}-\${h.slice(20)}\`;
  }
  return null;
}

function parseListConstant(raw: string): string[] {
  const s = (raw ?? '').trim();
  if (!s) return [];
  if (s.startsWith('[') && s.endsWith(']')) {
    try {
      const parsed = JSON.parse(s);
      if (Array.isArray(parsed)) return parsed.map(x => String(x).trim()).filter(Boolean);
    } catch { /* fallback */ }
  }
  const items: string[] = [];
  let cur = '';
  let quote: string | null = null;
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if ((ch === '"' || ch === "'") && s[i - 1] !== '\\\\') {
      if (quote === ch) quote = null;
      else if (!quote) quote = ch;
      else cur += ch;
      continue;
    }
    if (!quote && (ch === ',' || ch === ';' || ch === '|')) {
      if (cur.trim()) items.push(cur.trim());
      cur = '';
      continue;
    }
    cur += ch;
  }
  if (cur.trim()) items.push(cur.trim());
  return items;
}

function normalizeArrayItems(val: unknown): unknown[] {
  if (val === undefined || val === null || val === -1 || val === '-1') return [];
  if (Array.isArray(val)) return val.filter(v => v !== -1 && v !== '-1');
  if (typeof val === 'string') {
    const t = val.trim();
    if (!t) return [];
    if (t.startsWith('[') && t.endsWith(']')) {
      try {
        const parsed = JSON.parse(t);
        if (Array.isArray(parsed)) return parsed.filter(v => v !== -1 && v !== '-1');
      } catch { /* fallback */ }
    }
    return parseListConstant(t).filter(v => v !== '-1');
  }
  return [val];
}

function isEmptyValue(val: unknown, fieldType?: RuleFieldType): boolean {
  if (val === undefined || val === null) return true;
  if (fieldType === 'boolean') {
    if (typeof val === 'boolean') return false;
    if (typeof val === 'string') return val.trim() === '';
    return typeof val === 'number' ? !Number.isFinite(val) : false;
  }
  if (fieldType === 'number' || fieldType === 'integer' || fieldType === 'decimal') {
    if (typeof val === 'number') return !Number.isFinite(val);
    if (typeof val === 'string') return val.trim() === '';
    return false;
  }
  if (fieldType === 'array' || Array.isArray(val)) return normalizeArrayItems(val).length === 0;
  if (fieldType === 'object') {
    if (typeof val === 'string') return val.trim() === '' || val.trim() === '{}';
    if (typeof val === 'object' && !(val instanceof Date)) return Object.keys(val as object).length === 0;
  }
  if (val instanceof Date) return Number.isNaN(val.getTime());
  if (typeof val === 'number') return !Number.isFinite(val);
  if (typeof val === 'boolean') return false;
  if (typeof val === 'string') return val.trim() === '';
  if (typeof val === 'object') return Object.keys(val as object).length === 0;
  return false;
}

function formatMessageTemplate(template: string | undefined, fallback: string, ctx: { label: string; value?: string; otherLabel?: string }): string {
  const raw = template && template.trim() ? template.trim() : fallback;
  return raw
    .replace(/\\{label\\}/g, ctx.label)
    .replace(/\\{value\\}/g, ctx.value ?? '')
    .replace(/\\{otherLabel\\}/g, ctx.otherLabel ?? '');
}

/**
 * Generic Angular Validation Rule Engine Service.
 * Supports Reactive \`FormGroup\`, template-driven \`ngModel\` directives (\`VrFormRulesDirective\` / \`VrFieldRuleDirective\`),
 * type-aware dates/numbers/enums/arrays/objects, and model-level validation via \`validateModel(model, rules?)\`.
 */
@Injectable({ providedIn: 'root' })
export class ${e} {
  readonly defaultRules: ValidationRuleDocument | undefined = ${n?a:`undefined`};
  private readonly baseValidators = new WeakMap<AbstractControl, ValidatorFn | null>();
  private readonly restoreValues = new WeakMap<AbstractControl, { value: unknown; resetOnFalse: boolean }>();

  /** Evaluates \`model\` against \`rules\` (or embedded \`defaultRules\`), skipping hidden & disabled fields. */
  validateModel<T extends object = Record<string, unknown>>(model: T, rules: ValidationRuleDocument | undefined = this.defaultRules): ValidationModelResult {
    if (!rules) throw new Error('No validation rules document provided to validateModel.');
    const evalRes = this.evaluate(rules, model);
    const fieldById = new Map(rules.fields.map(f => [f.id, f]));
    const errors: ValidationModelError[] = [];
    const byField: Record<string, ValidationModelError[]> = {};
    const assignedValues: Record<string, unknown> = {};

    const collect = (path: string, st: FieldRuleState, def?: RuleFieldDef, rowIndex?: number) => {
      if (st.hasValueOverride) assignedValues[path] = st.assignedValue;
      if (st.hidden || st.disabled) return;
      for (const item of st.structuredErrors ?? []) {
        const err: ValidationModelError = {
          field: path,
          label: def?.label ?? path,
          kind: item.kind,
          message: item.message,
          ...(rowIndex !== undefined ? { rowIndex } : {}),
        };
        errors.push(err);
        if (!byField[path]) byField[path] = [];
        byField[path].push(err);
      }
    };

    for (const [fid, st] of Object.entries(evalRes.fieldStates)) {
      if (this.parseArrayPath(fid)) continue;
      collect(fid, st, fieldById.get(fid));
    }
    if (evalRes.arrayRowStates) {
      for (const [arrayKey, rows] of Object.entries(evalRes.arrayRowStates)) {
        rows.forEach((rowMap, rowIdx) => {
          for (const [fid, st] of Object.entries(rowMap)) {
            const parsed = this.parseArrayPath(fid);
            if (!parsed) continue;
            collect(\`\${arrayKey}[\${rowIdx}].\${parsed.itemPath}\`, st, fieldById.get(fid), rowIdx);
          }
        });
      }
    }

    return {
      isValid: errors.length === 0,
      errors,
      byField,
      fieldStates: evalRes.fieldStates,
      assignedValues,
      ...(evalRes.arrayRowStates ? { arrayRowStates: evalRes.arrayRowStates } : {}),
    };
  }

  /** Builds a trigger -> target field dependency map so ngModel controls only re-validate affected fields. */
  buildDependencyMap(rules: ValidationRuleDocument | undefined = this.defaultRules): Record<string, string[]> {
    if (!rules) return {};
    const deps = new Map<string, Set<string>>();
    const addDep = (src: string, tgt: string) => {
      if (!deps.has(src)) deps.set(src, new Set());
      deps.get(src)!.add(tgt);
    };
    const nodeById = new Map(rules.nodes.map(n => [n.id, n]));
    const incoming = new Map<string, string[]>();
    for (const n of rules.nodes) incoming.set(n.id, []);
    for (const e of rules.edges) {
      if (nodeById.has(e.fromNodeId) && nodeById.has(e.toNodeId)) incoming.get(e.toNodeId)!.push(e.fromNodeId);
    }
    const collectConds = (nid: string, seen = new Set<string>()): ValidationBlockNode[] => {
      if (seen.has(nid)) return [];
      seen.add(nid);
      const node = nodeById.get(nid);
      if (!node) return [];
      if (node.kind === 'condition') return [node];
      return (incoming.get(nid) ?? []).flatMap(pid => collectConds(pid, seen));
    };
    for (const f of rules.fields) addDep(f.id, f.id);
    for (const e of rules.edges) {
      const eff = nodeById.get(e.fromNodeId);
      const tgt = nodeById.get(e.toNodeId);
      if (!eff || eff.kind !== 'effect' || !tgt || tgt.kind !== 'target' || !tgt.target) continue;
      const tfid = tgt.target.fieldId;
      addDep(tfid, tfid);
      for (const c of collectConds(eff.id)) {
        if (c.condition?.fieldId) {
          addDep(c.condition.fieldId, tfid);
          const p = this.parseArrayPath(c.condition.fieldId);
          if (p) addDep(p.arrayKey, tfid);
        }
        if (c.condition?.compareMode === 'field' && c.condition.compareFieldId) {
          addDep(c.condition.compareFieldId, tfid);
          const p = this.parseArrayPath(c.condition.compareFieldId);
          if (p) addDep(p.arrayKey, tfid);
        }
      }
    }
    const out: Record<string, string[]> = {};
    for (const [k, s] of deps.entries()) out[k] = Array.from(s);
    return out;
  }

  /** Evaluates a ValidationRuleDocument against plain form objects, typed interfaces, or class instances (cycle-safe, pass-limited). */
  evaluate<T extends object = Record<string, unknown>>(
    doc: ValidationRuleDocument | undefined = this.defaultRules,
    modelValues: T = {} as T
  ): RuleEvaluationResult {
    if (!doc) throw new Error('No validation rules document provided to evaluate.');
    const rawValues = modelValues as Record<string, unknown>;
    const rootResult = this.evaluateMap(doc, rawValues);
    const wildcards = doc.fields
      .map(f => ({ fieldId: f.id, parsed: this.parseArrayPath(f.id) }))
      .filter((x): x is { fieldId: string; parsed: { arrayKey: string; itemPath: string } } => Boolean(x.parsed));

    if (wildcards.length > 0) {
      const arrayRowStates: Record<string, Array<Record<string, FieldRuleState>>> = {};
      const keys = Array.from(new Set(wildcards.map(w => w.parsed.arrayKey)));
      for (const arrayKey of keys) {
        const arrVal = this.readFieldValue(rawValues, arrayKey);
        if (!Array.isArray(arrVal)) continue;
        const scopedWildcards = wildcards.filter(w => w.parsed.arrayKey === arrayKey);
        arrayRowStates[arrayKey] = arrVal.map(item => {
          const rowObj = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
          const rowValues: Record<string, unknown> = { ...rawValues };
          for (const sw of scopedWildcards) {
            rowValues[sw.fieldId] = this.readFieldValue(rowObj, sw.parsed.itemPath);
          }
          const rowEval = this.evaluateMap(doc, rowValues);
          const map: Record<string, FieldRuleState> = {};
          for (const sw of scopedWildcards) {
            if (rowEval.fieldStates[sw.fieldId]) map[sw.fieldId] = rowEval.fieldStates[sw.fieldId];
          }
          return map;
        });
      }
      if (Object.keys(arrayRowStates).length > 0) {
        return { ...rootResult, arrayRowStates };
      }
    }
    return rootResult;
  }

  private evaluateMap(doc: ValidationRuleDocument, rawValues: Record<string, unknown>): RuleEvaluationResult {
    const fieldById = new Map(doc.fields.map(f => [f.id, f]));
    const nodeById = new Map(doc.nodes.map(n => [n.id, n]));
    const incoming = new Map<string, string[]>();
    for (const n of doc.nodes) incoming.set(n.id, []);
    for (const e of doc.edges) {
      if (nodeById.has(e.fromNodeId) && nodeById.has(e.toNodeId)) {
        incoming.get(e.toNodeId)!.push(e.fromNodeId);
      }
    }

    const resolveOtherLabel = (effectId: string, targetFid: string, seen = new Set<string>()): string => {
      const collect = (nid: string): ValidationBlockNode[] => {
        if (seen.has(nid)) return [];
        seen.add(nid);
        const nd = nodeById.get(nid);
        if (!nd) return [];
        if (nd.kind === 'condition') return [nd];
        return (incoming.get(nid) ?? []).flatMap(pid => collect(pid));
      };
      const conds = collect(effectId);
      for (const c of conds) {
        if (c.condition?.compareMode === 'field' && c.condition.compareFieldId) {
          return fieldById.get(c.condition.compareFieldId)?.label ?? c.condition.compareFieldId;
        }
      }
      for (const c of conds) {
        const sid = c.condition?.fieldId;
        if (sid && sid !== targetFid) return fieldById.get(sid)?.label ?? sid;
      }
      return conds[0]?.condition?.fieldId ? fieldById.get(conds[0].condition.fieldId)?.label ?? conds[0].condition.fieldId : '';
    };

    let effectiveValues: Record<string, unknown> = { ...rawValues };
    let nodeStates: Record<string, boolean> = {};
    let fieldStates: Record<string, FieldRuleState> = {};
    const hiddenFields: Record<string, boolean> = {};
    const requiredFields: Record<string, boolean> = {};
    const disabledFields: Record<string, boolean> = {};
    const readonlyFields: Record<string, boolean> = {};
    const assignedValues: Record<string, unknown> = {};
    const messages: Record<string, string[]> = {};
    const warnings: Record<string, string[]> = {};
    let passLimitReached = false;

    const parseBoundNum = (field: RuleFieldDef | undefined, bound: string): number | null => {
      const ft = field?.type;
      if (ft === 'date') return parseDateYmdMs(bound);
      if (ft === 'datetime') return parseDateTimeMs(bound);
      if (ft === 'time') return parseTimeMs(bound);
      return parseLocaleNumber(bound);
    };

    for (let pass = 0; pass < MAX_EVAL_PASSES; pass++) {
      nodeStates = {};
      const evalNode = (nodeId: string, stack = new Set<string>()): boolean => {
        if (nodeId in nodeStates) return nodeStates[nodeId];
        if (stack.has(nodeId)) return false;
        const node = nodeById.get(nodeId);
        if (!node) return false;
        const nextStack = new Set(stack);
        nextStack.add(nodeId);
        const parents = incoming.get(nodeId) ?? [];

        let result = false;
        if (node.kind === 'condition' && node.condition) {
          const cmpF = node.condition.compareMode === 'field' && node.condition.compareFieldId ? fieldById.get(node.condition.compareFieldId) : undefined;
          result = this.evalCondition(node.condition, effectiveValues, fieldById.get(node.condition.fieldId), cmpF);
        } else if (node.kind === 'group' && node.group) {
          if (parents.length > 0) {
            const base = node.group.combinator === 'AND'
              ? parents.every(pid => evalNode(pid, nextStack))
              : parents.some(pid => evalNode(pid, nextStack));
            result = node.group.negate ? !base : base;
          }
        } else if (node.kind === 'effect') {
          result = node.effect?.enabled !== false && parents.some(pid => evalNode(pid, nextStack));
        } else if (node.kind === 'target') {
          result = parents.some(pid => evalNode(pid, nextStack));
        }
        nodeStates[nodeId] = result;
        return result;
      };

      for (const n of doc.nodes) evalNode(n.id);

      fieldStates = {};
      for (const f of doc.fields) {
        const req = Boolean(f.required);
        fieldStates[f.id] = {
          fieldId: f.id, required: req, disabled: false, readonly: false, hidden: false, hasValueOverride: false,
          customErrors: [], warnings: [], patterns: [], validationErrors: [], structuredErrors: [], messages: [], conflict: false,
        };
        requiredFields[f.id] = req;
        disabledFields[f.id] = false;
        readonlyFields[f.id] = false;
        hiddenFields[f.id] = false;
        delete assignedValues[f.id];
        messages[f.id] = [];
        warnings[f.id] = [];
      }

      const customErrEntries = new Map<string, Array<{ raw: string; otherLabel: string }>>();
      const nextEffectiveValues: Record<string, unknown> = { ...rawValues };
      const firingEffects: Array<{
        node: ValidationBlockNode;
        effectType: RuleEffectKind;
        setValue?: string;
        message?: string;
        onlyIfEmpty?: boolean;
        resetOnFalse?: boolean;
        priority: number;
      }> = [];
      for (const n of doc.nodes) {
        if (n.kind !== 'effect' || !n.effect || n.effect.enabled === false) continue;
        const prio = n.effect.priority ?? 100;
        if (nodeStates[n.id]) {
          firingEffects.push({
            node: n, effectType: n.effect.effectType, setValue: n.effect.setValue, message: n.effect.message,
            onlyIfEmpty: n.effect.onlyIfEmpty, resetOnFalse: n.effect.resetOnFalse, priority: prio,
          });
        } else if ((incoming.get(n.id)?.length ?? 0) > 0 && n.effect.elseEffectType) {
          firingEffects.push({
            node: n, effectType: n.effect.elseEffectType, setValue: n.effect.elseSetValue, message: n.effect.elseMessage,
            onlyIfEmpty: n.effect.onlyIfEmpty, resetOnFalse: n.effect.resetOnFalse, priority: prio,
          });
        }
      }
      firingEffects.sort((a, b) => a.priority - b.priority);

      for (const effEntry of firingEffects) {
        const n = effEntry.node;
        const targets = doc.edges
          .filter(e => e.fromNodeId === n.id)
          .map(e => nodeById.get(e.toNodeId))
          .filter((t): t is ValidationBlockNode => Boolean(t?.kind === 'target' && t.target));

        for (const t of targets) {
          const fid = t.target!.fieldId;
          const targetField = fieldById.get(fid);
          const st = fieldStates[fid] ?? (fieldStates[fid] = {
            fieldId: fid, required: false, disabled: false, readonly: false, hidden: false, hasValueOverride: false,
            customErrors: [], warnings: [], patterns: [], validationErrors: [], structuredErrors: [], messages: [], conflict: false,
          });
          const otherLabel = resolveOtherLabel(n.id, fid);
          if (!st.otherLabel && otherLabel) st.otherLabel = otherLabel;
          const kind = effEntry.effectType;
          const rawSet = effEntry.setValue;
          const rawMsg = effEntry.message;

          if (kind === 'required') {
            st.required = requiredFields[fid] = true;
            if (rawMsg?.trim()) st.requiredMessage = rawMsg.trim();
          }
          if (kind === 'optional') {
            st.required = requiredFields[fid] = false;
            st.requiredMessage = undefined;
          }
          if (kind === 'disabled') st.disabled = disabledFields[fid] = true;
          if (kind === 'readonly') st.readonly = readonlyFields[fid] = true;
          if (kind === 'hidden') st.hidden = hiddenFields[fid] = true;
          if (kind === 'min' && rawSet !== undefined && rawSet.trim() !== '') {
            const cand = rawSet.trim();
            const candC = parseBoundNum(targetField, cand);
            const curC = st.minBound !== undefined ? parseBoundNum(targetField, st.minBound) : null;
            if (st.minBound === undefined || (candC !== null && (curC === null || candC > curC))) {
              st.minBound = cand;
              const minN = parseLocaleNumber(cand);
              if (minN !== null) st.minValue = minN;
              if (rawMsg?.trim()) st.minMessage = rawMsg.trim();
            }
          }
          if (kind === 'max' && rawSet !== undefined && rawSet.trim() !== '') {
            const cand = rawSet.trim();
            const candC = parseBoundNum(targetField, cand);
            const curC = st.maxBound !== undefined ? parseBoundNum(targetField, st.maxBound) : null;
            if (st.maxBound === undefined || (candC !== null && (curC === null || candC < curC))) {
              st.maxBound = cand;
              const maxN = parseLocaleNumber(cand);
              if (maxN !== null) st.maxValue = maxN;
              if (rawMsg?.trim()) st.maxMessage = rawMsg.trim();
            }
          }
          if (kind === 'minLength' && rawSet !== undefined && rawSet.trim() !== '') {
            const ln = parseLocaleNumber(rawSet.trim());
            if (ln !== null) {
              const intLen = Math.max(0, Math.trunc(ln));
              if (st.minLength === undefined || intLen > st.minLength) {
                st.minLength = intLen;
                if (rawMsg?.trim()) st.minLengthMessage = rawMsg.trim();
              }
            }
          }
          if (kind === 'maxLength' && rawSet !== undefined && rawSet.trim() !== '') {
            const ln = parseLocaleNumber(rawSet.trim());
            if (ln !== null) {
              const intLen = Math.max(0, Math.trunc(ln));
              if (st.maxLength === undefined || intLen < st.maxLength) {
                st.maxLength = intLen;
                if (rawMsg?.trim()) st.maxLengthMessage = rawMsg.trim();
              }
            }
          }
          if (kind === 'pattern' && rawSet) {
            const patMsg = rawMsg?.trim() || undefined;
            if (!st.patterns) st.patterns = [];
            if (!st.patterns.some(p => p.regex === rawSet)) st.patterns.push({ regex: rawSet, message: patMsg });
            if (!st.pattern) {
              st.pattern = rawSet;
              if (patMsg) st.patternMessage = patMsg;
            }
          }
          if (kind === 'customError') {
            const errRaw = rawMsg?.trim() || rawSet?.trim() || '';
            const arr = customErrEntries.get(fid) ?? [];
            arr.push({ raw: errRaw, otherLabel });
            customErrEntries.set(fid, arr);
          }
          if (kind === 'warning') {
            const warnRaw = rawMsg?.trim() || rawSet?.trim() || '';
            if (warnRaw) {
              const formattedWarn = formatMessageTemplate(warnRaw, warnRaw, {
                label: targetField?.label ?? fid,
                value: String(this.readFieldValue(nextEffectiveValues, fid) ?? ''),
                otherLabel,
              });
              if (!st.warnings.includes(formattedWarn)) {
                st.warnings.push(formattedWarn);
                warnings[fid] = st.warnings;
              }
              if (!st.messages.includes(formattedWarn)) {
                st.messages.push(formattedWarn);
                messages[fid] = st.messages;
              }
            }
          }
          if (kind === 'setValue') {
            const rawCur = this.readFieldValue(rawValues, fid);
            if (!effEntry.onlyIfEmpty || isEmptyValue(rawCur, targetField?.type)) {
              const val = this.parseTypedValue(rawSet, targetField);
              st.hasValueOverride = true;
              st.onlyIfEmpty = Boolean(effEntry.onlyIfEmpty);
              st.resetOnFalse = Boolean(effEntry.resetOnFalse);
              st.assignedValue = val;
              assignedValues[fid] = val;
              nextEffectiveValues[fid] = val;
            }
          }
          if (kind === 'clearValue') {
            const cleared = targetField?.type === 'boolean' ? false : targetField?.type === 'array' ? [] : targetField?.type === 'object' ? {} : '';
            st.hasValueOverride = true;
            st.resetOnFalse = Boolean(effEntry.resetOnFalse);
            st.assignedValue = cleared;
            assignedValues[fid] = cleared;
            nextEffectiveValues[fid] = cleared;
          }
          if (kind !== 'customError' && kind !== 'warning' && rawMsg?.trim()) {
            const formatted = formatMessageTemplate(rawMsg, rawMsg, {
              label: targetField?.label ?? fid,
              value: rawSet ?? String(this.readFieldValue(nextEffectiveValues, fid) ?? ''),
              otherLabel,
            });
            if (!st.messages.includes(formatted)) {
              st.messages.push(formatted);
              messages[fid] = st.messages;
            }
          }
          st.conflict = st.required && (st.hidden || st.disabled);
        }
      }

      for (const st of Object.values(fieldStates)) {
        const tf = fieldById.get(st.fieldId);
        const label = tf?.label ?? st.fieldId;
        const fVal = this.readFieldValue(nextEffectiveValues, st.fieldId);
        const displayVal = fVal instanceof Date ? fVal.toISOString() : Array.isArray(fVal) ? normalizeArrayItems(fVal).join(', ') : fVal && typeof fVal === 'object' ? JSON.stringify(fVal) : String(fVal ?? '');
        const emptyVal = isEmptyValue(fVal, tf?.type);
        const structured: Array<{ kind: ValidationErrorKind; message: string }> = [];

        if (!st.disabled && !st.hidden) {
          const cbFail = tf?.type === 'boolean' && tf.format === 'checkbox' && fVal !== true;
          if (st.required && (emptyVal || cbFail)) {
            structured.push({
              kind: 'required',
              message: formatMessageTemplate(st.requiredMessage, \`\${label} is required.\`, { label, value: displayVal, otherLabel: st.otherLabel }),
            });
          }
          if (st.minBound !== undefined && !emptyVal && this.isBoundViolated(tf, fVal, st.minBound, 'min')) {
            structured.push({
              kind: 'min',
              message: formatMessageTemplate(st.minMessage, this.defaultBoundMessage(tf, label, st.minBound, 'min'), { label, value: st.minBound, otherLabel: st.otherLabel }),
            });
          }
          if (st.maxBound !== undefined && !emptyVal && this.isBoundViolated(tf, fVal, st.maxBound, 'max')) {
            structured.push({
              kind: 'max',
              message: formatMessageTemplate(st.maxMessage, this.defaultBoundMessage(tf, label, st.maxBound, 'max'), { label, value: st.maxBound, otherLabel: st.otherLabel }),
            });
          }
          if ((st.minLength !== undefined || st.maxLength !== undefined) && !emptyVal) {
            const isArr = tf?.type === 'array' || Array.isArray(fVal);
            const actualLen = isArr ? normalizeArrayItems(fVal).length : String(fVal).length;
            const unit = isArr ? 'items' : 'characters';
            if (st.minLength !== undefined && actualLen < st.minLength) {
              structured.push({
                kind: 'minLength',
                message: formatMessageTemplate(st.minLengthMessage, \`\${label} must have at least \${st.minLength} \${unit}.\`, { label, value: String(st.minLength), otherLabel: st.otherLabel }),
              });
            }
            if (st.maxLength !== undefined && actualLen > st.maxLength) {
              structured.push({
                kind: 'maxLength',
                message: formatMessageTemplate(st.maxLengthMessage, \`\${label} must have at most \${st.maxLength} \${unit}.\`, { label, value: String(st.maxLength), otherLabel: st.otherLabel }),
              });
            }
          }
          const patList = st.patterns?.length ? st.patterns : st.pattern ? [{ regex: st.pattern, message: st.patternMessage }] : [];
          for (const pat of patList) {
            if (emptyVal) continue;
            if (!isSafeRegexPattern(pat.regex)) {
              structured.push({ kind: 'pattern', message: 'Invalid or unsafe regex pattern configured.' });
            } else if (!new RegExp(pat.regex).test(String(fVal))) {
              structured.push({
                kind: 'pattern',
                message: formatMessageTemplate(pat.message ?? st.patternMessage, \`\${label} does not match pattern /\${pat.regex}/.\`, { label, value: displayVal, otherLabel: st.otherLabel }),
              });
            }
          }
          for (const ce of customErrEntries.get(st.fieldId) ?? []) {
            const msg = formatMessageTemplate(ce.raw, \`\${label} failed custom validation.\`, { label, value: displayVal, otherLabel: ce.otherLabel });
            if (!st.customErrors.includes(msg)) st.customErrors.push(msg);
            structured.push({ kind: 'customError', message: msg });
          }
        }
        st.structuredErrors = structured;
        st.validationErrors = structured.map(s => s.message);
      }

      if (JSON.stringify(nextEffectiveValues) === JSON.stringify(effectiveValues)) break;
      effectiveValues = nextEffectiveValues;
      if (pass === MAX_EVAL_PASSES - 1) passLimitReached = true;
    }

    return { nodeStates, fieldStates, hiddenFields, requiredFields, disabledFields, readonlyFields, assignedValues, messages, warnings, ...(passLimitReached ? { passLimitReached: true } : {}) };
  }

  /** Resolves human-friendly error messages for a single control, combining active rule errors & Angular built-in validators cleanly. */
  getControlErrors(
    control: AbstractControl | null | undefined,
    fieldId: string,
    evalResult?: RuleEvaluationResult | ValidationModelResult | null,
    rules: ValidationRuleDocument | undefined = this.defaultRules,
    rowIndex?: number
  ): string[] {
    const parsed = this.parseArrayPath(fieldId);
    const st =
      rowIndex !== undefined && parsed
        ? evalResult?.arrayRowStates?.[parsed.arrayKey]?.[rowIndex]?.[fieldId]
        : evalResult?.fieldStates?.[fieldId];
    if (st?.hidden || st?.disabled) return [];

    const out: string[] = [];
    const seen = new Set<string>();
    const pushMsg = (m: string | undefined) => {
      const t = m?.trim();
      if (t && !seen.has(t)) {
        seen.add(t);
        out.push(t);
      }
    };

    const structured = st?.structuredErrors;
    const coveredKinds = new Set<string>(structured?.map(s => s.kind) ?? []);
    for (const s of structured ?? []) pushMsg(s.message);
    for (const v of st?.validationErrors ?? []) pushMsg(v);

    const fieldDef = rules?.fields.find(f => f.id === fieldId);
    const label = fieldDef?.label ?? fieldId;
    const errs = control?.errors;
    if (!errs) return out;

    for (const [key, val] of Object.entries(errs)) {
      if (key === 'vrErrors' || key === 'invalidPattern') continue;
      if (key === 'required') {
        if (!coveredKinds.has('required')) pushMsg(\`\${label} is required.\`);
      } else if (key === 'email') {
        pushMsg(\`\${label} must be a valid email address.\`);
      } else if (key === 'minlength' && val && typeof val === 'object') {
        const reqLen = (val as { requiredLength?: number }).requiredLength;
        pushMsg(\`\${label} must be at least \${reqLen ?? ''} characters.\`);
      } else if (key === 'maxlength' && val && typeof val === 'object') {
        const reqLen = (val as { requiredLength?: number }).requiredLength;
        pushMsg(\`\${label} must be at most \${reqLen ?? ''} characters.\`);
      } else if (key === 'min' && val && typeof val === 'object') {
        if (!coveredKinds.has('min')) pushMsg(\`\${label} must be \u2265 \${(val as { min?: unknown }).min ?? ''}.\`);
      } else if (key === 'max' && val && typeof val === 'object') {
        if (!coveredKinds.has('max')) pushMsg(\`\${label} must be \u2264 \${(val as { max?: unknown }).max ?? ''}.\`);
      } else if (key === 'pattern') {
        if (!coveredKinds.has('pattern')) pushMsg(\`\${label} does not match the required pattern.\`);
      } else if (key === 'validationRuleError') {
        if (Array.isArray(val)) val.forEach(item => pushMsg(String(item)));
        else if (typeof val === 'string') pushMsg(val);
      } else if (typeof val === 'string') {
        pushMsg(val);
      } else if (val) {
        pushMsg(\`\${label}: \${key}\`);
      }
    }
    return out;
  }

  /** Returns the primary error message for a control, or \`null\` when valid / hidden / disabled. */
  getControlError(
    control: AbstractControl | null | undefined,
    fieldId: string,
    evalResult?: RuleEvaluationResult | ValidationModelResult | null,
    rules: ValidationRuleDocument | undefined = this.defaultRules,
    rowIndex?: number
  ): string | null {
    return this.getControlErrors(control, fieldId, evalResult, rules, rowIndex)[0] ?? null;
  }

  /** Applies evaluated required, disabled, validators & setValue/clearValue states onto an Angular FormGroup (using getRawValue for disabled controls). */
  applyToFormGroup(form: FormGroup, doc: ValidationRuleDocument | undefined = this.defaultRules): RuleEvaluationResult {
    if (!doc) throw new Error('No validation rules document provided to applyToFormGroup.');
    const rawValues = form.getRawValue() as Record<string, unknown>;
    const res = this.evaluate(doc, rawValues);
    const fieldMap = new Map(doc.fields.map(f => [f.id, f]));

    for (const [fieldId, st] of Object.entries(res.fieldStates)) {
      if (this.parseArrayPath(fieldId)) continue;
      const ctrl = form.get(fieldId);
      if (ctrl) this.applyStateToControl(ctrl, st, fieldMap.get(fieldId));
    }

    if (res.arrayRowStates) {
      for (const [arrayKey, rows] of Object.entries(res.arrayRowStates)) {
        const arrCtrl = form.get(arrayKey);
        if (!(arrCtrl instanceof FormArray)) continue;
        rows.forEach((rowMap, rowIdx) => {
          const rowGroup = arrCtrl.at(rowIdx);
          if (!rowGroup) return;
          for (const [fieldId, st] of Object.entries(rowMap)) {
            const parsed = this.parseArrayPath(fieldId);
            if (!parsed) continue;
            const ctrl = rowGroup.get(parsed.itemPath);
            if (ctrl) this.applyStateToControl(ctrl, st, fieldMap.get(fieldId));
          }
        });
      }
    }

    return res;
  }

  private applyStateToControl(ctrl: AbstractControl, st: FieldRuleState, fieldDef?: RuleFieldDef): void {
    if (!this.baseValidators.has(ctrl)) this.baseValidators.set(ctrl, ctrl.validator ?? null);
    const base = this.baseValidators.get(ctrl) ?? null;

    if (st.hasValueOverride) {
      if (!this.restoreValues.has(ctrl)) {
        this.restoreValues.set(ctrl, { value: ctrl.value, resetOnFalse: Boolean(st.resetOnFalse) });
      }
      if (ctrl.value !== st.assignedValue) ctrl.setValue(st.assignedValue, { emitEvent: false });
    } else if (this.restoreValues.has(ctrl)) {
      const snap = this.restoreValues.get(ctrl)!;
      this.restoreValues.delete(ctrl);
      if (snap.resetOnFalse && ctrl.value !== snap.value) ctrl.setValue(snap.value, { emitEvent: false });
    }

    if (st.disabled) {
      if (ctrl.enabled) ctrl.disable({ emitEvent: false });
    } else {
      if (ctrl.disabled) ctrl.enable({ emitEvent: false });
    }

    const fns: ValidatorFn[] = [];
    if (base) fns.push(base);
    if (!st.hidden && !st.disabled) {
      if (st.required) {
        if (fieldDef?.type === 'boolean' && fieldDef.format === 'checkbox') fns.push(Validators.requiredTrue);
        else fns.push(c => (isEmptyValue(c.value, fieldDef?.type) ? { required: true } : null));
      }
      if (st.minBound !== undefined || st.minValue !== undefined) {
        const b = st.minBound ?? String(st.minValue);
        fns.push(c => (!isEmptyValue(c.value, fieldDef?.type) && this.isBoundViolated(fieldDef, c.value, b, 'min') ? { min: { min: b, actual: c.value } } : null));
      }
      if (st.maxBound !== undefined || st.maxValue !== undefined) {
        const b = st.maxBound ?? String(st.maxValue);
        fns.push(c => (!isEmptyValue(c.value, fieldDef?.type) && this.isBoundViolated(fieldDef, c.value, b, 'max') ? { max: { max: b, actual: c.value } } : null));
      }
      if (st.minLength !== undefined) {
        const minL = st.minLength;
        fns.push(c => {
          if (isEmptyValue(c.value, fieldDef?.type)) return null;
          const actualLength = fieldDef?.type === 'array' || Array.isArray(c.value) ? normalizeArrayItems(c.value).length : String(c.value).length;
          return actualLength < minL ? { minlength: { requiredLength: minL, actualLength } } : null;
        });
      }
      if (st.maxLength !== undefined) {
        const maxL = st.maxLength;
        fns.push(c => {
          if (isEmptyValue(c.value, fieldDef?.type)) return null;
          const actualLength = fieldDef?.type === 'array' || Array.isArray(c.value) ? normalizeArrayItems(c.value).length : String(c.value).length;
          return actualLength > maxL ? { maxlength: { requiredLength: maxL, actualLength } } : null;
        });
      }
      const patList = st.patterns?.length ? st.patterns : st.pattern ? [{ regex: st.pattern }] : [];
      for (const pat of patList) {
        fns.push(isSafeRegexPattern(pat.regex) ? Validators.pattern(pat.regex) : () => ({ invalidPattern: pat.regex }));
      }
      if (st.customErrors.length > 0) {
        const errs = [...st.customErrors];
        fns.push(() => ({ validationRuleError: errs }));
      }
    }
    ctrl.setValidators(fns.length > 0 ? Validators.compose(fns) : null);
    ctrl.updateValueAndValidity({ emitEvent: false });
  }

  private isBoundViolated(field: RuleFieldDef | undefined, val: unknown, bound: string, mode: 'min' | 'max'): boolean {
    const ft = field?.type;
    if (ft === 'date' || ft === 'datetime' || ft === 'time') {
      const a = ft === 'date' ? parseDateYmdMs(val) : ft === 'datetime' ? parseDateTimeMs(val) : parseTimeMs(val);
      const b = ft === 'date' ? parseDateYmdMs(bound) : ft === 'datetime' ? parseDateTimeMs(bound) : parseTimeMs(bound);
      if (a === null || b === null) return false;
      return mode === 'min' ? a < b : a > b;
    }
    const bNum = parseLocaleNumber(bound);
    if (bNum === null) return false;
    if (ft === 'string' || ft === 'guid') return mode === 'min' ? String(val).length < bNum : String(val).length > bNum;
    if (ft === 'array') return mode === 'min' ? normalizeArrayItems(val).length < bNum : normalizeArrayItems(val).length > bNum;
    const aNum = parseLocaleNumber(val);
    if (aNum === null) return false;
    return mode === 'min' ? aNum < bNum : aNum > bNum;
  }

  private defaultBoundMessage(field: RuleFieldDef | undefined, label: string, bound: string, mode: 'min' | 'max'): string {
    const ft = field?.type;
    if (ft === 'string' || ft === 'guid') return mode === 'min' ? \`\${label} must be at least \${bound} characters.\` : \`\${label} must be at most \${bound} characters.\`;
    if (ft === 'array') return mode === 'min' ? \`\${label} must have at least \${bound} items.\` : \`\${label} must have at most \${bound} items.\`;
    if (ft === 'date' || ft === 'datetime' || ft === 'time') return mode === 'min' ? \`\${label} must be on or after \${bound}.\` : \`\${label} must be on or before \${bound}.\`;
    return mode === 'min' ? \`\${label} must be \u2265 \${bound}.\` : \`\${label} must be \u2264 \${bound}.\`;
  }

  private parseArrayPath(fieldId: string): { arrayKey: string; itemPath: string } | null {
    const m = fieldId.match(/^([A-Za-z0-9_$.-]+?)\\[\\*\\]\\.(.+)$/);
    return m ? { arrayKey: m[1], itemPath: m[2] } : null;
  }

  private readFieldValue(values: Record<string, unknown>, fieldId: string): unknown {
    if (fieldId in values) return values[fieldId];
    if (!fieldId.includes('.')) return undefined;
    let cur: unknown = values;
    for (const part of fieldId.split('.').filter(Boolean)) {
      if (!cur || typeof cur !== 'object' || !(part in cur)) return undefined;
      cur = (cur as Record<string, unknown>)[part];
    }
    return cur;
  }

  /** Watches form.valueChanges reactively and invokes \`onEvaluated\` whenever effective field states update. */
  watchFormGroup(
    form: FormGroup,
    destroyRef: DestroyRef,
    onEvaluated?: (result: RuleEvaluationResult) => void
  ): RuleEvaluationResult;
  watchFormGroup(
    form: FormGroup,
    doc: ValidationRuleDocument | undefined,
    destroyRef: DestroyRef,
    onEvaluated?: (result: RuleEvaluationResult) => void
  ): RuleEvaluationResult;
  watchFormGroup(
    form: FormGroup,
    docOrDestroyRef: ValidationRuleDocument | DestroyRef | undefined,
    destroyRefOrCb?: DestroyRef | ((result: RuleEvaluationResult) => void),
    onEvaluated?: (result: RuleEvaluationResult) => void
  ): RuleEvaluationResult {
    const isDirect = docOrDestroyRef instanceof DestroyRef;
    const doc = isDirect ? this.defaultRules : (docOrDestroyRef ?? this.defaultRules);
    const destroyRef = isDirect ? docOrDestroyRef : (destroyRefOrCb as DestroyRef);
    const cb = isDirect ? (destroyRefOrCb as ((result: RuleEvaluationResult) => void) | undefined) : onEvaluated;
    if (!doc) throw new Error('No validation rules document provided to watchFormGroup.');
    const initial = this.applyToFormGroup(form, doc);
    cb?.(initial);
    form.valueChanges.pipe(takeUntilDestroyed(destroyRef)).subscribe(() => {
      cb?.(this.applyToFormGroup(form, doc));
    });
    return initial;
  }

  private parseTypedValue(raw: string | undefined, field?: RuleFieldDef): unknown {
    const s = raw ?? '';
    if (!field) return s;
    if (field.type === 'boolean') return parseBooleanConstant(s) ?? false;
    if (field.type === 'number' || field.type === 'integer' || field.type === 'decimal') {
      const n = parseLocaleNumber(s);
      return s.trim() !== '' && n !== null ? (field.type === 'integer' ? Math.trunc(n) : n) : s;
    }
    if (field.type === 'guid') return normalizeGuidValue(s) ?? s.trim();
    if (field.type === 'array') return normalizeArrayItems(s);
    if (field.type === 'object') {
      try {
        const p = JSON.parse(s);
        if (p && typeof p === 'object' && !Array.isArray(p)) return p;
      } catch { return s; }
    }
    return s;
  }

  private parseComparable(raw: unknown, field: RuleFieldDef | undefined, isConstant: boolean): { ok: boolean; empty: boolean; kind: string; val: unknown } {
    const ft = field?.type;
    if (isEmptyValue(raw, ft)) return { ok: false, empty: true, kind: 'string', val: null };
    if (ft === 'date') { const m = parseDateYmdMs(raw); return { ok: m !== null, empty: false, kind: 'number', val: m }; }
    if (ft === 'datetime') { const m = parseDateTimeMs(raw); return { ok: m !== null, empty: false, kind: 'number', val: m }; }
    if (ft === 'time') { const m = parseTimeMs(raw); return { ok: m !== null, empty: false, kind: 'number', val: m }; }
    if (ft === 'number' || ft === 'integer' || ft === 'decimal') {
      const n = parseLocaleNumber(raw);
      return { ok: n !== null, empty: false, kind: 'number', val: n };
    }
    if (ft === 'boolean') {
      const b = parseBooleanConstant(raw);
      return { ok: b !== null, empty: false, kind: 'boolean', val: b };
    }
    if (ft === 'guid') {
      const g = normalizeGuidValue(String(raw));
      return { ok: g !== null, empty: false, kind: 'guid', val: g };
    }
    if (ft === 'enum') {
      const s = String(raw).trim();
      if (isConstant && field?.enumValues?.length) {
        const matched = field.enumValues.find(c => c.toLowerCase() === s.toLowerCase());
        return matched !== undefined ? { ok: true, empty: false, kind: 'enum', val: matched.toLowerCase() } : { ok: false, empty: false, kind: 'enum', val: null };
      }
      return { ok: true, empty: false, kind: 'enum', val: s.toLowerCase() };
    }
    if (ft === 'array') {
      const items = normalizeArrayItems(raw);
      return items.length > 0 ? { ok: true, empty: false, kind: 'array', val: items.map(x => String(x).trim().toLowerCase()) } : { ok: false, empty: true, kind: 'array', val: [] };
    }
    if (ft === 'object') {
      if (typeof raw === 'object' && !Array.isArray(raw) && !(raw instanceof Date)) return { ok: Object.keys(raw as object).length > 0, empty: false, kind: 'object', val: raw };
      if (typeof raw === 'string') {
        try {
          const p = JSON.parse(raw);
          if (p && typeof p === 'object' && !Array.isArray(p)) return { ok: Object.keys(p).length > 0, empty: false, kind: 'object', val: p };
        } catch { return { ok: false, empty: false, kind: 'object', val: null }; }
      }
      return { ok: false, empty: false, kind: 'object', val: null };
    }
    return { ok: true, empty: false, kind: 'string', val: String(raw).trim().toLowerCase() };
  }

  private evalCondition(
    cond: NonNullable<ValidationBlockNode['condition']>,
    values: Record<string, unknown>,
    field?: RuleFieldDef,
    compareField?: RuleFieldDef
  ): boolean {
    if (field && !isOperatorCompatible(cond.operator, field.type)) return false;
    const actual = this.readFieldValue(values, cond.fieldId);
    const isFieldCompare = cond.compareMode === 'field' && Boolean(cond.compareFieldId);
    const targetField = isFieldCompare ? (compareField ?? field) : field;
    const targetRaw = isFieldCompare ? this.readFieldValue(values, cond.compareFieldId!) : (cond.value ?? '');
    const actualBlank = isEmptyValue(actual, field?.type);

    switch (cond.operator) {
      case 'isEmpty': return actualBlank;
      case 'isNotEmpty': return !actualBlank;
      case 'isTrue': return parseBooleanConstant(actual) === true;
      case 'isFalse': return parseBooleanConstant(actual) === false;
      case 'equals':
      case 'notEquals': {
        const pa = this.parseComparable(actual, field, false);
        const pt = this.parseComparable(targetRaw, targetField, !isFieldCompare);
        let eq = false;
        if (pa.ok && pt.ok) {
          if (pa.kind === 'array' && Array.isArray(pa.val) && Array.isArray(pt.val)) {
            const a = pa.val as string[], b = pt.val as string[];
            eq = a.length === b.length && a.every((v, i) => v === b[i]);
          } else if (pa.kind === 'object') eq = JSON.stringify(pa.val) === JSON.stringify(pt.val);
          else eq = pa.val === pt.val;
        }
        return cond.operator === 'equals' ? eq : !(pa.empty && pt.empty) && !eq;
      }
      case 'in':
      case 'notIn': {
        const rawList = Array.isArray(targetRaw) ? targetRaw.map(String) : parseListConstant(String(targetRaw ?? ''));
        const choices = rawList.map(c => this.parseComparable(c, targetField, !isFieldCompare)).filter(c => c.ok);
        const pa = this.parseComparable(actual, field, false);
        let match = false;
        if (pa.ok && choices.length > 0) {
          if (field?.type === 'array' && Array.isArray(pa.val)) {
            const flat = choices.flatMap(pc => (Array.isArray(pc.val) ? pc.val : [String(pc.val)]));
            match = (pa.val as string[]).some(x => flat.includes(x));
          } else match = choices.some(pc => pc.val === pa.val);
        }
        return cond.operator === 'in' ? match : !match;
      }
      case 'contains':
      case 'notContains': {
        if (isEmptyValue(targetRaw)) return false;
        if (actualBlank) return cond.operator === 'notContains';
        const needle = String(targetRaw ?? '').trim().toLowerCase();
        let has = false;
        if (field?.type === 'array' || Array.isArray(actual)) {
          has = normalizeArrayItems(actual).some(item => String(item).trim().toLowerCase().includes(needle));
        } else if (field?.type === 'object' && typeof actual === 'object' && actual !== null) {
          has = Object.keys(actual as object).some(k => k.toLowerCase() === needle) || JSON.stringify(actual).toLowerCase().includes(needle);
        } else {
          has = String(actual).trim().toLowerCase().includes(needle);
        }
        return cond.operator === 'contains' ? has : !has;
      }
      case 'startsWith':
      case 'endsWith': {
        if (actualBlank || isEmptyValue(targetRaw)) return false;
        const hay = String(actual).trim().toLowerCase();
        const needle = String(targetRaw ?? '').trim().toLowerCase();
        return needle.length > 0 && (cond.operator === 'startsWith' ? hay.startsWith(needle) : hay.endsWith(needle));
      }
      case 'gt':
      case 'gte':
      case 'lt':
      case 'lte': {
        const ft = field?.type;
        const tft = targetField?.type ?? ft;
        const a = ft === 'date' ? parseDateYmdMs(actual) : ft === 'datetime' ? parseDateTimeMs(actual) : ft === 'time' ? parseTimeMs(actual) : parseLocaleNumber(actual);
        const b = tft === 'date' ? parseDateYmdMs(targetRaw) : tft === 'datetime' ? parseDateTimeMs(targetRaw) : tft === 'time' ? parseTimeMs(targetRaw) : parseLocaleNumber(targetRaw);
        if (a === null || b === null) return false;
        return cond.operator === 'gt' ? a > b : cond.operator === 'gte' ? a >= b : cond.operator === 'lt' ? a < b : a <= b;
      }
      case 'between': {
        const ft = field?.type;
        const rawStr = String(targetRaw ?? '').trim();
        const parts = Array.isArray(targetRaw)
          ? targetRaw
          : rawStr.includes('..')
            ? rawStr.split('..').map(p => p.trim()).filter(Boolean)
            : /\\s+to\\s+/i.test(rawStr)
              ? rawStr.split(/\\s+to\\s+/i).map(p => p.trim()).filter(Boolean)
              : parseListConstant(rawStr);
        if (parts.length < 2) return false;
        const parseN = (v: unknown) => ft === 'date' ? parseDateYmdMs(v) : ft === 'datetime' ? parseDateTimeMs(v) : ft === 'time' ? parseTimeMs(v) : parseLocaleNumber(v);
        const a = parseN(actual), b1 = parseN(parts[0]), b2 = parseN(parts[1]);
        if (a === null || b1 === null || b2 === null) return false;
        return a >= Math.min(b1, b2) && a <= Math.max(b1, b2);
      }
      case 'lengthGt':
      case 'lengthLt': {
        if (actualBlank) return false;
        const len = field?.type === 'array' || Array.isArray(actual) ? normalizeArrayItems(actual).length : String(actual).length;
        const tgtLen = parseLocaleNumber(targetRaw);
        if (tgtLen === null) return false;
        return cond.operator === 'lengthGt' ? len > tgtLen : len < tgtLen;
      }
      case 'matchesRegex': {
        const pat = String(targetRaw ?? '');
        if (actualBlank || !isSafeRegexPattern(pat)) return false;
        return new RegExp(pat).test(String(actual));
      }
    }
  }
}

@Directive({ selector: '[vrRules]', standalone: true, exportAs: 'vrForm' })
export class VrFormRulesDirective implements AfterContentInit, OnChanges {
  private _rules?: ValidationRuleDocument;
  @Input('vrRules') set vrRulesInput(val: ValidationRuleDocument | '' | undefined) {
    this._rules = val && typeof val === 'object' ? val : this.engine.defaultRules;
  }
  get rules(): ValidationRuleDocument | undefined { return this._rules; }
  set rules(v: ValidationRuleDocument | undefined) { this._rules = v; }
  @Input('vrModel') model?: object;
  readonly result = signal<ValidationModelResult | null>(null);
  readonly synced = signal(0);
  evaluationCount = 0;

  private readonly fields = new Set<VrFieldRuleDirective>();
  private dependencyMap: Record<string, string[]> = {};
  private lastSnapshotKey = '';
  private dispatchedKey = '';
  private dispatchedSnapshot: Record<string, unknown> = {};

  constructor(
    @Optional() private readonly ngForm: NgForm | null,
    private readonly engine: ${e},
    private readonly destroyRef: DestroyRef
  ) {
    this.rules = this.engine.defaultRules;
  }

  ngAfterContentInit(): void {
    this.dependencyMap = this.engine.buildDependencyMap(this.rules);
    this.evaluateOnce();
    this.ngForm?.valueChanges?.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => this.handleModelUpdate(false));
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['vrRulesInput']) {
      this.dependencyMap = this.engine.buildDependencyMap(this.rules);
      this.handleModelUpdate(true);
    } else if (changes['model']) {
      this.handleModelUpdate(false);
    }
  }

  registerField(field: VrFieldRuleDirective): void {
    this.fields.add(field);
    if (this.result()) field.scheduleUiSync(this.getFieldState(field.fieldId, field.vrRowIndex), () => this.synced.update(v => v + 1));
  }

  unregisterField(field: VrFieldRuleDirective): void { this.fields.delete(field); }

  notifyStandaloneControlChange(sourceField?: VrFieldRuleDirective): void {
    if (!this.rules || this.ngForm) return;
    const cur = this.readCurrentModel();
    const key = JSON.stringify(cur);
    if (key !== this.dispatchedKey) this.handleModelUpdate(false, sourceField);
  }

  private readCurrentModel(): Record<string, unknown> {
    if (this.model) return this.model as Record<string, unknown>;
    if (this.ngForm?.form) return this.ngForm.form.getRawValue() as Record<string, unknown>;
    const collected: Record<string, unknown> = {};
    for (const f of this.fields) {
      if (f.fieldId && !/^([A-Za-z0-9_$.-]+?)\\[\\*\\]\\.(.+)$/.test(f.fieldId)) {
        this.writeDotValue(collected, f.fieldId, f.getControlValue());
      }
    }
    return collected;
  }

  private readDotValue(values: Record<string, unknown>, fieldId: string): unknown {
    if (fieldId in values) return values[fieldId];
    if (!fieldId.includes('.')) return undefined;
    let cur: unknown = values;
    for (const part of fieldId.split('.').filter(Boolean)) {
      if (!cur || typeof cur !== 'object' || !(part in cur)) return undefined;
      cur = (cur as Record<string, unknown>)[part];
    }
    return cur;
  }

  private writeDotValue(target: Record<string, unknown>, path: string, val: unknown): void {
    const parts = path.split('.').filter(Boolean);
    let cur = target;
    for (let i = 0; i < parts.length - 1; i++) {
      const p = parts[i];
      if (!cur[p] || typeof cur[p] !== 'object') cur[p] = {};
      cur = cur[p] as Record<string, unknown>;
    }
    if (parts.length > 0) cur[parts[parts.length - 1]] = val;
  }

  ensureEvaluated(): ValidationModelResult | null {
    if (!this.rules) return null;
    const cur = this.readCurrentModel();
    const key = JSON.stringify(cur);
    if (!this.result() || key !== this.lastSnapshotKey) {
      this.evaluationCount++;
      this.lastSnapshotKey = key;
      this.result.set(this.engine.validateModel(cur, this.rules));
    }
    return this.result();
  }

  getErrorsForField(fieldId: string, rowIndex?: number): ValidationModelError[] {
    const res = this.ensureEvaluated();
    if (!res) return [];
    const m = rowIndex !== undefined ? fieldId.match(/^([A-Za-z0-9_$.-]+?)\\[\\*\\]\\.(.+)$/) : null;
    const key = m && rowIndex !== undefined ? \`\${m[1]}[\${rowIndex}].\${m[2]}\` : fieldId;
    return res.byField[key] ?? [];
  }

  getFieldState(fieldId: string, rowIndex?: number): FieldRuleState | undefined {
    const res = this.ensureEvaluated();
    if (!res) return undefined;
    const m = fieldId.match(/^([A-Za-z0-9_$.-]+?)\\[\\*\\]\\.(.+)$/);
    return m && rowIndex !== undefined ? res.arrayRowStates?.[m[1]]?.[rowIndex]?.[fieldId] : res.fieldStates[fieldId];
  }

  private evaluateOnce(): void {
    if (!this.rules) return;
    const cur = this.readCurrentModel();
    const key = JSON.stringify(cur);
    this.evaluationCount++;
    this.lastSnapshotKey = key;
    this.dispatchedKey = key;
    this.dispatchedSnapshot = JSON.parse(key) as Record<string, unknown>;
    this.result.set(this.engine.validateModel(cur, this.rules));
    queueMicrotask(() => {
      for (const f of this.fields) f.syncStateDeferred(this.getFieldState(f.fieldId, f.vrRowIndex), false);
      this.synced.update(v => v + 1);
    });
  }

  private handleModelUpdate(rulesChanged: boolean, sourceField?: VrFieldRuleDirective): void {
    if (!this.rules) return;
    const cur = this.readCurrentModel();
    const key = JSON.stringify(cur);
    if (!rulesChanged && key === this.dispatchedKey) return;
    const changedKeys = new Set<string>();
    if (rulesChanged) {
      this.rules.fields.forEach(f => changedKeys.add(f.id));
    } else {
      const checkedArrays = new Set<string>();
      for (const f of this.rules.fields) {
        const arrMatch = f.id.match(/^([A-Za-z0-9_$.-]+?)\\[\\*\\]\\.(.+)$/);
        if (arrMatch && !checkedArrays.has(arrMatch[1])) {
          checkedArrays.add(arrMatch[1]);
          if (JSON.stringify(this.readDotValue(this.dispatchedSnapshot, arrMatch[1])) !== JSON.stringify(this.readDotValue(cur, arrMatch[1]))) {
            changedKeys.add(arrMatch[1]);
            changedKeys.add(f.id);
          }
          continue;
        }
        if (JSON.stringify(this.readDotValue(this.dispatchedSnapshot, f.id)) !== JSON.stringify(this.readDotValue(cur, f.id))) {
          changedKeys.add(f.id);
        }
      }
    }
    if (rulesChanged || key !== this.lastSnapshotKey) {
      this.evaluationCount++;
      this.lastSnapshotKey = key;
      this.result.set(this.engine.validateModel(cur, this.rules));
    }
    this.dispatchedKey = key;
    this.dispatchedSnapshot = JSON.parse(key) as Record<string, unknown>;
    const affected = rulesChanged ? null : new Set(Array.from(changedKeys).flatMap(k => [k, ...(this.dependencyMap[k] ?? [])]));
    queueMicrotask(() => {
      for (const f of this.fields) {
        const revalidate = f !== sourceField && (affected === null || affected.has(f.fieldId));
        f.syncStateDeferred(this.getFieldState(f.fieldId, f.vrRowIndex), revalidate);
      }
      this.synced.update(v => v + 1);
    });
  }
}

@Directive({
  selector: '[ngModel][vrField], [ngModel][vrRuleField]',
  standalone: true,
  exportAs: 'vrField',
  providers: [{ provide: NG_VALIDATORS, useExisting: forwardRef(() => VrFieldRuleDirective), multi: true }],
})
export class VrFieldRuleDirective implements Validator, OnChanges {
  @Input('vrField') set vrFieldInput(val: string) { if (val) this.fieldId = val; }
  @Input('vrRuleField') set vrRuleFieldInput(val: string) { if (val) this.fieldId = val; }
  @Input() vrRowIndex?: number;
  fieldId = '';
  readonly disabled = signal(false);
  readonly readonly = signal(false);
  readonly hidden = signal(false);
  readonly required = signal(false);
  readonly warnings = signal<string[]>([]);
  private onValidatorChange?: () => void;
  private controlRef: AbstractControl | null = null;
  private subscribedCtrl: AbstractControl | null = null;
  private restoreSnap?: { value: unknown; resetOnFalse: boolean };

  constructor(
    @Optional() private readonly formDir: VrFormRulesDirective | null,
    private readonly el: ElementRef<HTMLElement>,
    private readonly renderer: Renderer2,
    private readonly cdr: ChangeDetectorRef,
    private readonly destroyRef: DestroyRef
  ) {
    this.destroyRef.onDestroy(() => this.formDir?.unregisterField(this));
  }

  getControlValue(): unknown { return this.controlRef?.value; }

  ngOnChanges(): void { if (this.fieldId) this.formDir?.registerField(this); }

  validate(control: AbstractControl): ValidationErrors | null {
    this.controlRef = control;
    if (this.subscribedCtrl !== control) {
      this.subscribedCtrl = control;
      control.valueChanges.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => {
        queueMicrotask(() => this.formDir?.notifyStandaloneControlChange());
      });
    }
    if (!this.formDir || !this.fieldId) return null;
    const st = this.formDir.getFieldState(this.fieldId, this.vrRowIndex);
    if (st && (st.hidden || st.disabled)) return null;
    const errs = this.formDir.getErrorsForField(this.fieldId, this.vrRowIndex);
    if (errs.length === 0) return null;
    const out: ValidationErrors = {};
    const customMsgs: string[] = [];
    for (const e of errs) {
      if (e.kind === 'required') out['required'] = true;
      else if (e.kind === 'min') out['min'] = e.message;
      else if (e.kind === 'max') out['max'] = e.message;
      else if (e.kind === 'minLength') out['minlength'] = e.message;
      else if (e.kind === 'maxLength') out['maxlength'] = e.message;
      else if (e.kind === 'pattern') out['pattern'] = e.message;
      else customMsgs.push(e.message);
    }
    if (customMsgs.length > 0) out['validationRuleError'] = customMsgs.length === 1 ? customMsgs[0] : customMsgs;
    out['vrErrors'] = errs;
    return out;
  }

  registerOnValidatorChange(fn: () => void): void {
    this.onValidatorChange = fn;
    if (this.fieldId) this.formDir?.registerField(this);
  }

  scheduleUiSync(st: FieldRuleState | undefined, onDone?: () => void): void {
    queueMicrotask(() => {
      this.syncStateDeferred(st, false);
      onDone?.();
    });
  }

  syncStateDeferred(st: FieldRuleState | undefined, triggerRevalidate: boolean): void {
    if (!st) return;
    this.disabled.set(st.disabled);
    this.readonly.set(st.readonly);
    this.hidden.set(st.hidden);
    this.required.set(st.required);
    this.warnings.set(st.warnings ?? []);
    this.renderer.setProperty(this.el.nativeElement, 'disabled', st.disabled);
    this.renderer.setProperty(this.el.nativeElement, 'readOnly', st.readonly);
    this.renderer.setProperty(this.el.nativeElement, 'hidden', st.hidden);
    const ctrl = this.controlRef;
    if (ctrl) {
      if (st.hasValueOverride) {
        if (!this.restoreSnap) this.restoreSnap = { value: ctrl.value, resetOnFalse: Boolean(st.resetOnFalse) };
        if (ctrl.value !== st.assignedValue) ctrl.setValue(st.assignedValue, { emitEvent: false });
      } else if (this.restoreSnap) {
        const snap = this.restoreSnap;
        this.restoreSnap = undefined;
        if (snap.resetOnFalse && ctrl.value !== snap.value) ctrl.setValue(snap.value, { emitEvent: false });
      }
      if (st.disabled && ctrl.enabled) ctrl.disable({ emitEvent: false });
      else if (!st.disabled && ctrl.disabled) ctrl.enable({ emitEvent: false });
      if (triggerRevalidate) {
        this.onValidatorChange?.();
        ctrl.updateValueAndValidity({ emitEvent: false });
      }
    } else if (triggerRevalidate) {
      this.onValidatorChange?.();
    }
    this.cdr.markForCheck();
  }
}
`}function We(i){let e=i.replace(/\[\*\]/g,`Item`).replace(/[^a-zA-Z0-9]+(.)/g,(a,r)=>r.toUpperCase()).replace(/[^a-zA-Z0-9]/g,``)||`Field`,n=/^[0-9]/.test(e)?`Field${e}`:e;return n.charAt(0).toUpperCase()+n.slice(1)}function K(i){return JSON.stringify(i??``)}function An(i,t,e){if(i.kind===`unwired`)return`false`;if(i.kind===`group`){let y=(i.children??[]).map(g=>An(g,t,e));if(y.length===0)return`false`;let h=i.combinator===`AND`?` && `:` || `,_=y.length===1?y[0]:`(${y.join(h)})`;return i.negate?`!(${_})`:_}let n=i.fieldId??``,r=`dto.${t.get(n)??We(n)}`,o=i.compareMode===`field`&&!!i.compareFieldId,u=o?t.get(i.compareFieldId)??We(i.compareFieldId):``,s=o?`dto.${u}`:K(i.value),f=e.get(n)?.type;switch(i.operator){case`isEmpty`:return`IsBlank(${r})`;case`isNotEmpty`:return`!IsBlank(${r})`;case`isTrue`:return`EqualsTrue(${r})`;case`isFalse`:return`!EqualsTrue(${r})`;case`equals`:return f===`number`||f===`integer`||f===`decimal`?`CompareDec(${r}, ${s}) == 0`:f===`date`||f===`datetime`?`CompareDate(${r}, ${s}) == 0`:`TextEq(${r}, ${s})`;case`notEquals`:return f===`number`||f===`integer`||f===`decimal`?`CompareDec(${r}, ${s}) != 0`:f===`date`||f===`datetime`?`CompareDate(${r}, ${s}) != 0`:`!TextEq(${r}, ${s})`;case`in`:return`MatchesList(${r}, ${s})`;case`notIn`:return`!MatchesList(${r}, ${s})`;case`contains`:return`ContainsText(${r}, ${s})`;case`notContains`:return`!ContainsText(${r}, ${s})`;case`startsWith`:return`StartsText(${r}, ${s})`;case`endsWith`:return`EndsText(${r}, ${s})`;case`gt`:return f===`date`||f===`datetime`?`CompareDate(${r}, ${s}) > 0`:`CompareDec(${r}, ${s}) > 0`;case`gte`:return f===`date`||f===`datetime`?`CompareDate(${r}, ${s}) >= 0`:`CompareDec(${r}, ${s}) >= 0`;case`lt`:return f===`date`||f===`datetime`?`CompareDate(${r}, ${s}) < 0`:`CompareDec(${r}, ${s}) < 0`;case`lte`:return f===`date`||f===`datetime`?`CompareDate(${r}, ${s}) <= 0`:`CompareDec(${r}, ${s}) <= 0`;case`between`:return f===`date`||f===`datetime`?`IsBetweenDate(${r}, ${s})`:`IsBetweenDec(${r}, ${s})`;case`lengthGt`:return`(!IsBlank(${r}) && GetLen(${r}) > ParseIntSafe(${s}))`;case`lengthLt`:return`(!IsBlank(${r}) && GetLen(${r}) < ParseIntSafe(${s}))`;case`matchesRegex`:return`(!IsBlank(${r}) && Regex.IsMatch(${r}?.ToString() ?? "", ${s}))`;default:return`false`}}function $n(i,t){let e=ke(i),n=t.className||Ie(i.name).replace(/[^A-Za-z0-9]/g,``)||`OrderPayload`,a=n.charAt(0).toUpperCase()+n.slice(1);if(t.target===`csharp`){let o=new Map(i.fields.map(E=>[E.id,E])),u=/* @__PURE__ */ new Map,s=/* @__PURE__ */ new Set;for(let E of i.fields){let F=We(E.id);s.has(F)&&(F=`${F}${s.size+1}`),s.add(F),u.set(E.id,F)}let f=i.fields.map(E=>`    public ${E.type===`boolean`?`bool?`:E.type===`integer`?`long?`:E.type===`number`||E.type===`decimal`?`decimal?`:E.type===`date`||E.type===`datetime`?`DateTime?`:E.type===`guid`?`Guid?`:E.type===`array`?`List<string>?`:`string?`} ${u.get(E.id)} { get; set; }`).join(`
`),y=e.map((E,F)=>`        // Rule ${F+1}: ${E.sentence}`).join(`
`),h=new Map(i.nodes.map(E=>[E.id,E])),_=[],g=0;for(let E of i.edges){let F=h.get(E.fromNodeId),q=h.get(E.toNodeId);if(!F||F.kind!==`effect`||!F.effect||!q||q.kind!==`target`||!q.target)continue;let V=An(Vt(F.id,i),u,o),W=q.target.fieldId,U=o.get(W)?.label??W,X=u.get(W)??We(W),J=Ve(F.id,i);_.push({index:g++,priority:F.effect.priority??100,enabled:F.effect.enabled!==!1,effectType:F.effect.effectType,setValue:F.effect.setValue??``,message:F.effect.message?.trim()??``,onlyIfEmpty:!!F.effect.onlyIfEmpty,elseEffectType:F.effect.elseEffectType,elseSetValue:F.effect.elseSetValue??``,elseMessage:F.effect.elseMessage?.trim()??``,targetFieldId:W,targetLabel:U,targetProp:X,condExpr:V,sentence:`When ${J} -> ${F.effect.effectType} ${U}`})}_.sort((E,F)=>E.priority-F.priority||E.index-F.index);let w=[],R=[],v=[],x=(E,F,q,G,V,W,U)=>{let X=o.get(V.targetFieldId);if(E===`hidden`)w.push(`        if (${U}) hiddenFields.Add(${K(V.targetFieldId)}); // ${V.sentence}`);else if(E===`disabled`)w.push(`        if (${U}) disabledFields.Add(${K(V.targetFieldId)}); // ${V.sentence}`);else if(E===`readonly`)w.push(`        if (${U}) readonlyFields.Add(${K(V.targetFieldId)}); // ${V.sentence}`);else if(E===`optional`)w.push(`        if (${U}) optionalFields.Add(${K(V.targetFieldId)}); // ${V.sentence}`);else if(E===`setValue`){let J=X?.type===`boolean`?F.trim().toLowerCase()===`true`?`true`:`false`:X?.type===`integer`?`${Math.trunc(Number(F)||0)}L`:X?.type===`number`||X?.type===`decimal`?`${Number(F)||0}m`:K(F),I=G?`(${U}) && IsBlank(dto.${V.targetProp})`:U;R.push(`        // [Prio ${V.priority}] ${V.sentence}
        if (${I}) dto.${V.targetProp} = ${J};`)}else if(E===`clearValue`)R.push(`        // [Prio ${V.priority}] ${V.sentence}
        if (${U}) dto.${V.targetProp} = null;`);else if(E===`required`){let J=q||`${V.targetLabel} is required.`;v.push(`        // [Prio ${V.priority}] ${V.sentence}
        if ((${U}) && !hiddenFields.Contains(${K(V.targetFieldId)}) && !disabledFields.Contains(${K(V.targetFieldId)}) && !optionalFields.Contains(${K(V.targetFieldId)}) && IsBlank(dto.${V.targetProp}))
        {
            errors.Add(new ValidationResult(${K(J)}, new[] { ${K(V.targetFieldId)} }));
        }`)}else if(E===`min`){let J=Number(F),I=Number.isFinite(J)?`${J}m`:`0m`,O=q||`${V.targetLabel} must be >= ${Number.isFinite(J)?J:0}.`;v.push(`        // [Prio ${V.priority}] ${V.sentence}
        if ((${U}) && !hiddenFields.Contains(${K(V.targetFieldId)}) && !disabledFields.Contains(${K(V.targetFieldId)}) && !IsBlank(dto.${V.targetProp}) && CompareDec(dto.${V.targetProp}, ${I}) < 0)
        {
            errors.Add(new ValidationResult(${K(O)}, new[] { ${K(V.targetFieldId)} }));
        }`)}else if(E===`max`){let J=Number(F),I=Number.isFinite(J)?`${J}m`:`0m`,O=q||`${V.targetLabel} must be <= ${Number.isFinite(J)?J:0}.`;v.push(`        // [Prio ${V.priority}] ${V.sentence}
        if ((${U}) && !hiddenFields.Contains(${K(V.targetFieldId)}) && !disabledFields.Contains(${K(V.targetFieldId)}) && !IsBlank(dto.${V.targetProp}) && CompareDec(dto.${V.targetProp}, ${I}) > 0)
        {
            errors.Add(new ValidationResult(${K(O)}, new[] { ${K(V.targetFieldId)} }));
        }`)}else if(E===`minLength`){let J=Math.max(0,Math.trunc(Number(F)||0)),I=q||`${V.targetLabel} must have at least ${J} characters/items.`;v.push(`        // [Prio ${V.priority}] ${V.sentence}
        if ((${U}) && !hiddenFields.Contains(${K(V.targetFieldId)}) && !disabledFields.Contains(${K(V.targetFieldId)}) && !IsBlank(dto.${V.targetProp}) && GetLen(dto.${V.targetProp}) < ${J})
        {
            errors.Add(new ValidationResult(${K(I)}, new[] { ${K(V.targetFieldId)} }));
        }`)}else if(E===`maxLength`){let J=Math.max(0,Math.trunc(Number(F)||0)),I=q||`${V.targetLabel} must have at most ${J} characters/items.`;v.push(`        // [Prio ${V.priority}] ${V.sentence}
        if ((${U}) && !hiddenFields.Contains(${K(V.targetFieldId)}) && !disabledFields.Contains(${K(V.targetFieldId)}) && !IsBlank(dto.${V.targetProp}) && GetLen(dto.${V.targetProp}) > ${J})
        {
            errors.Add(new ValidationResult(${K(I)}, new[] { ${K(V.targetFieldId)} }));
        }`)}else if(E===`pattern`){let J=q||`${V.targetLabel} does not match pattern /${F}/.`;v.push(`        // [Prio ${V.priority}] ${V.sentence}
        if ((${U}) && !hiddenFields.Contains(${K(V.targetFieldId)}) && !disabledFields.Contains(${K(V.targetFieldId)}) && !IsBlank(dto.${V.targetProp}) && !Regex.IsMatch(dto.${V.targetProp}?.ToString() ?? "", ${K(F)}))
        {
            errors.Add(new ValidationResult(${K(J)}, new[] { ${K(V.targetFieldId)} }));
        }`)}else if(E===`customError`){let J=q||F||`Validation failed for ${V.targetLabel}.`;v.push(`        // [Prio ${V.priority}] ${V.sentence}
        if ((${U}) && !hiddenFields.Contains(${K(V.targetFieldId)}) && !disabledFields.Contains(${K(V.targetFieldId)}))
        {
            errors.Add(new ValidationResult(${K(J)}, new[] { ${K(V.targetFieldId)} }));
        }`)}else if(E===`warning`){let J=q||F||`Check ${V.targetLabel}.`;v.push(`        // [Prio ${V.priority} WARNING] ${V.sentence}: if (${U}) -> ${K(J)}`)}};for(let E of _){let F=`cond_${E.index}`;if(!E.enabled){v.push(`        // [MUTED Prio ${E.priority}] ${E.sentence}`);continue}x(E.effectType,E.setValue,E.message,E.onlyIfEmpty,E,F,E.condExpr),E.elseEffectType&&x(E.elseEffectType,E.elseSetValue,E.elseMessage,E.onlyIfEmpty,E,`${F}_else`,`!(${E.condExpr})`)}let T=_.filter(E=>E.enabled&&[`required`,`min`,`max`,`pattern`,`customError`].includes(E.effectType)).map(E=>{if(E.effectType===`required`)return`        RuleFor(x => x.${E.targetProp}).NotEmpty().WithMessage(${K(E.message||`${E.targetLabel} is required.`)}).When(dto => ${E.condExpr});`;if(E.effectType===`min`){let F=Number(E.setValue),q=Number.isFinite(F)?`${F}m`:`0m`;return`        RuleFor(x => x.${E.targetProp}).Must(v => v == null || CompareDec(v, ${q}) >= 0).WithMessage(${K(E.message||`${E.targetLabel} must be >= ${Number.isFinite(F)?F:0}.`)}).When(dto => ${E.condExpr});`}if(E.effectType===`max`){let F=Number(E.setValue),q=Number.isFinite(F)?`${F}m`:`0m`;return`        RuleFor(x => x.${E.targetProp}).Must(v => v == null || CompareDec(v, ${q}) <= 0).WithMessage(${K(E.message||`${E.targetLabel} must be <= ${Number.isFinite(F)?F:0}.`)}).When(dto => ${E.condExpr});`}return E.effectType===`pattern`?`        RuleFor(x => x.${E.targetProp} == null ? "" : x.${E.targetProp}.ToString()).Matches(${K(E.setValue)}).WithMessage(${K(E.message||`${E.targetLabel} format is invalid.`)}).When(dto => (${E.condExpr}) && dto.${E.targetProp} != null);`:E.effectType===`customError`?`        RuleFor(x => x.${E.targetProp}).Must(_ => false).WithMessage(${K(E.message||E.setValue||`Validation failed`)}).When(dto => ${E.condExpr});`:`        // ${E.effectType} (${E.setValue}) on ${E.targetProp}`}).join(`
`),B=t.csharpStyle===`fluent`?`
// FluentValidation variant (requires FluentValidation NuGet package)
public class ${a}FluentValidator : FluentValidation.AbstractValidator<${a}Request>
{
    public ${a}FluentValidator()
    {
${T||`        // Add rules in the designer to emit FluentValidation constraints.`}
    }
}
`:``;return`using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.Globalization;
using System.Linq;
using System.Text.RegularExpressions;

public class ${a}Request : IValidatableObject
{
${f}

    public IEnumerable<ValidationResult> Validate(ValidationContext validationContext)
    {
${y||`        // No wired rules yet.`}
        return ${a}ServerValidator.Validate(this);
    }
}

public static class ${a}ServerValidator
{
    public static List<ValidationResult> Validate(${a}Request dto)
    {
        var errors = new List<ValidationResult>();
        var hiddenFields = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
        var disabledFields = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
        var readonlyFields = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
        var optionalFields = new HashSet<string>(StringComparer.OrdinalIgnoreCase);

        // 1. Dynamic value overrides (sorted by rule priority, multi-pass)
        for (int pass = 0; pass < 3; pass++)
        {
${R.join(`
`)||`            // No setValue / clearValue rules`}
        }

        // 2. Dynamic visibility / lock tracking
${w.join(`
`)||`        // No hidden / disabled / readonly / optional rules`}

        // 3. Baseline required checks
${i.fields.filter(E=>E.required).map(E=>{let F=u.get(E.id)??We(E.id);return`        if (!hiddenFields.Contains(${K(E.id)}) && !disabledFields.Contains(${K(E.id)}) && !optionalFields.Contains(${K(E.id)}) && IsBlank(dto.${F})) errors.Add(new ValidationResult(${K(`${E.label} is required.`)}, new[] { ${K(E.id)} }));`}).join(`
`)||`        // Optional baseline fields`}

        // 4. Compiled visual rules (required, min, max, minLength, maxLength, pattern, customError)
${v.join(`

`)||`        // No wired validation rules`}

        return errors;
    }

    private static bool IsBlank(object? v) => v == null || (v is System.Collections.ICollection col ? col.Count == 0 : string.IsNullOrWhiteSpace(v.ToString()));
    private static bool EqualsTrue(object? v) => v is bool b ? b : string.Equals(v?.ToString(), "true", StringComparison.OrdinalIgnoreCase);
    private static bool TextEq(object? a, object? b) => string.Equals((a?.ToString() ?? "").Trim(), (b?.ToString() ?? "").Trim(), StringComparison.OrdinalIgnoreCase);
    private static bool ContainsText(object? haystack, object? needle)
    {
        var n = (needle?.ToString() ?? "").Trim();
        return n.Length > 0 && (haystack?.ToString() ?? "").IndexOf(n, StringComparison.OrdinalIgnoreCase) >= 0;
    }
    private static bool StartsText(object? haystack, object? needle)
    {
        var n = (needle?.ToString() ?? "").Trim();
        return n.Length > 0 && (haystack?.ToString() ?? "").Trim().StartsWith(n, StringComparison.OrdinalIgnoreCase);
    }
    private static bool EndsText(object? haystack, object? needle)
    {
        var n = (needle?.ToString() ?? "").Trim();
        return n.Length > 0 && (haystack?.ToString() ?? "").Trim().EndsWith(n, StringComparison.OrdinalIgnoreCase);
    }
    private static int GetLen(object? v) => v is System.Collections.ICollection col ? col.Count : (v?.ToString() ?? "").Length;
    private static int ParseIntSafe(object? v) => int.TryParse(v?.ToString(), NumberStyles.Any, CultureInfo.InvariantCulture, out var i) ? i : 0;
    private static bool MatchesList(object? actual, object? csv)
    {
        var a = (actual?.ToString() ?? "").Trim();
        return (csv?.ToString() ?? "").Split(',').Any(x => string.Equals(x.Trim(), a, StringComparison.OrdinalIgnoreCase));
    }
    private static int CompareDec(object? left, object? right)
    {
        if (decimal.TryParse(left?.ToString(), NumberStyles.Any, CultureInfo.InvariantCulture, out var d1) &&
            decimal.TryParse(right?.ToString(), NumberStyles.Any, CultureInfo.InvariantCulture, out var d2))
            return d1.CompareTo(d2);
        return -1;
    }
    private static int CompareDate(object? left, object? right)
    {
        var d1 = left is DateTime dt1 ? dt1 : DateTime.TryParse(left?.ToString(), CultureInfo.InvariantCulture, DateTimeStyles.AssumeUniversal, out var p1) ? p1 : (DateTime?)null;
        var d2 = right is DateTime dt2 ? dt2 : DateTime.TryParse(right?.ToString(), CultureInfo.InvariantCulture, DateTimeStyles.AssumeUniversal, out var p2) ? p2 : (DateTime?)null;
        if (d1.HasValue && d2.HasValue) return d1.Value.CompareTo(d2.Value);
        return -1;
    }
    private static bool IsBetweenDec(object? left, object? range)
    {
        var parts = (range?.ToString() ?? "").Split(new[] { "..", "," }, StringSplitOptions.RemoveEmptyEntries);
        if (parts.Length < 2) return false;
        if (decimal.TryParse(left?.ToString(), NumberStyles.Any, CultureInfo.InvariantCulture, out var v) &&
            decimal.TryParse(parts[0].Trim(), NumberStyles.Any, CultureInfo.InvariantCulture, out var lo) &&
            decimal.TryParse(parts[1].Trim(), NumberStyles.Any, CultureInfo.InvariantCulture, out var hi))
            return v >= Math.Min(lo, hi) && v <= Math.Max(lo, hi);
        return false;
    }
    private static bool IsBetweenDate(object? left, object? range)
    {
        var parts = (range?.ToString() ?? "").Split(new[] { "..", "," }, StringSplitOptions.RemoveEmptyEntries);
        if (parts.Length < 2) return false;
        return CompareDate(left, parts[0].Trim()) >= 0 && CompareDate(left, parts[1].Trim()) <= 0;
    }
}
${B}`}let r=n.replace(/[^A-Za-z0-9_]/g,``).toUpperCase()||`RULE_SET`;return`/* Self-contained backend validator generated for: ${i.name} (zero external imports) */
export type ServerRuleFieldType =
  | 'string'
  | 'number'
  | 'integer'
  | 'decimal'
  | 'boolean'
  | 'enum'
  | 'date'
  | 'datetime'
  | 'time'
  | 'guid'
  | 'array'
  | 'object';

export interface ServerRuleFieldDef {
  id: string;
  label: string;
  type: ServerRuleFieldType;
  format?: string;
  required?: boolean;
  enumValues?: string[];
}

export interface ServerValidationRuleDocument {
  version: number;
  name: string;
  fields: ServerRuleFieldDef[];
  nodes: Array<{
    id: string;
    kind: 'condition' | 'group' | 'effect' | 'target';
    condition?: { fieldId: string; operator: string; value: string; compareMode?: 'constant' | 'field'; compareFieldId?: string };
    group?: { combinator: 'AND' | 'OR'; negate?: boolean };
    effect?: {
      effectType: string;
      setValue?: string;
      message?: string;
      enabled?: boolean;
      priority?: number;
      onlyIfEmpty?: boolean;
      elseEffectType?: string;
      elseSetValue?: string;
      elseMessage?: string;
    };
    target?: { fieldId: string };
  }>;
  edges: Array<{ id: string; fromNodeId: string; toNodeId: string }>;
}

export const ${r}_RULE_DOC: ServerValidationRuleDocument = ${_e(i)};

export interface ServerValidationResponse {
  valid: boolean;
  fieldErrors: Record<string, string[]>;
  warnings: Record<string, string[]>;
  hiddenFields: string[];
  disabledFields: string[];
  readonlyFields: string[];
  effectivePayload: Record<string, unknown>;
}

const SERVER_MAX_PASSES = 6;
const SERVER_MAX_REGEX_LEN = 512;

function isSafeServerRegex(pattern: string): boolean {
  if (typeof pattern !== 'string' || pattern.length === 0 || pattern.length > SERVER_MAX_REGEX_LEN) return false;
  let inClass = false;
  const groupQuant: boolean[] = [];
  for (let i = 0; i < pattern.length; i++) {
    const ch = pattern[i];
    if (ch === '\\\\') { i++; continue; }
    if (ch === '[' && !inClass) { inClass = true; continue; }
    if (ch === ']' && inClass) { inClass = false; continue; }
    if (inClass) continue;
    if (ch === '(') { groupQuant.push(false); continue; }
    if (ch === ')') {
      const inner = groupQuant.pop() ?? false;
      const nxt = pattern[i + 1] ?? '';
      if (nxt === '+' || nxt === '*' || nxt === '{') {
        if (inner) return false;
        if (groupQuant.length > 0) groupQuant[groupQuant.length - 1] = true;
      }
      continue;
    }
    if ((ch === '+' || ch === '*' || ch === '{') && groupQuant.length > 0) groupQuant[groupQuant.length - 1] = true;
  }
  try { new RegExp(pattern); return true; } catch { return false; }
}

function parseServerLocaleNumber(val: unknown): number | null {
  if (typeof val === 'number') return Number.isFinite(val) ? val : null;
  if (typeof val !== 'string') return null;
  let s = val.trim().replace(/[\\s\\u00A0\\u202F']/g, '');
  if (!s) return null;
  const sign = /^[+-]/.exec(s)?.[0] ?? '';
  if (sign) s = s.slice(1);
  if (!s) return null;
  const ld = s.lastIndexOf('.'), lc = s.lastIndexOf(',');
  if (ld !== -1 && lc !== -1) s = lc > ld ? s.replace(/\\./g, '').replace(',', '.') : s.replace(/,/g, '');
  else if (lc !== -1) {
    const commas = (s.match(/,/g) || []).length;
    if (commas > 1) { if (!/^\\d{1,3}(,\\d{3})+$/.test(s)) return null; s = s.replace(/,/g, ''); }
    else if (/^[1-9]\\d{0,2},\\d{3}$/.test(s)) s = s.replace(',', '');
    else s = s.replace(',', '.');
  } else if (ld !== -1 && (s.match(/\\./g) || []).length > 1) {
    if (!/^\\d{1,3}(\\.\\d{3})+$/.test(s)) return null;
    s = s.replace(/\\./g, '');
  }
  if (!/^(?:\\d+\\.?\\d*|\\.\\d+)(?:[eE][+-]?\\d+)?$/.test(s)) return null;
  const n = Number(sign + s);
  return Number.isFinite(n) ? n : null;
}

function parseServerDateYmdMs(val: unknown): number | null {
  if (val instanceof Date) {
    if (Number.isNaN(val.getTime())) return null;
    if (val.getUTCHours() === 0 && val.getUTCMinutes() === 0 && val.getUTCSeconds() === 0 && val.getUTCMilliseconds() === 0 && (val.getHours() !== 0 || val.getMinutes() !== 0)) {
      return Date.UTC(val.getUTCFullYear(), val.getUTCMonth(), val.getUTCDate());
    }
    return Date.UTC(val.getFullYear(), val.getMonth(), val.getDate());
  }
  if (typeof val !== 'string') return null;
  const m = /^(\\d{4})-(\\d{2})-(\\d{2})(?:$|[T\\s])/.exec(val.trim());
  if (!m) return null;
  const y = Number(m[1]), mo = Number(m[2]), d = Number(m[3]);
  if (mo < 1 || mo > 12 || d < 1 || d > 31) return null;
  const dt = new Date(Date.UTC(y, mo - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === mo - 1 && dt.getUTCDate() === d ? dt.getTime() : null;
}

function parseServerDateTimeMs(val: unknown): number | null {
  if (val instanceof Date) return Number.isNaN(val.getTime()) ? null : val.getTime();
  if (typeof val !== 'string') return null;
  const s = val.trim();
  if (!s) return null;
  if (/^\\d{4}-\\d{2}-\\d{2}$/.test(s)) return parseServerDateYmdMs(s);
  const iso = /^(\\d{4})-(\\d{2})-(\\d{2})(?:T|\\s)(\\d{2}):(\\d{2})(?::(\\d{2})(?:\\.(\\d{1,9}))?)?(Z|[+-]\\d{2}:?\\d{2})?$/.exec(s);
  if (!iso || parseServerDateYmdMs(\`\${iso[1]}-\${iso[2]}-\${iso[3]}\`) === null) return null;
  if (Number(iso[4]) > 23 || Number(iso[5]) > 59 || Number(iso[6] ?? '0') > 59) return null;
  const p = Date.parse(s.includes(' ') ? s.replace(' ', 'T') : s);
  return Number.isFinite(p) ? p : null;
}

function parseServerTimeMs(val: unknown): number | null {
  if (val instanceof Date) return Number.isNaN(val.getTime()) ? null : ((val.getHours() * 60 + val.getMinutes()) * 60 + val.getSeconds()) * 1000 + val.getMilliseconds();
  if (typeof val !== 'string') return null;
  const s = val.trim();
  const bare = /^(\\d{2}):(\\d{2})(?::(\\d{2})(?:\\.(\\d{1,3})\\d*)?)?$/.exec(s);
  const iso = /^(?:\\d{4}-\\d{2}-\\d{2}(?:T|\\s))(\\d{2}):(\\d{2})(?::(\\d{2})(?:\\.(\\d{1,3})\\d*)?)?(?:Z|[+-]\\d{2}:?\\d{2})?$/.exec(s);
  const m = bare ?? iso;
  if (!m) return null;
  const hh = Number(m[1]), mm = Number(m[2]), ss = Number(m[3] ?? '0'), ms = Number((m[4] ?? '0').padEnd(3, '0'));
  return hh > 23 || mm > 59 || ss > 59 ? null : ((hh * 60 + mm) * 60 + ss) * 1000 + ms;
}

function parseServerBool(val: unknown): boolean | null {
  if (typeof val === 'boolean') return val;
  if (typeof val === 'number') return val === 1 ? true : val === 0 ? false : null;
  if (typeof val !== 'string') return null;
  const t = val.trim().toLowerCase();
  return t === 'true' || t === '1' || t === 'yes' || t === 'on' ? true : t === 'false' || t === '0' || t === 'no' || t === 'off' ? false : null;
}

function normalizeServerGuid(val: unknown): string | null {
  if (typeof val !== 'string') return null;
  const c = val.trim().replace(/^[{(\\s]+|[})\\s]+$/g, '');
  if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(c)) return c.toLowerCase();
  if (/^[0-9a-f]{32}$/i.test(c)) {
    const h = c.toLowerCase();
    return \`\${h.slice(0, 8)}-\${h.slice(8, 12)}-\${h.slice(12, 16)}-\${h.slice(16, 20)}-\${h.slice(20)}\`;
  }
  return null;
}

function parseServerList(raw: string): string[] {
  const s = (raw ?? '').trim();
  if (!s) return [];
  if (s.startsWith('[') && s.endsWith(']')) {
    try { const p = JSON.parse(s); if (Array.isArray(p)) return p.map(x => String(x).trim()).filter(Boolean); } catch { /* fallback */ }
  }
  const items: string[] = [];
  let cur = '', quote: string | null = null;
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if ((ch === '"' || ch === "'") && s[i - 1] !== '\\\\') {
      if (quote === ch) quote = null; else if (!quote) quote = ch; else cur += ch;
      continue;
    }
    if (!quote && (ch === ',' || ch === ';' || ch === '|')) { if (cur.trim()) items.push(cur.trim()); cur = ''; continue; }
    cur += ch;
  }
  if (cur.trim()) items.push(cur.trim());
  return items;
}

function normalizeServerArray(val: unknown): unknown[] {
  if (val === undefined || val === null || val === -1 || val === '-1') return [];
  if (Array.isArray(val)) return val.filter(v => v !== -1 && v !== '-1');
  if (typeof val === 'string') {
    const t = val.trim();
    if (!t) return [];
    if (t.startsWith('[') && t.endsWith(']')) {
      try { const p = JSON.parse(t); if (Array.isArray(p)) return p.filter(v => v !== -1 && v !== '-1'); } catch { /* fallback */ }
    }
    return parseServerList(t).filter(v => v !== '-1');
  }
  return [val];
}

function isServerBlank(val: unknown, ft?: ServerRuleFieldType): boolean {
  if (val === undefined || val === null) return true;
  if (ft === 'boolean') return typeof val === 'boolean' ? false : typeof val === 'string' ? val.trim() === '' : typeof val === 'number' ? !Number.isFinite(val) : false;
  if (ft === 'number' || ft === 'integer' || ft === 'decimal') return typeof val === 'number' ? !Number.isFinite(val) : typeof val === 'string' ? val.trim() === '' : false;
  if (ft === 'array' || Array.isArray(val)) return normalizeServerArray(val).length === 0;
  if (ft === 'object') {
    if (typeof val === 'string') return val.trim() === '' || val.trim() === '{}';
    if (typeof val === 'object' && !(val instanceof Date)) return Object.keys(val as object).length === 0;
  }
  if (val instanceof Date) return Number.isNaN(val.getTime());
  if (typeof val === 'number') return !Number.isFinite(val);
  if (typeof val === 'boolean') return false;
  if (typeof val === 'string') return val.trim() === '';
  if (typeof val === 'object') return Object.keys(val as object).length === 0;
  return false;
}

function serverToNumeric(val: unknown, ft?: ServerRuleFieldType): number | null {
  if (ft === 'date') return parseServerDateYmdMs(val);
  if (ft === 'datetime') return parseServerDateTimeMs(val);
  if (ft === 'time') return parseServerTimeMs(val);
  return parseServerLocaleNumber(val);
}

function parseServerComparable(raw: unknown, field: ServerRuleFieldDef | undefined, isConstant: boolean): { ok: boolean; empty: boolean; kind: string; val: unknown } {
  const ft = field?.type;
  if (isServerBlank(raw, ft)) return { ok: false, empty: true, kind: 'string', val: null };
  if (ft === 'date') { const m = parseServerDateYmdMs(raw); return { ok: m !== null, empty: false, kind: 'number', val: m }; }
  if (ft === 'datetime') { const m = parseServerDateTimeMs(raw); return { ok: m !== null, empty: false, kind: 'number', val: m }; }
  if (ft === 'time') { const m = parseServerTimeMs(raw); return { ok: m !== null, empty: false, kind: 'number', val: m }; }
  if (ft === 'number' || ft === 'integer' || ft === 'decimal') { const n = parseServerLocaleNumber(raw); return { ok: n !== null, empty: false, kind: 'number', val: n }; }
  if (ft === 'boolean') { const b = parseServerBool(raw); return { ok: b !== null, empty: false, kind: 'boolean', val: b }; }
  if (ft === 'guid') { const g = normalizeServerGuid(String(raw)); return { ok: g !== null, empty: false, kind: 'guid', val: g }; }
  if (ft === 'enum') {
    const s = String(raw).trim();
    if (isConstant && field?.enumValues?.length) {
      const m = field.enumValues.find(c => c.toLowerCase() === s.toLowerCase());
      return m !== undefined ? { ok: true, empty: false, kind: 'enum', val: m.toLowerCase() } : { ok: false, empty: false, kind: 'enum', val: null };
    }
    return { ok: true, empty: false, kind: 'enum', val: s.toLowerCase() };
  }
  if (ft === 'array') {
    const items = normalizeServerArray(raw);
    return items.length > 0 ? { ok: true, empty: false, kind: 'array', val: items.map(x => String(x).trim().toLowerCase()) } : { ok: false, empty: true, kind: 'array', val: [] };
  }
  if (ft === 'object') {
    if (typeof raw === 'object' && !Array.isArray(raw) && !(raw instanceof Date)) return { ok: Object.keys(raw as object).length > 0, empty: false, kind: 'object', val: raw };
    if (typeof raw === 'string') {
      try { const p = JSON.parse(raw); if (p && typeof p === 'object' && !Array.isArray(p)) return { ok: Object.keys(p).length > 0, empty: false, kind: 'object', val: p }; } catch { return { ok: false, empty: false, kind: 'object', val: null }; }
    }
    return { ok: false, empty: false, kind: 'object', val: null };
  }
  return { ok: true, empty: false, kind: 'string', val: String(raw).trim().toLowerCase() };
}

function readServerPath(obj: Record<string, unknown>, fieldId: string): unknown {
  if (fieldId in obj) return obj[fieldId];
  if (!fieldId.includes('.')) return undefined;
  let cur: unknown = obj;
  for (const part of fieldId.split('.').filter(Boolean)) {
    if (!cur || typeof cur !== 'object' || !(part in cur)) return undefined;
    cur = (cur as Record<string, unknown>)[part];
  }
  return cur;
}

function parseServerArrayPath(fieldId: string): { arrayKey: string; itemPath: string } | null {
  const m = fieldId.match(/^([A-Za-z0-9_$.-]+?)\\[\\*\\]\\.(.+)$/);
  return m ? { arrayKey: m[1], itemPath: m[2] } : null;
}

function formatServerMsg(tpl: string | undefined, fallback: string, ctx: { label: string; value?: string; otherLabel?: string }): string {
  const raw = tpl && tpl.trim() ? tpl.trim() : fallback;
  return raw.replace(/\\{label\\}/g, ctx.label).replace(/\\{value\\}/g, ctx.value ?? '').replace(/\\{otherLabel\\}/g, ctx.otherLabel ?? '');
}

function evalServerCondition(
  cond: NonNullable<ServerValidationRuleDocument['nodes'][number]['condition']>,
  values: Record<string, unknown>,
  field?: ServerRuleFieldDef,
  compareField?: ServerRuleFieldDef
): boolean {
  const actual = readServerPath(values, cond.fieldId);
  const isFieldCmp = cond.compareMode === 'field' && Boolean(cond.compareFieldId);
  const targetField = isFieldCmp ? (compareField ?? field) : field;
  const targetRaw = isFieldCmp ? readServerPath(values, cond.compareFieldId!) : (cond.value ?? '');
  const expected = targetRaw === undefined || targetRaw === null ? '' : String(targetRaw);
  const actualBlank = isServerBlank(actual, field?.type);

  switch (cond.operator) {
    case 'isEmpty': return actualBlank;
    case 'isNotEmpty': return !actualBlank;
    case 'isTrue': return parseServerBool(actual) === true;
    case 'isFalse': return parseServerBool(actual) === false;
    case 'equals':
    case 'notEquals': {
      const pa = parseServerComparable(actual, field, false);
      const pt = parseServerComparable(targetRaw, targetField, !isFieldCmp);
      let eq = false;
      if (pa.ok && pt.ok) {
        if (pa.kind === 'array' && Array.isArray(pa.val) && Array.isArray(pt.val)) {
          const a = pa.val as string[], b = pt.val as string[];
          eq = a.length === b.length && a.every((v, i) => v === b[i]);
        } else if (pa.kind === 'object') eq = JSON.stringify(pa.val) === JSON.stringify(pt.val);
        else eq = pa.val === pt.val;
      }
      return cond.operator === 'equals' ? eq : !(pa.empty && pt.empty) && !eq;
    }
    case 'in':
    case 'notIn': {
      const rawList = Array.isArray(targetRaw) ? targetRaw.map(String) : parseServerList(expected);
      const choices = rawList.map(c => parseServerComparable(c, targetField, !isFieldCmp)).filter(c => c.ok);
      const pa = parseServerComparable(actual, field, false);
      let hit = false;
      if (pa.ok && choices.length > 0) {
        if (field?.type === 'array' && Array.isArray(pa.val)) {
          const flat = choices.flatMap(pc => (Array.isArray(pc.val) ? pc.val : [String(pc.val)]));
          hit = (pa.val as string[]).some(x => flat.includes(x));
        } else hit = choices.some(pc => pc.val === pa.val);
      }
      return cond.operator === 'in' ? hit : !hit;
    }
    case 'contains':
    case 'notContains': {
      if (isServerBlank(targetRaw)) return false;
      if (actualBlank) return cond.operator === 'notContains';
      const needle = expected.trim().toLowerCase();
      let has = false;
      if (field?.type === 'array' || Array.isArray(actual)) has = normalizeServerArray(actual).some(i => String(i).trim().toLowerCase().includes(needle));
      else if (field?.type === 'object' && typeof actual === 'object' && actual !== null) has = Object.keys(actual as object).some(k => k.toLowerCase() === needle) || JSON.stringify(actual).toLowerCase().includes(needle);
      else has = String(actual).trim().toLowerCase().includes(needle);
      return cond.operator === 'contains' ? has : !has;
    }
    case 'startsWith':
    case 'endsWith': {
      if (actualBlank || isServerBlank(targetRaw)) return false;
      const hay = String(actual).trim().toLowerCase(), needle = expected.trim().toLowerCase();
      return needle.length > 0 && (cond.operator === 'startsWith' ? hay.startsWith(needle) : hay.endsWith(needle));
    }
    case 'gt':
    case 'gte':
    case 'lt':
    case 'lte': {
      if (field?.type === 'boolean') return false;
      const ft = field?.type === 'date' || field?.type === 'datetime' || field?.type === 'time' ? field.type : 'number';
      const tft = targetField?.type === 'date' || targetField?.type === 'datetime' || targetField?.type === 'time' ? targetField.type : ft;
      const a = serverToNumeric(actual, ft), b = serverToNumeric(targetRaw, tft);
      if (a === null || b === null) return false;
      return cond.operator === 'gt' ? a > b : cond.operator === 'gte' ? a >= b : cond.operator === 'lt' ? a < b : a <= b;
    }
    case 'between': {
      if (field?.type === 'boolean') return false;
      const ft = field?.type === 'date' || field?.type === 'datetime' || field?.type === 'time' ? field.type : 'number';
      const s = expected.trim();
      const parts = Array.isArray(targetRaw) ? targetRaw : s.includes('..') ? s.split('..').map(p => p.trim()).filter(Boolean) : /\\s+to\\s+/i.test(s) ? s.split(/\\s+to\\s+/i).map(p => p.trim()).filter(Boolean) : parseServerList(s);
      if (parts.length < 2) return false;
      const a = serverToNumeric(actual, ft), b1 = serverToNumeric(parts[0], ft), b2 = serverToNumeric(parts[1], ft);
      if (a === null || b1 === null || b2 === null) return false;
      return a >= Math.min(b1, b2) && a <= Math.max(b1, b2);
    }
    case 'lengthGt':
    case 'lengthLt': {
      if (actualBlank) return false;
      const len = field?.type === 'array' || Array.isArray(actual) ? normalizeServerArray(actual).length : String(actual).length;
      const tgtLen = parseServerLocaleNumber(targetRaw);
      if (tgtLen === null) return false;
      return cond.operator === 'lengthGt' ? len > tgtLen : len < tgtLen;
    }
    case 'matchesRegex':
      return !actualBlank && isSafeServerRegex(expected) && new RegExp(expected).test(String(actual));
    default: return false;
  }
}

function evalServerMap(
  doc: ServerValidationRuleDocument,
  baseValues: Record<string, unknown>,
  fieldById: Map<string, ServerRuleFieldDef>,
  nodeById: Map<string, ServerValidationRuleDocument['nodes'][number]>,
  incoming: Map<string, string[]>
) {
  let effectiveValues: Record<string, unknown> = { ...baseValues };
  const hiddenSet = new Set<string>();
  const disabledSet = new Set<string>();
  const readonlySet = new Set<string>();
  const requiredSet = new Set<string>();
  const minByField = new Map<string, { bound: string; msg?: string }>();
  const maxByField = new Map<string, { bound: string; msg?: string }>();
  const minLenByField = new Map<string, { len: number; msg?: string }>();
  const maxLenByField = new Map<string, { len: number; msg?: string }>();
  const patternsByField = new Map<string, Array<{ regex: string; message?: string }>>();
  const customErrorsByField = new Map<string, Array<{ raw: string; otherLabel: string }>>();
  const warningsByField = new Map<string, string[]>();
  const reqMessages = new Map<string, string>();
  const otherLabelByField = new Map<string, string>();

  const resolveOtherLabel = (effId: string, tgtFid: string, seen = new Set<string>()): string => {
    const collect = (nid: string): ServerValidationRuleDocument['nodes'] => {
      if (seen.has(nid)) return [];
      seen.add(nid);
      const nd = nodeById.get(nid);
      if (!nd) return [];
      if (nd.kind === 'condition') return [nd];
      return (incoming.get(nid) ?? []).flatMap(pid => collect(pid));
    };
    const conds = collect(effId);
    for (const c of conds) if (c.condition?.compareMode === 'field' && c.condition.compareFieldId) return fieldById.get(c.condition.compareFieldId)?.label ?? c.condition.compareFieldId;
    for (const c of conds) { const s = c.condition?.fieldId; if (s && s !== tgtFid) return fieldById.get(s)?.label ?? s; }
    const first = conds[0]?.condition?.fieldId;
    return first ? (fieldById.get(first)?.label ?? first) : '';
  };

  for (let pass = 0; pass < SERVER_MAX_PASSES; pass++) {
    hiddenSet.clear(); disabledSet.clear(); readonlySet.clear(); requiredSet.clear();
    for (const f of doc.fields) if (f.required) requiredSet.add(f.id);
    minByField.clear(); maxByField.clear(); minLenByField.clear(); maxLenByField.clear();
    patternsByField.clear(); customErrorsByField.clear(); warningsByField.clear(); reqMessages.clear(); otherLabelByField.clear();

    const nodeActive = new Map<string, boolean>();
    const evalNode = (id: string, seen = new Set<string>()): boolean => {
      if (nodeActive.has(id)) return nodeActive.get(id)!;
      if (seen.has(id)) return false;
      const n = nodeById.get(id);
      if (!n) return false;
      const nextSeen = new Set(seen); nextSeen.add(id);
      const parents = incoming.get(id) ?? [];
      let res = false;
      if (n.kind === 'condition' && n.condition) {
        const cmpF = n.condition.compareMode === 'field' && n.condition.compareFieldId ? fieldById.get(n.condition.compareFieldId) : undefined;
        res = evalServerCondition(n.condition, effectiveValues, fieldById.get(n.condition.fieldId), cmpF);
      } else if (n.kind === 'group' && n.group && parents.length > 0) {
        const base = n.group.combinator === 'AND' ? parents.every(p => evalNode(p, nextSeen)) : parents.some(p => evalNode(p, nextSeen));
        res = n.group.negate ? !base : base;
      } else if (n.kind === 'effect') res = n.effect?.enabled !== false && parents.some(p => evalNode(p, nextSeen));
      else if (n.kind === 'target') res = parents.some(p => evalNode(p, nextSeen));
      nodeActive.set(id, res);
      return res;
    };
    for (const n of doc.nodes) evalNode(n.id);

    const firing: Array<{ id: string; effectType: string; setValue?: string; message?: string; onlyIfEmpty?: boolean; priority: number }> = [];
    for (const n of doc.nodes) {
      if (n.kind !== 'effect' || !n.effect || n.effect.enabled === false) continue;
      const prio = n.effect.priority ?? 100;
      if (nodeActive.get(n.id)) firing.push({ id: n.id, effectType: n.effect.effectType, setValue: n.effect.setValue, message: n.effect.message, onlyIfEmpty: n.effect.onlyIfEmpty, priority: prio });
      else if ((incoming.get(n.id)?.length ?? 0) > 0 && n.effect.elseEffectType) firing.push({ id: n.id, effectType: n.effect.elseEffectType, setValue: n.effect.elseSetValue, message: n.effect.elseMessage, onlyIfEmpty: n.effect.onlyIfEmpty, priority: prio });
    }
    firing.sort((a, b) => a.priority - b.priority);

    const nextValues: Record<string, unknown> = { ...baseValues };
    for (const e of firing) {
      const targets = doc.edges.filter(ed => ed.fromNodeId === e.id).map(ed => nodeById.get(ed.toNodeId)).filter(t => t?.kind === 'target' && t.target);
      for (const t of targets) {
        const fid = t!.target!.fieldId;
        const tf = fieldById.get(fid);
        const otherLabel = resolveOtherLabel(e.id, fid);
        if (!otherLabelByField.has(fid) && otherLabel) otherLabelByField.set(fid, otherLabel);
        if (e.effectType === 'required') { requiredSet.add(fid); if (e.message?.trim()) reqMessages.set(fid, e.message.trim()); }
        else if (e.effectType === 'optional') { requiredSet.delete(fid); reqMessages.delete(fid); }
        else if (e.effectType === 'hidden') hiddenSet.add(fid);
        else if (e.effectType === 'disabled') disabledSet.add(fid);
        else if (e.effectType === 'readonly') readonlySet.add(fid);
        else if (e.effectType === 'min' && e.setValue?.trim()) {
          const cand = e.setValue.trim();
          const ft = tf?.type === 'date' || tf?.type === 'datetime' || tf?.type === 'time' ? tf.type : 'number';
          const candN = serverToNumeric(cand, ft), cur = minByField.get(fid), curN = cur ? serverToNumeric(cur.bound, ft) : null;
          if (!cur || (candN !== null && (curN === null || candN > curN))) minByField.set(fid, { bound: cand, msg: e.message?.trim() });
        } else if (e.effectType === 'max' && e.setValue?.trim()) {
          const cand = e.setValue.trim();
          const ft = tf?.type === 'date' || tf?.type === 'datetime' || tf?.type === 'time' ? tf.type : 'number';
          const candN = serverToNumeric(cand, ft), cur = maxByField.get(fid), curN = cur ? serverToNumeric(cur.bound, ft) : null;
          if (!cur || (candN !== null && (curN === null || candN < curN))) maxByField.set(fid, { bound: cand, msg: e.message?.trim() });
        } else if (e.effectType === 'minLength' && e.setValue?.trim()) {
          const ln = parseServerLocaleNumber(e.setValue.trim());
          if (ln !== null) {
            const v = Math.max(0, Math.trunc(ln)), cur = minLenByField.get(fid);
            if (!cur || v > cur.len) minLenByField.set(fid, { len: v, msg: e.message?.trim() });
          }
        } else if (e.effectType === 'maxLength' && e.setValue?.trim()) {
          const ln = parseServerLocaleNumber(e.setValue.trim());
          if (ln !== null) {
            const v = Math.max(0, Math.trunc(ln)), cur = maxLenByField.get(fid);
            if (!cur || v < cur.len) maxLenByField.set(fid, { len: v, msg: e.message?.trim() });
          }
        } else if (e.effectType === 'pattern' && e.setValue) {
          const list = patternsByField.get(fid) ?? [];
          if (!list.some(p => p.regex === e.setValue)) list.push({ regex: e.setValue, message: e.message?.trim() });
          patternsByField.set(fid, list);
        } else if (e.effectType === 'customError') {
          const list = customErrorsByField.get(fid) ?? [];
          list.push({ raw: e.message?.trim() || e.setValue?.trim() || '', otherLabel });
          customErrorsByField.set(fid, list);
        } else if (e.effectType === 'warning') {
          const wRaw = e.message?.trim() || e.setValue?.trim() || '';
          if (wRaw) {
            const list = warningsByField.get(fid) ?? [];
            const formatted = formatServerMsg(wRaw, wRaw, { label: tf?.label ?? fid, value: String(readServerPath(nextValues, fid) ?? ''), otherLabel });
            if (!list.includes(formatted)) list.push(formatted);
            warningsByField.set(fid, list);
          }
        } else if (e.effectType === 'setValue') {
          const curVal = readServerPath(baseValues, fid);
          if (!e.onlyIfEmpty || isServerBlank(curVal, tf?.type)) {
            const ft = tf?.type, s = e.setValue ?? '';
            nextValues[fid] = ft === 'boolean' ? (parseServerBool(s) ?? false) : (ft === 'number' || ft === 'integer' || ft === 'decimal') ? (parseServerLocaleNumber(s) ?? s) : ft === 'array' ? normalizeServerArray(s) : s;
          }
        } else if (e.effectType === 'clearValue') {
          const ft = tf?.type;
          nextValues[fid] = ft === 'boolean' ? false : ft === 'array' ? [] : ft === 'object' ? {} : '';
        }
      }
    }
    if (JSON.stringify(nextValues) === JSON.stringify(effectiveValues)) break;
    effectiveValues = nextValues;
  }

  return { effectiveValues, hiddenSet, disabledSet, readonlySet, requiredSet, minByField, maxByField, minLenByField, maxLenByField, patternsByField, customErrorsByField, warningsByField, reqMessages, otherLabelByField };
}

function collectServerFieldErrors(
  f: ServerRuleFieldDef,
  val: unknown,
  state: ReturnType<typeof evalServerMap>
): string[] {
  if (state.hiddenSet.has(f.id) || state.disabledSet.has(f.id)) return [];
  const errs: string[] = [];
  const otherLabel = state.otherLabelByField.get(f.id);
  const blank = isServerBlank(val, f.type);
  const cbFail = f.type === 'boolean' && f.format === 'checkbox' && val !== true;
  if (state.requiredSet.has(f.id) && (blank || cbFail)) {
    errs.push(formatServerMsg(state.reqMessages.get(f.id), \`\${f.label} is required.\`, { label: f.label, value: String(val ?? ''), otherLabel }));
  }
  const minE = state.minByField.get(f.id);
  if (minE && !blank) {
    const violated = f.type === 'string' || f.type === 'guid'
      ? String(val).length < (parseServerLocaleNumber(minE.bound) ?? Infinity)
      : f.type === 'array'
        ? normalizeServerArray(val).length < (parseServerLocaleNumber(minE.bound) ?? Infinity)
        : (serverToNumeric(val, f.type === 'date' || f.type === 'datetime' || f.type === 'time' ? f.type : 'number') ?? Infinity) < (serverToNumeric(minE.bound, f.type === 'date' || f.type === 'datetime' || f.type === 'time' ? f.type : 'number') ?? -Infinity);
    if (violated) errs.push(formatServerMsg(minE.msg, \`\${f.label} must be >= \${minE.bound}.\`, { label: f.label, value: minE.bound, otherLabel }));
  }
  const maxE = state.maxByField.get(f.id);
  if (maxE && !blank) {
    const violated = f.type === 'string' || f.type === 'guid'
      ? String(val).length > (parseServerLocaleNumber(maxE.bound) ?? -Infinity)
      : f.type === 'array'
        ? normalizeServerArray(val).length > (parseServerLocaleNumber(maxE.bound) ?? -Infinity)
        : (serverToNumeric(val, f.type === 'date' || f.type === 'datetime' || f.type === 'time' ? f.type : 'number') ?? -Infinity) > (serverToNumeric(maxE.bound, f.type === 'date' || f.type === 'datetime' || f.type === 'time' ? f.type : 'number') ?? Infinity);
    if (violated) errs.push(formatServerMsg(maxE.msg, \`\${f.label} must be <= \${maxE.bound}.\`, { label: f.label, value: maxE.bound, otherLabel }));
  }
  const minL = state.minLenByField.get(f.id);
  const maxL = state.maxLenByField.get(f.id);
  if ((minL || maxL) && !blank) {
    const actualLen = f.type === 'array' || Array.isArray(val) ? normalizeServerArray(val).length : String(val).length;
    if (minL && actualLen < minL.len) errs.push(formatServerMsg(minL.msg, \`\${f.label} must have at least \${minL.len} characters/items.\`, { label: f.label, value: String(minL.len), otherLabel }));
    if (maxL && actualLen > maxL.len) errs.push(formatServerMsg(maxL.msg, \`\${f.label} must have at most \${maxL.len} characters/items.\`, { label: f.label, value: String(maxL.len), otherLabel }));
  }
  for (const pat of state.patternsByField.get(f.id) ?? []) {
    if (blank) continue;
    if (!isSafeServerRegex(pat.regex)) errs.push('Invalid or unsafe regex pattern configured.');
    else if (!new RegExp(pat.regex).test(String(val))) errs.push(formatServerMsg(pat.message, \`\${f.label} does not match /\${pat.regex}/.\`, { label: f.label, value: String(val), otherLabel }));
  }
  for (const ce of state.customErrorsByField.get(f.id) ?? []) {
    errs.push(formatServerMsg(ce.raw, \`\${f.label} failed custom validation.\`, { label: f.label, value: String(val ?? ''), otherLabel: ce.otherLabel }));
  }
  return errs;
}

/** Drop-in Express / Fastify / NestJS backend validator matching the visual rule graph with zero imports. */
export function validate${a}OnServer(
  payload: Record<string, unknown>,
  doc: ServerValidationRuleDocument = ${r}_RULE_DOC
): ServerValidationResponse {
  const fieldById = new Map(doc.fields.map(f => [f.id, f]));
  const nodeById = new Map(doc.nodes.map(n => [n.id, n]));
  const incoming = new Map<string, string[]>();
  for (const n of doc.nodes) incoming.set(n.id, []);
  for (const e of doc.edges) {
    if (nodeById.has(e.fromNodeId) && nodeById.has(e.toNodeId)) incoming.get(e.toNodeId)!.push(e.fromNodeId);
  }

  const rootState = evalServerMap(doc, payload, fieldById, nodeById, incoming);
  const fieldErrors: Record<string, string[]> = {};
  const warnings: Record<string, string[]> = {};

  for (const f of doc.fields) {
    if (parseServerArrayPath(f.id)) continue;
    const errs = collectServerFieldErrors(f, readServerPath(rootState.effectiveValues, f.id), rootState);
    if (errs.length > 0) fieldErrors[f.id] = errs;
    const w = rootState.warningsByField.get(f.id);
    if (w?.length) warnings[f.id] = w;
  }

  const wildcards = doc.fields
    .map(f => ({ field: f, parsed: parseServerArrayPath(f.id) }))
    .filter((x): x is { field: ServerRuleFieldDef; parsed: { arrayKey: string; itemPath: string } } => Boolean(x.parsed));

  for (const arrayKey of Array.from(new Set(wildcards.map(w => w.parsed.arrayKey)))) {
    const rawArr = readServerPath(payload, arrayKey);
    if (!Array.isArray(rawArr)) continue;
    const cols = wildcards.filter(w => w.parsed.arrayKey === arrayKey);
    rawArr.forEach((item, idx) => {
      const rowObj = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
      const scoped: Record<string, unknown> = { ...payload };
      for (const c of cols) scoped[c.field.id] = readServerPath(rowObj, c.parsed.itemPath);
      const rowState = evalServerMap(doc, scoped, fieldById, nodeById, incoming);
      for (const c of cols) {
        const rowPath = \`\${arrayKey}[\${idx}].\${c.parsed.itemPath}\`;
        const errs = collectServerFieldErrors(c.field, readServerPath(rowState.effectiveValues, c.field.id), rowState);
        if (errs.length > 0) fieldErrors[rowPath] = errs;
        const w = rowState.warningsByField.get(c.field.id);
        if (w?.length) warnings[rowPath] = w;
      }
    });
  }

  return {
    valid: Object.keys(fieldErrors).length === 0,
    fieldErrors,
    warnings,
    hiddenFields: Array.from(rootState.hiddenSet),
    disabledFields: Array.from(rootState.disabledSet),
    readonlyFields: Array.from(rootState.readonlySet),
    effectivePayload: rootState.effectiveValues,
  };
}
`}function Dn(i,t=[]){let e=ke(i),n=i.fields.filter(f=>!ve(f.id)),a=/* @__PURE__ */ new Map;for(let f of i.fields){let y=ve(f.id);if(!y)continue;let h=a.get(y.arrayKey)??[];h.push({itemPath:y.itemPath,field:f}),a.set(y.arrayKey,h)}let r=n.map(f=>`      ${JSON.stringify(f.id)}: new FormControl(${JSON.stringify(i.testValues[f.id]??f.defaultValue??``)}),`);for(let[f,y]of a){let h=y.map(_=>`${JSON.stringify(_.itemPath)}: new FormControl(${JSON.stringify(_.field.defaultValue??``)})`).join(`, `);r.push(`      ${JSON.stringify(f)}: new FormArray([new FormGroup({ ${h} })]),`)}let o=r.join(`
`),u=t.map(f=>{let y=Ne(l(k({},i),{testValues:f.values})),h=[];for(let g of Object.values(y.fieldStates)){let w=!!ve(g.fieldId);g.required&&h.push(`    expect(res.requiredFields[${JSON.stringify(g.fieldId)}]).toBe(true);`),g.hidden&&h.push(`    expect(res.hiddenFields[${JSON.stringify(g.fieldId)}]).toBe(true);`),g.disabled&&(h.push(`    expect(res.disabledFields[${JSON.stringify(g.fieldId)}]).toBe(true);`),w||h.push(`    expect(form.get(${JSON.stringify(g.fieldId)})!.disabled).toBe(true);`)),g.readonly&&h.push(`    expect(res.readonlyFields[${JSON.stringify(g.fieldId)}]).toBe(true);`),g.warnings?.length&&h.push(`    expect(res.warnings[${JSON.stringify(g.fieldId)}]?.length).toBeGreaterThan(0);`),g.hasValueOverride&&(h.push(`    expect(res.assignedValues[${JSON.stringify(g.fieldId)}]).toEqual(${JSON.stringify(g.assignedValue)});`),w||h.push(`    expect(form.get(${JSON.stringify(g.fieldId)})!.value).toEqual(${JSON.stringify(g.assignedValue)});`)),!w&&!g.disabled&&!g.hidden&&g.validationErrors.length>0&&(h.push(`    expect(res.fieldStates[${JSON.stringify(g.fieldId)}].validationErrors.length).toBeGreaterThan(0);`),h.push(`    expect(form.get(${JSON.stringify(g.fieldId)})!.invalid).toBe(true);`),g.customErrors.length>0&&h.push(`    expect(form.get(${JSON.stringify(g.fieldId)})!.errors?.['validationRuleError']).toBeTruthy();`))}let _={};for(let g of n)g.id in f.values&&(_[g.id]=f.values[g.id]);return`  it('evaluates saved scenario "${f.name.replace(/'/g,`\\'`)}"', () => {
    const form = buildForm();
    form.patchValue(${JSON.stringify(_)});
    const res = engine.applyToFormGroup(form, ruleDoc);
${h.length>0?h.join(`
`):`    expect(res).toBeTruthy();`}
  });`}).join(`

`);return`import { ${a.size>0?`FormArray, `:``}FormControl, FormGroup } from '@angular/forms';
import { describe, expect, it } from 'vitest';
import { ValidationRuleEngineService } from './validation-rule-engine.service';
import { ValidationRuleDocument } from './validation-rules.util';

const ruleDoc: ValidationRuleDocument = ${_e(i)};

describe('${i.name.replace(/'/g,`\\'`)}', () => {
  const engine = new ValidationRuleEngineService();

  function buildForm() {
    return new FormGroup({
${o}
    });
  }

  it('applies baseline rules cleanly (${e.length} rule(s))', () => {
    const form = buildForm();
    const res = engine.applyToFormGroup(form, ruleDoc);
    expect(Object.keys(res.fieldStates).length).toBe(${i.fields.length});
  });

${u||`  // Save scenarios in the Live Test tab to emit assertion blocks for each case.`}
});
`}function wt(i){try{let t=JSON.parse(i.trim()),e=n=>{let a=Array.isArray(n.blocks)?n.blocks:null,r=Array.isArray(n.edges)?n.edges:null;if(!a||!r)return null;let o=[],u=n.schema_fields_json;if(typeof u==`string`)try{o=JSON.parse(u)}catch{}else Array.isArray(u)&&(o=u);if(o.length===0){let _=/* @__PURE__ */ new Set;for(let g of a)for(let w of[`fieldId`,`field_id`,`compareFieldId`,`compare_field_id`]){let R=g[w];typeof R==`string`&&R.trim()&&_.add(R.trim())}o=Array.from(_).map(g=>({id:g,name:g,label:g.replace(/([a-z])([A-Z])/g,`$1 $2`).replace(/^./,w=>w.toUpperCase()),type:`string`,defaultValue:``}))}let s,f=n.scenarios_json;if(typeof f==`string`)try{s=JSON.parse(f)}catch{}else Array.isArray(f)&&(s=f);let y=a.map((_,g)=>{let w=String(_.kind??_.block_kind??`condition`),R={id:String(_.id??_.block_id??`b_${g+1}`),kind:w,x:Number(_.x??_.pos_x??20+g%4*248),y:Number(_.y??_.pos_y??20+Math.floor(g/4)*138)};if(w===`condition`){let v=_.compareFieldId??_.compare_field_id,x=_.compareMode??_.compare_mode;R.condition=k({fieldId:String(_.fieldId??_.field_id??o[0]?.id??``),operator:String(_.operator??`equals`),value:String(_.value??_.compare_value??``)},x===`field`&&v?{compareMode:`field`,compareFieldId:String(v)}:{})}else if(w===`group`)R.group=k({combinator:_.combinator===`OR`?`OR`:`AND`,negate:!!(_.negate??_.negate_flag)},_.label?{label:String(_.label)}:{});else if(w===`effect`){let v=_.setValue??_.effect_value,x=_.elseEffectType??_.else_effect_type,T=_.elseSetValue??_.else_effect_value,B=_.elseMessage??_.else_effect_message;R.effect=k(k(k(k(k(l(k(k({effectType:String(_.effectType??_.effect_type??`required`)},v!=null?{setValue:String(v)}:{}),_.message??_.effect_message?{message:String(_.message??_.effect_message)}:{}),{enabled:_.enabled!==!1&&_.is_enabled!==!1,priority:Number(_.priority??100)}),_.onlyIfEmpty??_.only_if_empty?{onlyIfEmpty:!!(_.onlyIfEmpty??_.only_if_empty)}:{}),_.resetOnFalse??_.reset_on_false?{resetOnFalse:!!(_.resetOnFalse??_.reset_on_false)}:{}),x?{elseEffectType:String(x)}:{}),T!=null?{elseSetValue:String(T)}:{}),B?{elseMessage:String(B)}:{})}else R.target={fieldId:String(_.fieldId??_.field_id??o[0]?.id??``)};return R}),h=r.map((_,g)=>({id:String(_.id??_.edge_id??`e_${g+1}`),fromNodeId:String(_.fromNodeId??_.from_block_id??``),toNodeId:String(_.toNodeId??_.to_block_id??``)}));return we(JSON.stringify(k({version:1,name:String(n.name??n.ruleSetName??`Imported DB Rules`),fields:o,nodes:y,edges:h,testValues:{}},Array.isArray(s)?{scenarios:s}:{})))};if(t&&typeof t==`object`&&!Array.isArray(t)){if(typeof t.schema_json==`string`)try{let a=we(t.schema_json);if(a)return{ok:!0,doc:a}}catch{}if(Array.isArray(t.blocks)&&Array.isArray(t.edges)){let a=e(t);if(a)return{ok:!0,doc:a}}if(Array.isArray(t.fields)&&Array.isArray(t.nodes)){let a=we(JSON.stringify(t));if(a)return{ok:!0,doc:a}}let n=Array.isArray(t.rules)?t.rules:Array.isArray(t.data)?t.data:null;if(n&&n.length>0)return In(n,String(t.ruleSetName||t.name||`Imported DB Rules`))}if(Array.isArray(t)&&t.length>0){let n=t[0];if(n&&typeof n==`object`&&Array.isArray(n.blocks)&&Array.isArray(n.edges)){let a=e(n);if(a)return{ok:!0,doc:a}}return In(t,`Imported DB Rules`)}return{ok:!1,error:`JSON is neither a valid ValidationRuleDocument nor DB rule rows.`}}catch(t){return{ok:!1,error:t instanceof Error?t.message:`Invalid JSON.`}}}function In(i,t){let e=/* @__PURE__ */ new Set,n=[],a=[],r=1;for(let s of i){let f=String(s.condition_field??s.sourceFieldId??s.driving_field??``),y=String(s.target_field??s.targetFieldId??``);if(!f||!y)continue;e.add(f),e.add(y);let h=s.compare_field_id?String(s.compare_field_id):void 0,_=s.compare_mode===`field`||h?`field`:void 0;h&&e.add(h);let g=20+(r-1)*138,w=`db_c_${r}`,R=`db_e_${r}`,v=`db_t_${r}`;n.push({id:w,kind:`condition`,x:20,y:g,condition:k({fieldId:f,operator:String(s.operator??`equals`),value:String(s.compare_value??s.value??``)},_&&h?{compareMode:`field`,compareFieldId:h}:{})}),n.push({id:R,kind:`effect`,x:516,y:g,effect:k(k(k(k(k(l(k({effectType:String(s.effect_type??s.effectType??`required`)},s.effect_value!==void 0&&s.effect_value!==null?{setValue:String(s.effect_value)}:{}),{message:String(s.message??s.effect_message??``),enabled:s.enabled!==!1&&s.is_enabled!==!1&&s.is_active!==!1,priority:Number(s.priority??100)}),s.only_if_empty!==void 0?{onlyIfEmpty:!!s.only_if_empty}:{}),s.reset_on_false!==void 0?{resetOnFalse:!!s.reset_on_false}:{}),s.else_effect_type?{elseEffectType:String(s.else_effect_type)}:{}),s.else_effect_value!==void 0&&s.else_effect_value!==null?{elseSetValue:String(s.else_effect_value)}:{}),s.else_effect_message?{elseMessage:String(s.else_effect_message)}:{})}),n.push({id:v,kind:`target`,x:764,y:g,target:{fieldId:y}}),a.push({id:`db_ed1_${r}`,fromNodeId:w,toNodeId:R}),a.push({id:`db_ed2_${r}`,fromNodeId:R,toNodeId:v}),r++}if(n.length===0)return{ok:!1,error:`DB rows did not contain condition_field / target_field pairs.`};let o=Array.from(e).map(s=>({id:s,name:s,label:s.replace(/([a-z])([A-Z])/g,`$1 $2`).replace(/^./,f=>f.toUpperCase()),type:`string`,defaultValue:``})),u={};for(let s of o)u[s.id]=``;return{ok:!0,doc:{version:1,name:t,fields:o,nodes:n,edges:a,testValues:u}}}var Li=[`fieldPanel`];var Ai=[`canvasViewport`];var ie=(i,t)=>t.id;var dt=(i,t)=>t.value;var $i=(i,t)=>t.arrayKey;var Di=(i,t)=>t.fieldId;var Mi=(i,t)=>t.field.id;function Oi(i,t){if(i&1&&(Qo(0,`option`,16),GE(1),nc()),i&2){let e=t.$implicit;Af(`value`,e.id),py(),Xf(e.name)}}function qi(i,t){if(i&1&&(Qo(0,`span`,17),GE(1),nc()),i&2){let e=mE();py(),Xf(e.copyNote())}}function Bi(i,t){i&1&&GE(0,` Import Validation Rules JSON `)}function Pi(i,t){i&1&&GE(0,` Import Fields (TypeScript, C#, Java, SQL DDL, JSON, YAML, GraphQL, Zod, CSV) `)}function Ui(i,t){i&1&&GE(0,` Load Baseline v1 Rules JSON (for Version Diff) `)}function ji(i,t){i&1&&GE(0,` Export Validation Rules JSON `)}function Hi(i,t){if(i&1){let e=gE();Qo(0,`button`,41),jf(`click`,function(){Sl(e);let a=mE(2);return Nl(a.applyRulesJsonImport())}),GE(1,`Apply Rules JSON`),nc()}}function Wi(i,t){if(i&1){let e=gE();Qo(0,`button`,41),jf(`click`,function(){Sl(e);let a=mE(2);return Nl(a.applyFieldsJsonImport())}),GE(1,`Load Fields`),nc()}}function Ki(i,t){if(i&1){let e=gE();Qo(0,`button`,41),jf(`click`,function(){Sl(e);let a=mE(2);return Nl(a.applyBaselineImport())}),GE(1,`Load Baseline v1`),nc()}}function Gi(i,t){if(i&1){let e=gE();Qo(0,`button`,38),jf(`click`,function(){Sl(e);let a=mE(2);return Nl(a.copyRulesJson())}),GE(1,`Copy JSON`),nc(),Qo(2,`button`,41),jf(`click`,function(){Sl(e);let a=mE(2);return Nl(a.downloadRulesJson())}),GE(3,`Download .json`),nc()}}function Ji(i,t){if(i&1&&Of(0,`app-code-editor`,40),i&2){let e=mE(2);Af(`value`,e.exportedJson())(`readOnly`,!0)}}function zi(i,t){if(i&1&&(Qo(0,`div`,43),GE(1),nc()),i&2){let e=mE(3);py(),Xf(e.importError())}}function Yi(i,t){if(i&1){let e=gE();Qo(0,`app-code-editor`,42),op(`valueChange`,function(a){Sl(e);let r=mE(2);return ZE(r.importText,a)||(r.importText=a),Nl(a)}),nc(),rE(1,zi,2,1,`div`,43)}if(i&2){let e=mE(2);rp(`value`,e.importText),Af(`language`,e.ioDrawer()===`import-fields`?`plaintext`:`json`),py(),iE(e.importError()?1:-1)}}function Xi(i,t){if(i&1){let e=gE();Qo(0,`div`,22)(1,`div`,35)(2,`span`,36),rE(3,Bi,1,0)(4,Pi,1,0)(5,Ui,1,0)(6,ji,1,0),nc(),Qo(7,`div`,12),rE(8,Hi,2,0,`button`,37)(9,Wi,2,0,`button`,37)(10,Ki,2,0,`button`,37)(11,Gi,4,0),Qo(12,`button`,38),jf(`click`,function(){Sl(e);let a=mE();return Nl(a.ioDrawer.set(`none`))}),GE(13,`Close`),nc()()(),Qo(14,`div`,39),rE(15,Ji,1,2,`app-code-editor`,40)(16,Yi,2,3),nc()()}if(i&2){let e=mE();py(3),iE(e.ioDrawer()===`import-rules`?3:e.ioDrawer()===`import-fields`?4:e.ioDrawer()===`import-baseline`?5:6),py(5),iE(e.ioDrawer()===`import-rules`?8:e.ioDrawer()===`import-fields`?9:e.ioDrawer()===`import-baseline`?10:11),py(7),iE(e.ioDrawer()===`export-rules`?15:16)}}function Qi(i,t){if(i&1){let e=gE();Qo(0,`mat-card`,24)(1,`div`,44)(2,`span`,36),GE(3),nc(),Qo(4,`button`,45),jf(`click`,function(){Sl(e);let a=mE();return Nl(a.fieldsCollapsed.set(!0))}),Qo(5,`mat-icon`),GE(6,`chevron_left`),nc()()(),Qo(7,`app-schema-field-panel`,46,0),jf(`fieldSelected`,function(a){Sl(e);let r=mE();return Nl(r.selectedFieldId.set(a))})(`addConditionForField`,function(a){Sl(e);let r=mE();return Nl(r.addBlock(`condition`,{fieldId:a}))})(`addTargetForField`,function(a){Sl(e);let r=mE();return Nl(r.addBlock(`target`,{fieldId:a}))})(`createField`,function(a){Sl(e);let r=mE();return Nl(r.addField(a))})(`updateField`,function(a){Sl(e);let r=mE();return Nl(r.updateField(a))})(`removeField`,function(a){Sl(e);let r=mE();return Nl(r.removeField(a))})(`fieldContextMenu`,function(a){Sl(e);let r=mE();return Nl(r.openFieldContextMenu(a))}),nc()()}if(i&2){let e=mE();py(3),ac(`Schema Fields (`,e.doc().fields.length,`)`),py(4),Af(`fields`,e.doc().fields)(`fieldStates`,e.evalResult().fieldStates)(`selectedFieldId`,e.selectedFieldId())}}function Zi(i,t){if(i&1){let e=gE();Qo(0,`button`,47),jf(`click`,function(){Sl(e);let a=mE();return Nl(a.fieldsCollapsed.set(!1))}),Qo(1,`mat-icon`),GE(2,`view_list`),nc()()}}function ea(i,t){if(i&1){let e=gE();Qo(0,`button`,48),jf(`click`,function(){Sl(e);let a=mE();return Nl(a.cycleWheelMode())}),GE(1),nc(),Qo(2,`button`,49),jf(`click`,function(){Sl(e);let a=mE();return Nl(a.adjustZoom(-.1))}),Qo(3,`mat-icon`),GE(4,`remove`),nc()(),Qo(5,`span`,50),GE(6),nc(),Qo(7,`button`,51),jf(`click`,function(){Sl(e);let a=mE();return Nl(a.adjustZoom(.1))}),Qo(8,`mat-icon`),GE(9,`add`),nc()(),Qo(10,`button`,52),jf(`click`,function(){Sl(e);let a=mE();return Nl(a.fitToView())}),Qo(11,`mat-icon`),GE(12,`fit_screen`),nc()(),Qo(13,`button`,53),jf(`click`,function(){Sl(e);let a=mE();return Nl(a.resetView())}),Qo(14,`mat-icon`),GE(15,`center_focus_strong`),nc()()}if(i&2){let e=mE();Af(`title`,e.wheelTooltip()),py(),ac(` `,e.wheelLabel(),` `),py(5),ac(``,(e.zoom()*100).toFixed(0),`%`)}}function ta(i,t){if(i&1&&(Qo(0,`option`,16),GE(1),nc()),i&2){let e=t.$implicit;Af(`value`,e.id),py(),Xf(e.label)}}function na(i,t){if(i&1&&(Qo(0,`option`,16),GE(1),nc()),i&2){let e=t.$implicit;Af(`value`,e.value),py(),Xf(e.label)}}function ia(i,t){if(i&1&&(Qo(0,`option`,16),GE(1),nc()),i&2){let e=t.$implicit;Af(`value`,e.id),py(),Xf(e.label)}}function aa(i,t){if(i&1){let e=gE();Qo(0,`select`,82),jf(`change`,function(a){Sl(e);let r=mE(4);return Nl(r.quickCompareFieldId.set(a.target.value))}),cE(1,ia,2,2,`option`,16,ie),nc()}if(i&2){let e=mE(4);Af(`value`,e.quickCompareFieldId()),py(),lE(e.doc().fields)}}function ra(i,t){if(i&1&&(Qo(0,`option`,16),GE(1),nc()),i&2){let e=t.$implicit;Af(`value`,e),py(),Xf(e)}}function oa(i,t){if(i&1){let e=gE();Qo(0,`select`,83),jf(`change`,function(a){Sl(e);let r=mE(4);return Nl(r.quickValue.set(a.target.value))}),cE(1,ra,2,2,`option`,16,aE),nc()}if(i&2){let e=mE(4);Af(`value`,e.quickValue()),py(),lE(e.quickSourceField().enumValues)}}function la(i,t){if(i&1){let e=gE();Qo(0,`input`,84),jf(`input`,function(a){Sl(e);let r=mE(4);return Nl(r.quickValue.set(a.target.value))}),nc()}if(i&2){let e=mE(4);Af(`value`,e.quickValue())}}function sa(i,t){if(i&1){let e=gE();Qo(0,`select`,76),jf(`change`,function(a){Sl(e);let r=mE(3);return Nl(r.quickCompareMode.set(a.target.value))}),Qo(1,`option`,77),GE(2,`Value`),nc(),Qo(3,`option`,78),GE(4,`Field`),nc()(),rE(5,aa,3,1,`select`,79)(6,oa,3,1,`select`,80)(7,la,1,1,`input`,81)}if(i&2){let e=mE(3);Af(`value`,e.quickCompareMode()),py(5),iE(e.quickCompareMode()===`field`?5:e.quickSourceField()?.enumValues?.length?6:7)}}function da(i,t){if(i&1&&(Qo(0,`option`,16),GE(1),nc()),i&2){let e=t.$implicit;Af(`value`,e.id),py(),Xf(e.label)}}function ca(i,t){if(i&1){let e=gE();Qo(0,`input`,85),jf(`input`,function(a){Sl(e);let r=mE(3);return Nl(r.quickSetValue.set(a.target.value))}),nc()}if(i&2){let e=mE(3);Af(`value`,e.quickSetValue())(`placeholder`,e.quickEffectType()===`customError`?`Error message`:e.quickEffectType()===`warning`?`Warning message`:e.quickEffectType()===`pattern`?`Regex pattern`:`Value`)}}function ua(i,t){if(i&1&&(Qo(0,`div`,43),GE(1),nc()),i&2){let e=mE(3);py(),Xf(e.quickRuleError())}}function fa(i,t){if(i&1){let e=gE();Qo(0,`div`,54)(1,`div`,12)(2,`input`,55),jf(`input`,function(a){Sl(e);let r=mE(2);return Nl(r.quickEnglishText.set(a.target.value))})(`keydown.enter`,function(){Sl(e);let a=mE(2);return Nl(a.buildFromEnglishSentence())}),nc(),Qo(3,`button`,41),jf(`click`,function(){Sl(e);let a=mE(2);return Nl(a.buildFromEnglishSentence())}),Qo(4,`mat-icon`),GE(5,`auto_fix_high`),nc(),Qo(6,`span`),GE(7,`Build from Text`),nc()()(),Qo(8,`div`,12)(9,`span`,56),GE(10,`When`),nc(),Qo(11,`select`,57),jf(`change`,function(a){Sl(e);let r=mE(2);return Nl(r.onQuickSourceFieldChange(a.target.value))}),cE(12,ta,2,2,`option`,16,ie),nc(),Qo(14,`select`,58),jf(`change`,function(a){Sl(e);let r=mE(2);return Nl(r.quickOperator.set(a.target.value))}),cE(15,na,2,2,`option`,16,dt),nc(),rE(17,sa,8,2),Qo(18,`span`,56),GE(19,`make`),nc(),Qo(20,`select`,59),jf(`change`,function(a){Sl(e);let r=mE(2);return Nl(r.quickTargetFieldId.set(a.target.value))}),cE(21,da,2,2,`option`,16,ie),nc(),Qo(23,`select`,60),jf(`change`,function(a){Sl(e);let r=mE(2);return Nl(r.quickEffectType.set(a.target.value))}),Qo(24,`option`,61),GE(25,`Required`),nc(),Qo(26,`option`,62),GE(27,`Optional`),nc(),Qo(28,`option`,63),GE(29,`Disabled`),nc(),Qo(30,`option`,64),GE(31,`Read-Only`),nc(),Qo(32,`option`,65),GE(33,`Hidden`),nc(),Qo(34,`option`,66),GE(35,`Set Value`),nc(),Qo(36,`option`,67),GE(37,`Clear Value`),nc(),Qo(38,`option`,68),GE(39,`Min Value`),nc(),Qo(40,`option`,69),GE(41,`Max Value`),nc(),Qo(42,`option`,70),GE(43,`Min Length`),nc(),Qo(44,`option`,71),GE(45,`Max Length`),nc(),Qo(46,`option`,72),GE(47,`Regex Pattern`),nc(),Qo(48,`option`,73),GE(49,`Warning`),nc(),Qo(50,`option`,74),GE(51,`Custom Error`),nc()(),rE(52,ca,1,2,`input`,75),Qo(53,`button`,41),jf(`click`,function(){Sl(e);let a=mE(2);return Nl(a.addQuickRule())}),Qo(54,`mat-icon`),GE(55,`add_task`),nc(),Qo(56,`span`),GE(57,`Add & Wire`),nc()()(),rE(58,ua,2,1,`div`,43),nc()}if(i&2){let e=mE(2);py(2),Af(`value`,e.quickEnglishText()),py(9),Af(`value`,e.quickSourceFieldId()),py(),lE(e.doc().fields),py(2),Af(`value`,e.quickOperator()),py(),lE(e.quickSourceOperators()),py(2),iE(e.quickNeedsValue()?17:-1),py(3),Af(`value`,e.quickTargetFieldId()),py(),lE(e.doc().fields),py(2),Af(`value`,e.quickEffectType()),py(29),iE(e.quickEffectType()===`setValue`||e.quickEffectType()===`min`||e.quickEffectType()===`max`||e.quickEffectType()===`minLength`||e.quickEffectType()===`maxLength`||e.quickEffectType()===`pattern`||e.quickEffectType()===`warning`||e.quickEffectType()===`customError`?52:-1),py(6),iE(e.quickRuleError()?58:-1)}}function pa(i,t){if(i&1&&rE(0,fa,59,8,`div`,54),i&2){let e=mE();iE(e.quickRuleOpen()?0:-1)}}function ma(i,t){if(i&1&&(Qo(0,`option`,16),GE(1),nc()),i&2){let e=t.$implicit,n=mE(3);Af(`value`,e.id),py(),ep(``,e.kind.toUpperCase(),`: `,n.nodeSummaryTitle(e))}}function _a(i,t){if(i&1){let e=gE();Qo(0,`select`,108),jf(`change`,function(a){Sl(e);let r=mE(2);return Nl(r.jumpToBlock(a.target.value))}),cE(1,ma,2,3,`option`,16,ie),nc()}if(i&2){let e=mE(2);Af(`value`,e.selectedNodeId()),py(),lE(e.doc().nodes)}}function ga(i,t){i&1&&(Qo(0,`strong`),GE(1,`Wiring active:`),nc(),GE(2,` Click a highlighted ○ in port (or Esc) `))}function ya(i,t){if(i&1&&GE(0),i&2){let e=mE(2);ep(` Drag blocks · Click out → in to wire · `,e.activeConditionCount(),`/`,e.totalConditionCount(),` conditions active `)}}function va(i,t){if(i&1&&(Qo(0,`div`,99)(1,`mat-icon`),GE(2,`info`),nc(),Qo(3,`span`),GE(4),nc()()),i&2){let e=mE(2);py(4),Xf(e.wireFeedback())}}function ha(i,t){if(i&1){let e=gE();jl(),Qo(0,`path`,109),jf(`contextmenu`,function(a){let r=Sl(e).$implicit,o=mE(2);return Nl(o.openEdgeContextMenu(a,r.id))})(`click`,function(a){let r=Sl(e).$implicit,o=mE(2);return Nl(o.removeEdge(r.id,a))}),nc()}if(i&2){let e=t.$implicit;Wf(`active`,e.active)(`error`,e.error)(`muted`,e.muted)(`chain-hit`,e.chainHit),kf(`d`,e.path)}}function ba(i,t){i&1&&(jl(),Of(0,`path`,104)),i&2&&kf(`d`,t)}function xa(i,t){if(i&1){let e=gE();Qo(0,`button`,110),jf(`contextmenu`,function(a){let r=Sl(e).$implicit,o=mE(2);return Nl(o.openEdgeContextMenu(a,r.id))})(`click`,function(a){let r=Sl(e).$implicit,o=mE(2);return Nl(o.removeEdge(r.id,a))}),Qo(1,`mat-icon`),GE(2,`close`),nc()()}if(i&2){let e=t.$implicit;Gf(`left`,e.midX-10,`px`)(`top`,e.midY-10,`px`)}}function Ca(i,t){i&1&&GE(0,` CYCLE `)}function Sa(i,t){i&1&&GE(0,` MUTED `)}function Ta(i,t){if(i&1&&GE(0),i&2){mE();let e=KE(0);ac(` `,e?.active?`APPLIED`:`IDLE`,` `)}}function Ea(i,t){if(i&1&&GE(0),i&2){mE();let e=KE(0);ac(` `,e?.active?`TRUE`:`FALSE`,` `)}}function Va(i,t){i&1&&GE(0,` UNWIRED `)}function wa(i,t){if(i&1){let e=gE();Qo(0,`button`,124),jf(`click`,function(a){Sl(e);let r=mE().$implicit,o=mE(2);return Nl(o.toggleEffectMuted(r.id,a))}),GE(1),nc()}if(i&2){let e=mE().$implicit;Wf(`muted`,e.effect.enabled===!1),Af(`title`,(e.effect.enabled===!1?`Unmute`:`Mute`)+` rule · Priority `+(e.effect.priority??100)),py(),ac(` P`,e.effect.priority??100,` `)}}function Ra(i,t){if(i&1){let e=gE();Qo(0,`button`,125),jf(`click`,function(a){Sl(e);let r=mE().$implicit,o=mE(2);return Nl(o.completeWiring(r.id,a))}),Of(1,`span`,126),Qo(2,`span`),GE(3,`in`),nc()()}if(i&2){let e=mE().$implicit,n=mE(2);Wf(`ready`,n.canAcceptWire(e)),kf(`aria-label`,`Connect input to `+n.nodeSummaryTitle(e))}}function Na(i,t){i&1&&(Qo(0,`span`,122),GE(1,`Condition`),nc())}function ka(i,t){if(i&1){let e=gE();Qo(0,`button`,127),jf(`click`,function(a){Sl(e);let r=mE().$implicit,o=mE(2);return Nl(o.startWiring(r.id,a))}),Qo(1,`span`),GE(2,`out`),nc(),Of(3,`span`,126),nc()}if(i&2){let e=mE().$implicit,n=mE(2);Wf(`wiring`,n.wiringFromNodeId()===e.id),kf(`aria-label`,`Start wire from `+n.nodeSummaryTitle(e))}}function Ia(i,t){i&1&&(Qo(0,`span`,122),GE(1,`Target`),nc())}function Fa(i,t){if(i&1){let e=gE();sp(0),Qo(1,`div`,111),jf(`pointerdown`,function(a){let r=Sl(e).$implicit,o=mE(2);return Nl(o.onNodePointerDown(r,a))})(`contextmenu`,function(a){let r=Sl(e).$implicit,o=mE(2);return Nl(o.openNodeContextMenu(a,r))})(`click`,function(a){let r=Sl(e).$implicit,o=mE(2);return a.stopPropagation(),Nl(o.selectedNodeId.set(r.id))}),Qo(2,`div`,112)(3,`mat-icon`,113),GE(4),nc(),Qo(5,`span`,114),GE(6),nc(),Qo(7,`span`,115),rE(8,Ca,1,0)(9,Sa,1,0)(10,Ta,1,1)(11,Ea,1,1)(12,Va,1,0),nc(),Qo(13,`button`,116),jf(`click`,function(a){let r=Sl(e).$implicit,o=mE(2);return Nl(o.removeNode(r.id,a))}),Qo(14,`mat-icon`),GE(15,`close`),nc()()(),Qo(16,`div`,117)(17,`div`,118),GE(18),nc(),rE(19,wa,2,4,`button`,119),nc(),Qo(20,`div`,120),rE(21,Ra,4,3,`button`,121)(22,Na,2,0,`span`,122),rE(23,ka,4,3,`button`,123)(24,Ia,2,0,`span`,122),nc()()}if(i&2){let e=t.$implicit,n=mE(2),a=YE(n.evalResult().nodeStates[e.id]),r=n.diagnosticNodeIds().has(e.id);py(),RE(`vr-node kind-`+e.kind),Gf(`left`,e.x,`px`)(`top`,e.y,`px`)(`width`,n.nodeWidth,`px`),Wf(`selected`,n.selectedNodeId()===e.id)(`chain-hit`,n.selectedChainIds().nodes.has(e.id)&&n.selectedNodeId()!==e.id)(`state-true`,a?.evaluated&&a?.active)(`state-false`,a?.evaluated&&!a?.active)(`state-error`,r||a?.inCycle)(`state-muted`,e.kind===`effect`&&e.effect?.enabled===!1)(`wire-ready`,n.canAcceptWire(e)),py(3),Xf(n.nodeIcon(e)),py(),kf(`title`,n.nodeSummaryTitle(e)),py(),Xf(n.nodeSummaryTitle(e)),py(),Wf(`true`,a?.active)(`muted`,e.kind===`effect`&&e.effect?.enabled===!1),py(),iE(a?.inCycle?8:e.kind===`effect`&&e.effect?.enabled===!1?9:e.kind===`target`?10:a?.evaluated?11:12),py(9),kf(`title`,n.nodeSubtitle(e)),py(),Xf(n.nodeSubtitle(e)),py(),iE(e.kind===`effect`&&e.effect?19:-1),py(2),iE(e.kind!==`condition`?21:22),py(2),iE(e.kind!==`target`?23:24)}}function La(i,t){if(i&1&&(Qo(0,`div`,128),jf(`pointerdown`,function(n){return n.stopPropagation()}),Qo(1,`strong`),GE(2),nc(),Qo(3,`span`),GE(4,`Use `),Qo(5,`b`),GE(6,`+ Condition`),nc(),GE(7,`, `),Qo(8,`b`),GE(9,`+ Quick Rule`),nc(),GE(10,`, or the left Schema Fields panel to wire rules for the imported fields.`),nc()()),i&2){let e=mE(2);py(2),ac(`Schema loaded (`,e.doc().fields.length,` fields)`)}}function Aa(i,t){if(i&1){let e=gE();Qo(0,`div`,86)(1,`button`,87),jf(`click`,function(){Sl(e);let a=mE();return Nl(a.toggleQuickRuleBar())}),Qo(2,`mat-icon`),GE(3,`bolt`),nc(),Qo(4,`span`),GE(5),nc()(),Qo(6,`button`,88),jf(`click`,function(){Sl(e);let a=mE();return Nl(a.addBlock(`condition`))}),GE(7,` + Condition `),nc(),Qo(8,`button`,89),jf(`click`,function(){Sl(e);let a=mE();return Nl(a.addBlock(`group`,{combinator:`AND`}))}),GE(9,` + AND Group `),nc(),Qo(10,`button`,90),jf(`click`,function(){Sl(e);let a=mE();return Nl(a.addBlock(`group`,{combinator:`OR`}))}),GE(11,` + OR Group `),nc(),Qo(12,`button`,91),jf(`click`,function(){Sl(e);let a=mE();return Nl(a.addBlock(`effect`,{effectType:`required`}))}),GE(13,` + Required `),nc(),Qo(14,`button`,92),jf(`click`,function(){Sl(e);let a=mE();return Nl(a.addBlock(`effect`,{effectType:`disabled`}))}),GE(15,` + Disabled `),nc(),Qo(16,`button`,93),jf(`click`,function(){Sl(e);let a=mE();return Nl(a.addBlock(`effect`,{effectType:`hidden`}))}),GE(17,` + Hidden `),nc(),Qo(18,`button`,94),jf(`click`,function(){Sl(e);let a=mE();return Nl(a.addBlock(`effect`,{effectType:`setValue`}))}),GE(19,` + Set Value `),nc(),Qo(20,`button`,95),jf(`click`,function(){Sl(e);let a=mE();return Nl(a.addBlock(`effect`,{effectType:`clearValue`}))}),GE(21,` + Clear `),nc(),Qo(22,`button`,96),jf(`click`,function(){Sl(e);let a=mE();return Nl(a.addBlock(`target`))}),GE(23,` + Target `),nc(),rE(24,_a,3,1,`select`,97),Qo(25,`span`,98),rE(26,ga,3,0)(27,ya,1,2),nc()(),rE(28,va,5,1,`div`,99),Qo(29,`div`,100,1),jf(`pointerdown`,function(a){Sl(e);let r=mE();return Nl(r.startCanvasPan(a))})(`contextmenu`,function(a){Sl(e);let r=mE();return Nl(r.openCanvasContextMenu(a))})(`click`,function(){Sl(e);let a=mE();return Nl(a.onCanvasClick())}),Qo(31,`div`,101),jl(),Qo(32,`svg`,102),cE(33,ha,1,9,`path`,103,ie),rE(35,ba,1,1,`path`,104),nc(),cE(36,xa,3,4,`button`,105,ie),cE(38,Fa,25,36,`div`,106,ie),nc(),rE(40,La,11,1,`div`,107),nc()}if(i&2){let e,n=mE();py(),Wf(`active`,n.quickRuleOpen()),py(4),Xf(n.quickRuleOpen()?`Close Quick Rule`:`+ Quick Rule`),py(19),iE(n.doc().nodes.length>0?24:-1),py(2),iE(n.wiringFromNodeId()?26:27),py(2),iE(n.wireFeedback()?28:-1),py(),Gf(`background-position`,n.panX()+`px `+n.panY()+`px`)(`background-size`,20*n.zoom()+`px `+20*n.zoom()+`px`),py(2),Gf(`width`,n.stageBounds().width,`px`)(`height`,n.stageBounds().height,`px`)(`transform`,`translate(`+n.panX()+`px, `+n.panY()+`px) scale(`+n.zoom()+`)`),py(),kf(`width`,n.stageBounds().width)(`height`,n.stageBounds().height),py(),lE(n.renderedWires()),py(2),iE((e=n.previewWirePath())?35:-1,e),py(),lE(n.renderedWires()),py(2),lE(n.doc().nodes),py(2),iE(n.doc().nodes.length===0?40:-1)}}function $a(i,t){if(i&1&&(Qo(0,`option`,16),GE(1),nc()),i&2){let e=t.$implicit;Af(`value`,e.id),py(),Xf(e.label)}}function Da(i,t){if(i&1&&(Qo(0,`option`,16),GE(1),nc()),i&2){let e=t.$implicit;Af(`value`,e.value),py(),Xf(e.label)}}function Ma(i,t){if(i&1&&(Qo(0,`option`,16),GE(1),nc()),i&2){let e=t.$implicit;Af(`value`,e.id),py(),Xf(e.label)}}function Oa(i,t){if(i&1){let e=gE();Qo(0,`select`,140),jf(`change`,function(a){Sl(e);let r=mE(3).$implicit,o=mE(2);return Nl(o.updateConditionNodeById(r.primaryConditionNodeId,{compareFieldId:a.target.value}))}),cE(1,Ma,2,2,`option`,16,ie),nc()}if(i&2){let e=mE(3).$implicit,n=mE(2);Af(`value`,e.primaryCompareFieldId),kf(`aria-label`,`Compare field for `+e.targetFieldLabel),py(),lE(n.doc().fields)}}function qa(i,t){if(i&1&&(Qo(0,`option`,16),GE(1),nc()),i&2){let e=t.$implicit;Af(`value`,e),py(),Xf(e)}}function Ba(i,t){if(i&1){let e=gE();Qo(0,`select`,140),jf(`change`,function(a){Sl(e);let r=mE(3).$implicit,o=mE(2);return Nl(o.updateConditionNodeById(r.primaryConditionNodeId,{value:a.target.value}))}),cE(1,qa,2,2,`option`,16,aE),nc()}if(i&2){mE();let e=KE(0),n=mE(2).$implicit;Af(`value`,n.primaryValue),kf(`aria-label`,`Condition value for `+n.targetFieldLabel),py(),lE(e.enumValues)}}function Pa(i,t){if(i&1){let e=gE();Qo(0,`input`,149),jf(`input`,function(a){Sl(e);let r=mE(3).$implicit,o=mE(2);return Nl(o.updateConditionNodeById(r.primaryConditionNodeId,{value:a.target.value}))}),nc()}if(i&2){let e=mE(3).$implicit;Af(`value`,e.primaryValue),kf(`aria-label`,`Condition value for `+e.targetFieldLabel)}}function Ua(i,t){if(i&1){let e=gE();sp(0),Qo(1,`select`,140),jf(`change`,function(a){Sl(e);let r=mE(2).$implicit,o=mE(2);return Nl(o.updateConditionNodeById(r.primaryConditionNodeId,{compareMode:a.target.value,compareFieldId:r.primaryCompareFieldId||o.doc().fields[0]?.id}))}),Qo(2,`option`,77),GE(3,`Val`),nc(),Qo(4,`option`,78),GE(5,`Fld`),nc()(),rE(6,Oa,3,2,`select`,147)(7,Ba,3,2,`select`,147)(8,Pa,1,2,`input`,148)}if(i&2){let e=mE(2).$implicit,n=YE(mE(2).getFieldById(e.primaryFieldId));py(),Af(`value`,e.primaryCompareMode??`constant`),kf(`aria-label`,`Compare mode for `+e.targetFieldLabel),py(5),iE(e.primaryCompareMode===`field`?6:n?.enumValues?.length&&e.primaryOperator!==`in`&&e.primaryOperator!==`notIn`?7:8)}}function ja(i,t){if(i&1){let e=gE();Qo(0,`div`,12)(1,`select`,140),jf(`change`,function(a){Sl(e);let r=mE().$implicit,o=mE(2);return Nl(o.updateConditionNodeById(r.primaryConditionNodeId,{fieldId:a.target.value}))}),cE(2,$a,2,2,`option`,16,ie),nc(),Qo(4,`select`,140),jf(`change`,function(a){Sl(e);let r=mE().$implicit,o=mE(2);return Nl(o.updateConditionNodeById(r.primaryConditionNodeId,{operator:a.target.value}))}),cE(5,Da,2,2,`option`,16,dt),nc(),rE(7,Ua,9,4),nc()}if(i&2){let e=mE().$implicit,n=mE(2);py(),Af(`value`,e.primaryFieldId),kf(`aria-label`,`Condition field for `+e.targetFieldLabel),py(),lE(n.doc().fields),py(2),Af(`value`,e.primaryOperator),kf(`aria-label`,`Condition operator for `+e.targetFieldLabel),py(),lE(n.getOperatorsForFieldId(e.primaryFieldId)),py(2),iE(n.operatorNeedsValueFor(e.primaryOperator)?7:-1)}}function Ha(i,t){if(i&1&&(Qo(0,`option`,16),GE(1),nc()),i&2){let e=t.$implicit;Af(`value`,e.id),py(),Xf(e.label)}}function Wa(i,t){if(i&1&&(Qo(0,`option`,16),GE(1),nc()),i&2){let e=t.$implicit;Af(`value`,e.value),py(),Xf(e.label)}}function Ka(i,t){if(i&1){let e=gE();Qo(0,`input`,156),jf(`input`,function(a){Sl(e);let r=mE(2).$implicit,o=mE(5);return Nl(o.updateConditionNodeById(r.id,{value:a.target.value}))}),nc()}if(i&2){let e=mE(2).$implicit;Af(`value`,e.condition.value)}}function Ga(i,t){if(i&1){let e=gE();Qo(0,`div`,12)(1,`select`,153),jf(`change`,function(a){Sl(e);let r=mE().$implicit,o=mE(5);return Nl(o.updateConditionNodeById(r.id,{fieldId:a.target.value}))}),cE(2,Ha,2,2,`option`,16,ie),nc(),Qo(4,`select`,154),jf(`change`,function(a){Sl(e);let r=mE().$implicit,o=mE(5);return Nl(o.updateConditionNodeById(r.id,{operator:a.target.value}))}),cE(5,Wa,2,2,`option`,16,dt),nc(),rE(7,Ka,1,1,`input`,155),nc()}if(i&2){let e=mE().$implicit,n=mE(5);py(),Af(`value`,e.condition.fieldId),py(),lE(n.doc().fields),py(2),Af(`value`,e.condition.operator),py(),lE(n.getOperatorsForFieldId(e.condition.fieldId)),py(2),iE(n.operatorNeedsValueFor(e.condition.operator)?7:-1)}}function Ja(i,t){if(i&1&&rE(0,Ga,8,3,`div`,12),i&2){let e=t.$implicit;iE(e.condition?0:-1)}}function za(i,t){if(i&1&&(Qo(0,`div`,152),cE(1,Ja,1,1,null,null,ie),nc()),i&2){let e=mE(2).$implicit,n=mE(2);py(),lE(n.getUpstreamConditionNodesForEffect(e.effectNodeId))}}function Ya(i,t){if(i&1){let e=gE();Qo(0,`div`,150)(1,`span`,151),GE(2),nc(),Qo(3,`button`,134),jf(`click`,function(){Sl(e);let a=mE().$implicit,r=mE(2);return Nl(r.toggleTableRowExpand(a.id))}),GE(4),nc()(),rE(5,za,3,0,`div`,152)}if(i&2){let e=mE().$implicit,n=mE(2);py(),kf(`title`,e.conditionText),py(),Xf(e.conditionText),py(2),ac(` `,n.isTableRowExpanded(e.id)?`Hide`:`Edit`,` `),py(),iE(n.isTableRowExpanded(e.id)?5:-1)}}function Xa(i,t){if(i&1&&(Qo(0,`div`,139),GE(1),nc()),i&2){let e=mE().$implicit;kf(`title`,e.warningText),py(),Xf(e.warningText)}}function Qa(i,t){if(i&1){let e=gE();Qo(0,`input`,157),jf(`input`,function(a){Sl(e);let r=mE().$implicit,o=mE(2);return Nl(o.updateEffectNode(r.effectNodeId,{setValue:a.target.value}))}),nc()}if(i&2){let e=mE().$implicit;Af(`value`,e.effectValue)(`placeholder`,e.effectType===`pattern`?`regex`:e.effectType===`customError`?`error`:e.effectType===`warning`?`warning`:`value`),kf(`aria-label`,`Effect argument for `+e.targetFieldLabel)}}function Za(i,t){if(i&1&&(Qo(0,`option`,16),GE(1),nc()),i&2){let e=t.$implicit;Af(`value`,e.id),py(),Xf(e.label)}}function er(i,t){if(i&1){let e=gE();Qo(0,`tr`)(1,`td`)(2,`input`,138),jf(`change`,function(a){let r=Sl(e).$implicit,o=mE(2);return Nl(o.updateEffectNode(r.effectNodeId,{enabled:a.target.checked}))}),nc()(),Qo(3,`td`),rE(4,ja,8,5,`div`,12)(5,Ya,6,4),rE(6,Xa,2,2,`div`,139),nc(),Qo(7,`td`)(8,`div`,12)(9,`select`,140),jf(`change`,function(a){let r=Sl(e).$implicit,o=mE(2);return Nl(o.updateEffectNode(r.effectNodeId,{effectType:a.target.value}))}),Qo(10,`option`,61),GE(11,`required`),nc(),Qo(12,`option`,62),GE(13,`optional`),nc(),Qo(14,`option`,63),GE(15,`disabled`),nc(),Qo(16,`option`,64),GE(17,`readonly`),nc(),Qo(18,`option`,65),GE(19,`hidden`),nc(),Qo(20,`option`,66),GE(21,`setValue`),nc(),Qo(22,`option`,67),GE(23,`clearValue`),nc(),Qo(24,`option`,68),GE(25,`min`),nc(),Qo(26,`option`,69),GE(27,`max`),nc(),Qo(28,`option`,70),GE(29,`minLength`),nc(),Qo(30,`option`,71),GE(31,`maxLength`),nc(),Qo(32,`option`,72),GE(33,`pattern`),nc(),Qo(34,`option`,73),GE(35,`warning`),nc(),Qo(36,`option`,74),GE(37,`customError`),nc()(),rE(38,Qa,1,3,`input`,141),Qo(39,`input`,142),jf(`input`,function(a){let r=Sl(e).$implicit,o=mE(2);return Nl(o.updateEffectNode(r.effectNodeId,{message:a.target.value}))}),nc()()(),Qo(40,`td`)(41,`select`,140),jf(`change`,function(a){let r=Sl(e).$implicit,o=mE(2);return Nl(o.updateTargetNodeById(r.targetNodeId,a.target.value))}),cE(42,Za,2,2,`option`,16,ie),nc()(),Qo(44,`td`)(45,`input`,143),jf(`input`,function(a){let r=Sl(e).$implicit,o=mE(2);return Nl(o.updateEffectNode(r.effectNodeId,{priority:+a.target.value||100}))}),nc()(),Qo(46,`td`)(47,`span`,144),GE(48),nc()(),Qo(49,`td`)(50,`div`,12)(51,`button`,134),jf(`click`,function(){let a=Sl(e).$implicit,r=mE(2);return Nl(r.focusNodeFromOutside(a.effectNodeId))}),GE(52,` Inspect `),nc(),Qo(53,`button`,145),jf(`click`,function(){let a=Sl(e).$implicit,r=mE(2);return Nl(r.cloneRule(a.effectNodeId))}),GE(54,` Clone `),nc(),Qo(55,`button`,146),jf(`click`,function(){let a=Sl(e).$implicit,r=mE(2);return Nl(r.removeNode(a.effectNodeId))}),GE(56,` Delete `),nc()()()()}if(i&2){let e=t.$implicit,n=mE(2);Wf(`row-active`,e.active)(`row-warn`,e.warningCount>0),py(2),Af(`checked`,e.enabled),kf(`aria-label`,`Enable rule for `+e.targetFieldLabel),py(2),iE(e.isSingleCondition&&e.primaryConditionNodeId?4:5),py(2),iE(e.warningCount>0?6:-1),py(3),Af(`value`,e.effectType),kf(`aria-label`,`Effect for `+e.targetFieldLabel),py(29),iE(e.effectType===`setValue`||e.effectType===`min`||e.effectType===`max`||e.effectType===`minLength`||e.effectType===`maxLength`||e.effectType===`pattern`||e.effectType===`warning`||e.effectType===`customError`?38:-1),py(),Af(`value`,e.message),kf(`aria-label`,`Rule message for `+e.targetFieldLabel),py(2),Af(`value`,e.targetFieldId),kf(`aria-label`,`Target field for rule `+e.id),py(),lE(n.doc().fields),py(3),Af(`value`,e.priority),kf(`aria-label`,`Priority for rule `+e.id),py(2),Wf(`on`,e.active),py(),ac(` `,e.enabled?e.active?`TRUE`:`FALSE`:`MUTED`,` `)}}function tr(i,t){i&1&&(Qo(0,`tr`)(1,`td`,158),GE(2,` No complete rules yet. Click `),Qo(3,`strong`),GE(4,`+ Add Quick Rule`),nc(),GE(5,` above or wire blocks on the Canvas. `),nc()())}function nr(i,t){if(i&1){let e=gE();Qo(0,`div`,129)(1,`button`,130),jf(`click`,function(){Sl(e);let a=mE();return Nl(a.toggleQuickRuleBar())}),Qo(2,`mat-icon`),GE(3,`bolt`),nc(),Qo(4,`span`),GE(5),nc()(),Qo(6,`input`,131),jf(`input`,function(a){Sl(e);let r=mE();return Nl(r.tableSearch.set(a.target.value))}),nc(),Qo(7,`div`,132)(8,`button`,133),jf(`click`,function(){Sl(e);let a=mE();return Nl(a.tableFilter.set(`all`))}),GE(9),nc(),Qo(10,`button`,133),jf(`click`,function(){Sl(e);let a=mE();return Nl(a.tableFilter.set(`active`))}),GE(11,`True`),nc(),Qo(12,`button`,133),jf(`click`,function(){Sl(e);let a=mE();return Nl(a.tableFilter.set(`muted`))}),GE(13,`Muted`),nc(),Qo(14,`button`,133),jf(`click`,function(){Sl(e);let a=mE();return Nl(a.tableFilter.set(`warnings`))}),GE(15,`Audit`),nc()(),Qo(16,`div`,30)(17,`button`,134),jf(`click`,function(){Sl(e);let a=mE();return Nl(a.setAllEffectsEnabled(!0))}),GE(18,`Enable All`),nc(),Qo(19,`button`,134),jf(`click`,function(){Sl(e);let a=mE();return Nl(a.setAllEffectsEnabled(!1))}),GE(20,`Mute All`),nc()()(),Qo(21,`div`,135)(22,`table`,136)(23,`thead`)(24,`tr`)(25,`th`),GE(26,`On`),nc(),Qo(27,`th`),GE(28,`Condition (When)`),nc(),Qo(29,`th`),GE(30,`Effect & Value`),nc(),Qo(31,`th`),GE(32,`Target Field`),nc(),Qo(33,`th`),GE(34,`Prio`),nc(),Qo(35,`th`),GE(36,`Live State`),nc(),Qo(37,`th`),GE(38,`Actions`),nc()()(),Qo(39,`tbody`),cE(40,er,57,20,`tr`,137,ie,!1,tr,6,0,`tr`),nc()()()}if(i&2){let e=mE();py(),Wf(`active`,e.quickRuleOpen()),py(4),Xf(e.quickRuleOpen()?`Hide Quick Rule`:`+ Add Quick Rule`),py(),Af(`value`,e.tableSearch()),py(2),Wf(`active`,e.tableFilter()===`all`),py(),ac(`All (`,e.tableRows().length,`)`),py(),Wf(`active`,e.tableFilter()===`active`),py(2),Wf(`active`,e.tableFilter()===`muted`),py(2),Wf(`active`,e.tableFilter()===`warnings`),py(26),lE(e.filteredTableRows())}}function ir(i,t){if(i&1){let e=gE();Qo(0,`div`,33)(1,`div`,159)(2,`div`,160)(3,`button`,133),jf(`click`,function(){Sl(e);let a=mE();return Nl(a.sqlDialect.set(`sqlserver`))}),GE(4,`SQL Server`),nc(),Qo(5,`button`,133),jf(`click`,function(){Sl(e);let a=mE();return Nl(a.sqlDialect.set(`postgresql`))}),GE(6,`PostgreSQL`),nc(),Qo(7,`button`,133),jf(`click`,function(){Sl(e);let a=mE();return Nl(a.sqlDialect.set(`mysql`))}),GE(8,`MySQL`),nc()(),Qo(9,`div`,161)(10,`button`,133),jf(`click`,function(){Sl(e);let a=mE();return Nl(a.sqlMode.set(`full`))}),GE(11,`DDL + Upsert`),nc(),Qo(12,`button`,133),jf(`click`,function(){Sl(e);let a=mE();return Nl(a.sqlMode.set(`ddl`))}),GE(13,`CREATE Tables`),nc(),Qo(14,`button`,133),jf(`click`,function(){Sl(e);let a=mE();return Nl(a.sqlMode.set(`upsert`))}),GE(15,`INSERT / UPDATE`),nc(),Qo(16,`button`,162),jf(`click`,function(){Sl(e);let a=mE();return Nl(a.sqlMode.set(`sp`))}),GE(17,`Get Rule SP (API)`),nc()(),Qo(18,`div`,30)(19,`button`,38),jf(`click`,function(){Sl(e);let a=mE();return Nl(a.copySqlScript())}),Qo(20,`mat-icon`),GE(21,`content_copy`),nc(),Qo(22,`span`),GE(23,`Copy SQL`),nc()(),Qo(24,`button`,41),jf(`click`,function(){Sl(e);let a=mE();return Nl(a.downloadSqlScript())}),Qo(25,`mat-icon`),GE(26,`download`),nc(),Qo(27,`span`),GE(28,`Download .sql`),nc()()()(),Qo(29,`div`,163),Of(30,`app-code-editor`,164),nc()()}if(i&2){let e=mE();py(3),Wf(`active`,e.sqlDialect()===`sqlserver`),py(2),Wf(`active`,e.sqlDialect()===`postgresql`),py(2),Wf(`active`,e.sqlDialect()===`mysql`),py(3),Wf(`active`,e.sqlMode()===`full`),py(2),Wf(`active`,e.sqlMode()===`ddl`),py(2),Wf(`active`,e.sqlMode()===`upsert`),py(2),Wf(`active`,e.sqlMode()===`sp`),py(14),Af(`value`,e.generatedSqlScript())(`readOnly`,!0)}}function ar(i,t){if(i&1){let e=gE();Qo(0,`div`,33)(1,`div`,159)(2,`label`,13)(3,`span`),GE(4,`Service Class`),nc(),Qo(5,`input`,165),jf(`input`,function(a){Sl(e);let r=mE();return Nl(r.serviceClassName.set(a.target.value))}),nc()(),Qo(6,`label`,166)(7,`input`,138),jf(`change`,function(a){Sl(e);let r=mE();return Nl(r.includePresetInService.set(a.target.checked))}),nc(),Qo(8,`span`),GE(9,`Embed current rule set constant`),nc()(),Qo(10,`div`,30)(11,`button`,38),jf(`click`,function(){Sl(e);let a=mE();return Nl(a.copyAngularService())}),Qo(12,`mat-icon`),GE(13,`content_copy`),nc(),Qo(14,`span`),GE(15,`Copy Service (.ts)`),nc()(),Qo(16,`button`,41),jf(`click`,function(){Sl(e);let a=mE();return Nl(a.downloadAngularService())}),Qo(17,`mat-icon`),GE(18,`download`),nc(),Qo(19,`span`),GE(20,`Download .ts`),nc()()()(),Qo(21,`div`,163),Of(22,`app-code-editor`,167),nc()()}if(i&2){let e=mE();py(5),Af(`value`,e.serviceClassName()),py(2),Af(`checked`,e.includePresetInService()),py(15),Af(`value`,e.generatedAngularService())(`readOnly`,!0)}}function rr(i,t){if(i&1){let e=gE();Qo(0,`div`,169)(1,`button`,133),jf(`click`,function(){Sl(e);let a=mE(2);return Nl(a.csharpStyle.set(`validatable`))}),GE(2,`IValidatableObject`),nc(),Qo(3,`button`,133),jf(`click`,function(){Sl(e);let a=mE(2);return Nl(a.csharpStyle.set(`fluent`))}),GE(4,`+ FluentValidation`),nc()()}if(i&2){let e=mE(2);py(),Wf(`active`,e.csharpStyle()===`validatable`),py(2),Wf(`active`,e.csharpStyle()===`fluent`)}}function or(i,t){if(i&1){let e=gE();Qo(0,`div`,33)(1,`div`,159)(2,`div`,168)(3,`button`,133),jf(`click`,function(){Sl(e);let a=mE();return Nl(a.serverTarget.set(`typescript`))}),GE(4,`TypeScript Server`),nc(),Qo(5,`button`,133),jf(`click`,function(){Sl(e);let a=mE();return Nl(a.serverTarget.set(`csharp`))}),GE(6,`C# Validator`),nc(),Qo(7,`button`,133),jf(`click`,function(){Sl(e);let a=mE();return Nl(a.serverTarget.set(`spec`))}),GE(8,`Form Tests (.spec.ts)`),nc()(),rE(9,rr,5,4,`div`,169),Qo(10,`div`,30)(11,`button`,38),jf(`click`,function(){Sl(e);let a=mE();return Nl(a.copyServerOrSpecCode())}),Qo(12,`mat-icon`),GE(13,`content_copy`),nc(),Qo(14,`span`),GE(15,`Copy Code`),nc()(),Qo(16,`button`,41),jf(`click`,function(){Sl(e);let a=mE();return Nl(a.downloadServerOrSpecCode())}),Qo(17,`mat-icon`),GE(18,`download`),nc(),Qo(19,`span`),GE(20,`Download`),nc()()()(),Qo(21,`div`,163),Of(22,`app-code-editor`,170),nc()()}if(i&2){let e=mE();py(3),Wf(`active`,e.serverTarget()===`typescript`),py(2),Wf(`active`,e.serverTarget()===`csharp`),py(2),Wf(`active`,e.serverTarget()===`spec`),py(2),iE(e.serverTarget()===`csharp`?9:-1),py(13),Af(`value`,e.generatedServerOrSpecCode())(`readOnly`,!0)(`language`,e.serverTarget()===`csharp`?`csharp`:`typescript`)}}function lr(i,t){if(i&1&&(Qo(0,`option`,16),GE(1),nc()),i&2){let e=t.$implicit;Af(`value`,e.id),py(),ep(``,e.label,` (`,e.type,`)`)}}function sr(i,t){if(i&1&&(Qo(0,`option`,16),GE(1),nc()),i&2){let e=t.$implicit;Af(`value`,e.value),py(),Xf(e.label)}}function dr(i,t){if(i&1&&(Qo(0,`option`,16),GE(1),nc()),i&2){let e=t.$implicit;Af(`value`,e.id),py(),ep(``,e.label,` (`,e.type,`)`)}}function cr(i,t){if(i&1){let e=gE();Qo(0,`label`,179)(1,`span`),GE(2,`Compare Target Field`),nc(),Qo(3,`select`,181),jf(`change`,function(a){Sl(e);let r=mE(6);return Nl(r.updateSelectedCondition({compareFieldId:a.target.value}))}),cE(4,dr,2,3,`option`,16,ie),nc()()}if(i&2){let e=mE(3),n=mE(3);py(3),Af(`value`,e.condition.compareFieldId||n.doc().fields[0]?.id),py(),lE(n.doc().fields)}}function ur(i,t){if(i&1){let e=gE();Qo(0,`button`,185),jf(`click`,function(){let a=Sl(e).$implicit,r=mE(8);return Nl(r.toggleEnumChoiceInCondition(a))}),GE(1),nc()}if(i&2){let e=t.$implicit,n=mE(8);Wf(`active`,n.isEnumChoiceSelected(e)),kf(`aria-pressed`,n.isEnumChoiceSelected(e)),py(),ac(` `,e,` `)}}function fr(i,t){if(i&1&&(Qo(0,`div`,179)(1,`span`),GE(2,`Pick Enum Values`),nc(),Qo(3,`div`,12),cE(4,ur,2,4,`button`,184,aE),nc()()),i&2){mE();let e=KE(0);py(4),lE(e.enumValues)}}function pr(i,t){if(i&1&&(Qo(0,`option`,16),GE(1),nc()),i&2){let e=t.$implicit;Af(`value`,e),py(),Xf(e)}}function mr(i,t){if(i&1){let e=gE();Qo(0,`label`,179)(1,`span`),GE(2,`Comparison Value`),nc(),Qo(3,`select`,181),jf(`change`,function(a){Sl(e);let r=mE(7);return Nl(r.updateSelectedCondition({value:a.target.value}))}),cE(4,pr,2,2,`option`,16,aE),nc()()}if(i&2){mE();let e=KE(0),n=mE(3);py(3),Af(`value`,n.condition.value),py(),lE(e.enumValues)}}function _r(i,t){if(i&1){let e=gE();Qo(0,`label`,179)(1,`span`),GE(2,`Comparison Value`),nc(),Qo(3,`select`,181),jf(`change`,function(a){Sl(e);let r=mE(7);return Nl(r.updateSelectedCondition({value:a.target.value}))}),Qo(4,`option`,186),GE(5,`true`),nc(),Qo(6,`option`,187),GE(7,`false`),nc()()()}if(i&2){let e=mE(4);py(3),Af(`value`,e.condition.value||`true`)}}function gr(i,t){if(i&1){let e=gE();Qo(0,`label`,179)(1,`span`),GE(2,`Comparison Value`),nc(),Qo(3,`input`,188),jf(`input`,function(a){Sl(e);let r=mE(7);return Nl(r.updateSelectedCondition({value:a.target.value}))}),nc()()}if(i&2){mE();let e=KE(0),n=mE(3),a=mE(3);py(3),Af(`type`,a.fieldInputType(e?.type))(`value`,n.condition.value)}}function yr(i,t){if(i&1&&(sp(0),rE(1,fr,6,0,`div`,179)(2,mr,6,1,`label`,179)(3,_r,8,1,`label`,179)(4,gr,4,2,`label`,179)),i&2){let e=mE(3),n=YE(mE(3).selectedConditionField());py(),iE(n?.type===`enum`&&n?.enumValues?.length&&(e.condition.operator===`in`||e.condition.operator===`notIn`)?1:n?.type===`enum`&&n?.enumValues?.length?2:n?.type===`boolean`?3:4)}}function vr(i,t){if(i&1){let e=gE();Qo(0,`div`,179)(1,`span`),GE(2,`Compare Against`),nc(),Qo(3,`div`,183)(4,`button`,133),jf(`click`,function(){Sl(e);let a=mE(5);return Nl(a.updateSelectedCondition({compareMode:`constant`}))}),GE(5,` Constant `),nc(),Qo(6,`button`,133),jf(`click`,function(){Sl(e);let a=mE(2),r=mE(3);return Nl(r.updateSelectedCondition({compareMode:`field`,compareFieldId:a.condition.compareFieldId||r.doc().fields[0]?.id}))}),GE(7,` Other Field `),nc()()(),rE(8,cr,6,1,`label`,179)(9,yr,5,2)}if(i&2){let e=mE(2);py(4),Wf(`active`,(e.condition.compareMode??`constant`)===`constant`),py(2),Wf(`active`,e.condition.compareMode===`field`),py(2),iE(e.condition.compareMode===`field`?8:9)}}function hr(i,t){if(i&1){let e=gE();Qo(0,`label`,179)(1,`span`),GE(2,`Driving Field`),nc(),Qo(3,`select`,181),jf(`change`,function(a){Sl(e);let r=mE(4);return Nl(r.updateSelectedCondition({fieldId:a.target.value}))}),cE(4,lr,2,3,`option`,16,ie),nc()(),Qo(6,`label`,179)(7,`span`),GE(8,`Operator`),nc(),Qo(9,`select`,181),jf(`change`,function(a){Sl(e);let r=mE(4);return Nl(r.updateSelectedCondition({operator:a.target.value}))}),cE(10,sr,2,2,`option`,16,dt),nc()(),rE(12,vr,10,5),Qo(13,`div`,12)(14,`button`,182),jf(`click`,function(){Sl(e);let a=mE(),r=mE(3);return Nl(r.addBlock(`group`,{combinator:`AND`,connectFromId:a.id}))}),GE(15,` → + AND Group `),nc(),Qo(16,`button`,182),jf(`click`,function(){Sl(e);let a=mE(),r=mE(3);return Nl(r.addBlock(`group`,{combinator:`OR`,connectFromId:a.id}))}),GE(17,` → + OR Group `),nc(),Qo(18,`button`,182),jf(`click`,function(){Sl(e);let a=mE(),r=mE(3);return Nl(r.addBlock(`effect`,{effectType:`required`,connectFromId:a.id}))}),GE(19,` → + Effect `),nc()()}if(i&2){let e=mE(),n=mE(3);py(3),Af(`value`,e.condition.fieldId),py(),lE(n.doc().fields),py(5),Af(`value`,e.condition.operator),py(),lE(n.selectedConditionOperators()),py(2),iE(n.selectedConditionNeedsValue()?12:-1)}}function br(i,t){if(i&1){let e=gE();Qo(0,`div`,179)(1,`span`),GE(2,`Logic Combinator`),nc(),Qo(3,`div`,189)(4,`button`,133),jf(`click`,function(){Sl(e);let a=mE(4);return Nl(a.updateSelectedGroup({combinator:`AND`}))}),GE(5,` AND (All) `),nc(),Qo(6,`button`,133),jf(`click`,function(){Sl(e);let a=mE(4);return Nl(a.updateSelectedGroup({combinator:`OR`}))}),GE(7,` OR (Any) `),nc()()(),Qo(8,`label`,166)(9,`input`,138),jf(`change`,function(a){Sl(e);let r=mE(4);return Nl(r.updateSelectedGroup({negate:a.target.checked}))}),nc(),Qo(10,`span`),GE(11,`Negate result (NOT group)`),nc()(),Qo(12,`label`,179)(13,`span`),GE(14,`Group Label`),nc(),Qo(15,`input`,190),jf(`input`,function(a){Sl(e);let r=mE(4);return Nl(r.updateSelectedGroup({label:a.target.value}))}),nc()(),Qo(16,`div`,12)(17,`button`,182),jf(`click`,function(){Sl(e);let a=mE(),r=mE(3);return Nl(r.addBlock(`condition`,{connectToId:a.id}))}),GE(18,` + Nest Condition `),nc(),Qo(19,`button`,182),jf(`click`,function(){Sl(e);let a=mE(),r=mE(3);return Nl(r.addBlock(`group`,{combinator:`OR`,connectToId:a.id}))}),GE(20,` + Nest Sub-Group `),nc(),Qo(21,`button`,182),jf(`click`,function(){Sl(e);let a=mE(),r=mE(3);return Nl(r.addBlock(`effect`,{effectType:`required`,connectFromId:a.id}))}),GE(22,` → + Effect `),nc()()}if(i&2){let e=mE();py(4),Wf(`active`,e.group.combinator===`AND`),py(2),Wf(`active`,e.group.combinator===`OR`),py(3),Af(`checked`,!!e.group.negate),py(6),Af(`value`,e.group.label||``)}}function xr(i,t){if(i&1){let e=gE();Qo(0,`label`,166)(1,`input`,138),jf(`change`,function(a){Sl(e);let r=mE(3),o=mE(3);return Nl(o.updateEffectNode(r.id,{onlyIfEmpty:a.target.checked}))}),nc(),Qo(2,`span`),GE(3,`Only if empty`),nc()()}if(i&2){let e=mE(3);py(),Af(`checked`,!!e.effect.onlyIfEmpty)}}function Cr(i,t){if(i&1){let e=gE();Qo(0,`div`,150),rE(1,xr,4,1,`label`,166),Qo(2,`label`,166)(3,`input`,138),jf(`change`,function(a){Sl(e);let r=mE(2),o=mE(3);return Nl(o.updateEffectNode(r.id,{resetOnFalse:a.target.checked}))}),nc(),Qo(4,`span`),GE(5,`Reset when rule turns false`),nc()()()}if(i&2){let e=mE(2);py(),iE(e.effect.effectType===`setValue`?1:-1),py(2),Af(`checked`,!!e.effect.resetOnFalse)}}function Sr(i,t){if(i&1){let e=gE();Qo(0,`label`,179)(1,`span`),GE(2),nc(),Qo(3,`input`,198),jf(`input`,function(a){Sl(e);let r=mE(2),o=mE(3);return Nl(o.updateEffectNode(r.id,{setValue:a.target.value}))}),nc()()}if(i&2){let e=mE(2),n=mE(3).selectedEffectTargetField();py(2),ac(` `,e.effect.effectType===`pattern`?`Regex Pattern`:e.effect.effectType===`customError`?`Error Text`:e.effect.effectType===`warning`?`Warning Text`:e.effect.effectType===`minLength`||e.effect.effectType===`maxLength`?`Length Limit`:n?.type===`date`||n?.type===`datetime`||n?.type===`time`?`Bound Value`:`Constraint Number`,` `),py(),Af(`type`,e.effect.effectType===`min`||e.effect.effectType===`max`?n?.type===`date`?`date`:n?.type===`datetime`?`datetime-local`:n?.type===`time`?`time`:`number`:e.effect.effectType===`minLength`||e.effect.effectType===`maxLength`?`number`:`text`)(`value`,e.effect.setValue??``)}}function Tr(i,t){if(i&1){let e=gE();Qo(0,`label`,179)(1,`span`),GE(2),nc(),Qo(3,`select`,181),jf(`change`,function(a){Sl(e);let r=mE(3),o=mE(3);return Nl(o.updateEffectNode(r.id,{setValue:a.target.value}))}),Qo(4,`option`,186),GE(5,`true`),nc(),Qo(6,`option`,187),GE(7,`false`),nc()()()}if(i&2){mE();let e=KE(0),n=mE(2);py(2),ac(`Value to Assign (`,e.label,`)`),py(),Af(`value`,n.effect.setValue||`true`)}}function Er(i,t){if(i&1&&(Qo(0,`option`,16),GE(1),nc()),i&2){let e=t.$implicit;Af(`value`,e),py(),Xf(e)}}function Vr(i,t){if(i&1){let e=gE();Qo(0,`label`,179)(1,`span`),GE(2),nc(),Qo(3,`select`,181),jf(`change`,function(a){Sl(e);let r=mE(3),o=mE(3);return Nl(o.updateEffectNode(r.id,{setValue:a.target.value}))}),cE(4,Er,2,2,`option`,16,aE),nc()()}if(i&2){mE();let e=KE(0),n=mE(2);py(2),ac(`Value to Assign (`,e.label,`)`),py(),Af(`value`,n.effect.setValue||e.enumValues[0]),py(),lE(e.enumValues)}}function wr(i,t){if(i&1){let e=gE();Qo(0,`label`,179)(1,`span`),GE(2,`Value to Assign`),nc(),Qo(3,`input`,199),jf(`input`,function(a){Sl(e);let r=mE(3),o=mE(3);return Nl(o.updateEffectNode(r.id,{setValue:a.target.value}))}),nc()()}if(i&2){mE();let e=KE(0),n=mE(2),a=mE(3);py(3),Af(`type`,a.fieldInputType(e?.type))(`value`,n.effect.setValue??``)}}function Rr(i,t){if(i&1&&(sp(0),rE(1,Tr,8,2,`label`,179)(2,Vr,6,2,`label`,179)(3,wr,4,2,`label`,179)),i&2){let e=YE(mE(5).selectedEffectTargetField());py(),iE(e?.type===`boolean`?1:e?.type===`enum`&&e?.enumValues?.length?2:3)}}function Nr(i,t){if(i&1){let e=gE();Qo(0,`label`,179)(1,`span`),GE(2),nc(),Qo(3,`input`,200),jf(`input`,function(a){Sl(e);let r=mE(2),o=mE(3);return Nl(o.updateEffectNode(r.id,{elseSetValue:a.target.value}))}),nc()()}if(i&2){let e=mE(2);py(2),Xf(e.effect.elseEffectType===`warning`?`Else Warning Text`:`Else Value`),py(),Af(`value`,e.effect.elseSetValue??``)}}function kr(i,t){if(i&1&&(Qo(0,`option`,16),GE(1),nc()),i&2){let e=t.$implicit;Af(`value`,e.id),py(),Xf(e.label)}}function Ir(i,t){if(i&1){let e=gE();Qo(0,`div`,179)(1,`span`),GE(2,`Effect Applied to Target`),nc(),Qo(3,`div`,191)(4,`button`,133),jf(`click`,function(){Sl(e);let a=mE(),r=mE(3);return Nl(r.updateEffectNode(a.id,{effectType:`required`}))}),GE(5,`Required`),nc(),Qo(6,`button`,133),jf(`click`,function(){Sl(e);let a=mE(),r=mE(3);return Nl(r.updateEffectNode(a.id,{effectType:`optional`}))}),GE(7,`Optional`),nc(),Qo(8,`button`,133),jf(`click`,function(){Sl(e);let a=mE(),r=mE(3);return Nl(r.updateEffectNode(a.id,{effectType:`disabled`}))}),GE(9,`Disabled`),nc(),Qo(10,`button`,133),jf(`click`,function(){Sl(e);let a=mE(),r=mE(3);return Nl(r.updateEffectNode(a.id,{effectType:`readonly`}))}),GE(11,`Read-Only`),nc(),Qo(12,`button`,133),jf(`click`,function(){Sl(e);let a=mE(),r=mE(3);return Nl(r.updateEffectNode(a.id,{effectType:`hidden`}))}),GE(13,`Hidden`),nc(),Qo(14,`button`,133),jf(`click`,function(){Sl(e);let a=mE(),r=mE(3);return Nl(r.updateEffectNode(a.id,{effectType:`setValue`}))}),GE(15,`Set Value`),nc(),Qo(16,`button`,133),jf(`click`,function(){Sl(e);let a=mE(),r=mE(3);return Nl(r.updateEffectNode(a.id,{effectType:`clearValue`}))}),GE(17,`Clear`),nc(),Qo(18,`button`,133),jf(`click`,function(){Sl(e);let a=mE(),r=mE(3);return Nl(r.updateEffectNode(a.id,{effectType:`min`}))}),GE(19,`Min`),nc(),Qo(20,`button`,133),jf(`click`,function(){Sl(e);let a=mE(),r=mE(3);return Nl(r.updateEffectNode(a.id,{effectType:`max`}))}),GE(21,`Max`),nc(),Qo(22,`button`,133),jf(`click`,function(){Sl(e);let a=mE(),r=mE(3);return Nl(r.updateEffectNode(a.id,{effectType:`minLength`}))}),GE(23,`Min Len`),nc(),Qo(24,`button`,133),jf(`click`,function(){Sl(e);let a=mE(),r=mE(3);return Nl(r.updateEffectNode(a.id,{effectType:`maxLength`}))}),GE(25,`Max Len`),nc(),Qo(26,`button`,133),jf(`click`,function(){Sl(e);let a=mE(),r=mE(3);return Nl(r.updateEffectNode(a.id,{effectType:`pattern`}))}),GE(27,`Regex`),nc(),Qo(28,`button`,133),jf(`click`,function(){Sl(e);let a=mE(),r=mE(3);return Nl(r.updateEffectNode(a.id,{effectType:`warning`}))}),GE(29,`Warning`),nc(),Qo(30,`button`,133),jf(`click`,function(){Sl(e);let a=mE(),r=mE(3);return Nl(r.updateEffectNode(a.id,{effectType:`customError`}))}),GE(31,`Error`),nc()()(),Qo(32,`div`,150)(33,`label`,166)(34,`input`,138),jf(`change`,function(a){Sl(e);let r=mE(),o=mE(3);return Nl(o.updateEffectNode(r.id,{enabled:a.target.checked}))}),nc(),Qo(35,`span`),GE(36,`Rule Enabled`),nc()(),Qo(37,`label`,13)(38,`span`),GE(39,`Priority`),nc(),Qo(40,`input`,192),jf(`input`,function(a){Sl(e);let r=mE(),o=mE(3);return Nl(o.updateEffectNode(r.id,{priority:+a.target.value||100}))}),nc()()(),rE(41,Cr,6,2,`div`,150),rE(42,Sr,4,3,`label`,179),rE(43,Rr,4,2),Qo(44,`label`,179)(45,`span`),GE(46,`Validation / Helper Message`),nc(),Qo(47,`input`,193),jf(`input`,function(a){Sl(e);let r=mE(),o=mE(3);return Nl(o.updateEffectNode(r.id,{message:a.target.value}))}),nc()(),Qo(48,`label`,179)(49,`span`),GE(50,`Else Effect (When Condition is False)`),nc(),Qo(51,`select`,181),jf(`change`,function(a){Sl(e);let r=mE(),o=mE(3);return Nl(o.updateEffectNode(r.id,{elseEffectType:a.target.value}))}),Qo(52,`option`,194),GE(53,`None (No inverse action)`),nc(),Qo(54,`option`,61),GE(55,`Required`),nc(),Qo(56,`option`,62),GE(57,`Optional`),nc(),Qo(58,`option`,63),GE(59,`Disabled`),nc(),Qo(60,`option`,64),GE(61,`Read-Only`),nc(),Qo(62,`option`,65),GE(63,`Hidden`),nc(),Qo(64,`option`,66),GE(65,`Set Value`),nc(),Qo(66,`option`,67),GE(67,`Clear Value`),nc(),Qo(68,`option`,73),GE(69,`Warning`),nc()()(),rE(70,Nr,4,2,`label`,179),Qo(71,`div`,195)(72,`select`,196),jf(`change`,function(a){Sl(e);let r=mE(4);return Nl(r.quickTargetFieldId.set(a.target.value))}),cE(73,kr,2,2,`option`,16,ie),nc(),Qo(75,`button`,182),jf(`click`,function(){Sl(e);let a=mE(),r=mE(3);return Nl(r.addBlock(`target`,{fieldId:r.quickTargetFieldId(),connectFromId:a.id}))}),GE(76,` → + Target `),nc(),Qo(77,`button`,197),jf(`click`,function(){Sl(e);let a=mE(),r=mE(3);return Nl(r.cloneRule(a.id))}),GE(78,` Clone Rule `),nc()()}if(i&2){let e=mE(),n=mE(3);py(4),Wf(`active`,e.effect.effectType===`required`),py(2),Wf(`active`,e.effect.effectType===`optional`),py(2),Wf(`active`,e.effect.effectType===`disabled`),py(2),Wf(`active`,e.effect.effectType===`readonly`),py(2),Wf(`active`,e.effect.effectType===`hidden`),py(2),Wf(`active`,e.effect.effectType===`setValue`),py(2),Wf(`active`,e.effect.effectType===`clearValue`),py(2),Wf(`active`,e.effect.effectType===`min`),py(2),Wf(`active`,e.effect.effectType===`max`),py(2),Wf(`active`,e.effect.effectType===`minLength`),py(2),Wf(`active`,e.effect.effectType===`maxLength`),py(2),Wf(`active`,e.effect.effectType===`pattern`),py(2),Wf(`active`,e.effect.effectType===`warning`),py(2),Wf(`active`,e.effect.effectType===`customError`),py(4),Af(`checked`,e.effect.enabled!==!1),py(6),Af(`value`,e.effect.priority??100),py(),iE(e.effect.effectType===`setValue`||e.effect.effectType===`clearValue`?41:-1),py(),iE(e.effect.effectType===`min`||e.effect.effectType===`max`||e.effect.effectType===`minLength`||e.effect.effectType===`maxLength`||e.effect.effectType===`pattern`||e.effect.effectType===`warning`||e.effect.effectType===`customError`?42:-1),py(),iE(e.effect.effectType===`setValue`?43:-1),py(4),Af(`value`,e.effect.message||``),py(4),Af(`value`,e.effect.elseEffectType||``),py(19),iE(e.effect.elseEffectType===`setValue`||e.effect.elseEffectType===`warning`?70:-1),py(2),Af(`value`,n.quickTargetFieldId()),py(),lE(n.doc().fields)}}function Fr(i,t){if(i&1&&(Qo(0,`option`,16),GE(1),nc()),i&2){let e=t.$implicit;Af(`value`,e.id),py(),Xf(e.label)}}function Lr(i,t){if(i&1){let e=gE();Qo(0,`label`,179)(1,`span`),GE(2,`Target Field`),nc(),Qo(3,`select`,181),jf(`change`,function(a){Sl(e);let r=mE(4);return Nl(r.updateSelectedTargetField(a.target.value))}),cE(4,Fr,2,2,`option`,16,ie),nc()()}if(i&2){let e=mE(),n=mE(3);py(3),Af(`value`,e.target.fieldId),py(),lE(n.doc().fields)}}function Ar(i,t){if(i&1&&(Qo(0,`div`,174)(1,`div`,178)(2,`mat-icon`),GE(3),nc(),Qo(4,`span`),GE(5),nc()(),rE(6,hr,20,3)(7,br,23,6)(8,Ir,79,37)(9,Lr,6,1,`label`,179),Qo(10,`div`,180)(11,`strong`),GE(12,`Plain-English Preview`),nc(),Qo(13,`p`),GE(14),nc()()()),i&2){let e=t,n=mE(3);py(3),Xf(n.nodeIcon(e)),py(2),Xf(n.nodeSummaryTitle(e)),py(),iE(e.kind===`condition`&&e.condition?6:e.kind===`group`&&e.group?7:e.kind===`effect`&&e.effect?8:e.kind===`target`&&e.target?9:-1),py(8),Xf(n.selectedNodePlainEnglish())}}function $r(i,t){if(i&1){let e=gE();Qo(0,`button`,201),jf(`click`,function(){let a=Sl(e).$implicit,r=mE(3);return Nl(r.focusNodeFromOutside(a.effectNodeId))}),Qo(1,`span`,144),GE(2),nc(),Qo(3,`span`),GE(4),nc()()}if(i&2){let e=t.$implicit;Wf(`active`,e.active)(`conflict`,e.hasConflict),py(),Wf(`on`,e.active),py(),Xf(e.active?`TRUE`:`FALSE`),py(2),Xf(e.sentence)}}function Dr(i,t){i&1&&(Qo(0,`div`,177),GE(1,`Connect Condition/Group → Effect → Target blocks to generate plain-English rules.`),nc())}function Mr(i,t){if(i&1&&(rE(0,Ar,15,4,`div`,174),Qo(1,`div`,175)(2,`strong`),GE(3),nc(),cE(4,$r,5,8,`button`,176,ie,!1,Dr,2,0,`div`,177),nc()),i&2){let e,n=mE(2);iE((e=n.selectedNode())?0:-1,e),py(3),ac(`All Rules in Plain English (`,n.ruleSummaries().length,`)`),py(),lE(n.ruleSummaries())}}function Or(i,t){if(i&1&&(Qo(0,`div`)(1,`strong`),GE(2),nc(),GE(3),nc()),i&2){let e=t.$implicit;py(2),ac(``,e.label,`:`),py(),ac(` `,e.errors.join(` · `))}}function qr(i,t){if(i&1&&(Qo(0,`div`,203),cE(1,Or,4,2,`div`,null,Di),nc()),i&2){let e=mE(3);py(),lE(e.liveValidationSummary().failingFields)}}function Br(i,t){if(i&1){let e=gE();Qo(0,`span`,205)(1,`button`,208),jf(`click`,function(){let a=Sl(e).$implicit,r=mE(3);return Nl(r.applyScenario(a.values))}),GE(2),nc(),Qo(3,`button`,209),jf(`click`,function(){let a=Sl(e).$implicit,r=mE(3);return Nl(r.removeScenario(a.id))}),GE(4,`×`),nc()()}if(i&2){let e=t.$implicit;py(2),Xf(e.name),py(),kf(`aria-label`,`Delete `+e.name)}}function Pr(i,t){i&1&&(Qo(0,`em`,213),GE(1,`*`),nc())}function Ur(i,t){i&1&&(Qo(0,`span`,215),GE(1,`Required`),nc())}function jr(i,t){i&1&&(Qo(0,`span`,216),GE(1,`Disabled`),nc())}function Hr(i,t){i&1&&(Qo(0,`span`,216),GE(1,`Read-Only`),nc())}function Wr(i,t){i&1&&(Qo(0,`span`,217),GE(1,`Hidden`),nc())}function Kr(i,t){i&1&&(Qo(0,`span`,215),GE(1,`Auto-Set`),nc())}function Gr(i,t){i&1&&(Qo(0,`span`,216),GE(1,`Warning`),nc())}function Jr(i,t){i&1&&(Qo(0,`span`,218),GE(1,`Conflict`),nc())}function zr(i,t){i&1&&(Qo(0,`div`,219),GE(1,`Hidden by active rule (uncheck "Lock/Hide" above to inspect value)`),nc())}function Yr(i,t){if(i&1){let e=gE();Qo(0,`label`,166)(1,`input`,225),jf(`change`,function(a){Sl(e);let r=mE(2).$implicit,o=mE(3);return Nl(o.setTestValue(r,a.target.checked))}),nc(),Qo(2,`span`),GE(3),nc()()}if(i&2){mE();let e=KE(0),n=KE(1),a=mE().$implicit,r=mE(3);py(),Af(`id`,`vr-test-`+a.id)(`disabled`,n||r.realFormMode()&&!!e?.readonly)(`checked`,!!(e?.hasValueOverride?e.assignedValue:r.doc().testValues[a.id])),py(2),Xf((e?.hasValueOverride?e.assignedValue:r.doc().testValues[a.id])?`Checked (true)`:`Unchecked (false)`)}}function Xr(i,t){if(i&1&&(Qo(0,`option`,16),GE(1),nc()),i&2){let e=t.$implicit;Af(`value`,e),py(),Xf(e)}}function Qr(i,t){if(i&1){let e=gE();Qo(0,`select`,226),jf(`change`,function(a){Sl(e);let r=mE(2).$implicit,o=mE(3);return Nl(o.setTestValue(r,a.target.value))}),Qo(1,`option`,194),GE(2,`-- Blank / Unset --`),nc(),cE(3,Xr,2,2,`option`,16,aE),nc()}if(i&2){mE();let e=KE(0),n=KE(1),a=mE().$implicit,r=mE(3);Af(`id`,`vr-test-`+a.id)(`disabled`,n||r.realFormMode()&&!!e?.readonly)(`value`,e?.hasValueOverride?e.assignedValue:r.doc().testValues[a.id]??``),py(3),lE(a.enumValues)}}function Zr(i,t){if(i&1){let e=gE();Qo(0,`input`,227),jf(`input`,function(a){Sl(e);let r=mE(2).$implicit,o=mE(3);return Nl(o.setTestValue(r,a.target.value))}),nc()}if(i&2){mE();let e=KE(0),n=KE(1),a=mE().$implicit,r=mE(3);Af(`id`,`vr-test-`+a.id)(`disabled`,n)(`readOnly`,r.realFormMode()&&!!e?.readonly)(`type`,r.fieldInputType(a.type))(`value`,e?.hasValueOverride?e.assignedValue:r.doc().testValues[a.id]??``)(`placeholder`,e?.disabled?`Disabled by active rule`:e?.readonly?`Read-only by active rule`:e?.hidden?`Hidden by active rule`:`Enter test value…`)}}function eo(i,t){if(i&1&&(Qo(0,`div`,222),GE(1),nc()),i&2){mE();let e=KE(0);py(),Xf(e.messages.join(` • `))}}function to(i,t){if(i&1&&(Qo(0,`div`,223),GE(1),nc()),i&2){mE();let e=KE(0);py(),Xf(e.warnings.join(` • `))}}function no(i,t){if(i&1&&(Qo(0,`div`,224),GE(1),nc()),i&2){mE();let e=KE(0);py(),Xf(e.validationErrors.join(` • `))}}function io(i,t){if(i&1&&(Qo(0,`div`,224),GE(1),nc()),i&2){mE();let e=KE(0);py(),Xf(e.conflictDetail)}}function ao(i,t){if(i&1&&(sp(0)(1),Qo(2,`div`,211)(3,`div`,212)(4,`label`),GE(5),rE(6,Pr,2,0,`em`,213),nc(),Qo(7,`div`,214),rE(8,Ur,2,0,`span`,215),rE(9,jr,2,0,`span`,216),rE(10,Hr,2,0,`span`,216),rE(11,Wr,2,0,`span`,217),rE(12,Kr,2,0,`span`,215),rE(13,Gr,2,0,`span`,216),rE(14,Jr,2,0,`span`,218),nc()(),rE(15,zr,2,0,`div`,219)(16,Yr,4,4,`label`,166)(17,Qr,5,3,`select`,220)(18,Zr,1,6,`input`,221),rE(19,eo,2,1,`div`,222),rE(20,to,2,1,`div`,223),rE(21,no,2,1,`div`,224),rE(22,io,2,1,`div`,224),nc()),i&2){let e=mE().$implicit,n=mE(3),a=YE(n.evalResult().fieldStates[e.id]);py(),YE(n.realFormMode()&&!!a?.disabled);let r=n.realFormMode()&&!!a?.hidden;py(),Wf(`is-req`,a?.required)(`is-dis`,a?.disabled)(`is-hid`,a?.hidden)(`is-conflict`,a?.conflict),py(2),kf(`for`,`vr-test-`+e.id),py(),ac(` `,e.label),py(),iE(a?.required?6:-1),py(2),iE(a?.required?8:-1),py(),iE(a?.disabled?9:-1),py(),iE(a?.readonly?10:-1),py(),iE(a?.hidden?11:-1),py(),iE(a?.hasValueOverride?12:-1),py(),iE(a?.warnings?.length?13:-1),py(),iE(a?.conflict?14:-1),py(),iE(r?15:e.type===`boolean`?16:e.type===`enum`&&e.enumValues?.length?17:18),py(4),iE(a?.messages?.length?19:-1),py(),iE(a?.warnings?.length?20:-1),py(),iE(a?.validationErrors?.length?21:-1),py(),iE(a?.conflictDetail?22:-1)}}function ro(i,t){if(i&1&&rE(0,ao,23,25,`div`,210),i&2){let e=t.$implicit,n=mE(3);iE(n.isArrayWildcardField(e.id)?-1:0)}}function oo(i,t){i&1&&(Qo(0,`em`,213),GE(1,`*`),nc())}function lo(i,t){i&1&&GE(0,` (disabled) `)}function so(i,t){i&1&&GE(0,` (read-only) `)}function co(i,t){if(i&1){let e=gE();Qo(0,`label`,166)(1,`input`,231),jf(`change`,function(a){Sl(e);let r=mE().$implicit;mE();let o=KE(0),u=mE().$implicit,s=mE(3);return Nl(s.updateArrayTestCell(u.arrayKey,o,r,a.target.checked))}),nc(),Qo(2,`span`),GE(3),nc()()}if(i&2){let e=mE().$implicit,n=KE(0),a=mE().$implicit,r=mE(4);py(),Af(`disabled`,r.realFormMode()&&(!!n?.disabled||!!n?.readonly))(`checked`,!!a[e.itemPath]),py(2),Xf(a[e.itemPath]?`Checked (true)`:`Unchecked (false)`)}}function uo(i,t){if(i&1&&(Qo(0,`option`,16),GE(1),nc()),i&2){let e=t.$implicit;Af(`value`,e),py(),Xf(e)}}function fo(i,t){if(i&1){let e=gE();Qo(0,`select`,232),jf(`change`,function(a){Sl(e);let r=mE().$implicit;mE();let o=KE(0),u=mE().$implicit,s=mE(3);return Nl(s.updateArrayTestCell(u.arrayKey,o,r,a.target.value))}),Qo(1,`option`,194),GE(2,`-- Blank --`),nc(),cE(3,uo,2,2,`option`,16,aE),nc()}if(i&2){let e=mE().$implicit,n=KE(0),a=mE().$implicit,r=mE(4);Af(`disabled`,r.realFormMode()&&(!!n?.disabled||!!n?.readonly))(`value`,a[e.itemPath]??``),py(3),lE(e.field.enumValues)}}function po(i,t){if(i&1){let e=gE();Qo(0,`input`,233),jf(`input`,function(a){Sl(e);let r=mE().$implicit;mE();let o=KE(0),u=mE().$implicit,s=mE(3);return Nl(s.updateArrayTestCell(u.arrayKey,o,r,a.target.value))}),nc()}if(i&2){let e=mE().$implicit,n=KE(0),a=mE().$implicit,r=mE(4);Af(`type`,r.fieldInputType(e.field.type))(`disabled`,r.realFormMode()&&!!n?.disabled)(`readOnly`,r.realFormMode()&&!!n?.readonly)(`value`,a[e.itemPath]??``)}}function mo(i,t){if(i&1&&(Qo(0,`span`,223),GE(1),nc()),i&2){mE();let e=KE(0);py(),Xf(e.warnings.join(` • `))}}function _o(i,t){if(i&1&&(Qo(0,`span`,224),GE(1),nc()),i&2){mE();let e=KE(0);py(),Xf(e.validationErrors.join(` • `))}}function go(i,t){if(i&1&&(sp(0),Qo(1,`div`,179)(2,`span`),GE(3),rE(4,oo,2,0,`em`,213),rE(5,lo,1,0),rE(6,so,1,0),nc(),rE(7,co,4,3,`label`,166)(8,fo,5,2,`select`,229)(9,po,1,4,`input`,230),rE(10,mo,2,1,`span`,223),rE(11,_o,2,1,`span`,224),nc()),i&2){let e=t.$implicit;mE();let n=KE(1),a=YE(n?.[e.field.id]);py(3),ac(` `,e.field.label),py(),iE(a?.required?4:-1),py(),iE(a?.disabled?5:-1),py(),iE(a?.readonly?6:-1),py(),iE(e.field.type===`boolean`?7:e.field.type===`enum`&&e.field.enumValues?.length?8:9),py(3),iE(a?.warnings?.length?10:-1),py(),iE(a?.validationErrors?.length?11:-1)}}function yo(i,t){if(i&1){let e=gE();sp(0)(1),Qo(2,`div`,228)(3,`div`,150)(4,`span`),GE(5),nc(),Qo(6,`button`,134),jf(`click`,function(){Sl(e);let a=KE(0),r=mE().$implicit,o=mE(3);return Nl(o.removeArrayTestRow(r.arrayKey,a))}),GE(7,`Remove`),nc()(),cE(8,go,12,8,`div`,179,Mi),nc()}if(i&2){let e=t.$index,n=mE().$implicit,a=mE(3),r=YE(e);py(),YE(a.evalResult().arrayRowStates?.[n.arrayKey]?.[r]),py(4),ac(`Row #`,r+1),py(3),lE(n.cols)}}function vo(i,t){i&1&&(Qo(0,`div`,177),GE(1,`Click "+ Add Row" to simulate FormArray items interactively.`),nc())}function ho(i,t){if(i&1){let e=gE();Qo(0,`div`,207)(1,`div`,202)(2,`strong`),GE(3),nc(),Qo(4,`button`,182),jf(`click`,function(){let a=Sl(e).$implicit,r=mE(3);return Nl(r.addArrayTestRow(a.arrayKey))}),GE(5,`+ Add Row`),nc()(),cE(6,yo,10,3,`div`,228,sE,!1,vo,2,0,`div`,177),nc()}if(i&2){let e=t.$implicit,n=mE(3).getArrayTestRows(e.arrayKey);py(3),ep(`FormArray: `,e.arrayKey,` (`,n.length,` rows)`),py(3),lE(n)}}function bo(i,t){if(i&1){let e=gE();Qo(0,`div`,202)(1,`span`,144),GE(2),nc(),Qo(3,`span`),GE(4),nc(),Qo(5,`label`,166)(6,`input`,138),jf(`change`,function(a){Sl(e);let r=mE(2);return Nl(r.realFormMode.set(a.target.checked))}),nc(),Qo(7,`span`),GE(8,`Lock/Hide`),nc()(),Qo(9,`button`,182),jf(`click`,function(){Sl(e);let a=mE(2);return Nl(a.resetTestValues())}),GE(10,`Reset`),nc()(),rE(11,qr,3,0,`div`,203),Qo(12,`div`,12)(13,`input`,204),jf(`input`,function(a){Sl(e);let r=mE(2);return Nl(r.newScenarioName.set(a.target.value))}),nc(),Qo(14,`button`,182),jf(`click`,function(){Sl(e);let a=mE(2);return Nl(a.saveCurrentScenario())}),GE(15,`+ Save Case`),nc(),cE(16,Br,5,2,`span`,205,ie),nc(),Qo(18,`div`,206),cE(19,ro,1,1,null,null,ie),cE(21,ho,9,3,`div`,207,$i),nc()}if(i&2){let e=mE(2);py(),Wf(`on`,e.liveValidationSummary().valid)(`err`,!e.liveValidationSummary().valid),py(),ac(` `,e.liveValidationSummary().valid?`FORM VALID`:e.liveValidationSummary().totalErrors+` ERROR(S)`,` `),py(2),ac(`Active: `,e.evalResult().activeEffectCount),py(2),Af(`checked`,e.realFormMode()),py(5),iE(e.liveValidationSummary().valid?-1:11),py(2),Af(`value`,e.newScenarioName()),py(3),lE(e.savedScenarios()),py(3),lE(e.doc().fields),py(2),lE(e.arrayFieldGroups())}}function xo(i,t){if(i&1&&(Qo(0,`div`)(1,`span`,240),GE(2),nc(),Qo(3,`div`,241)(4,`strong`),GE(5),nc(),Qo(6,`span`),GE(7),nc()()()),i&2){let e=t.$implicit;RE(`vr-diff-item sev-`+e.severity),py(2),Xf(e.severity.toUpperCase()),py(3),Xf(e.title),py(2),Xf(e.detail)}}function Co(i,t){if(i&1&&(Qo(0,`div`,177),GE(1),nc()),i&2){let e=mE(3);py(),ac(`Matches baseline "`,e.versionDiff().baseName,`" with 0 breaking changes.`)}}function So(i,t){if(i&1){let e=gE();Qo(0,`button`,182),jf(`click`,function(){Sl(e);let a=mE().$implicit,r=mE(3);return Nl(r.focusNodeFromOutside(a.nodeIds[0]))}),GE(1,` Jump to Block `),nc()}}function To(i,t){if(i&1&&(Qo(0,`div`)(1,`div`,242)(2,`span`,240),GE(3),nc(),Qo(4,`strong`),GE(5),nc()(),Qo(6,`p`),GE(7),nc(),rE(8,So,2,0,`button`,243),nc()),i&2){let e=t.$implicit;RE(`vr-diag-card sev-`+e.severity),py(3),Xf(e.severity.toUpperCase()),py(2),Xf(e.title),py(2),Xf(e.detail),py(),iE(e.nodeIds.length>0?8:-1)}}function Eo(i,t){i&1&&(Qo(0,`div`,177),GE(1,`No conflicts, circular dependencies, or unwired blocks found.`),nc())}function Vo(i,t){if(i&1){let e=gE();Qo(0,`div`,234)(1,`div`,150)(2,`strong`),GE(3,`Version Diff vs Baseline`),nc(),Qo(4,`span`,177),GE(5),nc()(),Qo(6,`div`,12)(7,`button`,235),jf(`click`,function(){Sl(e);let a=mE(2);return Nl(a.captureBaseline())}),GE(8,` Set Baseline `),nc(),Qo(9,`button`,236),jf(`click`,function(){Sl(e);let a=mE(2);return Nl(a.openIoDrawer(`import-baseline`))}),GE(10,` Load v1 JSON `),nc(),Qo(11,`button`,237),jf(`click`,function(){Sl(e);let a=mE(2);return Nl(a.openVersionDiffInContractDiff())}),GE(12,` Contract Diff `),nc()(),cE(13,xo,8,5,`div`,238,ie,!1,Co,2,1,`div`,177),nc(),Qo(16,`div`,239),cE(17,To,9,6,`div`,238,ie,!1,Eo,2,0,`div`,177),nc()}if(i&2){let e=mE(2);py(5),ep(` `,e.versionDiff().breakingCount,` breaking · `,e.versionDiff().items.length,` total `),py(8),lE(e.versionDiff().items),py(4),lE(e.diagnostics())}}function wo(i,t){if(i&1){let e=gE();Qo(0,`mat-card`,34)(1,`div`,171)(2,`div`,172)(3,`button`,29),jf(`click`,function(){Sl(e);let a=mE();return Nl(a.rightTab.set(`inspector`))}),GE(4,` Inspector `),nc(),Qo(5,`button`,29),jf(`click`,function(){Sl(e);let a=mE();return Nl(a.rightTab.set(`test`))}),GE(6,` Live Test `),nc(),Qo(7,`button`,29),jf(`click`,function(){Sl(e);let a=mE();return Nl(a.rightTab.set(`diagnostics`))}),GE(8),nc()()(),Qo(9,`div`,173),rE(10,Mr,7,3)(11,bo,23,9)(12,Vo,20,4),nc()()}if(i&2){let e=mE();py(3),Wf(`active`,e.rightTab()===`inspector`),kf(`aria-selected`,e.rightTab()===`inspector`),py(2),Wf(`active`,e.rightTab()===`test`),kf(`aria-selected`,e.rightTab()===`test`),py(2),Wf(`active`,e.rightTab()===`diagnostics`),kf(`aria-selected`,e.rightTab()===`diagnostics`),py(),ac(` Audit (`,e.errorOrWarningCount(),`) `),py(2),iE(e.rightTab()===`inspector`?10:e.rightTab()===`test`?11:12)}}var Mn=class i{toolActions=w(Gt);handoff=w(ts);ctxMenu=w(f);destroyRef=w(le);fieldPanel;_canvasViewport;set canvasViewport(t){this.wheelCleanup?.(),this.wheelCleanup=null,this._canvasViewport=t;let e=t?.nativeElement;if(e){let n=a=>this.wheelCtrl.handleWheel(a,e,this.vpState);e.addEventListener(`wheel`,n,{passive:!1}),this.wheelCleanup=()=>e.removeEventListener(`wheel`,n)}}presets=He;nodeWidth=Ee;doc=$n$1(this.cloneDoc(He[0].doc));selectedPresetId=$n$1(He[0].id);selectedNodeId=$n$1(`g_and`);selectedFieldId=$n$1(`accountType`);wiringFromNodeId=$n$1(null);pointerPos=$n$1(null);centerView=$n$1(`canvas`);serverTarget=$n$1(`typescript`);csharpStyle=$n$1(`validatable`);rightTab=$n$1(`inspector`);fieldsCollapsed=$n$1(!1);inspectorCollapsed=$n$1(!1);isFullscreen=$n$1(!1);allowCycleEdges=$n$1(!1);sqlDialect=$n$1(`sqlserver`);sqlMode=$n$1(`full`);serviceClassName=$n$1(`DynamicValidationRuleService`);includePresetInService=$n$1(!0);copyNote=$n$1(``);quickTargetFieldId=$n$1(``);quickRuleOpen=$n$1(!1);quickEnglishText=$n$1(``);quickSourceFieldId=$n$1(``);quickOperator=$n$1(`equals`);quickValue=$n$1(``);quickCompareMode=$n$1(`constant`);quickCompareFieldId=$n$1(``);quickEffectType=$n$1(`required`);quickSetValue=$n$1(``);quickRuleError=$n$1(``);realFormMode=$n$1(!0);savedScenarios=DI(()=>this.doc().scenarios??[]);newScenarioName=$n$1(``);baselineDoc=$n$1(this.cloneDoc(He[0].doc));tableSearch=$n$1(``);tableFilter=$n$1(`all`);ioDrawer=$n$1(`none`);importText=$n$1(``);importError=$n$1(``);wireFeedback=$n$1(``);history=new r(50);canUndo=$n$1(!1);canRedo=$n$1(!1);vpState=de$1();zoom=this.vpState.zoom;panX=this.vpState.panX;panY=this.vpState.panY;wheelMode=this.vpState.wheelMode;wheelLabel=DI(()=>pe$1(this.wheelMode()));wheelTooltip=DI(()=>he(this.wheelMode()));wheelCtrl=new P;wheelCleanup=null;dragNodeState=null;panCanvasState=null;seq=200;expandedTableRowIds=$n$1(/* @__PURE__ */ new Set);evalResult=DI(()=>Ne(this.doc()));diagnostics=DI(()=>Sn(this.doc(),this.evalResult()));versionDiff=DI(()=>Rn(this.baselineDoc(),this.doc()));ruleSummaries=DI(()=>ke(this.doc(),this.evalResult()));tableRows=DI(()=>Tn(this.doc(),this.evalResult(),this.diagnostics()));filteredTableRows=DI(()=>{let t=this.tableSearch().trim().toLowerCase(),e=this.tableFilter();return this.tableRows().filter(n=>e===`active`&&(!n.enabled||!n.active)||e===`muted`&&n.enabled||e===`warnings`&&n.warningCount===0?!1:t?n.conditionText.toLowerCase().includes(t)||n.targetFieldLabel.toLowerCase().includes(t)||n.targetFieldId.toLowerCase().includes(t)||n.effectType.toLowerCase().includes(t)||n.effectValue.toLowerCase().includes(t)||n.message.toLowerCase().includes(t):!0)});liveValidationSummary=DI(()=>{let t=this.evalResult(),e=[],n=new Map(this.doc().fields.map(r=>[r.id,r])),a=0;for(let[r,o]of Object.entries(t.fieldStates))o.validationErrors.length>0&&!ve(r)&&(a+=o.validationErrors.length,e.push({fieldId:r,label:n.get(r)?.label??r,errors:o.validationErrors}));if(t.arrayRowStates)for(let[r,o]of Object.entries(t.arrayRowStates))o.forEach((u,s)=>{for(let[f,y]of Object.entries(u))y.validationErrors.length>0&&(a+=y.validationErrors.length,e.push({fieldId:`${r}[${s}]`,label:`${n.get(f)?.label??f} #${s+1}`,errors:y.validationErrors}))});return{valid:a===0,totalErrors:a,failingFields:e}});arrayFieldGroups=DI(()=>{let t=/* @__PURE__ */ new Map;for(let e of this.doc().fields){let n=ve(e.id);if(!n)continue;let a=t.get(n.arrayKey)??[];a.push({field:e,itemPath:n.itemPath}),t.set(n.arrayKey,a)}return Array.from(t.entries()).map(([e,n])=>({arrayKey:e,cols:n}))});selectedChainIds=DI(()=>{let t=this.selectedNodeId(),e=this.doc(),n=/* @__PURE__ */ new Set,a=/* @__PURE__ */ new Set;if(!t||!e.nodes.some(u=>u.id===t))return{nodes:n,edges:a};n.add(t);let r=[t];for(;r.length>0;){let u=r.shift();for(let s of e.edges)s.toNodeId===u&&(a.add(s.id),n.has(s.fromNodeId)||(n.add(s.fromNodeId),r.push(s.fromNodeId)))}let o=[t];for(;o.length>0;){let u=o.shift();for(let s of e.edges)s.fromNodeId===u&&(a.add(s.id),n.has(s.toNodeId)||(n.add(s.toNodeId),o.push(s.toNodeId)))}return{nodes:n,edges:a}});activeConditionCount=DI(()=>{let t=this.evalResult().nodeStates;return this.doc().nodes.filter(e=>e.kind===`condition`&&t[e.id]?.active).length});totalConditionCount=DI(()=>this.doc().nodes.filter(t=>t.kind===`condition`).length);errorOrWarningCount=DI(()=>this.diagnostics().filter(t=>t.severity===`error`||t.severity===`warning`).length);diagnosticNodeIds=DI(()=>{let t=/* @__PURE__ */ new Set;for(let e of this.diagnostics())if(e.severity===`error`||e.severity===`warning`)for(let n of e.nodeIds)t.add(n);return t});selectedNode=DI(()=>{let t=this.selectedNodeId();return this.doc().nodes.find(e=>e.id===t)??this.doc().nodes[0]??null});selectedNodePlainEnglish=DI(()=>{let t=this.selectedNode();return t?Ve(t.id,this.doc()):``});selectedConditionField=DI(()=>{let t=this.selectedNode();if(!(!t||t.kind!==`condition`||!t.condition))return this.doc().fields.find(e=>e.id===t.condition.fieldId)});selectedConditionOperators=DI(()=>Ae(this.selectedConditionField()));selectedConditionNeedsValue=DI(()=>{let t=this.selectedNode();return!t||t.kind!==`condition`||!t.condition?!0:Ue(t.condition.operator)});quickSourceField=DI(()=>{let t=this.quickSourceFieldId()||this.doc().fields[0]?.id;return this.doc().fields.find(e=>e.id===t)});quickSourceOperators=DI(()=>Ae(this.quickSourceField()));quickNeedsValue=DI(()=>Ue(this.quickOperator()));selectedEffectTargetField=DI(()=>{let t=this.selectedNode();if(!t||t.kind!==`effect`)return;let e=this.doc(),n=e.edges.find(o=>o.fromNodeId===t.id),r=(n?e.nodes.find(o=>o.id===n.toNodeId&&o.kind===`target`):void 0)?.target?.fieldId;return r?e.fields.find(o=>o.id===r):void 0});exportedJson=DI(()=>_e(this.doc()));generatedSqlScript=DI(()=>Fn(this.doc(),{dialect:this.sqlDialect(),mode:this.sqlMode(),ruleSetKey:Ie(this.doc().name)}));generatedAngularService=DI(()=>Ln(this.doc(),{serviceName:this.serviceClassName(),includePresetRules:this.includePresetInService()}));generatedServerOrSpecCode=DI(()=>{let t=this.serverTarget();return t===`spec`?Dn(this.doc(),this.savedScenarios()):$n(this.doc(),{target:t,csharpStyle:this.csharpStyle()})});stageBounds=DI(()=>x(this.doc().nodes,Ee,{minWidth:1180,minHeight:540,padX:80,padY:180}));renderedWires=DI(()=>{let t=this.doc(),e=this.evalResult().nodeStates,n=this.diagnosticNodeIds(),a=new Map(t.nodes.map(o=>[o.id,o])),r=[];for(let o of t.edges){let u=a.get(o.fromNodeId),s=a.get(o.toNodeId);if(!u||!s)continue;let f=u.x+Ee,y=u.y+rt,h=s.x,_=s.y+rt,g=N(f,y,h,_),w=!!e[u.id]?.active,v=!!(e[u.id]?.inCycle||e[s.id]?.inCycle)||n.has(u.id)&&n.has(s.id),x=u.kind===`effect`&&u.effect?.enabled===!1||s.kind===`effect`&&s.effect?.enabled===!1,T=this.selectedChainIds().edges;r.push({id:o.id,path:g.path,midX:g.midX,midY:g.midY,active:w&&!v&&!x,error:v,muted:x,chainHit:T.has(o.id)})}return r});previewWirePath=DI(()=>{let t=this.wiringFromNodeId(),e=this.pointerPos();if(!t||!e)return``;let n=this.doc().nodes.find(a=>a.id===t);return n?N(n.x+Ee,n.y+rt,e.x,e.y).path:``});ngOnInit(){this.toolActions.register(this.destroyRef,()=>[{id:`vr-auto-layout`,label:`Auto-Layout Validation Graph`,icon:`auto_awesome_mosaic`,category:`Validation Rule Designer`,run:()=>this.autoLayout()},{id:`vr-fit-view`,label:`Fit Graph to Viewport`,icon:`fit_screen`,category:`Validation Rule Designer`,run:()=>this.fitToView()},{id:`vr-sql-view`,label:`Open DB Schema & Dynamic SQL`,icon:`storage`,category:`Validation Rule Designer`,run:()=>this.centerView.set(`sql`)},{id:`vr-angular-service`,label:`Open Generic Angular Service (.ts)`,icon:`code`,category:`Validation Rule Designer`,run:()=>this.centerView.set(`angular`)}]);let t=this.handoff.consume(`validation-rules`);if(t!==null&&t.trim()){let e=!1;try{let n=we(t);this.doc.set(n),this.baselineDoc.set(this.cloneDoc(n)),this.selectedNodeId.set(n.nodes[0]?.id??``),e=!0}catch{try{let n=Qe(t);n.fields.length>0&&(this.doc.update(a=>l(k({},a),{fields:n.fields})),this.selectedFieldId.set(n.fields[0].id),e=!0)}catch{}}if(!e){let n=np(`validation-rules`);if(n)try{let a=we(n);this.doc.set(a),this.baselineDoc.set(this.cloneDoc(a)),this.selectedNodeId.set(a.nodes[0]?.id??``)}catch{}}}else{let e=np(`validation-rules`);if(e)try{let n=we(e);this.doc.set(n),this.baselineDoc.set(this.cloneDoc(n)),this.selectedNodeId.set(n.nodes[0]?.id??``)}catch{}}if(this.syncSeqFromDoc(this.doc()),this.quickTargetFieldId()||this.quickTargetFieldId.set(this.doc().fields[0]?.id??``),typeof window<`u`){let e=a=>this.handleWindowPointerMove(a),n=()=>this.handleWindowPointerUp();window.addEventListener(`pointermove`,e),window.addEventListener(`pointerup`,n),this.destroyRef.onDestroy(()=>{window.removeEventListener(`pointermove`,e),window.removeEventListener(`pointerup`,n),this.wheelCleanup?.(),this.ctxMenu.close()})}}ngAfterViewInit(){typeof requestAnimationFrame<`u`&&requestAnimationFrame(()=>this.fitToView())}onKeyDown(t){let e=t.target;if(!(e&&(e.tagName===`INPUT`||e.tagName===`TEXTAREA`||e.tagName===`SELECT`||e.isContentEditable))){if((t.ctrlKey||t.metaKey)&&t.key.toLowerCase()===`z`&&!t.shiftKey)t.preventDefault(),this.undo();else if((t.ctrlKey||t.metaKey)&&(t.key.toLowerCase()===`y`||t.key.toLowerCase()===`z`&&t.shiftKey))t.preventDefault(),this.redo();else if(t.key.toLowerCase()===`f`)t.preventDefault(),this.toggleFullscreen();else if(t.key===`Escape`)this.ctxMenu.close(),this.wiringFromNodeId()?this.wiringFromNodeId.set(null):this.isFullscreen()&&this.isFullscreen.set(!1);else if((t.key===`Delete`||t.key===`Backspace`)&&this.centerView()===`canvas`){let n=this.selectedNode();n&&(t.preventDefault(),this.removeNode(n.id))}else if(t.shiftKey&&t.key===`F10`){let n=this.selectedNode();if(n){t.preventDefault();let a=new MouseEvent(`contextmenu`,{clientX:420,clientY:280,bubbles:!0});this.openNodeContextMenu(a,n)}}}}loadPreset(t){let e=this.presets.find(a=>a.id===t)??this.presets[0];this.selectedPresetId.set(e.id);let n=this.cloneDoc(e.doc);this.syncSeqFromDoc(n),this.baselineDoc.set(this.cloneDoc(e.doc)),this.commitDoc(n),this.selectedNodeId.set(e.doc.nodes[0]?.id??``),this.wiringFromNodeId.set(null),this.centerView.set(`canvas`),setTimeout(()=>this.fitToView(),0)}updateRuleSetName(t){let e=this.doc();this.doc.set(l(k({},e),{name:t})),this.persistDoc(l(k({},e),{name:t}))}toggleFullscreen(){this.isFullscreen.set(!this.isFullscreen()),setTimeout(()=>this.fitToView(),30)}fitToView(){let t=this._canvasViewport?.nativeElement,e=this.doc().nodes;if(!t||e.length===0){this.resetView();return}let n=t.clientWidth,a=t.clientHeight;if(n<=40||a<=40)return;let r=1/0,o=1/0,u=-1/0,s=-1/0;for(let _ of e)_.x<r&&(r=_.x),_.y<o&&(o=_.y),_.x+Ee>u&&(u=_.x+Ee),_.y+118>s&&(s=_.y+118);let f=Math.max(200,u-r+40),y=Math.max(180,s-o+40),h=Y(Math.min(1,Math.min(n/f,a/y)),.25,1.25);this.zoom.set(h),this.panX.set(Math.round((n-f*h)/2-(r-20)*h)),this.panY.set(Math.round(Math.max(12,(a-y*h)/2-(o-20)*h)))}undo(){let t=this.history.undo(this.doc());t&&(this.doc.set(t),this.syncHistoryFlags(),this.persistDoc(t))}redo(){let t=this.history.redo(this.doc());t&&(this.doc.set(t),this.syncHistoryFlags(),this.persistDoc(t))}autoLayout(){let t=En(this.doc());this.commitDoc(t),setTimeout(()=>this.fitToView(),0)}addField(t){let e=this.doc();if(e.fields.some(a=>a.id===t.id))return;let n=l(k({},e),{fields:[...e.fields,t],testValues:l(k({},e.testValues),{[t.id]:t.defaultValue??``})});this.commitDoc(n),this.selectedFieldId.set(t.id),this.quickTargetFieldId.set(t.id)}updateField(t){let e=this.doc(),n=e.fields.map(o=>o.id===t.id?t:o),a=e.testValues[t.id],r=a;t.type===`enum`&&t.enumValues?.length&&!t.enumValues.includes(String(a??``))?r=t.enumValues[0]:t.type===`boolean`&&typeof a!=`boolean`&&(r=!!t.defaultValue),this.commitDoc(l(k({},e),{fields:n,testValues:l(k({},e.testValues),{[t.id]:r})}))}removeField(t){let e=this.doc();if(e.fields.length<=1)return;let n=e.fields.filter(u=>u.id!==t),a=new Set(e.nodes.filter(u=>u.kind===`condition`&&u.condition?.fieldId===t||u.kind===`target`&&u.target?.fieldId===t).map(u=>u.id)),r=k({},e.testValues);delete r[t];let o=l(k({},e),{fields:n,nodes:e.nodes.filter(u=>!a.has(u.id)),edges:e.edges.filter(u=>!a.has(u.fromNodeId)&&!a.has(u.toNodeId)),testValues:r});this.commitDoc(o)}addBlock(t,e){let n=this.doc(),a=this.selectedNode(),r=this.nextUniqueId(`vr`),o=e?.fieldId??this.selectedFieldId()??n.fields[0]?.id??`field`,u=n.fields.find(x=>x.id===o),s=e?.connectFromId?n.nodes.find(x=>x.id===e.connectFromId):e?.connectToId?n.nodes.find(x=>x.id===e.connectToId):a,f=t===`condition`?20:t===`group`?268:t===`effect`?516:764,y=typeof e?.x==`number`?Math.max(10,Math.round(e.x/10)*10):e?.connectFromId&&s?s.x+248:e?.connectToId&&s?Math.max(20,s.x-248):f+n.nodes.filter(x=>x.kind===t).length%2*24,h=n.nodes.filter(x=>x.kind===t).length,_=typeof e?.y==`number`?Math.max(10,Math.round(e.y/10)*10):(e?.connectFromId||e?.connectToId)&&s?Math.max(20,s.y+h%3*56):20+h*138,g=k(k(k(k({id:r,kind:t,x:y,y:_},t===`condition`?{condition:{fieldId:o,operator:u?.type===`boolean`?`isTrue`:u?.type===`number`||u?.type===`integer`?`gte`:`equals`,value:u?.enumValues?.[0]??(u?.type===`number`||u?.type===`integer`?`100`:``)}}:{}),t===`group`?{group:{combinator:e?.combinator??`AND`,negate:!!e?.negate,label:`${e?.negate?`NOT `:``}${e?.combinator??`AND`} Group`}}:{}),t===`effect`?{effect:l(k({effectType:e?.effectType??`required`},e?.effectType===`setValue`?{setValue:`true`}:{}),{message:``})}:{}),t===`target`?{target:{fieldId:o}}:{}),w=[...n.edges],R=[...n.nodes,g],v=e?.connectFromId??a?.id;v&&je(R,w,v,r,this.allowCycleEdges()).ok?w.push({id:this.nextUniqueId(`ve`),fromNodeId:v,toNodeId:r}):e?.connectToId&&je(R,w,r,e.connectToId,this.allowCycleEdges()).ok&&w.push({id:this.nextUniqueId(`ve`),fromNodeId:r,toNodeId:e.connectToId}),this.commitDoc(l(k({},n),{nodes:R,edges:w})),this.selectedNodeId.set(r),this.rightTab.set(`inspector`),this.centerView.set(`canvas`)}removeNode(t,e){e?.stopPropagation();let n=this.doc(),a=l(k({},n),{nodes:n.nodes.filter(r=>r.id!==t),edges:n.edges.filter(r=>r.fromNodeId!==t&&r.toNodeId!==t)});this.commitDoc(a),this.selectedNodeId()===t&&this.selectedNodeId.set(a.nodes[0]?.id??``),this.wiringFromNodeId()===t&&this.wiringFromNodeId.set(null)}removeEdge(t,e){e?.stopPropagation();let n=this.doc();this.commitDoc(l(k({},n),{edges:n.edges.filter(a=>a.id!==t)}))}startWiring(t,e){if(e.stopPropagation(),this.wireFeedback.set(``),this.wiringFromNodeId()===t){this.wiringFromNodeId.set(null);return}this.wiringFromNodeId.set(t)}completeWiring(t,e){e.stopPropagation();let n=this.wiringFromNodeId();if(this.wiringFromNodeId.set(null),!n)return;let a=this.doc(),r=a.nodes.find(f=>f.id===n),o=a.nodes.find(f=>f.id===t);if(r&&o&&(r.kind===`condition`||r.kind===`group`)&&o.kind===`target`){let f=this.nextUniqueId(`vr`),y=Math.round((r.x+o.x)/2),h=Math.round((r.y+o.y)/2),_={id:f,kind:`effect`,x:Math.max(20,y),y:Math.max(20,h),effect:{effectType:`required`,message:``}},g=l(k({},a),{nodes:[...a.nodes,_],edges:[...a.edges,{id:this.nextUniqueId(`ve`),fromNodeId:n,toNodeId:f},{id:this.nextUniqueId(`ve`),fromNodeId:f,toNodeId:t}]});this.commitDoc(g),this.selectedNodeId.set(f),this.rightTab.set(`inspector`),this.wireFeedback.set(`Auto-inserted a Required effect block between Condition and Target.`);return}let u=je(a.nodes,a.edges,n,t,this.allowCycleEdges());if(!u.ok){this.wireFeedback.set(u.reason??`Incompatible block ports.`);return}this.wireFeedback.set(``);let s=l(k({},a),{edges:[...a.edges,{id:this.nextUniqueId(`ve`),fromNodeId:n,toNodeId:t}]});this.commitDoc(s),this.selectedNodeId.set(t)}canAcceptWire(t){let e=this.wiringFromNodeId();return e?je(this.doc().nodes,this.doc().edges,e,t.id,this.allowCycleEdges()).ok:!1}onNodePointerDown(t,e){e.target?.closest(`button`)||(e.stopPropagation(),this.selectedNodeId.set(t.id),this.dragNodeState={nodeId:t.id,startX:e.clientX,startY:e.clientY,origX:t.x,origY:t.y,moved:!1,origDoc:this.cloneDoc(this.doc())})}startCanvasPan(t){let e=t.target;e?.closest(`.vr-node`)||e?.closest(`button`)||(this.panCanvasState={startX:t.clientX,startY:t.clientY,origPanX:this.panX(),origPanY:this.panY()})}onCanvasClick(){this.wiringFromNodeId()&&this.wiringFromNodeId.set(null),this.wireFeedback.set(``)}updateSelectedCondition(t){let e=this.selectedNode();!e||e.kind!==`condition`||!e.condition||this.updateConditionNodeById(e.id,t)}updateConditionNodeById(t,e){let n=this.doc(),a=n.nodes.map(r=>{if(r.id!==t||r.kind!==`condition`||!r.condition)return r;let o=k(k({},r.condition),e);if(e.fieldId&&!e.operator){let u=n.fields.find(f=>f.id===e.fieldId),s=Ae(u).map(f=>f.value);s.includes(o.operator)||(o.operator=s[0]??`equals`),u?.enumValues?.length&&!e.value&&(o.value=u.enumValues[0])}return l(k({},r),{condition:o})});this.commitDoc(l(k({},n),{nodes:a}))}updateTargetNodeById(t,e){let n=this.doc(),a=n.nodes.map(r=>r.id===t&&r.kind===`target`?l(k({},r),{target:{fieldId:e}}):r);this.commitDoc(l(k({},n),{nodes:a}))}toggleQuickRuleBar(){let t=!this.quickRuleOpen();if(this.quickRuleOpen.set(t),this.quickRuleError.set(``),t){let e=this.doc().fields,n=e[0],a=e[1]??e[0];!this.quickSourceFieldId()&&n&&(this.quickSourceFieldId.set(n.id),this.onQuickSourceFieldChange(n.id)),!this.quickTargetFieldId()&&a&&this.quickTargetFieldId.set(a.id)}}onQuickSourceFieldChange(t){this.quickSourceFieldId.set(t);let e=this.doc().fields.find(a=>a.id===t),n=Ae(e);n.some(a=>a.value===this.quickOperator())||this.quickOperator.set(n[0]?.value??`equals`),e?.enumValues?.length?this.quickValue.set(e.enumValues[0]):e?.type===`boolean`&&this.quickValue.set(``)}addQuickRule(){let t=this.doc().fields,e=this.quickSourceFieldId()||t[0]?.id,n=this.quickTargetFieldId()||t[1]?.id||t[0]?.id;if(!e||!n){this.quickRuleError.set(`Add at least one Schema Field first.`);return}this.quickRuleError.set(``);let a=Et(this.doc(),{sourceFieldId:e,operator:this.quickOperator(),value:this.quickValue(),compareMode:this.quickCompareMode(),compareFieldId:this.quickCompareFieldId()||t[1]?.id||t[0]?.id,effectType:this.quickEffectType(),setValue:this.quickSetValue(),targetFieldId:n},()=>this.nextUniqueId(`vr`));this.commitDoc(a.doc),this.selectedNodeId.set(a.ids.effectId),this.flashCopyNote(`Added & wired rule!`),setTimeout(()=>this.fitToView(),0)}buildFromEnglishSentence(){let t=Vn(this.quickEnglishText(),this.doc().fields);if(!t.ok||!t.spec){this.quickRuleError.set(t.error??`Could not parse rule sentence.`);return}this.quickRuleError.set(``),this.quickSourceFieldId.set(t.spec.sourceFieldId),this.quickOperator.set(t.spec.operator),this.quickValue.set(t.spec.value),this.quickEffectType.set(t.spec.effectType),this.quickSetValue.set(t.spec.setValue??``),this.quickTargetFieldId.set(t.spec.targetFieldId);let e=Et(this.doc(),t.spec,()=>this.nextUniqueId(`vr`));this.commitDoc(e.doc),this.selectedNodeId.set(e.ids.effectId),this.quickEnglishText.set(``),this.flashCopyNote(`Rule created from plain English!`),setTimeout(()=>this.fitToView(),0)}cloneRule(t){let e=wn(this.doc(),t,()=>this.nextUniqueId(`vr`));this.commitDoc(e.doc),e.clonedEffectId&&this.selectedNodeId.set(e.clonedEffectId),this.flashCopyNote(`Duplicated rule chain.`)}getOperatorsForFieldId(t){return Ae(t?this.doc().fields.find(n=>n.id===t):void 0)}fieldInputType(t){return t===`number`||t===`integer`||t===`decimal`?`number`:t===`date`?`date`:t===`datetime`?`datetime-local`:t===`time`?`time`:`text`}getFieldById(t){return t?this.doc().fields.find(e=>e.id===t):void 0}operatorNeedsValueFor(t){return t?Ue(t):!0}saveCurrentScenario(){let t=this.doc(),e=t.scenarios??[],n=this.newScenarioName().trim()||`Scenario ${e.length+1}`,a={id:this.nextUniqueId(`sc`),name:n,values:JSON.parse(JSON.stringify(t.testValues))};this.commitDoc(l(k({},t),{scenarios:[...e,a]})),this.newScenarioName.set(``)}applyScenario(t){let e=this.doc(),n=l(k({},e),{testValues:JSON.parse(JSON.stringify(t))});this.doc.set(n),this.persistDoc(n)}removeScenario(t){let e=this.doc(),n=(e.scenarios??[]).filter(a=>a.id!==t);this.commitDoc(l(k({},e),{scenarios:n}))}toggleEffectMuted(t,e){e?.stopPropagation();let n=this.doc().nodes.find(a=>a.id===t&&a.kind===`effect`);n?.effect&&this.updateEffectNode(t,{enabled:n.effect.enabled===!1})}setAllEffectsEnabled(t){let e=this.doc(),n=e.nodes.map(a=>a.kind===`effect`&&a.effect?l(k({},a),{effect:l(k({},a.effect),{enabled:t})}):a);this.commitDoc(l(k({},e),{nodes:n})),this.flashCopyNote(t?`Enabled all rules.`:`Muted all rules.`)}jumpToBlock(t){if(!t)return;this.selectedNodeId.set(t),this.centerView.set(`canvas`);let e=this._canvasViewport?.nativeElement,n=this.doc().nodes.find(a=>a.id===t);if(e&&n){let a=this.zoom();this.panX.set(Math.round(e.clientWidth/2-(n.x+Ee/2)*a)),this.panY.set(Math.round(e.clientHeight/2-(n.y+52)*a))}}isArrayWildcardField(t){return!!ve(t)}getArrayTestRows(t){let e=this.doc().testValues[t];return Array.isArray(e)?e:[]}addArrayTestRow(t){let e=this.arrayFieldGroups().find(u=>u.arrayKey===t),n={};for(let u of e?.cols??[])n[u.itemPath]=u.field.defaultValue??``;let a=this.doc(),r=this.getArrayTestRows(t),o=l(k({},a),{testValues:l(k({},a.testValues),{[t]:[...r,n]})});this.doc.set(o),this.persistDoc(o)}updateArrayTestCell(t,e,n,a){let r=n.field,o=a;r.type===`number`||r.type===`integer`||r.type===`decimal`?o=a===``?``:Number.isFinite(Number(a))?Number(a):a:r.type===`boolean`&&(o=!!a);let u=this.doc(),f=this.getArrayTestRows(t).map((h,_)=>_===e?l(k({},h),{[n.itemPath]:o}):h),y=l(k({},u),{testValues:l(k({},u.testValues),{[t]:f})});this.doc.set(y),this.persistDoc(y)}removeArrayTestRow(t,e){let n=this.doc(),a=this.getArrayTestRows(t).filter((o,u)=>u!==e),r=l(k({},n),{testValues:l(k({},n.testValues),{[t]:a})});this.doc.set(r),this.persistDoc(r)}captureBaseline(){this.baselineDoc.set(this.cloneDoc(this.doc())),this.flashCopyNote(`Baseline snapshot updated.`)}openVersionDiffInContractDiff(){this.handoff.send(`contract-diff`,_e(this.baselineDoc()),{v2:_e(this.doc())})}toggleEnumChoiceInCondition(t){let e=this.selectedNode();if(!e||e.kind!==`condition`||!e.condition)return;let n=e.condition.value.split(`,`).map(o=>o.trim()).filter(Boolean),r=n.some(o=>o.toLowerCase()===t.toLowerCase())?n.filter(o=>o.toLowerCase()!==t.toLowerCase()):[...n,t];this.updateSelectedCondition({value:r.join(`, `)})}isEnumChoiceSelected(t){let e=this.selectedNode();return!e||e.kind!==`condition`||!e.condition?!1:e.condition.value.split(`,`).map(n=>n.trim().toLowerCase()).includes(t.toLowerCase())}updateSelectedGroup(t){let e=this.selectedNode();if(!e||e.kind!==`group`||!e.group)return;let n=this.doc(),a=n.nodes.map(r=>r.id===e.id&&r.group?l(k({},r),{group:k(k({},r.group),t)}):r);this.commitDoc(l(k({},n),{nodes:a}))}updateEffectNode(t,e){let n=this.doc(),a=n.nodes.map(r=>{if(r.id!==t||!r.effect)return r;let o=k(k({},r.effect),e);return e.effectType===`setValue`&&o.setValue===void 0&&(o.setValue=`true`),e.elseEffectType===``?(delete o.elseEffectType,delete o.elseSetValue,delete o.elseMessage):e.elseEffectType===`setValue`&&o.elseSetValue===void 0&&(o.elseSetValue=`true`),l(k({},r),{effect:o})});this.commitDoc(l(k({},n),{nodes:a}))}toggleTableRowExpand(t){this.expandedTableRowIds.update(e=>{let n=new Set(e);return n.has(t)?n.delete(t):n.add(t),n})}isTableRowExpanded(t){return this.expandedTableRowIds().has(t)}getUpstreamConditionNodesForEffect(t){let e=this.doc(),n=new Map(e.nodes.map(u=>[u.id,u])),a=/* @__PURE__ */ new Set,r=[],o=u=>{if(a.has(u))return;a.add(u);let s=n.get(u);if(s){if(s.kind===`condition`){r.push(s);return}for(let f of e.edges)f.toNodeId===u&&o(f.fromNodeId)}};return o(t),r}updateSelectedTargetField(t){let e=this.selectedNode();if(!e||e.kind!==`target`)return;let n=this.doc(),a=n.nodes.map(r=>r.id===e.id?l(k({},r),{target:{fieldId:t}}):r);this.commitDoc(l(k({},n),{nodes:a}))}setTestValue(t,e){let n=e;if(t.type===`number`||t.type===`integer`||t.type===`decimal`)if(e===``||e===null)n=``;else{let o=Number(e);n=Number.isFinite(o)?o:e}else t.type===`boolean`&&(n=!!e);let a=this.doc(),r=l(k({},a),{testValues:l(k({},a.testValues),{[t.id]:n})});this.doc.set(r),this.persistDoc(r)}resetTestValues(){let t=this.doc(),e=l(k({},t),{testValues:oe(t.fields)});this.doc.set(e),this.persistDoc(e)}adjustZoom(t){let e=this._canvasViewport?.nativeElement.getBoundingClientRect(),n=e?e.width/2:360,a=e?e.height/2:240;H(this.vpState,n,a,this.zoom()+t)}resetView(){this.zoom.set(1),this.panX.set(0),this.panY.set(0)}cycleWheelMode(){this.wheelMode.set(fe(this.wheelMode()))}openIoDrawer(t){if(this.importError.set(``),this.ioDrawer()===t){this.ioDrawer.set(`none`);return}t===`import-rules`?this.importText.set(this.exportedJson()):t===`import-baseline`?this.importText.set(_e(this.baselineDoc())):t===`import-fields`&&this.importText.set(JSON.stringify({planTier:`enterprise`,country:`DE`,seats:25,annualBilling:!0,vatNumber:``},null,2)),this.ioDrawer.set(t)}applyRulesJsonImport(){let t=wt(this.importText());if(!t.ok||!t.doc){this.importError.set(t.error??`Invalid Validation Rules JSON`);return}this.syncSeqFromDoc(t.doc),this.commitDoc(t.doc),this.selectedNodeId.set(t.doc.nodes[0]?.id??``),this.ioDrawer.set(`none`),this.importError.set(``),this.flashCopyNote(`Imported rule set cleanly`),setTimeout(()=>this.fitToView(),0)}applyBaselineImport(){let t=wt(this.importText());if(!t.ok||!t.doc){this.importError.set(t.error??`Invalid baseline Validation Rules JSON`);return}this.baselineDoc.set(t.doc),this.ioDrawer.set(`none`),this.importError.set(``),this.inspectorCollapsed.set(!1),this.rightTab.set(`diagnostics`),this.flashCopyNote(`Baseline v1 loaded for comparison`)}applyFieldsJsonImport(){try{let{fields:t,testValues:e,sourceKind:n}=Qe(this.importText()),a=this.doc(),r=new Set(t.map(R=>R.id)),o=/* @__PURE__ */ new Set;for(let R of a.nodes)R.kind===`condition`&&R.condition?.fieldId&&o.add(R.condition.fieldId),R.kind===`condition`&&R.condition?.compareMode===`field`&&R.condition.compareFieldId&&o.add(R.condition.compareFieldId),R.kind===`target`&&R.target?.fieldId&&o.add(R.target.fieldId);let u=o.size>0&&Array.from(o).every(R=>r.has(R)),f=o.size>0&&Array.from(o).some(R=>r.has(R)),y=f?a.nodes:[],h=f?a.edges:[],_=f?a.scenarios:[],g=k({},e);if(f)for(let R of t)R.id in a.testValues&&!(R.id in g)&&(g[R.id]=a.testValues[R.id]);this.commitDoc(l(k({},a),{fields:t,nodes:y,edges:h,scenarios:_,testValues:g})),f?u||(this.inspectorCollapsed.set(!1),this.rightTab.set(`diagnostics`)):(this.selectedNodeId.set(``),this.wiringFromNodeId.set(null),this.resetView()),this.selectedFieldId.set(t[0]?.id??null),this.quickTargetFieldId.set(t[0]?.id??``),this.ioDrawer.set(`none`),this.importError.set(``);let w={"sql-ddl":`SQL column(s)`,"json-schema":`JSON Schema field(s)`,json:`JSON field(s)`,typescript:`TypeScript field(s)`,csharp:`C# property field(s)`,java:`Java field(s)`,go:`Go struct field(s)`,python:`Python model field(s)`,graphql:`GraphQL field(s)`,prisma:`Prisma field(s)`,zod:`Zod schema field(s)`,openapi:`OpenAPI field(s)`,yaml:`YAML field(s)`,csv:`CSV column(s)`,"field-list":`field(s)`};this.flashCopyNote(u?`Loaded ${t.length} ${w[n]??`schema field(s)`}`:f?`Loaded ${t.length} ${w[n]??`schema field(s)`} (kept rules \u2014 check Audit for unmapped fields)`:`Loaded ${t.length} ${w[n]??`schema field(s)`} (canvas cleared for new schema)`)}catch(t){this.importError.set(t instanceof Error?t.message:`Could not parse TypeScript, C#, Java, SQL DDL, JSON/JSON Schema, YAML, GraphQL, Zod, or CSV fields.`)}}async copyRulesJson(){await d(this.exportedJson()),this.flashCopyNote(`Rules JSON copied`)}downloadRulesJson(){r$1(`${Ie(this.doc().name)}.rules.json`,this.exportedJson(),`application/json;charset=utf-8`)}async copySqlScript(){await d(this.generatedSqlScript()),this.flashCopyNote(`SQL script copied`)}downloadSqlScript(){let t=this.sqlMode()===`sp`?`.sp`:``;r$1(`${Ie(this.doc().name)}.${this.sqlDialect()}${t}.sql`,this.generatedSqlScript(),`text/plain;charset=utf-8`)}async copyAngularService(){await d(this.generatedAngularService()),this.flashCopyNote(`Angular service copied`)}downloadAngularService(){r$1(`dynamic-validation-rule.service.ts`,this.generatedAngularService(),`text/typescript;charset=utf-8`)}async copyServerOrSpecCode(){await d(this.generatedServerOrSpecCode()),this.flashCopyNote(`Generated validator / spec copied`)}downloadServerOrSpecCode(){let t=this.serverTarget(),e=Ie(this.doc().name),n=t===`csharp`?`${e}.validator.cs`:t===`spec`?`${e}.rules.spec.ts`:`${e}.server-validator.ts`;r$1(n,this.generatedServerOrSpecCode(),`text/plain;charset=utf-8`)}focusNodeFromOutside(t){this.selectedNodeId.set(t),this.centerView.set(`canvas`),this.rightTab.set(`inspector`)}duplicateNode(t){let e=this.doc(),n=e.nodes.find(r=>r.id===t);if(!n)return;let a=JSON.parse(JSON.stringify(n));a.id=this.nextUniqueId(`vr`),a.x=n.x+30,a.y=n.y+42,this.commitDoc(l(k({},e),{nodes:[...e.nodes,a]})),this.selectedNodeId.set(a.id),this.rightTab.set(`inspector`)}disconnectNodeEdges(t){let e=this.doc(),n=e.edges.filter(a=>a.fromNodeId!==t&&a.toNodeId!==t);n.length!==e.edges.length&&this.commitDoc(l(k({},e),{edges:n}))}openCanvasContextMenu(t){let e=t.target;if(e?.closest(`.vr-node`)||e?.closest(`.vr-edge-del`))return;let n=this.clientToStagePoint(t),a=this.doc().fields,r=a.map(u=>({label:`${u.label} (${u.type})`,icon:`filter_alt`,action:()=>this.addBlock(`condition`,{fieldId:u.id,x:n.x,y:n.y})})),o=a.map(u=>({label:u.label,icon:`gps_fixed`,action:()=>this.addBlock(`target`,{fieldId:u.id,x:n.x,y:n.y})}));this.ctxMenu.open(t,{title:`Validation Rule Canvas`,items:[{label:`Add Condition Block Here`,icon:`filter_alt`,children:r},{label:`Add Logic Group Here`,icon:`join_inner`,children:[{label:`AND Group (All must match)`,icon:`join_inner`,action:()=>this.addBlock(`group`,{combinator:`AND`,x:n.x,y:n.y})},{label:`OR Group (Any matches)`,icon:`alt_route`,action:()=>this.addBlock(`group`,{combinator:`OR`,x:n.x,y:n.y})},{label:`NOT Group (Negated AND)`,icon:`block`,action:()=>this.addBlock(`group`,{combinator:`AND`,negate:!0,x:n.x,y:n.y})}]},{label:`Add Effect Block Here`,icon:`bolt`,children:[{label:`Set Required`,icon:`star`,action:()=>this.addBlock(`effect`,{effectType:`required`,x:n.x,y:n.y})},{label:`Set Optional`,icon:`star_border`,action:()=>this.addBlock(`effect`,{effectType:`optional`,x:n.x,y:n.y})},{label:`Set Disabled`,icon:`block`,action:()=>this.addBlock(`effect`,{effectType:`disabled`,x:n.x,y:n.y})},{label:`Set Read-Only`,icon:`lock`,action:()=>this.addBlock(`effect`,{effectType:`readonly`,x:n.x,y:n.y})},{label:`Set Hidden`,icon:`visibility_off`,action:()=>this.addBlock(`effect`,{effectType:`hidden`,x:n.x,y:n.y})},{label:`Set Field Value`,icon:`edit_note`,action:()=>this.addBlock(`effect`,{effectType:`setValue`,x:n.x,y:n.y})},{label:`Clear Field Value`,icon:`backspace`,action:()=>this.addBlock(`effect`,{effectType:`clearValue`,x:n.x,y:n.y})},{label:`Set Warning`,icon:`warning_amber`,action:()=>this.addBlock(`effect`,{effectType:`warning`,x:n.x,y:n.y})}]},{label:`Add Target Field Here`,icon:`gps_fixed`,children:o},{kind:`separator`},{label:`Auto Layout Graph`,icon:`auto_awesome_mosaic`,action:()=>this.autoLayout()},{label:`Fit Graph to View`,icon:`fit_screen`,action:()=>this.fitToView()},{label:`Undo`,icon:`undo`,shortcut:`Ctrl+Z`,disabled:!this.canUndo(),action:()=>this.undo()},{label:`Redo`,icon:`redo`,shortcut:`Ctrl+Y`,disabled:!this.canRedo(),action:()=>this.redo()},{kind:`separator`},{label:`Open Rules Table View`,icon:`table_rows`,action:()=>this.centerView.set(`table`)},{label:`Open SQL Schema & Upsert Query`,icon:`storage`,action:()=>this.centerView.set(`sql`)},{label:`Open Angular Service (.ts)`,icon:`code`,action:()=>this.centerView.set(`angular`)},{label:`Open Live Test Simulator`,icon:`play_circle`,action:()=>{this.inspectorCollapsed.set(!1),this.rightTab.set(`test`)}},{kind:`separator`},{label:`Copy SQL Upsert Script`,icon:`content_copy`,action:()=>{this.copySqlScript()}},{label:`Copy Get Rule Stored Proc (API)`,icon:`storage`,action:()=>{this.sqlMode.set(`sp`),this.copySqlScript()}},{label:`Copy Angular Service (.ts)`,icon:`content_copy`,action:()=>{this.copyAngularService()}}]})}openNodeContextMenu(t,e){t.stopPropagation(),this.selectedNodeId.set(e.id);let n=this.doc().fields,a=this.doc().edges.filter(o=>o.fromNodeId===e.id||o.toNodeId===e.id).length,r=[];e.kind===`condition`&&e.condition?r.push({label:`Switch Driving Field`,icon:`swap_horiz`,children:n.map(o=>({label:`${o.label} (${o.type})`,checked:o.id===e.condition?.fieldId,action:()=>this.updateSelectedCondition({fieldId:o.id})}))},{label:`Wire into Next Step`,icon:`arrow_forward`,children:[{label:`→ + AND Group`,icon:`join_inner`,action:()=>this.addBlock(`group`,{combinator:`AND`,connectFromId:e.id})},{label:`→ + OR Group`,icon:`alt_route`,action:()=>this.addBlock(`group`,{combinator:`OR`,connectFromId:e.id})},{label:`→ + Required Effect`,icon:`star`,action:()=>this.addBlock(`effect`,{effectType:`required`,connectFromId:e.id})},{label:`→ + Disabled Effect`,icon:`block`,action:()=>this.addBlock(`effect`,{effectType:`disabled`,connectFromId:e.id})},{label:`→ + Hidden Effect`,icon:`visibility_off`,action:()=>this.addBlock(`effect`,{effectType:`hidden`,connectFromId:e.id})}]}):e.kind===`group`&&e.group?r.push({label:`Combine with AND (All)`,icon:`join_inner`,checked:e.group.combinator===`AND`,action:()=>this.updateSelectedGroup({combinator:`AND`})},{label:`Combine with OR (Any)`,icon:`alt_route`,checked:e.group.combinator===`OR`,action:()=>this.updateSelectedGroup({combinator:`OR`})},{label:`Negate Result (NOT)`,icon:`block`,checked:!!e.group.negate,action:()=>this.updateSelectedGroup({negate:!e.group.negate})},{kind:`separator`},{label:`+ Nest Condition into Group`,icon:`filter_alt`,action:()=>this.addBlock(`condition`,{connectToId:e.id})},{label:`+ Nest Sub-Group into Group`,icon:`alt_route`,action:()=>this.addBlock(`group`,{combinator:`OR`,connectToId:e.id})},{label:`→ + Connect Effect Block`,icon:`star`,action:()=>this.addBlock(`effect`,{effectType:`required`,connectFromId:e.id})}):e.kind===`effect`&&e.effect?r.push({label:e.effect.enabled===!1?`Unmute Rule`:`Mute Rule (Keep Wired)`,icon:e.effect.enabled===!1?`volume_up`:`volume_off`,action:()=>this.toggleEffectMuted(e.id)},{kind:`separator`},{label:`Effect: Required`,icon:`star`,checked:e.effect.effectType===`required`,action:()=>this.updateEffectNode(e.id,{effectType:`required`})},{label:`Effect: Optional`,icon:`star_border`,checked:e.effect.effectType===`optional`,action:()=>this.updateEffectNode(e.id,{effectType:`optional`})},{label:`Effect: Disabled`,icon:`block`,checked:e.effect.effectType===`disabled`,action:()=>this.updateEffectNode(e.id,{effectType:`disabled`})},{label:`Effect: Read-Only`,icon:`lock`,checked:e.effect.effectType===`readonly`,action:()=>this.updateEffectNode(e.id,{effectType:`readonly`})},{label:`Effect: Hidden`,icon:`visibility_off`,checked:e.effect.effectType===`hidden`,action:()=>this.updateEffectNode(e.id,{effectType:`hidden`})},{label:`Effect: Set Value`,icon:`edit_note`,checked:e.effect.effectType===`setValue`,action:()=>this.updateEffectNode(e.id,{effectType:`setValue`})},{label:`Effect: Clear Value`,icon:`backspace`,checked:e.effect.effectType===`clearValue`,action:()=>this.updateEffectNode(e.id,{effectType:`clearValue`})},{label:`Effect: Min Value`,icon:`vertical_align_bottom`,checked:e.effect.effectType===`min`,action:()=>this.updateEffectNode(e.id,{effectType:`min`})},{label:`Effect: Max Value`,icon:`vertical_align_top`,checked:e.effect.effectType===`max`,action:()=>this.updateEffectNode(e.id,{effectType:`max`})},{label:`Effect: Min Length`,icon:`short_text`,checked:e.effect.effectType===`minLength`,action:()=>this.updateEffectNode(e.id,{effectType:`minLength`})},{label:`Effect: Max Length`,icon:`notes`,checked:e.effect.effectType===`maxLength`,action:()=>this.updateEffectNode(e.id,{effectType:`maxLength`})},{label:`Effect: Regex Pattern`,icon:`regular_expression`,checked:e.effect.effectType===`pattern`,action:()=>this.updateEffectNode(e.id,{effectType:`pattern`})},{label:`Effect: Warning`,icon:`warning_amber`,checked:e.effect.effectType===`warning`,action:()=>this.updateEffectNode(e.id,{effectType:`warning`})},{label:`Effect: Custom Error`,icon:`error_outline`,checked:e.effect.effectType===`customError`,action:()=>this.updateEffectNode(e.id,{effectType:`customError`})},{label:`→ Connect Target Field`,icon:`gps_fixed`,children:n.map(o=>({label:o.label,icon:`gps_fixed`,action:()=>this.addBlock(`target`,{fieldId:o.id,connectFromId:e.id})}))}):e.kind===`target`&&e.target&&r.push({label:`Change Target Field`,icon:`swap_horiz`,children:n.map(o=>({label:o.label,checked:o.id===e.target?.fieldId,action:()=>this.updateSelectedTargetField(o.id)}))},{label:`+ Add Incoming Effect`,icon:`star`,action:()=>this.addBlock(`effect`,{effectType:`required`,connectToId:e.id})}),r.push({kind:`separator`}),e.kind!==`target`&&r.push({label:`Start Wire from Output Port`,icon:`cable`,action:()=>this.wiringFromNodeId.set(e.id)}),this.wiringFromNodeId()&&e.kind!==`condition`&&this.wiringFromNodeId()!==e.id&&r.push({label:`Complete Active Wire into Input`,icon:`link`,action:()=>this.completeWiring(e.id,t)}),r.push({label:`Duplicate Block`,icon:`content_copy`,action:()=>this.duplicateNode(e.id)},{label:`Inspect in Sidebar`,icon:`tune`,action:()=>{this.inspectorCollapsed.set(!1),this.rightTab.set(`inspector`)}},{label:`Disconnect All Wires`,icon:`link_off`,disabled:a===0,disabledReason:`Block has no connected wires`,action:()=>this.disconnectNodeEdges(e.id)},{kind:`separator`},{label:`Delete Block`,icon:`delete_outline`,shortcut:`Del`,danger:!0,action:()=>this.removeNode(e.id)}),this.ctxMenu.open(t,{title:this.nodeSummaryTitle(e),items:r})}openEdgeContextMenu(t,e){t.stopPropagation();let n=this.doc().edges.find(a=>a.id===e);n&&this.ctxMenu.open(t,{title:`Rule Connection Wire`,items:[{label:`Inspect Source Block`,icon:`west`,action:()=>this.focusNodeFromOutside(n.fromNodeId)},{label:`Inspect Target Block`,icon:`east`,action:()=>this.focusNodeFromOutside(n.toNodeId)},{kind:`separator`},{label:`Disconnect Wire`,icon:`link_off`,danger:!0,action:()=>this.removeEdge(e)}]})}openFieldContextMenu(t){let{event:e,field:n}=t;this.selectedFieldId.set(n.id),this.ctxMenu.open(e,{title:`${n.label} (${n.type})`,items:[{label:`Edit Field Properties (${n.label})`,icon:`edit`,action:()=>{this.fieldsCollapsed.set(!1),this.fieldPanel?.startEditField(n)}},{label:`+ Add Condition on ${n.label}`,icon:`filter_alt`,action:()=>this.addBlock(`condition`,{fieldId:n.id})},{label:`+ Add Target for ${n.label}`,icon:`gps_fixed`,action:()=>this.addBlock(`target`,{fieldId:n.id})},{label:`Edit Value in Live Test`,icon:`play_circle`,action:()=>{this.inspectorCollapsed.set(!1),this.rightTab.set(`test`)}},{kind:`separator`},{label:`Remove Field from Schema`,icon:`delete_outline`,danger:!0,disabled:this.doc().fields.length<=1,disabledReason:`Keep at least 1 field in schema`,action:()=>this.removeField(n.id)}]})}clientToStagePoint(t){let e=this._canvasViewport?.nativeElement;if(!e)return{x:180,y:120};let n=e.getBoundingClientRect();return{x:(t.clientX-n.left-this.panX())/this.zoom(),y:(t.clientY-n.top-this.panY())/this.zoom()}}fieldLabel(t){return this.doc().fields.find(e=>e.id===t)?.label??t}nodeSummaryTitle(t){if(t.kind===`condition`)return this.fieldLabel(t.condition?.fieldId??``);if(t.kind===`group`)return`${t.group?.negate?`NOT `:``}${t.group?.combinator??`AND`} Group`;if(t.kind===`effect`){let e=t.effect?.effectType??`required`;return e===`setValue`?`Set Value (${t.effect?.setValue??``})`:e===`clearValue`?`Clear Value`:e===`min`||e===`max`||e===`minLength`||e===`maxLength`||e===`pattern`?`${e.toUpperCase()} (${t.effect?.setValue??``})`:e===`warning`?`Warning`:e===`customError`?`Custom Error`:`Set ${e.charAt(0).toUpperCase()+e.slice(1)}`}return`Target: ${this.fieldLabel(t.target?.fieldId??``)}`}nodeSubtitle(t){if(t.kind===`condition`&&t.condition){if(!Ue(t.condition.operator))return t.condition.operator;let e=t.condition.compareMode===`field`&&t.condition.compareFieldId?this.fieldLabel(t.condition.compareFieldId):t.condition.value||`""`;return`${t.condition.operator} ${e}`}if(t.kind===`group`)return t.group?.label?.trim()||`Combine incoming conditions`;if(t.kind===`effect`){let e=t.effect?.elseEffectType?` \xB7 else ${t.effect.elseEffectType}`:``;return(t.effect?.message?.trim()||(t.effect?.enabled===!1?`Rule is muted`:`Apply UI & validation rule`))+e}return t.target?.fieldId??``}nodeIcon(t){return t.kind===`condition`?`filter_alt`:t.kind===`group`?t.group?.combinator===`OR`?`alt_route`:`join_inner`:t.kind===`effect`?t.effect?.enabled===!1?`volume_off`:t.effect?.effectType===`disabled`?`block`:t.effect?.effectType===`readonly`?`lock`:t.effect?.effectType===`optional`?`star_border`:t.effect?.effectType===`hidden`?`visibility_off`:t.effect?.effectType===`setValue`?`edit_note`:t.effect?.effectType===`clearValue`?`backspace`:t.effect?.effectType===`min`||t.effect?.effectType===`max`||t.effect?.effectType===`minLength`||t.effect?.effectType===`maxLength`?`straighten`:t.effect?.effectType===`pattern`?`code`:t.effect?.effectType===`warning`?`warning_amber`:t.effect?.effectType===`customError`?`error_outline`:`star`:`gps_fixed`}flashCopyNote(t){this.copyNote.set(t),setTimeout(()=>this.copyNote.set(``),2200)}handleWindowPointerMove(t){let e=this.zoom();if(this.dragNodeState){let n=(t.clientX-this.dragNodeState.startX)/e,a=(t.clientY-this.dragNodeState.startY)/e,r=Math.max(10,Math.round((this.dragNodeState.origX+n)/10)*10),o=Math.max(10,Math.round((this.dragNodeState.origY+a)/10)*10);(r!==this.dragNodeState.origX||o!==this.dragNodeState.origY)&&(this.dragNodeState.moved=!0);let u=this.dragNodeState.nodeId;this.doc.update(s=>l(k({},s),{nodes:s.nodes.map(f=>f.id===u?l(k({},f),{x:r,y:o}):f)}))}else if(this.panCanvasState){let n=t.clientX-this.panCanvasState.startX,a=t.clientY-this.panCanvasState.startY;this.panX.set(Math.round(this.panCanvasState.origPanX+n)),this.panY.set(Math.round(this.panCanvasState.origPanY+a))}else if(this.wiringFromNodeId()&&this._canvasViewport?.nativeElement){let n=this._canvasViewport.nativeElement.getBoundingClientRect();this.pointerPos.set({x:(t.clientX-n.left-this.panX())/e,y:(t.clientY-n.top-this.panY())/e})}}handleWindowPointerUp(){this.dragNodeState&&(this.dragNodeState.moved&&(this.history.push(this.dragNodeState.origDoc),this.syncHistoryFlags()),this.dragNodeState=null,this.persistDoc(this.doc())),this.panCanvasState=null}commitDoc(t){this.history.push(this.cloneDoc(this.doc())),this.doc.set(t),this.syncHistoryFlags(),this.persistDoc(t)}syncHistoryFlags(){this.canUndo.set(this.history.canUndo),this.canRedo.set(this.history.canRedo)}persistDoc(t){tp(`validation-rules`,_e(t))}syncSeqFromDoc(t){let e=this.seq,n=a=>{let r=/(\d+)$/.exec(a);r&&(e=Math.max(e,Number(r[1])))};t.nodes.forEach(a=>n(a.id)),t.edges.forEach(a=>n(a.id)),t.scenarios?.forEach(a=>n(a.id)),this.seq=e}nextUniqueId(t=`vr`){let e=this.doc(),n=/* @__PURE__ */ new Set([...e.nodes.map(r=>r.id),...e.edges.map(r=>r.id),...(e.scenarios??[]).map(r=>r.id)]),a=`${t}_${++this.seq}`;for(;n.has(a);)a=`${t}_${++this.seq}`;return a}cloneDoc(t){return JSON.parse(JSON.stringify(t))}static ɵfac=function(e){return new(e||i)};static ɵcmp=Lv({type:i,selectors:[[`app-validation-rules`]],viewQuery:function(e,n){if(e&1&&Bf(Li,5)(Ai,5),e&2){let a;DE(a=wE())&&(n.fieldPanel=a.first),DE(a=wE())&&(n.canvasViewport=a.first)}},hostBindings:function(e,n){e&1&&jf(`keydown`,function(r){return n.onKeyDown(r)},km)},decls:98,vars:48,consts:[[`fieldPanel`,``],[`canvasViewport`,``],[`toolPath`,`validation-rules`,3,`hasOptions`],[`shellHeaderActions`,``,1,`dt-header-actions`],[`type`,`button`,`aria-label`,`Undo`,`title`,`Undo (Ctrl+Z)`,1,`dt-btn-secondary`,3,`click`,`disabled`],[`type`,`button`,`aria-label`,`Redo`,`title`,`Redo (Ctrl+Y)`,1,`dt-btn-secondary`,3,`click`,`disabled`],[`type`,`button`,`title`,`Auto-arrange Condition → Group → Effect → Target blocks`,1,`dt-btn-secondary`,3,`click`],[`type`,`button`,`title`,`Generate DB tables and dynamic INSERT/UPDATE SQL from this rule graph`,1,`dt-btn-secondary`,3,`click`],[`type`,`button`,`title`,`Copy or download generic Angular validation rule service (.ts)`,1,`dt-btn-primary`,3,`click`],[1,`vr-shell`],[1,`vr-top-card`],[1,`vr-row`,`between`,`vr-top-pad`],[1,`vr-row`],[1,`vr-inline-field`],[`type`,`text`,`placeholder`,`Rule set name`,`aria-label`,`Rule set name`,1,`vr-name-input`,3,`input`,`value`],[`aria-label`,`Load validation preset`,1,`vr-preset-select`,3,`change`,`value`],[3,`value`],[`role`,`status`,1,`vr-copy-badge`],[`type`,`button`,`title`,`Import fields from TypeScript, C#, Java, SQL DDL, JSON, JSON Schema, OpenAPI, YAML, GraphQL, Prisma, Zod, or CSV`,1,`pill-btn`,3,`click`],[`type`,`button`,`title`,`Import Validation Rules JSON`,1,`pill-btn`,3,`click`],[`type`,`button`,`title`,`View, copy, or download Validation Rules JSON`,1,`pill-btn`,3,`click`],[`type`,`button`,1,`pill-btn`,3,`click`,`title`],[1,`vr-io-drawer`],[1,`vr-workspace`],[1,`vr-fields-card`],[1,`vr-center-card`],[1,`dt-panel-header`,`vr-center-head`],[`type`,`button`,`aria-label`,`Show Fields panel`,`title`,`Show Schema Fields panel`,1,`vr-mini-btn`],[`role`,`tablist`,`aria-label`,`Rule designer views`,1,`seg-group`],[`type`,`button`,`role`,`tab`,1,`seg-btn`,3,`click`],[1,`vr-row`,`push-right`],[`type`,`button`,`title`,`Inspect conflicts & cycle warnings`,1,`pill-btn`,`vr-warn-pill`,3,`click`],[`type`,`button`,1,`vr-mini-btn`,3,`click`,`title`],[1,`vr-codegen-pane`],[1,`vr-right-card`],[1,`dt-panel-header`,`vr-io-head`],[1,`dt-panel-title`],[`type`,`button`,1,`dt-btn-primary`],[`type`,`button`,1,`dt-btn-secondary`,3,`click`],[1,`vr-io-body`],[`language`,`json`,`height`,`190px`,`ariaLabel`,`Exported validation rules JSON`,3,`value`,`readOnly`],[`type`,`button`,1,`dt-btn-primary`,3,`click`],[`height`,`190px`,`ariaLabel`,`Import schema or rules editor`,3,`valueChange`,`value`,`language`],[`role`,`alert`,1,`vr-error-bar`],[1,`dt-panel-header`,`vr-panel-head`],[`type`,`button`,`aria-label`,`Hide Fields panel`,`title`,`Collapse Fields panel for wider canvas`,1,`vr-mini-btn`,3,`click`],[3,`fieldSelected`,`addConditionForField`,`addTargetForField`,`createField`,`updateField`,`removeField`,`fieldContextMenu`,`fields`,`fieldStates`,`selectedFieldId`],[`type`,`button`,`aria-label`,`Show Fields panel`,`title`,`Show Schema Fields panel`,1,`vr-mini-btn`,3,`click`],[`type`,`button`,1,`seg-btn`,3,`click`,`title`],[`type`,`button`,`aria-label`,`Zoom out`,`title`,`Zoom out`,1,`vr-mini-btn`,3,`click`],[1,`vr-zoom-pct`],[`type`,`button`,`aria-label`,`Zoom in`,`title`,`Zoom in`,1,`vr-mini-btn`,3,`click`],[`type`,`button`,`aria-label`,`Fit graph to view`,`title`,`Fit entire graph in view`,1,`vr-mini-btn`,3,`click`],[`type`,`button`,`aria-label`,`Reset zoom and pan`,`title`,`Reset zoom & pan (100%)`,1,`vr-mini-btn`,3,`click`],[`aria-label`,`One-click quick rule builder`,1,`vr-quick-drawer`],[`type`,`text`,`placeholder`,`Plain English: e.g. "billingCountry is required when accountType is current"`,`aria-label`,`Plain English quick rule`,1,`vr-ctrl`,`vr-quick-english-input`,3,`input`,`keydown.enter`,`value`],[1,`vr-q-word`],[`aria-label`,`Quick rule driving field`,1,`vr-ctrl`,3,`change`,`value`],[`aria-label`,`Quick rule operator`,1,`vr-ctrl`,3,`change`,`value`],[`aria-label`,`Quick rule target field`,1,`vr-ctrl`,3,`change`,`value`],[`aria-label`,`Quick rule effect`,1,`vr-ctrl`,3,`change`,`value`],[`value`,`required`],[`value`,`optional`],[`value`,`disabled`],[`value`,`readonly`],[`value`,`hidden`],[`value`,`setValue`],[`value`,`clearValue`],[`value`,`min`],[`value`,`max`],[`value`,`minLength`],[`value`,`maxLength`],[`value`,`pattern`],[`value`,`warning`],[`value`,`customError`],[`type`,`text`,`aria-label`,`Quick rule effect argument`,1,`vr-inline-input`,3,`value`,`placeholder`],[`aria-label`,`Quick rule comparison target mode`,1,`vr-ctrl`,3,`change`,`value`],[`value`,`constant`],[`value`,`field`],[`aria-label`,`Quick rule right-hand comparison field`,1,`vr-ctrl`,3,`value`],[`aria-label`,`Quick rule comparison value`,1,`vr-ctrl`,3,`value`],[`type`,`text`,`placeholder`,`Value`,`aria-label`,`Quick rule comparison value`,1,`vr-ctrl`,`vr-inline-input`,3,`value`],[`aria-label`,`Quick rule right-hand comparison field`,1,`vr-ctrl`,3,`change`,`value`],[`aria-label`,`Quick rule comparison value`,1,`vr-ctrl`,3,`change`,`value`],[`type`,`text`,`placeholder`,`Value`,`aria-label`,`Quick rule comparison value`,1,`vr-ctrl`,`vr-inline-input`,3,`input`,`value`],[`type`,`text`,`aria-label`,`Quick rule effect argument`,1,`vr-inline-input`,3,`input`,`value`,`placeholder`],[`aria-label`,`Add rule blocks`,1,`vr-canvas-palette`],[`type`,`button`,`title`,`Open 1-click Quick Rule & Plain English rule builder`,1,`vr-add-chip`,`quick`,3,`click`],[`type`,`button`,`title`,`Add a driving Condition block`,1,`vr-add-chip`,`cond`,3,`click`],[`type`,`button`,`title`,`Add nested AND group`,1,`vr-add-chip`,`grp`,3,`click`],[`type`,`button`,`title`,`Add nested OR group`,1,`vr-add-chip`,`grp`,3,`click`],[`type`,`button`,`title`,`Add Required effect`,1,`vr-add-chip`,`eff`,3,`click`],[`type`,`button`,`title`,`Add Disabled effect`,1,`vr-add-chip`,`eff`,3,`click`],[`type`,`button`,`title`,`Add Hidden effect`,1,`vr-add-chip`,`eff`,3,`click`],[`type`,`button`,`title`,`Add Set Value effect`,1,`vr-add-chip`,`eff`,3,`click`],[`type`,`button`,`title`,`Add Clear Value effect`,1,`vr-add-chip`,`eff`,3,`click`],[`type`,`button`,`title`,`Add Target Field block`,1,`vr-add-chip`,`tgt`,3,`click`],[`aria-label`,`Jump to rule block on canvas`,`title`,`Jump directly to any block on canvas`,1,`vr-jump-select`,3,`value`],[1,`vr-canvas-tip`],[`role`,`status`,1,`vr-wire-alert`],[1,`vr-canvas-viewport`,`graph-viewport`,3,`pointerdown`,`contextmenu`,`click`],[1,`vr-canvas-stage`],[1,`vr-svg-layer`],[1,`vr-wire`,3,`active`,`error`,`muted`,`chain-hit`],[1,`vr-wire`,`preview`],[`type`,`button`,`aria-label`,`Disconnect rule wire`,`title`,`Disconnect wire (Right-click for wire options)`,1,`vr-edge-del`,3,`left`,`top`],[3,`class`,`selected`,`chain-hit`,`state-true`,`state-false`,`state-error`,`state-muted`,`wire-ready`,`left`,`top`,`width`],[1,`vr-diag-card`,`vr-canvas-empty`],[`aria-label`,`Jump to rule block on canvas`,`title`,`Jump directly to any block on canvas`,1,`vr-jump-select`,3,`change`,`value`],[1,`vr-wire`,3,`contextmenu`,`click`],[`type`,`button`,`aria-label`,`Disconnect rule wire`,`title`,`Disconnect wire (Right-click for wire options)`,1,`vr-edge-del`,3,`contextmenu`,`click`],[3,`pointerdown`,`contextmenu`,`click`],[1,`vr-node-head`],[1,`vr-node-ico`],[1,`vr-node-title`],[1,`vr-state-badge`],[`type`,`button`,`aria-label`,`Delete rule block`,`title`,`Delete block`,1,`vr-node-del`,3,`click`],[1,`vr-node-sub-row`],[1,`vr-node-sub`],[`type`,`button`,1,`vr-node-prio-chip`,3,`muted`,`title`],[1,`vr-node-ports`],[`type`,`button`,`title`,`Input port (click after selecting upstream output)`,1,`vr-port`,`in`,3,`ready`],[1,`vr-kind-pill`],[`type`,`button`,`title`,`Output port (click to wire downstream)`,1,`vr-port`,`out`,3,`wiring`],[`type`,`button`,1,`vr-node-prio-chip`,3,`click`,`title`],[`type`,`button`,`title`,`Input port (click after selecting upstream output)`,1,`vr-port`,`in`,3,`click`],[1,`vr-port-dot`],[`type`,`button`,`title`,`Output port (click to wire downstream)`,1,`vr-port`,`out`,3,`click`],[1,`vr-diag-card`,`vr-canvas-empty`,3,`pointerdown`],[1,`vr-table-toolbar`],[`type`,`button`,1,`vr-add-chip`,`quick`,3,`click`],[`type`,`search`,`placeholder`,`Filter rules, fields, messages…`,`aria-label`,`Filter rules table`,1,`vr-inline-input`,3,`input`,`value`],[`role`,`tablist`,`aria-label`,`Filter rules by status`,1,`seg-group`],[`type`,`button`,1,`seg-btn`,3,`click`],[`type`,`button`,1,`vr-table-btn`,3,`click`],[1,`vr-table-wrap`],[1,`vr-table`],[3,`row-active`,`row-warn`],[`type`,`checkbox`,3,`change`,`checked`],[1,`vr-table-warn`],[1,`vr-ctrl`,`vr-inline-select`,3,`change`,`value`],[`type`,`text`,1,`vr-inline-input`,`vr-tbl-val`,3,`value`,`placeholder`],[`type`,`text`,`placeholder`,`Reason / message…`,1,`vr-inline-input`,`vr-tbl-msg`,3,`input`,`value`],[`type`,`number`,1,`vr-prio-input`,3,`input`,`value`],[1,`vr-live-pill`],[`type`,`button`,`title`,`Duplicate this rule chain`,1,`vr-table-btn`,3,`click`],[`type`,`button`,`title`,`Remove this rule effect`,1,`vr-table-btn`,3,`click`],[1,`vr-ctrl`,`vr-inline-select`,3,`value`],[`type`,`text`,1,`vr-ctrl`,`vr-inline-input`,3,`value`],[`type`,`text`,1,`vr-ctrl`,`vr-inline-input`,3,`input`,`value`],[1,`vr-row`,`between`],[1,`vr-table-cond`],[1,`vr-table-compound-list`],[`aria-label`,`Compound condition field`,1,`vr-ctrl`,`vr-inline-select`,3,`change`,`value`],[`aria-label`,`Compound condition operator`,1,`vr-ctrl`,`vr-inline-select`,3,`change`,`value`],[`type`,`text`,`aria-label`,`Compound condition value`,1,`vr-ctrl`,`vr-inline-input`,3,`value`],[`type`,`text`,`aria-label`,`Compound condition value`,1,`vr-ctrl`,`vr-inline-input`,3,`input`,`value`],[`type`,`text`,1,`vr-inline-input`,`vr-tbl-val`,3,`input`,`value`,`placeholder`],[`colspan`,`7`,1,`vr-empty-td`],[1,`vr-codegen-bar`],[`role`,`radiogroup`,`aria-label`,`SQL dialect`,1,`seg-group`],[`role`,`radiogroup`,`aria-label`,`SQL script scope`,1,`seg-group`],[`type`,`button`,`title`,`Stored procedure / function to fetch 1, multiple, or all rule sets in an API endpoint`,1,`seg-btn`,3,`click`],[1,`vr-codegen-editor`],[`language`,`sql`,`height`,`clamp(280px, calc(100dvh - 420px), 520px)`,`ariaLabel`,`Generated SQL schema and dynamic upsert queries`,3,`value`,`readOnly`],[`type`,`text`,`placeholder`,`DynamicValidationRuleService`,`aria-label`,`Angular service class name`,1,`vr-name-input`,3,`input`,`value`],[1,`vr-check-row`],[`language`,`typescript`,`height`,`clamp(280px, calc(100dvh - 420px), 520px)`,`ariaLabel`,`Generated generic Angular validation rule service`,3,`value`,`readOnly`],[`role`,`radiogroup`,`aria-label`,`Server validator or unit test export target`,1,`seg-group`],[`role`,`radiogroup`,`aria-label`,`C# validator style`,1,`seg-group`],[`height`,`clamp(280px, calc(100dvh - 420px), 520px)`,`ariaLabel`,`Generated backend validator or unit test suite`,3,`value`,`readOnly`,`language`],[1,`dt-panel-header`,`vr-right-head`],[`role`,`tablist`,`aria-label`,`Rule inspector tabs`,1,`seg-group`],[1,`vr-right-body`],[1,`vr-inspector-box`],[1,`vr-rules-english-list`],[`type`,`button`,1,`vr-english-item`,3,`active`,`conflict`],[1,`vr-muted-note`],[1,`vr-inspector-title`],[1,`vr-field-ctrl`],[1,`vr-english-box`],[1,`vr-ctrl`,3,`change`,`value`],[`type`,`button`,1,`pill-btn`,3,`click`],[`role`,`radiogroup`,`aria-label`,`Condition comparison target mode`,1,`seg-group`],[`type`,`button`,1,`vr-choice-chip`,3,`active`],[`type`,`button`,1,`vr-choice-chip`,3,`click`],[`value`,`true`],[`value`,`false`],[1,`vr-ctrl`,3,`input`,`type`,`value`],[`role`,`radiogroup`,`aria-label`,`Group combinator`,1,`seg-group`],[`type`,`text`,`placeholder`,`Optional group description`,1,`vr-ctrl`,3,`input`,`value`],[`role`,`radiogroup`,`aria-label`,`Effect type`,1,`seg-group`,`vr-wrap-seg`],[`type`,`number`,1,`vr-ctrl`,`vr-prio-input`,3,`input`,`value`],[`type`,`text`,`placeholder`,`Reason shown when rule fires…`,1,`vr-ctrl`,3,`input`,`value`],[`value`,``],[1,`vr-row`,`vr-quick-target-row`],[`aria-label`,`Target field to connect`,1,`vr-ctrl`,3,`change`,`value`],[`type`,`button`,`title`,`Clone this entire rule chain`,1,`pill-btn`,3,`click`],[`placeholder`,`Constraint value…`,1,`vr-ctrl`,3,`input`,`type`,`value`],[`placeholder`,`Value assigned when rule fires…`,1,`vr-ctrl`,3,`input`,`type`,`value`],[`type`,`text`,`placeholder`,`Value when condition is false…`,1,`vr-ctrl`,3,`input`,`value`],[`type`,`button`,1,`vr-english-item`,3,`click`],[1,`vr-row`,`between`,`vr-muted-meta`],[`role`,`status`,1,`vr-test-summary-errs`],[`type`,`text`,`placeholder`,`Save test case name…`,`aria-label`,`Test scenario name`,1,`vr-ctrl`,`vr-inline-input`,3,`input`,`value`],[1,`vr-scenario-chip`],[1,`vr-test-fields`],[1,`vr-array-test-box`],[`type`,`button`,1,`vr-scenario-apply`,3,`click`],[`type`,`button`,1,`vr-scenario-del`,3,`click`],[1,`vr-test-card`,3,`is-req`,`is-dis`,`is-hid`,`is-conflict`],[1,`vr-test-card`],[1,`vr-row`,`between`,`vr-test-top`],[1,`vr-req-star`],[1,`vr-test-chips`],[1,`vr-chip`,`req`],[1,`vr-chip`,`dis`],[1,`vr-chip`,`hid`],[1,`vr-chip`,`conflict`],[1,`vr-hidden-notice`],[1,`vr-ctrl`,3,`id`,`disabled`,`value`],[1,`vr-ctrl`,3,`id`,`disabled`,`readOnly`,`type`,`value`,`placeholder`],[1,`vr-test-msg`],[1,`vr-test-warn`],[1,`vr-test-conflict`],[`type`,`checkbox`,3,`change`,`id`,`disabled`,`checked`],[1,`vr-ctrl`,3,`change`,`id`,`disabled`,`value`],[1,`vr-ctrl`,3,`input`,`id`,`disabled`,`readOnly`,`type`,`value`,`placeholder`],[1,`vr-array-row-card`],[1,`vr-ctrl`,3,`disabled`,`value`],[1,`vr-ctrl`,3,`type`,`disabled`,`readOnly`,`value`],[`type`,`checkbox`,3,`change`,`disabled`,`checked`],[1,`vr-ctrl`,3,`change`,`disabled`,`value`],[1,`vr-ctrl`,3,`input`,`type`,`disabled`,`readOnly`,`value`],[1,`vr-version-diff-box`],[`type`,`button`,`title`,`Save current rules as the comparison baseline`,1,`pill-btn`,3,`click`],[`type`,`button`,`title`,`Paste older v1 rule JSON to compare`,1,`pill-btn`,3,`click`],[`type`,`button`,`title`,`Open baseline & current rule set side-by-side in Contract Diff`,1,`pill-btn`,3,`click`],[3,`class`],[1,`vr-diag-list`],[1,`vr-diag-badge`],[1,`vr-diff-copy`],[1,`vr-diag-head`],[`type`,`button`,1,`pill-btn`]],template:function(e,n){e&1&&(Qo(0,`app-tool-shell`,2)(1,`div`,3)(2,`button`,4),jf(`click`,function(){return n.undo()}),Qo(3,`mat-icon`),GE(4,`undo`),nc(),Qo(5,`span`),GE(6,`Undo`),nc()(),Qo(7,`button`,5),jf(`click`,function(){return n.redo()}),Qo(8,`mat-icon`),GE(9,`redo`),nc(),Qo(10,`span`),GE(11,`Redo`),nc()(),Qo(12,`button`,6),jf(`click`,function(){return n.autoLayout()}),Qo(13,`mat-icon`),GE(14,`auto_awesome_mosaic`),nc(),Qo(15,`span`),GE(16,`Auto Layout`),nc()(),Qo(17,`button`,7),jf(`click`,function(){return n.centerView.set(`sql`)}),Qo(18,`mat-icon`),GE(19,`storage`),nc(),Qo(20,`span`),GE(21,`SQL DB Query`),nc()(),Qo(22,`button`,8),jf(`click`,function(){return n.centerView.set(`angular`)}),Qo(23,`mat-icon`),GE(24,`code`),nc(),Qo(25,`span`),GE(26,`Angular Service`),nc()()(),Qo(27,`div`,9)(28,`mat-card`,10)(29,`div`,11)(30,`div`,12)(31,`label`,13)(32,`span`),GE(33,`Rule Set`),nc(),Qo(34,`input`,14),jf(`input`,function(r){return n.updateRuleSetName(r.target.value)}),nc()(),Qo(35,`label`,13)(36,`span`),GE(37,`Preset`),nc(),Qo(38,`select`,15),jf(`change`,function(r){return n.loadPreset(r.target.value)}),cE(39,Oi,2,2,`option`,16,ie),nc()()(),Qo(41,`div`,12),rE(42,qi,2,1,`span`,17),Qo(43,`button`,18),jf(`click`,function(){return n.openIoDrawer(`import-fields`)}),Qo(44,`mat-icon`),GE(45,`schema`),nc(),Qo(46,`span`),GE(47,`Import Fields`),nc()(),Qo(48,`button`,19),jf(`click`,function(){return n.openIoDrawer(`import-rules`)}),Qo(49,`mat-icon`),GE(50,`upload_file`),nc(),Qo(51,`span`),GE(52,`Import JSON`),nc()(),Qo(53,`button`,20),jf(`click`,function(){return n.openIoDrawer(`export-rules`)}),Qo(54,`mat-icon`),GE(55,`download`),nc(),Qo(56,`span`),GE(57,`Export JSON`),nc()(),Qo(58,`button`,21),jf(`click`,function(){return n.toggleFullscreen()}),Qo(59,`mat-icon`),GE(60),nc(),Qo(61,`span`),GE(62),nc()()()(),rE(63,Xi,17,3,`div`,22),nc(),Qo(64,`div`,23),rE(65,Qi,9,4,`mat-card`,24),Qo(66,`mat-card`,25)(67,`div`,26)(68,`div`,12),rE(69,Zi,3,0,`button`,27),Qo(70,`div`,28)(71,`button`,29),jf(`click`,function(){return n.centerView.set(`canvas`)}),GE(72,` Canvas `),nc(),Qo(73,`button`,29),jf(`click`,function(){return n.centerView.set(`table`)}),GE(74),nc(),Qo(75,`button`,29),jf(`click`,function(){return n.centerView.set(`sql`)}),GE(76,` SQL DB `),nc(),Qo(77,`button`,29),jf(`click`,function(){return n.centerView.set(`angular`)}),GE(78,` Angular `),nc(),Qo(79,`button`,29),jf(`click`,function(){return n.centerView.set(`server`)}),GE(80,` Server & Tests `),nc()()(),Qo(81,`div`,30),rE(82,ea,16,3),Qo(83,`button`,31),jf(`click`,function(){return n.inspectorCollapsed.set(!1),n.rightTab.set(`diagnostics`)}),Qo(84,`mat-icon`),GE(85),nc(),Qo(86,`span`),GE(87),nc()(),Qo(88,`button`,32),jf(`click`,function(){return n.inspectorCollapsed.set(!n.inspectorCollapsed())}),Qo(89,`mat-icon`),GE(90,`view_sidebar`),nc()()()(),rE(91,pa,1,1),rE(92,Aa,41,20)(93,nr,43,14)(94,ir,31,16,`div`,33)(95,ar,23,4,`div`,33)(96,or,23,10,`div`,33),nc(),rE(97,wo,13,11,`mat-card`,34),nc()()()),e&2&&(Af(`hasOptions`,!1),py(2),Af(`disabled`,!n.canUndo()),py(5),Af(`disabled`,!n.canRedo()),py(20),Wf(`fullscreen`,n.isFullscreen()),py(7),Af(`value`,n.doc().name),py(4),Af(`value`,n.selectedPresetId()),py(),lE(n.presets),py(3),iE(n.copyNote()?42:-1),py(16),Af(`title`,n.isFullscreen()?`Exit Full Screen (Esc or F)`:`Expand Designer Full Screen (F)`),py(2),Xf(n.isFullscreen()?`fullscreen_exit`:`fullscreen`),py(2),Xf(n.isFullscreen()?`Exit Full Screen`:`Full Screen`),py(),iE(n.ioDrawer()!==`none`?63:-1),py(),Wf(`fields-collapsed`,n.fieldsCollapsed())(`inspector-collapsed`,n.inspectorCollapsed()),py(),iE(n.fieldsCollapsed()?-1:65),py(),Wf(`codegen-active`,n.centerView()===`sql`||n.centerView()===`angular`||n.centerView()===`server`),py(3),iE(n.fieldsCollapsed()?69:-1),py(2),Wf(`active`,n.centerView()===`canvas`),kf(`aria-selected`,n.centerView()===`canvas`),py(2),Wf(`active`,n.centerView()===`table`),kf(`aria-selected`,n.centerView()===`table`),py(),ac(` Table (`,n.tableRows().length,`) `),py(),Wf(`active`,n.centerView()===`sql`),kf(`aria-selected`,n.centerView()===`sql`),py(2),Wf(`active`,n.centerView()===`angular`),kf(`aria-selected`,n.centerView()===`angular`),py(2),Wf(`active`,n.centerView()===`server`),kf(`aria-selected`,n.centerView()===`server`),py(3),iE(n.centerView()===`canvas`?82:-1),py(),Wf(`has-warn`,n.errorOrWarningCount()>0),py(2),Xf(n.errorOrWarningCount()>0?`warning_amber`:`check_circle`),py(2),ac(``,n.errorOrWarningCount(),` Audit`),py(),Wf(`active`,!n.inspectorCollapsed()),Af(`title`,n.inspectorCollapsed()?`Show Inspector & Live Test`:`Hide Inspector panel`),kf(`aria-label`,n.inspectorCollapsed()?`Show Inspector panel`:`Hide Inspector panel`),py(3),iE(n.centerView()===`canvas`||n.centerView()===`table`?91:-1),py(),iE(n.centerView()===`canvas`?92:n.centerView()===`table`?93:n.centerView()===`sql`?94:n.centerView()===`angular`?95:96),py(5),iE(n.inspectorCollapsed()?-1:97))},dependencies:[_,I,Ue$1,Ge,B,lt,V],styles:[`app-validation-rules{display:block}app-validation-rules .push-right{margin-left:auto}.vr-shell{display:flex;flex-direction:column;gap:10px;font-size:var(--%NS%dt-font-xs)}.vr-shell button,.vr-shell input,.vr-shell select{font-family:var(--%NS%dt-font);font-size:var(--%NS%dt-font-xs)}.vr-shell.fullscreen{position:fixed;inset:0;z-index:900;width:100vw;height:100dvh;padding:10px 14px;box-sizing:border-box;background:var(--%NS%dt-bg);overflow:hidden}.vr-top-card{padding:8px 12px}.vr-row{display:flex;align-items:center;flex-wrap:wrap;gap:6px;min-width:0}.vr-row.between{justify-content:space-between}.vr-row.vr-top-pad{gap:10px}.vr-ctrl,.vr-inline-field input,.vr-inline-field select{min-height:28px;padding:3px 8px;border-radius:var(--%NS%dt-radius-sm);border:1px solid var(--%NS%dt-border);background:var(--%NS%dt-surface);color:var(--%NS%dt-text)}.vr-inline-field{display:inline-flex;align-items:center;gap:6px;font-weight:700;color:var(--%NS%dt-text-muted)}.vr-inline-field input,.vr-inline-field select{min-height:30px;padding:4px 10px;border-radius:var(--%NS%dt-radius-pill);background:var(--%NS%dt-surface-2)}.vr-name-input{min-width:170px}.vr-codegen-bar .vr-name-input{width:clamp(200px,26ch,290px);min-width:0;max-width:100%}.vr-preset-select{min-width:190px}.vr-copy-badge{padding:3px 10px;border-radius:var(--%NS%dt-radius-pill);border:1px solid var(--%NS%dt-success-border);background:var(--%NS%dt-success-bg);color:var(--%NS%dt-success);font-weight:700}.vr-io-drawer{margin-top:8px;border-top:1px solid var(--%NS%dt-border);padding-top:8px}.vr-io-body,.vr-rules-english-list,.vr-test-fields,.vr-diag-list,.vr-field-ctrl,.vr-diff-copy,.vr-array-test-box{display:flex;flex-direction:column;gap:7px;min-width:0}.vr-inspector-box,.vr-version-diff-box,.vr-test-card,.vr-diag-card,.vr-array-row-card,.vr-english-item{display:flex;flex-direction:column;gap:7px;min-width:0;padding:9px 10px;border-radius:var(--%NS%dt-radius-md);border:1px solid var(--%NS%dt-border);background:var(--%NS%dt-surface-2)}.vr-canvas-empty{position:absolute;inset:0;margin:auto;width:fit-content;height:fit-content;max-width:340px;border-style:dashed;text-align:center;z-index:2}.vr-array-row-card{padding:8px;border-radius:var(--%NS%dt-radius-sm);background:var(--%NS%dt-surface);gap:6px}.vr-array-test-box{padding:9px 10px;border-radius:var(--%NS%dt-radius-md);border:1px dashed var(--%NS%dt-accent-border);background:var(--%NS%dt-surface-header);gap:8px}.vr-error-bar,.vr-test-summary-errs{display:flex;flex-direction:column;gap:3px;padding:7px 9px;border-radius:var(--%NS%dt-radius-sm);border:1px solid var(--%NS%dt-error-border);background:var(--%NS%dt-error-bg);color:var(--%NS%dt-error);font-weight:600}.vr-workspace{--%NS%vr-l: 236px;--%NS%vr-r: 316px;display:grid;grid-template-columns:var(--%NS%vr-l) minmax(0,1fr) var(--%NS%vr-r);gap:10px;align-items:stretch}.vr-workspace.fields-collapsed{grid-template-columns:minmax(0,1fr) var(--%NS%vr-r)}.vr-workspace.inspector-collapsed{grid-template-columns:var(--%NS%vr-l) minmax(0,1fr)}.vr-workspace.fields-collapsed.inspector-collapsed{grid-template-columns:minmax(0,1fr)}.fullscreen .vr-workspace{flex:1;min-height:0}@media(max-width:1420px){.vr-workspace{--%NS%vr-l: 212px;--%NS%vr-r: 288px}}@media(max-width:1120px){.vr-workspace{grid-template-columns:var(--%NS%vr-l) minmax(0,1fr)}.vr-workspace.fields-collapsed{grid-template-columns:minmax(0,1fr)}}@media(max-width:820px){.vr-workspace{grid-template-columns:minmax(0,1fr)!important}}.vr-fields-card,.vr-center-card,.vr-right-card{display:flex;flex-direction:column;min-width:0;height:clamp(560px,100dvh - 210px,840px)}.vr-fields-card.codegen-active,.vr-center-card.codegen-active,.vr-right-card.codegen-active{height:auto;min-height:clamp(560px,100dvh - 210px,840px)}.fullscreen .vr-fields-card,.fullscreen .vr-center-card,.fullscreen .vr-right-card{height:100%;min-height:0}@media(max-width:820px){.vr-fields-card,.vr-center-card,.vr-right-card{height:auto;max-height:none}}.vr-panel-head,.vr-center-head,.vr-right-head,.vr-io-head{flex:none;height:auto;min-height:44px;justify-content:space-between;gap:8px}.vr-center-head:before,.vr-right-head:before{display:none}.vr-mini-btn,.vr-edge-del,.vr-node-del{display:inline-flex;align-items:center;justify-content:center;padding:0;cursor:pointer}.vr-mini-btn{width:28px;height:28px;overflow:hidden;border-radius:var(--%NS%dt-radius-xs);border:1px solid var(--%NS%dt-border);background:var(--%NS%dt-surface-2);color:var(--%NS%dt-text);cursor:pointer}.vr-mini-btn.active{border-color:var(--%NS%dt-accent);background:var(--%NS%dt-accent-soft);color:var(--%NS%dt-accent-text)}.vr-mini-btn mat-icon{font-size:16px;width:16px;height:16px}.vr-zoom-pct{min-width:40px;text-align:center;font-weight:700;color:var(--%NS%dt-text-muted)}.vr-warn-pill.has-warn{border-color:var(--%NS%dt-warning-border);background:var(--%NS%dt-warning-bg);color:var(--%NS%dt-warning)}.vr-canvas-palette,.vr-table-toolbar,.vr-codegen-bar{flex:none;display:flex;align-items:center;flex-wrap:wrap;gap:6px;padding:7px 10px;border-bottom:1px solid var(--%NS%dt-border);background:var(--%NS%dt-surface)}.vr-add-chip,.vr-table-btn,.vr-port,.vr-choice-chip{display:inline-flex;align-items:center;gap:4px;min-height:26px;padding:2px 10px;border-radius:var(--%NS%dt-radius-pill);border:1px solid var(--%NS%dt-border);background:var(--%NS%dt-surface-2);color:var(--%NS%dt-text);font-weight:600;cursor:pointer}.vr-add-chip mat-icon,.vr-table-btn mat-icon{font-size:14px;width:14px;height:14px}.vr-add-chip.quick,.vr-table-btn.quick{border-color:var(--%NS%dt-accent);background:var(--%NS%dt-accent-soft);color:var(--%NS%dt-accent-text);font-weight:700}.vr-add-chip.quick.active,.vr-table-btn.quick.active{background:var(--%NS%dt-accent);color:var(--%NS%dt-surface)}.vr-add-chip.cond:hover,.vr-add-chip:hover,.vr-table-btn.cond:hover,.vr-table-btn:hover{border-color:var(--%NS%dt-accent);background:var(--%NS%dt-accent-soft);color:var(--%NS%dt-accent-text)}.vr-add-chip.grp:hover,.vr-table-btn.grp:hover{border-color:var(--%NS%dt-border-strong);background:var(--%NS%dt-surface-header)}.vr-add-chip.eff:hover,.vr-table-btn.eff:hover{border-color:var(--%NS%dt-warning-border);background:var(--%NS%dt-warning-bg);color:var(--%NS%dt-warning)}.vr-add-chip.tgt:hover,.vr-table-btn.tgt:hover{border-color:var(--%NS%dt-success-border);background:var(--%NS%dt-success-bg);color:var(--%NS%dt-success)}.vr-jump-select{max-width:175px;min-height:26px;border-radius:var(--%NS%dt-radius-pill);background:var(--%NS%dt-surface-2)}.vr-canvas-tip{margin-left:auto;color:var(--%NS%dt-text-muted)}.vr-io-body{padding-top:8px}.vr-field-ctrl{gap:4px;font-weight:600;color:var(--%NS%dt-text-muted)}.vr-wire-alert mat-icon,.vr-inspector-title mat-icon{font-size:16px;width:16px;height:16px}.vr-wire-alert{display:flex;align-items:center;gap:6px;padding:6px 12px;background:var(--%NS%dt-warning-bg);border-bottom:1px solid var(--%NS%dt-warning-border);color:var(--%NS%dt-warning);font-weight:600}.vr-canvas-viewport{position:relative;flex:1 1 0%;min-height:280px;overflow:hidden;cursor:grab;-webkit-user-select:none;user-select:none;touch-action:none;background-color:var(--%NS%dt-surface-2);background-image:radial-gradient(var(--%NS%dt-border-strong) 1px,transparent 1px);background-size:20px 20px}.vr-canvas-viewport:active{cursor:grabbing}.vr-canvas-stage{position:relative;transform-origin:0 0;will-change:transform}.vr-svg-layer{position:absolute;inset:0;pointer-events:none;overflow:visible}.vr-wire{fill:none;stroke:var(--%NS%dt-border-strong);stroke-width:2.5px;pointer-events:stroke;cursor:pointer}.vr-wire.active{stroke:var(--%NS%dt-success);stroke-width:3px}.vr-wire.error{stroke:var(--%NS%dt-error);stroke-dasharray:5 3}.vr-wire.muted{stroke:var(--%NS%dt-border-strong);stroke-dasharray:4 4;opacity:.45}.vr-wire.chain-hit{stroke:var(--%NS%dt-accent);stroke-width:3.5px;opacity:1}.vr-wire.preview{stroke:var(--%NS%dt-accent);stroke-dasharray:6 4;pointer-events:none}.vr-wire:hover{stroke:var(--%NS%dt-error);stroke-width:3.5px}.vr-edge-del,.vr-node-del{width:20px;height:20px;color:var(--%NS%dt-text-muted)}.vr-edge-del mat-icon,.vr-node-del mat-icon{font-size:13px;width:13px;height:13px}.vr-edge-del:hover,.vr-node-del:hover{border-color:var(--%NS%dt-error-border);background:var(--%NS%dt-error-bg);color:var(--%NS%dt-error)}.vr-edge-del{position:absolute;border-radius:var(--%NS%dt-radius-pill);border:1px solid var(--%NS%dt-border-strong);background:var(--%NS%dt-surface);opacity:.8}.vr-edge-del:hover{opacity:1}.vr-node-del{border:0;border-radius:var(--%NS%dt-radius-xs);background:transparent}.vr-node{position:absolute;border-radius:var(--%NS%dt-radius-md);border:1px solid var(--%NS%dt-border-strong);background:var(--%NS%dt-surface);color:var(--%NS%dt-text);box-shadow:var(--%NS%dt-shadow-card);cursor:grab}.vr-node.kind-condition{border-left:4px solid var(--%NS%dt-accent)}.vr-node.kind-group{border-left:4px solid var(--%NS%dt-diagram-uq-fg)}.vr-node.kind-effect{border-left:4px solid var(--%NS%dt-warning)}.vr-node.kind-target{border-left:4px solid var(--%NS%dt-success)}.vr-node:active{cursor:grabbing}.vr-node.selected{border-color:var(--%NS%dt-accent);box-shadow:0 0 0 2px var(--%NS%dt-focus-ring)}.vr-node.chain-hit{border-color:var(--%NS%dt-accent-border);box-shadow:0 0 0 1px var(--%NS%dt-accent)}.vr-node.state-true{border-top:3px solid var(--%NS%dt-success)}.vr-node.state-false{border-top:3px solid var(--%NS%dt-border-strong)}.vr-node.state-error{border-top:3px solid var(--%NS%dt-error)}.vr-node.state-muted{opacity:.58;border-style:dashed}.vr-node.wire-ready{border-color:var(--%NS%dt-accent)}.vr-node-head,.vr-node-sub-row,.vr-node-ports,.vr-inspector-title,.vr-diag-head{display:flex;align-items:center;gap:6px}.vr-node-head{gap:5px;padding:7px 8px;background:var(--%NS%dt-surface-header);border-bottom:1px solid var(--%NS%dt-border);border-radius:var(--%NS%dt-radius-md) var(--%NS%dt-radius-md) 0 0}.vr-node-ico{font-size:15px;width:15px;height:15px;color:var(--%NS%dt-accent-text);flex:none}.vr-node-title,.vr-node-sub{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.vr-node-title{font-weight:700}.vr-state-badge,.vr-live-pill,.vr-chip,.vr-diag-badge{display:inline-flex;align-items:center;padding:1px 7px;border-radius:var(--%NS%dt-radius-pill);font-weight:700;border:1px solid var(--%NS%dt-border);background:var(--%NS%dt-surface-2);color:var(--%NS%dt-text-muted);flex:none}.vr-state-badge.true,.vr-live-pill.on{border-color:var(--%NS%dt-success-border);background:var(--%NS%dt-success-bg);color:var(--%NS%dt-success)}.vr-live-pill.err{border-color:var(--%NS%dt-error-border);background:var(--%NS%dt-error-bg);color:var(--%NS%dt-error)}.vr-state-badge.muted{border-style:dashed;background:var(--%NS%dt-surface)}.vr-port{gap:5px;padding:2px 8px}.vr-port.ready,.vr-port.wiring{border-color:var(--%NS%dt-accent);background:var(--%NS%dt-accent-soft);color:var(--%NS%dt-accent-text)}.vr-port-dot{width:8px;height:8px;border-radius:var(--%NS%dt-radius-pill);background:var(--%NS%dt-accent)}.vr-codegen-pane{flex:1;min-height:0;display:flex;flex-direction:column}.vr-codegen-editor{flex:1;min-height:280px;overflow:hidden;padding:8px 10px;box-sizing:border-box}.vr-right-body{flex:1;min-height:0;overflow-y:auto;padding:var(--%NS%dt-space-3);display:flex;flex-direction:column;gap:12px}.vr-inspector-title{font-size:var(--%NS%dt-font-sm);font-weight:700}.vr-inspector-title mat-icon{color:var(--%NS%dt-accent-text)}.vr-quick-target-row select{flex:1;min-width:0}.vr-node-sub-row{justify-content:space-between;padding:6px 8px 2px 9px}.vr-node-sub{font-family:var(--%NS%dt-code-font);color:var(--%NS%dt-text-muted)}.vr-node-prio-chip{flex:none;padding:1px 6px;border-radius:var(--%NS%dt-radius-pill);border:1px solid var(--%NS%dt-border);background:var(--%NS%dt-surface-2);color:var(--%NS%dt-text-muted);font-family:var(--%NS%dt-code-font);font-weight:700;cursor:pointer}.vr-node-prio-chip.muted{text-decoration:line-through;border-style:dashed}.vr-node-prio-chip:hover{border-color:var(--%NS%dt-accent);color:var(--%NS%dt-accent-text)}.vr-node-ports{justify-content:space-between;padding:6px 8px 8px;gap:8px}.vr-kind-pill,.vr-muted-note,.vr-muted-meta,.vr-q-word{color:var(--%NS%dt-text-muted)}.vr-kind-pill,.vr-q-word{font-weight:600}.vr-choice-chip{background:var(--%NS%dt-surface)}.vr-choice-chip.active{border-color:var(--%NS%dt-accent);background:var(--%NS%dt-accent-soft);color:var(--%NS%dt-accent-text)}.vr-check-row{display:inline-flex;align-items:center;gap:8px;cursor:pointer}
`],encapsulation:2})};export{Mn as ValidationRulesTool};