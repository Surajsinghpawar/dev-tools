import{a as y,i as x,n as N,r as h,t as D}from"./chunk-6ciu_Bos.js";import{t as E}from"./chunk-BYWcM_xj.js";import{_ as re,d as fe$1,f as he,g as pe$1,l as de,o as P,r as H,s as Y$1}from"./chunk-CTDDcGU9.js";import{d as st}from"./chunk-kS3DaPJm.js";import"./chunk-CmkDl6K1.js";import{n as g,r as p,t as c}from"./chunk-BVbeRR-X.js";import"./chunk-C09FJn09.js";import{r as fe$2}from"./chunk-DoTMThvs.js";import{t as r}from"./chunk-BM-IeVB4.js";import{t as B}from"./chunk-CpaOrWQu.js";import{$n as yc,$t as ee,A as O,At as RE,Bn as ue$1,Bt as Wf,Cn as nE,D as L,Dn as np,Dt as Q,E as G,En as ni,Et as Oe$1,Ft as TE,Gn as vp,Gt as Yl$1,H as np$1,Ht as XE,In as rr$1,Jn as xE,Jt as ae,K as tp,Kn as wE,Lt as UE,M as W,Mn as pl$1,Mt as S,Nn as pp,Nt as SE,O as M,On as nr$1,P as Te,Q as CE,Qt as eE,Rn as sp,Rt as Uf,St as NE,T as F,Un as ve,Vt as Wn$1,Wn as vh,X as Ay,Xt as bL,Z as BE,Zn as yI,Zt as cr$1,_ as Le,_n as lr$1,_t as LE,ar as k,b as Wt$1,c as f,cn as hg,cr as d,d as r$1,dn as iE,dt as HI,en as fc,er as yp,et as Ce$1,fn as ip,ft as Hl$1,g as Ke$1,gn as kh,h as $t$1,ht as Kf,in as ga$1,ir as zt$1,it as E$1,j as T,jn as pi,k as N$1,kn as oh,ln as hi$1,lt as Gf,mn as k$1,mt as Ip,nn as gI,nr as zm,or as l,q as ts$1,qt as _g,rn as gL,rr as zn$1,rt as DL,tn as fy,tr as zf,tt as Cp,un as hp,ut as HE,vn as mI,w as B$1,x as Ye,xn as mn,y as Ut$1,yn as mL,zn as uI,zt as Vl$1}from"./main-OWZ4KOCR.js";import{n as _,t as I}from"./chunk-DjJNS5zn.js";function pe(o){return(o.includes(`.`)&&o.split(`.`).pop()||o).replace(/([a-z])([A-Z])/g,`$1 $2`).replace(/[_-]+/g,` `).replace(/^\w/,e=>e.toUpperCase())}function yi(o,t){if(!(o===void 0||o===``)){if(t===`boolean`)return o===`true`;if(t===`number`||t===`integer`||t===`decimal`){let e=Number(o);return Number.isFinite(e)?e:void 0}return o}}function Ln(o){return o?o.defaultValue!==void 0?o.defaultValue:o.type===`boolean`?!1:o.type===`number`||o.type===`integer`||o.type===`decimal`?0:o.type===`enum`?o.enumValues?.[0]??``:o.type===`date`?`2026-01-15`:o.type===`datetime`?`2026-01-15T10:30:00Z`:o.type===`time`?`10:30`:o.type===`guid`?``:o.type===`array`?[]:o.type===`object`?{}:``:``}function le(o){let t={};for(let e of o)t[e.id]=Ln(e);return t}function Do(o,t){let e=t.split(`.`),i=o;for(let n of e){if(!i||typeof i!=`object`||!(n in i))return;i=i[n]}return i}function Dn(o){let t=[],e=(i,n)=>{let r=n?`${n}.${i.name}`:i.name;if(i.type===`object`&&i.children.length>0){for(let d of i.children)e(d,i.id===o.root.id?``:r);return}let a=`string`,u=(i.format||``).toLowerCase();i.enumValues&&i.enumValues.length>0?a=`enum`:i.type===`boolean`?a=`boolean`:i.type===`integer`?a=`integer`:i.type===`number`?a=u===`decimal`?`decimal`:`number`:i.type===`array`?a=`array`:i.type===`object`?a=`object`:u===`date-time`||u===`datetime`?a=`datetime`:u===`time`?a=`time`:u===`uuid`||u===`guid`?a=`guid`:u===`date`&&(a=`date`),t.push({id:r,name:r,label:pe(i.name),type:a,format:i.format||void 0,required:i.required,enumValues:i.enumValues?.length?[...i.enumValues]:void 0,defaultValue:yi(i.defaultValue,a),description:i.description})};return e(o.root,``),t}function nt(o){let e=Dn(re(o).doc);if(e.length===0)throw new Error(`No leaf properties found to turn into form fields.`);let i=le(e);try{let n=JSON.parse(o);if(n&&typeof n==`object`&&!Array.isArray(n)&&!(`properties`in n)&&!(`$schema`in n))for(let r of e){let a=Do(n,r.id);a!==void 0&&(i[r.id]=a)}}catch{}return{fields:e,testValues:i}}function Oo(o){if(o.enumValues&&o.enumValues.length>0)return`enum`;if(o.isArray)return`array`;let t=(o.type||``).toUpperCase();return/BOOL|^BIT$/.test(t)?`boolean`:/\b(?:BIGINT|SMALLINT|TINYINT|INTEGER|INT|SERIAL|BIGSERIAL)\b/.test(t)?`integer`:/\b(?:DECIMAL|NUMERIC|MONEY|FLOAT|DOUBLE|REAL|NUMBER)\b/.test(t)?`number`:/\b(?:DATETIME|DATETIME2|DATETIMEOFFSET|TIMESTAMP|TIMESTAMPTZ)\b/.test(t)?`datetime`:/\bTIME\b/.test(t)?`time`:/\bDATE\b/.test(t)?`date`:/\b(?:UNIQUEIDENTIFIER|UUID|GUID)\b/.test(t)?`guid`:/\b(?:JSON|JSONB)\b/.test(t)?`object`:`string`}function Ao(o,t){if(o===void 0||o===``)return;let e=o.trim().replace(/^['"]|['"]$/g,``);if(!/^(NULL|NOW\(\)|CURRENT_TIMESTAMP|GETDATE\(\)|SYSUTCDATETIME\(\))$/i.test(e))return yi(e,t)}function ce(o,t,e=`{`,i=`}`){if(t<0||o[t]!==e)return null;let n=0,r=null,a=!1,u=!1;for(let d=t;d<o.length;d++){let m=o[d],g=o[d+1]??``;if(a){m===`
`&&(a=!1);continue}if(u){m===`*`&&g===`/`&&(u=!1,d++);continue}if(r){if(m===`\\`){d++;continue}m===r&&(r=null);continue}if(m===`/`&&g===`/`){a=!0,d++;continue}if(m===`/`&&g===`*`){u=!0,d++;continue}if(m===`"`||m===`'`||m==="`"){r=m;continue}if(m===e)n++;else if(m===i&&(n--,n===0))return{body:o.slice(t+1,d),endIdx:d}}return null}function _t(o,t,e=!1){let i=[],n=0,r=0,a=0,u=0,d=null,m=!1,g=!1,y=0;for(let h=0;h<o.length;h++){let T=o[h],V=o[h+1]??``;if(m){T===`
`&&(m=!1,t.includes(`
`)&&n===0&&r===0&&a===0&&u===0&&(i.push(o.slice(y,h)),y=h+1));continue}if(g){T===`*`&&V===`/`&&(g=!1,h++);continue}if(d){if(T===`\\`){h++;continue}T===d&&(d=null);continue}if(T===`/`&&V===`/`){m=!0,h++;continue}if(T===`/`&&V===`*`){g=!0,h++;continue}if(T===`"`||T===`'`||T==="`"){d=T;continue}if(T===`{`)n++;else if(T===`}`){if(e&&n===0)break;n=Math.max(0,n-1)}else T===`[`?r++:T===`]`?r=Math.max(0,r-1):T===`(`?a++:T===`)`?a=Math.max(0,a-1):T===`<`?u++:T===`>`&&o[h-1]!==`=`&&(u=Math.max(0,u-1));n===0&&r===0&&a===0&&u===0&&t.includes(T)&&(i.push(o.slice(y,h)),y=h+1)}let _=o.slice(y);return _.trim()&&i.push(_),i}function xe(o){let t=[],e=``,i=null;for(let n=0;n<o.length;n++){let r=o[n],a=o[n+1]??``;if(i){if(r===`\\`){e+=r+a,n++;continue}r===i&&(i=null),e+=r;continue}if(r===`"`||r===`'`||r==="`"){i=r,e+=r;continue}if(r===`/`&&a===`/`){let u=o.indexOf(`
`,n+2),d=u===-1?o.length:u,m=o.slice(n+2,d).trim();m&&t.push(m),n=d-1;continue}if(r===`/`&&a===`*`){let u=o.indexOf(`*/`,n+2),d=u===-1?o.length:u,m=o.slice(n+2,d).replace(/^\s*\*\s?/gm,``).trim();m&&t.push(m),n=u===-1?o.length:u+1;continue}e+=r}return{clean:e.trim(),comment:t.length?t.join(` `).trim():void 0}}function _i(o){let t=_t(o,[`|`]).map(n=>n.trim()).filter(Boolean),e=!1,i=[];for(let n of t)/^(null|undefined|None|nil|void)$/i.test(n)?e=!0:i.push(n);return{parts:i,nullable:e}}function gi(o){let t=o.trim().replace(/!+$/,``),e=!1,i=!1;t.endsWith(`?`)&&(i=!0,t=t.slice(0,-1).trim()),t.startsWith(`readonly `)&&(t=t.slice(9).trim());let n=/^(?:Nullable|Optional|std::optional)<\s*(.+)\s*>$/i.exec(t);if(n&&(i=!0,t=n[1].trim()),t.startsWith(`*`)&&(i=!0,t=t.slice(1).trim()),t.endsWith(`[]`))e=!0,t=t.slice(0,-2).trim();else if(t.startsWith(`[]`)&&t.length>2)e=!0,t=t.slice(2).trim();else if(t.startsWith(`[`)&&t.endsWith(`]`))e=!0,t=t.slice(1,-1).trim().replace(/!+$/,``);else{let r=/^(?:Array|ReadonlyArray|List|IList|IEnumerable|ICollection|IReadOnlyList|IReadOnlyCollection|HashSet|Set|Collection)\s*<\s*(.+)\s*>$/i.exec(t),a=/^(?:list|Sequence|Iterable|FrozenSet|set)\s*\[\s*(.+)\s*\]$/i.exec(t);r?(e=!0,t=r[1].trim()):a&&(e=!0,t=a[1].trim())}return t.startsWith(`(`)&&t.endsWith(`)`)&&(t=t.slice(1,-1).trim()),t=t.replace(/!+$/,``),t.endsWith(`?`)&&(i=!0,t=t.slice(0,-1).trim()),{elementType:t,isArray:e,isNullableWrapper:i}}function On(o){let e=o.trim().replace(/^.*\./,``).toLowerCase();return/^(bool|boolean)$/.test(e)?`boolean`:/^(int|int16|int32|int64|integer|long|short|byte|sbyte|uint|uint32|uint64|ulong|ushort|bigint|biginteger|smallint)$/.test(e)?`integer`:/^(number|float|float32|float64|double|decimal|bigdecimal|numeric)$/.test(e)?`number`:/^(datetime|datetimeoffset|localdatetime|offsetdatetime|zoneddatetime|instant|timestamp|timestamptz)$/.test(e)?`datetime`:/^(time|timeonly|localtime)$/.test(e)?`time`:/^(date|dateonly|localdate)$/.test(e)?`date`:/^(uuid|guid)$/.test(e)?`guid`:/^(object|record|dict|map)$/.test(e)?`object`:`string`}function Mo(o,t){if(t)return t;let e=o.toLowerCase();if(e.includes(`email`))return`email`;if(/(website|avatar|homepage|callback|redirect).*url|\burl\b/.test(e))return`url`}function vi(o){if(o.length<2)return;let t=[];for(let e of o){let i=/^(['"])(.*)\1$/.exec(e.trim());if(!i)return;t.push(i[2])}return t}function mt(o,t,e,i,n,r){return{id:o,name:o,label:pe(t),type:i,format:Mo(t,i===`date`?`date`:e.formatHint),required:!e.optional&&!e.nullable,enumValues:n?.length?[...n]:void 0,defaultValue:yi(e.defaultValue,i),description:r??e.description}}function be(o){let t=Array.from(o.values()).filter(d=>d.kind===`object`&&d.props.length>0);if(t.length===0)throw new Error(`No properties or fields found in the pasted class or interface.`);let e=/* @__PURE__ */ new Set;for(let d of t)for(let m of d.props){let{parts:g}=_i(m.rawType);for(let y of g){let{elementType:_}=gi(y);_&&_!==d.name&&o.has(_)&&e.add(_)}}let i=t.find(d=>d.name===`Root`)??t.find(d=>!e.has(d.name))??t[0],n=[],r=/* @__PURE__ */ new Set,a=d=>{r.has(d.id)||(r.add(d.id),n.push(d))},u=(d,m,g,y)=>{for(let _ of d.props){let h=m?`${m}.${_.name}`:_.name,{parts:T,nullable:V}=_i(_.rawType),C=_.enumValues??vi(T),E=gi(T[0]??_.rawType),U=_.nullable||V||E.isNullableWrapper,k$2=l(k({},_),{nullable:U});if(C&&C.length>0){a(mt(h,_.name,k$2,`enum`,C));continue}let O=!!(_.isArray||E.isArray),q=o.get(E.elementType);if(q?.kind===`enum`){a(mt(h,_.name,k$2,O?`array`:`enum`,O?void 0:q.enumValues,O?`${E.elementType}[]`:_.description));continue}if(q?.kind===`object`&&q.props.length>0&&!g.has(q.name)&&y<3){let R=new Set(g);R.add(q.name),O?(a(mt(h,_.name,k$2,`array`,void 0,_.description??`${E.elementType}[]`)),u(q,`${h}[*]`,R,y+1)):u(q,h,R,y+1);continue}if(O){a(mt(h,_.name,k$2,`array`,void 0,_.description??_.rawType.trim()));continue}let G=On(E.elementType);a(mt(h,_.name,k$2,G))}};if(u(i,``,/* @__PURE__ */ new Set([i.name]),0),n.length===0)throw new Error(`Could not extract any fields from the pasted model.`);return n}function hi(o,t,e){let i=[],n=_t(o,[`;`,`,`,`
`]);for(let r of n){let{clean:a,comment:u}=xe(r);if(!a||/^(?:index\s*:|\[.*\]:)/.test(a)||/^[A-Za-z_$][\w$]*\s*(?:<[^>]+>)?\s*\([^)]*\)\s*(?::|\{)/.test(a))continue;let d=a.replace(/(?:@\w+(?:\([^)]*\))?\s*)+/g,``).replace(/^(?:public|private|protected|readonly|override|static|declare|abstract)\s+/g,``).trim(),m=/^([A-Za-z_$][\w$]*|['"][^'"]+['"])\s*(\?)?\s*(?:!)?\s*:\s*([\s\S]+)$/.exec(d);if(!m)continue;let g=m[1].replace(/^['"]|['"]$/g,``),y=!!m[2],_=m[3].trim(),h,T=$o(_);if(T!==-1&&_[T+1]!==`>`&&(h=_.slice(T+1).trim(),_=_.slice(0,T).trim()),_.startsWith(`{`)&&_.endsWith(`}`)){let C=`${e}_${g}`,S=hi(_.slice(1,-1),t,C);S.length>0&&(t.set(C,{kind:`object`,name:C,props:S}),_=C)}let V=/@IsEmail\b/i.test(a)?`email`:/@IsUrl\b/i.test(a)?`url`:void 0;i.push({name:g,rawType:_,optional:y,nullable:!1,defaultValue:h?.replace(/^['"]|['"]$/g,``),description:u,formatHint:V})}return i}function $o(o){let t=0,e=null;for(let i=0;i<o.length;i++){let n=o[i];if(e){if(n===`\\`){i++;continue}n===e&&(e=null);continue}if(n===`"`||n===`'`||n==="`"){e=n;continue}if(n===`{`||n===`(`||n===`[`||n===`<`)t++;else if(n===`}`||n===`)`||n===`]`||n===`>`&&o[i-1]!==`=`)t=Math.max(0,t-1);else if(n===`=`&&o[i+1]!==`>`&&t===0)return i}return-1}function Po(o){let t=/* @__PURE__ */ new Map,e=/\b(?:export\s+)?(?:const\s+)?enum\s+([A-Za-z_$][\w$]*)\s*\{/g,i;for(;(i=e.exec(o))!==null;){let d=ce(o,i.index+i[0].length-1);if(!d)continue;let m=d.body.split(`,`).map(g=>xe(g).clean).filter(Boolean).map(g=>{let y=g.indexOf(`=`);return(y!==-1?g.slice(y+1):g).trim().replace(/^['"]|['"]$/g,``)}).filter(Boolean);m.length&&t.set(i[1],{kind:`enum`,name:i[1],props:[],enumValues:m})}let n=/\b(?:export\s+)?type\s+([A-Za-z_$][\w$]*)\s*(?:<[^>]+>)?\s*=\s*([^;{}\n]+)/g,r;for(;(r=n.exec(o))!==null;){let m=vi(_t(r[2],[`|`]).map(g=>g.trim()).filter(Boolean));m&&t.set(r[1],{kind:`enum`,name:r[1],props:[],enumValues:m})}let a=/\b(?:export\s+)?(?:abstract\s+)?(?:declare\s+)?(?:interface|class|type)\s+([A-Za-z_$][\w$]*)(?:\s*<[^>]+>)?(?:\s+extends\s+[^{=]+|\s+implements\s+[^{]+|\s*=\s*)?\s*\{/g,u;for(;(u=a.exec(o))!==null;){let d=u[1],g=ce(o,u.index+u[0].length-1);if(!g)continue;let y=hi(g.body,t,d),_=/\bconstructor\s*\(/.exec(g.body);if(_){let h=_.index+_[0].length-1,T=ce(g.body,h,`(`,`)`);if(T){let V=hi(T.body,t,d);for(let C of V)y.some(S=>S.name===C.name)||y.push(C)}}y.length>0&&t.set(d,{kind:`object`,name:d,props:y}),a.lastIndex=g.endIdx+1}return t}function Nn(o){let t=/* @__PURE__ */ new Map,e=/\b(?:public|internal|private|protected)?\s*enum\s+([A-Za-z_]\w*)\s*(?::\s*\w+\s*)?\{/g,i;for(;(i=e.exec(o))!==null;){let d=ce(o,i.index+i[0].length-1);if(!d)continue;let m=d.body.split(`,`).map(g=>xe(g).clean.split(`=`)[0].trim()).filter(Boolean);m.length&&t.set(i[1],{kind:`enum`,name:i[1],props:[],enumValues:m})}let n=/\b(?:public|internal|private|protected)?\s*(?:sealed\s+|partial\s+|readonly\s+)?(?:record(?:\s+struct|\s+class)?|class)\s+([A-Za-z_]\w*)(?:<[^>]+>)?\s*\(/g,r;for(;(r=n.exec(o))!==null;){let m=ce(o,r.index+r[0].length-1,`(`,`)`);if(!m)continue;let g=An(m.body);g.length>0&&t.set(r[1],{kind:`object`,name:r[1],props:g})}let a=/\b(?:public|internal|private|protected|file)?\s*(?:sealed\s+|abstract\s+|partial\s+|static\s+|readonly\s+)*(?:class|record(?:\s+struct|\s+class)?|struct)\s+([A-Za-z_]\w*)(?:<[^>]+>)?(?:\s*:\s*[^{]+)?\s*\{/g,u;for(;(u=a.exec(o))!==null;){let d=u[1],m=ce(o,u.index+u[0].length-1);if(!m)continue;let g=t.get(d)?.props??[],y=Bo(m.body),_=[...g];for(let h of y)_.some(T=>T.name===h.name)||_.push(h);_.length>0&&t.set(d,{kind:`object`,name:d,props:_}),a.lastIndex=m.endIdx+1}return t}function Bo(o){let t=[],e=o.replace(/\r\n?/g,`
`).split(`
`),i=[];for(let n of e){let{clean:r,comment:a}=xe(n);if(!r)continue;let u=r;for(;u.startsWith(`[`);){let g=u.indexOf(`]`);if(g===-1)break;i.push(u.slice(1,g)),u=u.slice(g+1).trim()}if(!u)continue;if(u.split(`=`)[0].includes(`(`)||/^(?:return|if|for|while|switch|get|set)\b/.test(u)){i=[];continue}let m=/^(?:(?:public|internal|private|protected|required|virtual|override|readonly|new|static)\s+)*([A-Za-z_][A-Za-z0-9_<>\[\]?,.\s]*?)\s+([A-Za-z_]\w*)\s*(?:\{[^}]*\}(?:\s*=\s*([^;]+);)?|\s*(?:=\s*([^;]+))?;)/.exec(u);if(m){let g=m[1].trim(),y=m[2],_=i.join(` `),T=!(/\bRequired\b/.test(_)||/\brequired\b/.test(u.split(g)[0]??``))&&g.endsWith(`?`),V=/JsonPropertyName\s*\(\s*"([^"]+)"/.exec(_)?.[1],C=(m[3]??m[4])?.trim(),S=C&&!/^(string\.Empty|new\b|default\b|null\b)/i.test(C)?C.replace(/^['"]|['"]$/g,``).replace(/[mfdsul]+$/i,``):void 0;t.push({name:V??y,rawType:g,optional:!1,nullable:T,defaultValue:S,description:a,formatHint:/\bEmailAddress\b/.test(_)?`email`:/\bUrl\b/.test(_)?`url`:void 0})}i=[]}return t}function An(o){let t=[],e=_t(o,[`,`]);for(let i of e){let{clean:n,comment:r}=xe(i);if(!n)continue;let u=n.replace(/\[[^\]]+\]\s*/g,``).replace(/(?:@\w+(?:\([^)]*\))?\s*)+/g,``).replace(/^(?:val|var|readonly)\s+/,``).trim().split(`=`),d=u[0].trim(),m=u[1]?.trim().replace(/^['"]|['"]$/g,``),g=/^([A-Za-z_][A-Za-z0-9_<>\[\]?,.\s]*?)\s+([A-Za-z_]\w*)$/.exec(d);if(!g)continue;let y=g[1].trim(),_=y.endsWith(`?`)||/@Nullable\b/.test(n),h=/@Email\b|EmailAddress/i.test(n)?`email`:void 0;t.push({name:g[2],rawType:y,optional:!1,nullable:_,defaultValue:m,description:r,formatHint:h})}return t}function In(o){let t=/* @__PURE__ */ new Map,e=/\b(?:public|protected|private)?\s*enum\s+([A-Za-z_]\w*)\s*\{/g,i;for(;(i=e.exec(o))!==null;){let d=ce(o,i.index+i[0].length-1);if(!d)continue;let g=(d.body.split(`;`)[0]??``).split(`,`).map(y=>xe(y).clean.split(`(`)[0].trim()).filter(Boolean);g.length&&t.set(i[1],{kind:`enum`,name:i[1],props:[],enumValues:g})}let n=/\b(?:public|protected|private)?\s*record\s+([A-Za-z_]\w*)(?:<[^>]+>)?\s*\(/g,r;for(;(r=n.exec(o))!==null;){let m=ce(o,r.index+r[0].length-1,`(`,`)`);if(!m)continue;let g=An(m.body);g.length>0&&t.set(r[1],{kind:`object`,name:r[1],props:g})}let a=/\b(?:public|protected|private)?\s*(?:static\s+|final\s+|abstract\s+)*(?:class|interface|record)\s+([A-Za-z_]\w*)(?:<[^>]+>)?(?:\s*\([^)]*\))?(?:\s+(?:extends|implements)\s+[^{]+)?\s*\{/g,u;for(;(u=a.exec(o))!==null;){let d=u[1],m=ce(o,u.index+u[0].length-1);if(!m)continue;let g=t.get(d)?.props??[],y=qo(m.body),_=[...g];for(let h of y)_.some(T=>T.name===h.name)||_.push(h);_.length>0&&t.set(d,{kind:`object`,name:d,props:_}),a.lastIndex=m.endIdx+1}return t}function qo(o){let t=[],e=o.replace(/\r\n?/g,`
`).split(`
`),i=[];for(let n of e){let{clean:r,comment:a}=xe(n);if(!r)continue;let u=r;for(;u.startsWith(`@`);){let g=/^@([A-Za-z_]\w*(?:\s*\([^)]*\))?)\s*/.exec(u);if(!g)break;i.push(g[1]),u=u.slice(g[0].length).trim()}if(!u)continue;if(/\b(?:class|interface|enum|record)\b/.test(u)){i=[];continue}if(u.split(`=`)[0].includes(`(`)||u.startsWith(`{`)||u.startsWith(`}`)){i=[];continue}let m=/^(?:(?:private|protected|public|static|final|transient|volatile)\s+)*([A-Za-z_][A-Za-z0-9_<>\[\],.\s?]*?)\s+([A-Za-z_]\w*)\s*(?:=\s*([^;]+))?;/.exec(u);if(m){let g=m[1].trim(),y=m[2],_=i.join(` `),T=!/\b(?:NotNull|NotBlank|NotEmpty|NonNull)\b/.test(_)&&/\bNullable\b/.test(_),V=/JsonProperty\s*\(\s*"([^"]+)"/.exec(_)?.[1],C=m[3]?.trim(),S=C&&!/^(null|List\.of|Set\.of|new\b|Collections\.)/i.test(C)?C.replace(/^['"]|['"]$/g,``).replace(/[fFdDlL]+$/,``):void 0;t.push({name:V??y,rawType:g,optional:!1,nullable:T,defaultValue:S,description:a,formatHint:/\bEmail\b/.test(_)?`email`:/\bURL\b/.test(_)?`url`:void 0})}i=[]}return t}function Uo(o){let t=/* @__PURE__ */ new Map,e=/\btype\s+([A-Za-z_]\w*)\s+struct\s*\{/g,i;for(;(i=e.exec(o))!==null;){let n=ce(o,i.index+i[0].length-1);if(!n)continue;let r=[];for(let a of n.body.split(/\r?\n/)){let{clean:u,comment:d}=xe(a);if(!u)continue;let m=/^([A-Za-z_]\w*)\s+(\*?\[\][A-Za-z0-9_.*\[\]]+|\*?[A-Za-z0-9_.*\[\]]+)(?:\s+`([^`]*)`)?/.exec(u);if(!m)continue;let g=m[3]??``,y=/json:"([^"]+)"/.exec(g)?.[1];if(y===`-`)continue;let _=y?y.split(`,`):[],h=(_[0]&&_[0]!==`omitempty`?_[0]:m[1]).trim(),T=m[2].trim();r.push({name:h,rawType:T,optional:_.includes(`omitempty`),nullable:T.startsWith(`*`),description:d})}r.length>0&&t.set(i[1],{kind:`object`,name:i[1],props:r}),e.lastIndex=n.endIdx+1}return t}function jo(o){let t=/* @__PURE__ */ new Map,e=o.replace(/\r\n?/g,`
`).split(`
`),i=null,n=()=>{i&&(i.props.length>0||(i.enumValues?.length??0)>0)&&t.set(i.name,i),i=null};for(let r of e){let a=/^class\s+([A-Za-z_]\w*)\s*(?:\(([^)]*)\))?\s*:/.exec(r.trim());if(a&&!r.startsWith(` `)&&!r.startsWith(`	`)){n();let C=a[2]??``;i=/\bEnum\b/.test(C)?{kind:`enum`,name:a[1],props:[],enumValues:[]}:{kind:`object`,name:a[1],props:[]};continue}if(!i)continue;let u=r.trim();if(!u||u.startsWith(`#`)||u.startsWith(`def `)||u.startsWith(`@`))continue;if(i.kind===`enum`){let C=/^[A-Za-z_]\w*\s*=\s*(['"]?)([^'"#\n]+)\1/.exec(u);C&&i.enumValues?.push(C[2].trim());continue}let d=/^([a-zA-Z_]\w*)\s*:\s*([^=#]+?)(?:\s*=\s*([^#]+))?(?:\s*#\s*(.*))?$/.exec(u);if(!d)continue;let m=d[2].trim(),g=!1,y=/^Optional\s*\[\s*(.+)\s*\]$/.exec(m);y&&(g=!0,m=y[1].trim());let _,h=/^Literal\s*\[\s*(.+)\s*\]$/.exec(m);h&&(_=h[1].split(`,`).map(C=>C.trim().replace(/^['"]|['"]$/g,``)).filter(Boolean));let T=d[3]?.trim();T&&/\bNone\b/.test(T)&&(g=!0);let V=T&&!/^(None|Field\(|default_factory)/.test(T)?T.replace(/^['"]|['"]$/g,``):void 0;i.props.push({name:d[1],rawType:m,optional:g,nullable:!1,enumValues:_,defaultValue:V,description:d[4]?.trim()})}return n(),t}function Wo(o){let t=/* @__PURE__ */ new Map,e=/\b(?:type|input|interface|enum)\s+([A-Za-z_]\w*)(?:\s+implements\s+[^{]+)?\s*\{/g,i;for(;(i=e.exec(o))!==null;){let n=i[0].trim().split(/\s+/)[0],r=i[1],a=ce(o,i.index+i[0].length-1);if(a){if(n===`enum`){let u=a.body.split(/[\r\n,]+/).map(d=>d.replace(/#.*$/,``).trim()).filter(Boolean);u.length&&t.set(r,{kind:`enum`,name:r,props:[],enumValues:u})}else{let u=[];for(let d of a.body.split(/\r?\n/)){let m=d.replace(/#.*$/,``).trim();if(!m)continue;let g=/^([A-Za-z_]\w*)(?:\([^)]*\))?\s*:\s*([^\s=]+)(?:\s*=\s*(.+))?$/.exec(m);if(!g)continue;let y=g[2].trim(),_=y.endsWith(`!`);u.push({name:g[1],rawType:y===`ID!`||y===`ID`?`string`:y,optional:!_,nullable:!_,defaultValue:g[3]?.trim().replace(/^['"]|['"]$/g,``)})}u.length>0&&t.set(r,{kind:`object`,name:r,props:u})}e.lastIndex=a.endIdx+1}}return t}function Ho(o){let t=/* @__PURE__ */ new Map,e=/\b(?:model|enum)\s+([A-Za-z_]\w*)\s*\{/g,i;for(;(i=e.exec(o))!==null;){let n=i[0].trim().startsWith(`enum`),r=i[1],a=ce(o,i.index+i[0].length-1);if(a){if(n){let u=a.body.split(/\r?\n/).map(d=>d.replace(/\/\/.*$/,``).trim()).filter(Boolean);u.length&&t.set(r,{kind:`enum`,name:r,props:[],enumValues:u})}else{let u=[];for(let d of a.body.split(/\r?\n/)){let m=xe(d).clean;if(!m||m.startsWith(`@@`))continue;let g=/^([A-Za-z_]\w*)\s+([A-Za-z_]\w*(?:\[\]|\?)?)(?:\s+(.*))?$/.exec(m);if(!g)continue;let y=g[2].trim(),_=g[3]??``;_.includes(`@relation`);let h=/@default\(([^)]+)\)/.exec(_)?.[1],T=h&&!/^(autoincrement|uuid|cuid|now)\(/i.test(h)?h.replace(/^['"]|['"]$/g,``):void 0;u.push({name:g[1],rawType:y.replace(/\bDateTime\b/,`Date`).replace(/\bJson\b/,`string`),optional:y.endsWith(`?`),nullable:!1,defaultValue:T})}u.length>0&&t.set(r,{kind:`object`,name:r,props:u})}e.lastIndex=a.endIdx+1}}return t}function zo(o){let t=/* @__PURE__ */ new Map,e=/(?:(?:export\s+)?(?:const|let)\s+([A-Za-z_$][\w$]*)\s*=\s*)?z\.object\s*\(\s*\{/g,i=0,n;for(;(n=e.exec(o))!==null;){i++;let r=n[1]||(i===1?`Root`:`Model${i}`),a=ce(o,n.index+n[0].length-1);if(!a)continue;let u=[];for(let d of _t(a.body,[`,`,`
`])){let{clean:m,comment:g}=xe(d);if(!m)continue;let y=/^([A-Za-z_$][\w$]*|['"][^'"]+['"])\s*:\s*([\s\S]+)$/.exec(m);if(!y)continue;let _=y[1].replace(/^['"]|['"]$/g,``),h=y[2].trim(),T=/\.optional\(\)|\.nullish\(\)/.test(h),V=/\.nullable\(\)/.test(h),C=`string`,S;/z\.enum\s*\(\s*\[([^\]]+)\]/.test(h)?(S=/z\.enum\s*\(\s*\[([^\]]+)\]/.exec(h)[1].split(`,`).map(k=>k.trim().replace(/^['"]|['"]$/g,``)).filter(Boolean),C=`enum`):/z\.array\s*\(/.test(h)||/\.array\(\)/.test(h)?C=`unknown[]`:/z\.boolean\s*\(/.test(h)?C=`boolean`:/z\.number\s*\([^)]*\).*\.int\(\)/.test(h)?C=`integer`:/z\.number\s*\(/.test(h)?C=`number`:(/z\.date\s*\(/.test(h)||/\.datetime\(\)/.test(h))&&(C=`date`);let E=/\.default\s*\(([^)]+)\)/.exec(h);u.push({name:_,rawType:C,optional:T,nullable:V,enumValues:S,defaultValue:E?E[1].trim().replace(/^['"]|['"]$/g,``):void 0,description:g,formatHint:/\.email\(\)/.test(h)?`email`:/\.url\(\)/.test(h)?`url`:void 0})}u.length>0&&t.set(r,{kind:`object`,name:r,props:u}),e.lastIndex=a.endIdx+1}return t}function Fn(o){let t=o.components?.schemas??o.definitions;if(!t||typeof t!=`object`||Array.isArray(t))return null;let e=t,i=Object.keys(e).filter(u=>e[u]&&typeof e[u]==`object`);if(!i.length)return null;let r=e[i.find(u=>/^(Root|Order|Request|Create|Payload)/i.test(u))??i[0]];return JSON.stringify(l(k({$schema:`https://json-schema.org/draft/2020-12/schema`},r),{$defs:e})).replace(/#\/components\/schemas\//g,`#/$defs/`)}function Yo(o){let t=p(o),e=c(o,t);if(e.length===0||e[0].length<2)return null;let i=e[0].map(a=>a.trim()).filter(Boolean);if(i.length<2||i.some(a=>a.includes(`{`)||a.includes(`;`)))return null;let n=e[1]??[],r=i.map((a,u)=>{let d=a.replace(/\s+/g,`_`),m=n[u],g$1=m!==void 0?g(m):void 0,y=`string`;return typeof g$1==`boolean`?y=`boolean`:typeof g$1==`number`?y=Number.isInteger(g$1)?`integer`:`number`:typeof g$1==`string`&&/^\d{4}-\d{2}-\d{2}/.test(g$1)&&(y=`date`),{id:d,name:d,label:pe(a),type:y,required:!0,defaultValue:g$1??void 0}});return{fields:r,testValues:le(r)}}var Go=/^(?:string|str|text|varchar|char|uuid|guid|email|url|number|num|float|float32|float64|double|decimal|bigdecimal|numeric|int|int16|int32|int64|integer|long|short|byte|bigint|biginteger|bool|boolean|date|datetime|datetimeoffset|dateonly|localdate|localdatetime|instant|timestamp|time|any|unknown|object|[\w$.]+\[\]|Array<.+>|List<.+>|list\[.+\]|Optional<.+>|Nullable<.+>|(?:string|number|boolean|Date)\s*\|\s*(?:null|undefined)|['"][^'"]+['"](?:\s*\|\s*['"][^'"]+['"])+)$/i;function Ko(o){let t=o.replace(/\r\n?/g,`
`).split(`
`).map(n=>n.trim().replace(/[;,]+$/,``).trim()).filter(n=>n&&!n.startsWith(`//`)&&!n.startsWith(`#`)&&!n.startsWith(`/*`));if(!t.length)return null;let e=[],i=/* @__PURE__ */ new Set;for(let n of t){let r=/^([A-Za-z_$][\w$.-]*)\s*(\?)?\s*:\s*(.+)$/.exec(n);if(r){let a=r[3].trim();if(!Go.test(a))return null;let u=r[1];if(i.has(u))continue;i.add(u);let{parts:d,nullable:m}=_i(a),g=vi(d),y=gi(d[0]??a),_=g?`enum`:y.isArray?`array`:On(y.elementType);e.push({id:u,name:u,label:pe(u),type:_,enumValues:g,required:!r[2]&&!m&&!y.isNullableWrapper});continue}if(/^[A-Za-z_$][\w$.-]*$/.test(n)){if(i.has(n))continue;i.add(n),e.push({id:n,name:n,label:pe(n),type:`string`,required:!0});continue}return null}return e.length?e:null}function Xo(o){return/\b(?:export\s+)?interface\s+[A-Za-z_$][\w$]*/.test(o)||/\b(?:export\s+)?type\s+[A-Za-z_$][\w$]*\s*(?:<[^>]+>)?\s*=/.test(o)||/\b(?:export\s+)?class\s+[A-Za-z_$][\w$]*[\s\S]*?:\s*(?:string|number|boolean|Date|Array<|Record<|[A-Za-z_$]\w*\[\])/.test(o)}function Jo(o){return/\{\s*get\s*;/.test(o)||/\bnamespace\s+[A-Za-z_][\w.]*\s*[;{]/.test(o)||/\busing\s+System\b/.test(o)||/\[(?:Required|EmailAddress|StringLength|MaxLength|MinLength|Range|Phone|Url|JsonPropertyName)\b/.test(o)||/\b(?:public|internal)\s+(?:sealed\s+|partial\s+)?record\s+[A-Za-z_]\w*\s*\(/.test(o)||/\b(?:class|record|struct)\s+[A-Za-z_]\w*/.test(o)&&/\b(?:decimal|bool|DateTime|DateTimeOffset|Guid|IReadOnlyList<|IEnumerable<|ICollection<|Task<)\b/.test(o)}function Qo(o){return/^\s*package\s+[A-Za-z_][\w.]*\s*;/m.test(o)||/^\s*import\s+(?:java|jakarta|javax)\./m.test(o)||/@(?:NotNull|NotBlank|NotEmpty|Size|Email|Data|Getter|Setter|Entity|JsonProperty)\b/.test(o)||/\b(?:class|interface|record)\s+[A-Za-z_]\w*/.test(o)&&/\b(?:String|BigDecimal|BigInteger|LocalDate|LocalDateTime|Instant|OffsetDateTime|ArrayList<|List<|Set<|Map<|boolean|double)\b/.test(o)}function At(o){let t=o.trim();if(!t)throw new Error(`Paste TypeScript, C#, Java, SQL DDL, JSON, JSON Schema, YAML, GraphQL, Zod, or CSV first.`);if(/\bCREATE\s+TABLE\b|\bALTER\s+TABLE\b/i.test(t)&&!t.startsWith(`{`)&&!t.startsWith(`[`)){let a=st(t).tables.filter(g=>g.columns.length>0);if(a.length===0)throw new Error(`No table columns found in SQL DDL.`);let u=a.length>1,d=[],m=/* @__PURE__ */ new Set;for(let g of a)for(let y of g.columns){let _=u?`${g.name}.${y.name}`:y.name,h=m.has(_)?`${g.name}_${y.name}`:_;m.add(h);let T=Oo(y);d.push({id:h,name:h,label:u?`${pe(g.name)} ${pe(y.name)}`:pe(y.name),type:T,required:!y.nullable&&!y.autoIncrement,enumValues:y.enumValues?.length?[...y.enumValues]:void 0,defaultValue:Ao(y.defaultValue,T),description:y.comment})}return{fields:d,testValues:le(d),sourceKind:`sql-ddl`}}if(t.startsWith(`{`)||t.startsWith(`[`)){try{let a=JSON.parse(t);if(a&&typeof a==`object`&&!Array.isArray(a)){let u=Fn(a);if((typeof a.openapi==`string`||typeof a.swagger==`string`)&&u){let g=nt(u);return l(k({},g),{sourceKind:`openapi`})}let d=nt(t),m=`properties`in a||`$schema`in a;return l(k({},d),{sourceKind:m?`json-schema`:`json`})}}catch{}let r=nt(t);return l(k({},r),{sourceKind:`json`})}if(/\bz\.object\s*\(/.test(t)){let r=zo(t);if(r.size>0){let a=be(r);return{fields:a,testValues:le(a),sourceKind:`zod`}}}if(/^\s*model\s+[A-Za-z_]\w*\s*\{/m.test(t)){let r=Ho(t);if(r.size>0){let a=be(r);return{fields:a,testValues:le(a),sourceKind:`prisma`}}}if(/\btype\s+[A-Za-z_]\w*\s+struct\s*\{/.test(t)){let r=Uo(t);if(r.size>0){let a=be(r);return{fields:a,testValues:le(a),sourceKind:`go`}}}if(Jo(t)){let r=Nn(t);if(r.size>0){let a=be(r);return{fields:a,testValues:le(a),sourceKind:`csharp`}}}if(Qo(t)){let r=In(t);if(r.size>0){let a=be(r);return{fields:a,testValues:le(a),sourceKind:`java`}}}if(/^\s*(?:@dataclass\b|class\s+[A-Za-z_]\w*\s*(?:\([^)]*\))?\s*:)/m.test(t)){let r=jo(t);if(r.size>0){let a=be(r);return{fields:a,testValues:le(a),sourceKind:`python`}}}if(Xo(t)){let r=Po(t);if(r.size>0){let a=be(r);return{fields:a,testValues:le(a),sourceKind:`typescript`}}}if(/^\s*(?:type|input|interface|enum)\s+[A-Za-z_]\w*(?:\s+implements\s+[^{]+)?\s*\{/m.test(t)){let r=Wo(t);if(r.size>0){let a=be(r);return{fields:a,testValues:le(a),sourceKind:`graphql`}}}if(/\b(?:class|record|struct)\s+[A-Za-z_]\w*/.test(t)){let r=Nn(t);if(r.size>0){let u=be(r);return{fields:u,testValues:le(u),sourceKind:`csharp`}}let a=In(t);if(a.size>0){let u=be(a);return{fields:u,testValues:le(u),sourceKind:`java`}}}let i=Ko(t);if(i)return{fields:i,testValues:le(i),sourceKind:`field-list`};if(/^[\s-]*[A-Za-z_][\w-]*\s*:/m.test(t)&&!/[{};]/.test(t))try{let r=E(t,2,!1),a=JSON.parse(r);if(a&&typeof a==`object`&&!Array.isArray(a)){let u=Fn(a);if((typeof a.openapi==`string`||typeof a.swagger==`string`)&&u){let m=nt(u);return l(k({},m),{sourceKind:`openapi`})}let d=nt(r);return l(k({},d),{sourceKind:`yaml`})}}catch{}let n=Yo(t);if(n)return l(k({},n),{sourceKind:`csv`});throw new Error(`Could not parse input. Supported formats: TypeScript interface/class, C# class/record, Java class/record, SQL DDL, JSON/JSON Schema, OpenAPI/YAML, Go, Python, GraphQL, Prisma, Zod, or CSV.`)}var Ge=[{value:`equals`,label:`equals (=)`,needsValue:!0},{value:`notEquals`,label:`does not equal (≠)`,needsValue:!0},{value:`in`,label:`is one of (in)`,needsValue:!0,types:[`string`,`enum`,`number`,`integer`,`decimal`,`date`,`datetime`,`time`,`guid`,`array`]},{value:`notIn`,label:`is not one of`,needsValue:!0,types:[`string`,`enum`,`number`,`integer`,`decimal`,`date`,`datetime`,`time`,`guid`,`array`]},{value:`contains`,label:`contains`,needsValue:!0,types:[`string`,`enum`,`guid`,`array`,`object`]},{value:`notContains`,label:`does not contain`,needsValue:!0,types:[`string`,`enum`,`guid`,`array`,`object`]},{value:`startsWith`,label:`starts with`,needsValue:!0,types:[`string`,`enum`,`guid`]},{value:`endsWith`,label:`ends with`,needsValue:!0,types:[`string`,`enum`,`guid`]},{value:`gt`,label:`greater than (>)`,needsValue:!0,types:[`number`,`integer`,`decimal`,`date`,`datetime`,`time`]},{value:`gte`,label:`greater or equal (≥)`,needsValue:!0,types:[`number`,`integer`,`decimal`,`date`,`datetime`,`time`]},{value:`lt`,label:`less than (<)`,needsValue:!0,types:[`number`,`integer`,`decimal`,`date`,`datetime`,`time`]},{value:`lte`,label:`less or equal (≤)`,needsValue:!0,types:[`number`,`integer`,`decimal`,`date`,`datetime`,`time`]},{value:`between`,label:`between (min, max)`,needsValue:!0,types:[`number`,`integer`,`decimal`,`date`,`datetime`,`time`]},{value:`lengthGt`,label:`length greater than`,needsValue:!0,types:[`string`,`guid`,`array`]},{value:`lengthLt`,label:`length less than`,needsValue:!0,types:[`string`,`guid`,`array`]},{value:`isEmpty`,label:`is empty / blank`,needsValue:!1},{value:`isNotEmpty`,label:`is provided / not empty`,needsValue:!1},{value:`isTrue`,label:`is true`,needsValue:!1,types:[`boolean`]},{value:`isFalse`,label:`is false`,needsValue:!1,types:[`boolean`]},{value:`matchesRegex`,label:`matches regex`,needsValue:!0,types:[`string`,`guid`]}];var Me=216;var Ut=44;function gt(o){let t=Ge.find(e=>e.value===o);return t?t.needsValue:!0}function Ke(o){return o?Ge.filter(t=>!t.types||t.types.includes(o.type)):Ge}function Un(o,t){if(!t)return!0;let e=Ge.find(i=>i.value===o);return!e?.types||e.types.includes(t)}function ht(o,t,e,i,n=!1){if(e===i)return{ok:!1,reason:`Cannot connect a block to itself.`};let r=o.find(d=>d.id===e),a=o.find(d=>d.id===i);return!r||!a?{ok:!1,reason:`Block not found.`}:t.some(d=>d.fromNodeId===e&&d.toNodeId===i)?{ok:!1,reason:`Wire already exists.`}:r.kind===`condition`&&(a.kind===`group`||a.kind===`effect`)||r.kind===`group`&&(a.kind===`group`||a.kind===`effect`)||r.kind===`effect`&&a.kind===`target`?!n&&y(o,t,e,i,!1)?{ok:!1,reason:`Wiring this connection creates a circular dependency.`}:{ok:!0}:{ok:!1,reason:`Cannot wire ${r.kind} output into ${a.kind} input (expected Condition/Group \u2192 Group/Effect \u2192 Target).`}}var xi=6;var Zo=512;function Pt(o){if(typeof o!=`string`||o.length===0||o.length>Zo)return!1;let t=!1,e=[];for(let i=0;i<o.length;i++){let n=o[i];if(n===`\\`){i++;continue}if(n===`[`&&!t){t=!0;continue}if(n===`]`&&t){t=!1;continue}if(!t){if(n===`(`){e.push(!1);continue}if(n===`)`){let r=e.pop()??!1,a=o[i+1]??``;if(a===`+`||a===`*`||a===`{`){if(r)return!1;e.length>0&&(e[e.length-1]=!0)}continue}(n===`+`||n===`*`||n===`{`)&&e.length>0&&(e[e.length-1]=!0)}}try{return new RegExp(o),!0}catch{return!1}}function ue(o){if(typeof o==`number`)return Number.isFinite(o)?o:null;if(typeof o!=`string`)return null;let t=o.trim().replace(/[\s\u00A0\u202F']/g,``);if(!t)return null;let e=/^[+-]/.exec(t),i=e?e[0]:``;if(i&&(t=t.slice(1)),!t)return null;let n=t.lastIndexOf(`.`),r=t.lastIndexOf(`,`);if(n!==-1&&r!==-1)r>n?t=t.replace(/\./g,``).replace(`,`,`.`):t=t.replace(/,/g,``);else if(r!==-1)if((t.match(/,/g)||[]).length>1){if(!/^\d{1,3}(,\d{3})+$/.test(t))return null;t=t.replace(/,/g,``)}else/^[1-9]\d{0,2},\d{3}$/.test(t)?t=t.replace(`,`,``):t=t.replace(`,`,`.`);else if(n!==-1&&(t.match(/\./g)||[]).length>1){if(!/^\d{1,3}(\.\d{3})+$/.test(t))return null;t=t.replace(/\./g,``)}if(!/^(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?$/.test(t))return null;let a=Number(i+t);return Number.isFinite(a)?a:null}function Bt(o){if(o instanceof Date)return Number.isNaN(o.getTime())?null:o.getUTCHours()===0&&o.getUTCMinutes()===0&&o.getUTCSeconds()===0&&o.getUTCMilliseconds()===0&&(o.getHours()!==0||o.getMinutes()!==0)?Date.UTC(o.getUTCFullYear(),o.getUTCMonth(),o.getUTCDate()):Date.UTC(o.getFullYear(),o.getMonth(),o.getDate());if(typeof o!=`string`)return null;let t=o.trim();if(!t)return null;let e=/^(\d{4})-(\d{2})-(\d{2})(?:$|[T\s])/.exec(t);if(!e)return null;let i=Number(e[1]),n=Number(e[2]),r=Number(e[3]);if(n<1||n>12||r<1||r>31)return null;let a=new Date(Date.UTC(i,n-1,r));return a.getUTCFullYear()!==i||a.getUTCMonth()!==n-1||a.getUTCDate()!==r?null:a.getTime()}function jn(o){if(o instanceof Date)return Number.isNaN(o.getTime())?null:o.getTime();if(typeof o!=`string`)return null;let t=o.trim();if(!t)return null;if(/^(\d{4})-(\d{2})-(\d{2})$/.exec(t))return Bt(t);let i=/^(\d{4})-(\d{2})-(\d{2})(?:T|\s)(\d{2}):(\d{2})(?::(\d{2})(?:\.(\d{1,9}))?)?(Z|[+-]\d{2}:?\d{2})?$/.exec(t);if(!i||Bt(`${i[1]}-${i[2]}-${i[3]}`)===null)return null;let n=Number(i[4]),r=Number(i[5]),a=Number(i[6]??`0`);if(n>23||r>59||a>59)return null;let u=t.includes(` `)?t.replace(` `,`T`):t,d=Date.parse(u);return Number.isFinite(d)?d:null}function Wn(o){if(o instanceof Date)return Number.isNaN(o.getTime())?null:((o.getHours()*60+o.getMinutes())*60+o.getSeconds())*1e3+o.getMilliseconds();if(typeof o!=`string`)return null;let t=o.trim();if(!t)return null;let e=/^(\d{2}):(\d{2})(?::(\d{2})(?:\.(\d{1,3})\d*)?)?$/.exec(t),i=/^(?:\d{4}-\d{2}-\d{2}(?:T|\s))(\d{2}):(\d{2})(?::(\d{2})(?:\.(\d{1,3})\d*)?)?(?:Z|[+-]\d{2}:?\d{2})?$/.exec(t),n=e??i;if(!n)return null;let r=Number(n[1]),a=Number(n[2]),u=Number(n[3]??`0`),d=Number((n[4]??`0`).padEnd(3,`0`));return r>23||a>59||u>59?null:((r*60+a)*60+u)*1e3+d}function qt(o){if(typeof o==`boolean`)return o;if(typeof o==`number`)return o===1?!0:o===0?!1:null;if(typeof o!=`string`)return null;let t=o.trim().toLowerCase();return t===`true`||t===`1`||t===`yes`||t===`on`?!0:t===`false`||t===`0`||t===`no`||t===`off`?!1:null}function Hn(o){if(typeof o!=`string`)return null;let t=o.trim().replace(/^[{(\s]+|[})\s]+$/g,``);if(!t)return null;if(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(t))return t.toLowerCase();if(/^[0-9a-f]{32}$/i.test(t)){let e=t.toLowerCase();return`${e.slice(0,8)}-${e.slice(8,12)}-${e.slice(12,16)}-${e.slice(16,20)}-${e.slice(20)}`}return null}function Ve(o){if(o==null||o===-1||o===`-1`)return[];if(Array.isArray(o))return o.filter(t=>t!==-1&&t!==`-1`);if(typeof o==`string`){let t=o.trim();if(!t)return[];if(t.startsWith(`[`)&&t.endsWith(`]`))try{let e=JSON.parse(t);if(Array.isArray(e))return e.filter(i=>i!==-1&&i!==`-1`)}catch{}return Si(t).filter(e=>e!==`-1`)}return[o]}function Si(o){let t=(o??``).trim();if(!t)return[];if(t.startsWith(`[`)&&t.endsWith(`]`))try{let a=JSON.parse(t);if(Array.isArray(a))return a.map(u=>String(u).trim()).filter(Boolean)}catch{}let e=[],i=``,n=null;for(let a=0;a<t.length;a++){let u=t[a];if((u===`"`||u===`'`)&&t[a-1]!==`\\`){n===u?n=null:n?i+=u:n=u;continue}if(!n&&(u===`,`||u===`;`||u===`|`)){let d=i.trim();d&&e.push(d),i=``;continue}i+=u}let r=i.trim();return r&&e.push(r),e}function ot(o,t){if(o==null)return!0;if(t===`boolean`)return typeof o==`boolean`?!1:typeof o==`string`?o.trim()===``:typeof o==`number`?!Number.isFinite(o):!1;if(t===`number`||t===`integer`||t===`decimal`)return typeof o==`number`?!Number.isFinite(o):typeof o==`string`?o.trim()===``:!1;if(t===`array`||Array.isArray(o))return Ve(o).length===0;if(t===`object`){if(typeof o==`string`)return o.trim()===``||o.trim()===`{}`;if(typeof o==`object`&&!(o instanceof Date))return Object.keys(o).length===0}return o instanceof Date?Number.isNaN(o.getTime()):typeof o==`number`?!Number.isFinite(o):typeof o==`boolean`?!1:typeof o==`string`?o.trim()===``:typeof o==`object`?Object.keys(o).length===0:!1}function $t(o,t){return o==null?``:o instanceof Date?Number.isNaN(o.getTime())?``:o.toISOString():t===`array`||Array.isArray(o)?Ve(o).map(e=>String(e)).join(`,`):typeof o==`object`?JSON.stringify(o):String(o).trim()}function Oe(o,t){return t===`date`?Bt(o):t===`datetime`?jn(o):t===`time`?Wn(o):ue(o)}function Mt(o,t,e=!1){let i=t?.type;if(ot(o,i))return{ok:!1,empty:!0,kind:`string`,val:null};if(i===`date`){let r=Bt(o);return r!==null?{ok:!0,empty:!1,kind:`number`,val:r}:{ok:!1,empty:!1,kind:`number`,val:null}}if(i===`datetime`){let r=jn(o);return r!==null?{ok:!0,empty:!1,kind:`number`,val:r}:{ok:!1,empty:!1,kind:`number`,val:null}}if(i===`time`){let r=Wn(o);return r!==null?{ok:!0,empty:!1,kind:`number`,val:r}:{ok:!1,empty:!1,kind:`number`,val:null}}if(i===`number`||i===`integer`||i===`decimal`){let r=ue(o);return r!==null?{ok:!0,empty:!1,kind:`number`,val:r}:{ok:!1,empty:!1,kind:`number`,val:null}}if(i===`boolean`){let r=qt(o);return r!==null?{ok:!0,empty:!1,kind:`boolean`,val:r}:{ok:!1,empty:!1,kind:`boolean`,val:null}}if(i===`guid`){let r=Hn(String(o));return r!==null?{ok:!0,empty:!1,kind:`guid`,val:r}:{ok:!1,empty:!1,kind:`guid`,val:null}}if(i===`enum`){let r=String(o).trim();if(e&&t?.enumValues?.length){let a=t.enumValues.find(u=>u.toLowerCase()===r.toLowerCase());return a!==void 0?{ok:!0,empty:!1,kind:`enum`,val:a.toLowerCase()}:{ok:!1,empty:!1,kind:`enum`,val:null}}return{ok:!0,empty:!1,kind:`enum`,val:r.toLowerCase()}}if(i===`array`){let r=Ve(o);return r.length>0?{ok:!0,empty:!1,kind:`array`,val:r.map(a=>String(a).trim().toLowerCase())}:{ok:!1,empty:!0,kind:`array`,val:[]}}if(i===`object`){if(typeof o==`object`&&!Array.isArray(o)&&!(o instanceof Date))return Object.keys(o).length>0?{ok:!0,empty:!1,kind:`object`,val:o}:{ok:!1,empty:!0,kind:`object`,val:null};if(typeof o==`string`)try{let r=JSON.parse(o);if(r&&typeof r==`object`&&!Array.isArray(r))return Object.keys(r).length>0?{ok:!0,empty:!1,kind:`object`,val:r}:{ok:!1,empty:!0,kind:`object`,val:null}}catch{return{ok:!1,empty:!1,kind:`object`,val:null}}return{ok:!1,empty:!1,kind:`object`,val:null}}return{ok:!0,empty:!1,kind:`string`,val:$t(o).toLowerCase()}}function Ne(o){let t=o.match(/^([A-Za-z0-9_$.-]+?)\[(?:\*|\s*)\]\.(.+)$/);return t?{arrayKey:t[1],itemPath:t[2]}:null}function Ae(o,t){if(t in o)return o[t];if(!t.includes(`.`))return;let e=t.split(`.`).filter(Boolean),i=o;for(let n of e){if(!i||typeof i!=`object`||!(n in i))return;i=i[n]}return i}function er(o){if(Array.isArray(o)&&o.length>=2)return[o[0],o[1]];let t=String(o??``).trim();if(!t)return null;if(t.includes(`..`)){let i=t.split(`..`).map(n=>n.trim()).filter(Boolean);if(i.length>=2)return[i[0],i[1]]}if(/\s+to\s+/i.test(t)){let i=t.split(/\s+to\s+/i).map(n=>n.trim()).filter(Boolean);if(i.length>=2)return[i[0],i[1]]}let e=Si(t);return e.length>=2?[e[0],e[1]]:null}function tr(o,t,e,i){if(e&&!Un(o.operator,e.type))return{active:!1,reason:`Operator "${o.operator}" is incompatible with ${e.type}`};let n=Ae(t,o.fieldId),r=o.compareMode===`field`&&!!o.compareFieldId,a=r?i??e:e,u=r?Ae(t,o.compareFieldId):o.value??``,d=u instanceof Date?u.toISOString():u==null?``:typeof u==`object`?JSON.stringify(u):String(u),m=e?.label??o.fieldId,g=ot(n,e?.type),y=g?`<empty>`:n instanceof Date?n.toISOString():Array.isArray(n)?JSON.stringify(n):String(n);switch(o.operator){case`isEmpty`:return{active:g,reason:`${m} = ${y} (${g?`empty`:`filled`})`};case`isNotEmpty`:return{active:!g,reason:`${m} = ${y} (${g?`empty`:`filled`})`};case`isTrue`:{let _=qt(n);return{active:_===!0,reason:`${m} is ${_===!0?`true`:String(n)}`}}case`isFalse`:{let _=qt(n);return{active:_===!1,reason:`${m} is ${_===!1?`false`:String(n)}`}}case`equals`:case`notEquals`:{let _=Mt(n,e,!1),h=Mt(u,a,!r),T=_.empty&&h.empty,V=!1;if(_.ok&&h.ok)if(_.kind===`array`&&Array.isArray(_.val)&&Array.isArray(h.val)){let S=_.val,E=h.val;V=S.length===E.length&&S.every((U,k)=>U===E[k])}else _.kind===`object`?V=JSON.stringify(_.val)===JSON.stringify(h.val):V=_.val===h.val;return{active:o.operator===`equals`?V:!T&&!V,reason:`${m} (${y}) ${o.operator===`equals`?`==`:`!=`} "${d}"`}}case`in`:case`notIn`:{let h=(Array.isArray(u)?u.map(String):Si(d)).map(S=>Mt(S,a,!r)).filter(S=>S.ok),T=Mt(n,e,!1),V=!1;if(T.ok&&h.length>0)if(e?.type===`array`&&Array.isArray(T.val)){let S=T.val,E=h.flatMap(U=>Array.isArray(U.val)?U.val:[String(U.val)]);V=S.some(U=>E.includes(U))}else V=h.some(S=>S.val===T.val);return{active:o.operator===`in`?V:!V,reason:`${m} (${y}) ${o.operator} [${d}]`}}case`contains`:case`notContains`:{if(ot(u))return{active:!1,reason:`${m} (${y}) ${o.operator} "${d}"`};if(g)return{active:o.operator===`notContains`,reason:`${m} (${y}) ${o.operator} "${d}"`};let _=d.trim().toLowerCase(),h=!1;return e?.type===`array`||Array.isArray(n)?h=Ve(n).some(C=>String(C).trim().toLowerCase().includes(_)):e?.type===`object`&&typeof n==`object`&&n!==null?h=Object.keys(n).some(V=>V.toLowerCase()===_)||JSON.stringify(n).toLowerCase().includes(_):h=$t(n,e?.type).toLowerCase().includes(_),{active:o.operator===`contains`?h:!h,reason:`${m} (${y}) ${o.operator} "${d}"`}}case`startsWith`:case`endsWith`:{if(g||ot(u))return{active:!1,reason:`${m} (${y}) ${o.operator} "${d}"`};let _=$t(n,e?.type).toLowerCase(),h=d.trim().toLowerCase();return{active:h.length>0&&(o.operator===`startsWith`?_.startsWith(h):_.endsWith(h)),reason:`${m} (${y}) ${o.operator} "${d}"`}}case`gt`:case`gte`:case`lt`:case`lte`:{let _=e?.type===`date`||e?.type===`datetime`||e?.type===`time`?e.type:`number`,h=a?.type===`date`||a?.type===`datetime`||a?.type===`time`?a.type:_,T=Oe(n,_),V=Oe(u,h);return T===null||V===null?{active:!1,reason:`${m} (${y}) not comparable to "${d}"`}:{active:o.operator===`gt`?T>V:o.operator===`gte`?T>=V:o.operator===`lt`?T<V:T<=V,reason:`${m} (${y}) ${o.operator} ${d}`}}case`between`:{let _=e?.type===`date`||e?.type===`datetime`||e?.type===`time`?e.type:`number`,h=er(u),T=Oe(n,_);if(!h||T===null)return{active:!1,reason:`${m} (${y}) between "${d}"`};let V=Oe(h[0],_),C=Oe(h[1],_);if(V===null||C===null)return{active:!1,reason:`${m} (${y}) between "${d}"`};return{active:T>=Math.min(V,C)&&T<=Math.max(V,C),reason:`${m} (${y}) between ${h[0]} and ${h[1]}`}}case`lengthGt`:case`lengthLt`:{if(g)return{active:!1,reason:`${m} (${y}) ${o.operator} ${d}`};let _=e?.type===`array`||Array.isArray(n)?Ve(n).length:String(n).length,h=ue(u);return h===null?{active:!1,reason:`${m} length not comparable to "${d}"`}:{active:o.operator===`lengthGt`?_>h:_<h,reason:`${m} length (${_}) ${o.operator===`lengthGt`?`>`:`<`} ${h}`}}case`matchesRegex`:return g||!d||!Pt(d)?{active:!1,reason:`Invalid or empty regex /${d}/`}:{active:new RegExp(d).test($t(n,e?.type)),reason:`${m} /${d}/`}}}function Re(o,t,e){return(o&&o.trim()?o.trim():t).replace(/\{label\}/g,e.label).replace(/\{value\}/g,e.value??``).replace(/\{otherLabel\}/g,e.otherLabel??``)}function bi(o,t){return o==null?``:o instanceof Date?Number.isNaN(o.getTime())?``:o.toISOString():t?.type===`array`||Array.isArray(o)?Ve(o).join(`, `):typeof o==`object`?JSON.stringify(o):String(o)}function ir(o,t){let e=o??``;if(!t)return e;if(t.type===`boolean`)return qt(e)??!1;if(t.type===`number`||t.type===`integer`||t.type===`decimal`){if(e.trim()===``)return``;let i=ue(e);return i===null?e:t.type===`integer`?Math.trunc(i):i}if(t.type===`guid`)return Hn(e)??e.trim();if(t.type===`array`)return Ve(e);if(t.type===`object`)try{let i=JSON.parse(e);if(i&&typeof i==`object`&&!Array.isArray(i))return i}catch{return e}return e}function nr(o,t,e,i,n){let r=jt(o,e,n);for(let u of r)if(u.condition?.compareMode===`field`&&u.condition.compareFieldId)return i.get(u.condition.compareFieldId)?.label??u.condition.compareFieldId;for(let u of r){let d=u.condition?.fieldId;if(d&&d!==t)return i.get(d)?.label??d}let a=r[0]?.condition?.fieldId;return a?i.get(a)?.label??a:``}function De(o,t){let e=o?.type;return e===`date`||e===`datetime`||e===`time`?Oe(t,e):ue(t)}function Mn(o,t,e,i){let n=o?.type;if(n===`date`||n===`datetime`||n===`time`){let u=Oe(t,n),d=Oe(e,n);return u===null||d===null?null:i===`min`?u<d:u>d}let r=ue(e);if(r===null)return null;if(n===`string`||n===`guid`){let u=String(t).length;return i===`min`?u<r:u>r}if(n===`array`){let u=Ve(t).length;return i===`min`?u<r:u>r}let a=ue(t);return a===null?null:i===`min`?a<r:a>r}function $n(o,t,e,i){let n=o?.type;return n===`string`||n===`guid`?i===`min`?`${t} must be at least ${e} characters.`:`${t} must be at most ${e} characters.`:n===`array`?i===`min`?`${t} must have at least ${e} items.`:`${t} must have at most ${e} items.`:n===`date`||n===`datetime`||n===`time`?i===`min`?`${t} must be on or after ${e}.`:`${t} must be on or before ${e}.`:i===`min`?`${t} must be \u2265 ${e}.`:`${t} must be \u2264 ${e}.`}function Pn(o,t,e,i,n,r){let a=k({},t),u={},d={},m=0,g=!1;for(let y=0;y<xi;y++){u={};let _=(E,U)=>{if(u[E])return u[E];if(U.has(E))return{nodeId:E,evaluated:!1,active:!1,inCycle:!0,reason:`Circular dependency detected`};let k=e.get(E);if(!k)return{nodeId:E,evaluated:!1,active:!1,reason:`Missing block`};if(r.has(E)){let R={nodeId:E,evaluated:!1,active:!1,inCycle:!0,reason:`Involved in a cycle`};return u[E]=R,R}let O=new Set(U);O.add(E);let q=n.get(E)??[],G;if(k.kind===`condition`&&k.condition){let R=i.get(k.condition.fieldId),z=k.condition.compareMode===`field`&&k.condition.compareFieldId?i.get(k.condition.compareFieldId):void 0,j=tr(k.condition,a,R,z);G={nodeId:E,evaluated:!0,active:j.active,reason:j.reason}}else if(k.kind===`group`&&k.group)if(q.length===0)G={nodeId:E,evaluated:!1,active:!1,reason:`Connect at least 1 Condition or Group`};else{let R=q.map(B=>_(B,O)),z=k.group.combinator,j=z===`AND`?R.every(B=>B.evaluated&&B.active):R.some(B=>B.evaluated&&B.active),Q=k.group.negate?!j:j,K=R.filter(B=>B.active).length;G={nodeId:E,evaluated:!0,active:Q,reason:`${k.group.negate?`NOT ${z}`:z}: ${K}/${R.length} inputs true`}}else if(k.kind===`effect`&&k.effect)if(k.effect.enabled===!1)G={nodeId:E,evaluated:!0,active:!1,reason:`Muted (disabled rule)`};else if(q.length===0)G={nodeId:E,evaluated:!1,active:!1,reason:`Connect an upstream Condition or Group`};else{let z=q.map(j=>_(j,O)).some(j=>j.evaluated&&j.active);G={nodeId:E,evaluated:!0,active:z,reason:z?`Fires "${k.effect.effectType}"`:`Condition not met`}}else if(k.kind===`target`&&k.target){let R=q.map(Q=>_(Q,O)),z=R.some(Q=>Q.evaluated),j=R.some(Q=>Q.evaluated&&Q.active);G={nodeId:E,evaluated:z,active:j,reason:q.length===0?`Connect an Effect block`:j?`Rule applied`:`Normal default state`}}else G={nodeId:E,evaluated:!1,active:!1,reason:`Unconfigured block`};return u[E]=G,G};for(let E of o.nodes)_(E.id,/* @__PURE__ */ new Set);d={};for(let E of o.fields)d[E.id]={fieldId:E.id,baseRequired:!!E.required,required:!!E.required,disabled:!1,readonly:!1,hidden:!1,hasValueOverride:!1,customErrors:[],warnings:[],patterns:[],validationErrors:[],structuredErrors:[],activeEffects:[],messages:[],conflict:!1};m=0;let h=/* @__PURE__ */ new Map,T=/* @__PURE__ */ new Map,V=k({},t),C=[];for(let E of o.nodes){if(E.kind!==`effect`||!E.effect||E.effect.enabled===!1)continue;let U=u[E.id],k=E.effect.priority??100;U?.active?C.push({node:E,effectType:E.effect.effectType,setValue:E.effect.setValue,message:E.effect.message,onlyIfEmpty:E.effect.onlyIfEmpty,resetOnFalse:E.effect.resetOnFalse,priority:k}):U?.evaluated&&E.effect.elseEffectType&&C.push({node:E,effectType:E.effect.elseEffectType,setValue:E.effect.elseSetValue,message:E.effect.elseMessage,onlyIfEmpty:E.effect.onlyIfEmpty,resetOnFalse:E.effect.resetOnFalse,priority:k})}C.sort((E,U)=>E.priority-U.priority);for(let E of C){let U=E.node,k=o.edges.filter(O=>O.fromNodeId===U.id).map(O=>e.get(O.toNodeId)).filter(O=>!!(O&&O.kind===`target`&&O.target));for(let O of k){let q=O.target.fieldId,G=i.get(q),R=d[q]??{fieldId:q,baseRequired:!1,required:!1,disabled:!1,readonly:!1,hidden:!1,hasValueOverride:!1,customErrors:[],warnings:[],patterns:[],validationErrors:[],structuredErrors:[],activeEffects:[],messages:[],conflict:!1};d[q]=R;let z=E.effectType,j=E.setValue,Q=E.message,K=nr(U.id,q,e,i,n);if(!R.otherLabel&&K&&(R.otherLabel=K),m++,R.activeEffects.includes(z)||R.activeEffects.push(z),z===`required`&&(R.required=!0,Q?.trim()&&(R.requiredMessage=Q.trim())),z===`optional`&&(R.required=!1,R.requiredMessage=void 0),z===`disabled`&&(R.disabled=!0),z===`readonly`&&(R.readonly=!0),z===`hidden`&&(R.hidden=!0),z===`min`&&j!==void 0&&j.trim()!==``){let D=j.trim(),B=De(G,D),ne=R.minBound!==void 0?De(G,R.minBound):null;if(R.minBound===void 0||B!==null&&(ne===null||B>ne)){R.minBound=D;let oe=ue(D);oe!==null&&(R.minValue=oe),Q?.trim()&&(R.minMessage=Q.trim())}}if(z===`max`&&j!==void 0&&j.trim()!==``){let D=j.trim(),B=De(G,D),ne=R.maxBound!==void 0?De(G,R.maxBound):null;if(R.maxBound===void 0||B!==null&&(ne===null||B<ne)){R.maxBound=D;let oe=ue(D);oe!==null&&(R.maxValue=oe),Q?.trim()&&(R.maxMessage=Q.trim())}}if(z===`minLength`&&j!==void 0&&j.trim()!==``){let D=ue(j.trim());if(D!==null){let B=Math.max(0,Math.trunc(D));(R.minLength===void 0||B>R.minLength)&&(R.minLength=B,Q?.trim()&&(R.minLengthMessage=Q.trim()))}}if(z===`maxLength`&&j!==void 0&&j.trim()!==``){let D=ue(j.trim());if(D!==null){let B=Math.max(0,Math.trunc(D));(R.maxLength===void 0||B<R.maxLength)&&(R.maxLength=B,Q?.trim()&&(R.maxLengthMessage=Q.trim()))}}if(z===`pattern`&&j){let D=Q?.trim()||void 0;R.patterns||(R.patterns=[]),R.patterns.some(B=>B.regex===j)||R.patterns.push({regex:j,message:D}),R.pattern||(R.pattern=j,D&&(R.patternMessage=D))}if(z===`customError`){let D=Q?.trim()||j?.trim()||``,B=T.get(q)??[];B.push({raw:D,otherLabel:K}),T.set(q,B)}if(z===`warning`){let D=Q?.trim()||j?.trim()||``;if(D){let oe=Re(D,D,{label:G?.label??q,value:bi(Ae(V,q),G),otherLabel:K});R.warnings.includes(oe)||R.warnings.push(oe),R.messages.includes(oe)||R.messages.push(oe)}}if(z===`setValue`){let D=ot(Ae(t,q),G?.type),B=!!E.onlyIfEmpty;if(!B||D){let ne=ir(j,G);R.hasValueOverride=!0,R.onlyIfEmpty=B,R.resetOnFalse=!!E.resetOnFalse,R.assignedValue=ne,V[q]=ne;let oe=h.get(q)??[];oe.push(`set:${String(ne)}`),h.set(q,oe)}}if(z===`clearValue`){let D=G?.type===`boolean`?!1:G?.type===`array`?[]:G?.type===`object`?{}:``;R.hasValueOverride=!0,R.resetOnFalse=!!E.resetOnFalse,R.assignedValue=D,V[q]=D;let B=h.get(q)??[];B.push(`clear`),h.set(q,B)}if(z!==`customError`&&z!==`warning`&&Q?.trim()){let ne=Re(Q,Q,{label:G?.label??q,value:j??bi(Ae(V,q),G),otherLabel:K});R.messages.includes(ne)||R.messages.push(ne)}}}for(let E of Object.values(d)){let U=i.get(E.fieldId),k=U?.label??E.fieldId,O=Ae(V,E.fieldId),q=bi(O,U),G=ot(O,U?.type),R=[];if(!E.disabled&&!E.hidden){let ne=U?.type===`boolean`&&U.format===`checkbox`&&O!==!0;if(E.required&&(G||ne)){let ae=Re(E.requiredMessage,`${k} is required.`,{label:k,value:q,otherLabel:E.otherLabel});R.push({kind:`required`,message:ae})}if(E.minBound!==void 0&&!G&&Mn(U,O,E.minBound,`min`)===!0){let se=Re(E.minMessage,$n(U,k,E.minBound,`min`),{label:k,value:E.minBound,otherLabel:E.otherLabel});R.push({kind:`min`,message:se})}if(E.maxBound!==void 0&&!G&&Mn(U,O,E.maxBound,`max`)===!0){let se=Re(E.maxMessage,$n(U,k,E.maxBound,`max`),{label:k,value:E.maxBound,otherLabel:E.otherLabel});R.push({kind:`max`,message:se})}if((E.minLength!==void 0||E.maxLength!==void 0)&&!G){let ae=U?.type===`array`||Array.isArray(O),se=ae?Ve(O).length:String(O).length,at=ae?`items`:`characters`;if(E.minLength!==void 0&&se<E.minLength){let ti=Re(E.minLengthMessage,`${k} must have at least ${E.minLength} ${at}.`,{label:k,value:String(E.minLength),otherLabel:E.otherLabel});R.push({kind:`minLength`,message:ti})}if(E.maxLength!==void 0&&se>E.maxLength){let ti=Re(E.maxLengthMessage,`${k} must have at most ${E.maxLength} ${at}.`,{label:k,value:String(E.maxLength),otherLabel:E.otherLabel});R.push({kind:`maxLength`,message:ti})}}let oe=E.patterns?.length?E.patterns:E.pattern?[{regex:E.pattern,message:E.patternMessage}]:[];for(let ae of oe)if(!G){if(!Pt(ae.regex))R.some(se=>se.kind===`pattern`&&se.message===`Invalid or unsafe regex pattern configured.`)||R.push({kind:`pattern`,message:`Invalid or unsafe regex pattern configured.`});else if(!new RegExp(ae.regex).test(String(O))){let se=Re(ae.message??E.patternMessage,`${k} does not match pattern /${ae.regex}/.`,{label:k,value:q,otherLabel:E.otherLabel});R.some(at=>at.kind===`pattern`&&at.message===se)||R.push({kind:`pattern`,message:se})}}for(let ae of T.get(E.fieldId)??[]){let se=Re(ae.raw,`${k} failed custom validation.`,{label:k,value:q,otherLabel:ae.otherLabel});E.customErrors.includes(se)||E.customErrors.push(se),R.push({kind:`customError`,message:se})}}E.structuredErrors=R,E.validationErrors=R.map(ne=>ne.message);let z=E.activeEffects.includes(`required`),j=E.activeEffects.includes(`hidden`),Q=E.activeEffects.includes(`disabled`),K=Array.from(new Set(h.get(E.fieldId)??[])),D=E.minBound!==void 0?De(U,E.minBound):null,B=E.maxBound!==void 0?De(U,E.maxBound):null;E.required&&j||z&&j?(E.conflict=!0,E.conflictDetail=`Contradiction: field is both required and hidden at runtime.`):z&&Q?(E.conflict=!0,E.conflictDetail=`Contradiction: field is dynamically required while disabled.`):D!==null&&B!==null&&D>B?(E.conflict=!0,E.conflictDetail=`Contradiction: minimum (${E.minBound}) exceeds maximum (${E.maxBound}).`):E.minLength!==void 0&&E.maxLength!==void 0&&E.minLength>E.maxLength?(E.conflict=!0,E.conflictDetail=`Contradiction: min length (${E.minLength}) exceeds max length (${E.maxLength}).`):K.length>1&&(E.conflict=!0,E.conflictDetail=`Contradiction: multiple active rules assign conflicting values (${K.join(` vs `)}).`)}let S=JSON.stringify(V)!==JSON.stringify(a);if(a=V,!S)break;y===xi-1&&(g=!0)}return k({nodeStates:u,fieldStates:d,effectiveValues:a,activeEffectCount:m},g?{passLimitReached:!0}:{})}function Xe(o){let t=new Map(o.fields.map(g=>[g.id,g])),e=new Map(o.nodes.map(g=>[g.id,g])),i=/* @__PURE__ */ new Map;for(let g of o.nodes)i.set(g.id,[]);for(let g of o.edges)e.has(g.fromNodeId)&&e.has(g.toNodeId)&&i.get(g.toNodeId).push(g.fromNodeId);let n=h(o.nodes,o.edges),r=new Set(n.cycleNodes),a=Pn(o,o.testValues,e,t,i,r),u=o.fields.map(g=>({field:g,parsed:Ne(g.id)})).filter(g=>!!g.parsed);if(u.length===0)return a;let d=Array.from(new Set(u.map(g=>g.parsed.arrayKey))),m={};for(let g of d){let y=Ae(o.testValues,g);if(!Array.isArray(y))continue;let _=u.filter(T=>T.parsed.arrayKey===g),h=[];for(let T of y){let V=T&&typeof T==`object`?T:{},C=k({},o.testValues);for(let U of _)C[U.field.id]=Ae(V,U.parsed.itemPath);let S=Pn(o,C,e,t,i,r),E={};for(let U of _)S.fieldStates[U.field.id]&&(E[U.field.id]=S.fieldStates[U.field.id]);h.push(E)}m[g]=h}return Object.keys(m).length>0?l(k({},a),{arrayRowStates:m}):a}function jt(o,t,e,i=/* @__PURE__ */ new Set){if(i.has(o))return[];i.add(o);let n=t.get(o);if(!n)return[];if(n.kind===`condition`)return[n];let r=[];for(let a of e.get(o)??[])r.push(...jt(a,t,e,i));return r}function $e(o,t,e=/* @__PURE__ */ new Set){if(e.has(o))return`[Cycle]`;let i=new Set(e);i.add(o);let n=t.nodes.find(d=>d.id===o);if(!n)return`?`;let r=new Map(t.fields.map(d=>[d.id,d]));if(n.kind===`condition`&&n.condition){let m=r.get(n.condition.fieldId)?.label??n.condition.fieldId,g=n.condition.operator,y=n.condition.compareMode===`field`&&n.condition.compareFieldId?r.get(n.condition.compareFieldId):void 0,_=y?y.label:n.condition.value,h=y?y.label:`"${_}"`;switch(g){case`isEmpty`:return`${m} is empty`;case`isNotEmpty`:return`${m} is provided`;case`isTrue`:return`${m} is checked`;case`isFalse`:return`${m} is unchecked`;case`equals`:return`${m} is ${h}`;case`notEquals`:return`${m} is not ${h}`;case`in`:return`${m} is one of [${_}]`;case`notIn`:return`${m} is none of [${_}]`;case`contains`:return`${m} contains ${h}`;case`notContains`:return`${m} does not contain ${h}`;case`startsWith`:return`${m} starts with ${h}`;case`endsWith`:return`${m} ends with ${h}`;case`gt`:return`${m} > ${_}`;case`gte`:return`${m} \u2265 ${_}`;case`lt`:return`${m} < ${_}`;case`lte`:return`${m} \u2264 ${_}`;case`between`:return`${m} between ${_}`;case`lengthGt`:return`${m} length > ${_}`;case`lengthLt`:return`${m} length < ${_}`;case`matchesRegex`:return`${m} matches /${_}/`}}let a=t.edges.filter(d=>d.toNodeId===o).map(d=>d.fromNodeId);if(a.length===0)return n.kind===`group`?`(Empty Group)`:n.kind===`effect`?`(Unwired Effect)`:`(Unwired Target)`;let u=a.map(d=>$e(d,t,i));if(n.kind===`group`&&n.group){let d=u.length===1?u[0]:`(${u.join(` ${n.group.combinator} `)})`;return n.group.negate?`NOT ${d}`:d}return u.length===1?u[0]:u.join(` OR `)}function Bn(o){return o.effectType===`required`?`make required`:o.effectType===`optional`?`make optional`:o.effectType===`disabled`?`disable`:o.effectType===`readonly`?`make read-only`:o.effectType===`hidden`?`hide`:o.effectType===`clearValue`?`clear value of`:o.effectType===`min`?`enforce min ${o.setValue??`0`} on`:o.effectType===`max`?`enforce max ${o.setValue??`0`} on`:o.effectType===`minLength`?`enforce min length ${o.setValue??`0`} on`:o.effectType===`maxLength`?`enforce max length ${o.setValue??`0`} on`:o.effectType===`pattern`?`enforce regex /${o.setValue??``}/ on`:o.effectType===`warning`?`warn ("${o.message||o.setValue||`Check value`}") on`:o.effectType===`customError`?`fail validation ("${o.message||o.setValue||`Invalid`}") on`:`set value to "${o.setValue??``}" on`}function Je(o,t){let e=t??Xe(o),i=new Map(o.fields.map(u=>[u.id,u])),n=new Map(o.nodes.map(u=>[u.id,u])),r=/* @__PURE__ */ new Map;for(let u of o.nodes)r.set(u.id,[]);for(let u of o.edges)n.has(u.fromNodeId)&&n.has(u.toNodeId)&&r.get(u.toNodeId).push(u.fromNodeId);let a=[];for(let u of o.edges){let d=n.get(u.fromNodeId),m=n.get(u.toNodeId);if(!d||d.kind!==`effect`||!d.effect||!m||m.kind!==`target`||!m.target)continue;let y=i.get(m.target.fieldId)?.label??m.target.fieldId,_=$e(d.id,o),h=jt(d.id,n,r),T=/* @__PURE__ */ new Set;for(let k of h)k.condition?.fieldId&&T.add(k.condition.fieldId),k.condition?.compareMode===`field`&&k.condition.compareFieldId&&T.add(k.condition.compareFieldId);let V=Array.from(T),C=!!e.nodeStates[d.id]?.active,S=e.fieldStates[m.target.fieldId],E=d.effect.message?.trim()?` \u2014 "${d.effect.message.trim()}"`:``,U=d.effect.elseEffectType?` (else ${Bn({effectType:d.effect.elseEffectType,setValue:d.effect.elseSetValue,message:d.effect.elseMessage})} ${y})`:``;a.push({id:`${d.id}__${m.id}`,effectNodeId:d.id,targetNodeId:m.id,targetFieldId:m.target.fieldId,targetFieldLabel:y,effectType:d.effect.effectType,conditionText:_,sentence:`When ${_}, ${Bn(d.effect)} ${y}${U}${E}.`,active:C,drivingFieldIds:V,hasConflict:!!S?.conflict})}return a}function zn(o,t){let e=t??Xe(o),i=[],n=new Map(o.fields.map(C=>[C.id,C])),r=new Map(o.nodes.map(C=>[C.id,C])),a=/* @__PURE__ */ new Map,u=/* @__PURE__ */ new Map;for(let C of o.nodes)a.set(C.id,[]),u.set(C.id,[]);for(let C of o.edges)r.has(C.fromNodeId)&&r.has(C.toNodeId)&&(a.get(C.toNodeId).push(C.fromNodeId),u.get(C.fromNodeId).push(C.toNodeId));let d=h(o.nodes,o.edges);d.hasCycle&&i.push({id:`diag-graph-cycle`,severity:`error`,kind:`graph-cycle`,title:`Graph cycle detected (${d.cycleNodes.length} blocks)`,detail:`Blocks ${d.cycleNodes.join(`, `)} form a circular wire loop and cannot evaluate cleanly.`,nodeIds:d.cycleNodes,fieldIds:[]});let m=/* @__PURE__ */ new Map,g=/* @__PURE__ */ new Map;for(let C of o.edges){let S=r.get(C.fromNodeId),E=r.get(C.toNodeId);if(!S||S.kind!==`effect`||!S.effect||!E||E.kind!==`target`||!E.target)continue;let U=E.target.fieldId,k=g.get(U)??[];k.push({effectType:S.effect.effectType,setValue:S.effect.setValue,effectNodeId:S.id,targetNodeId:E.id,active:!!e.nodeStates[S.id]?.active}),g.set(U,k);let O=jt(S.id,r,a);for(let q of O){let G=[q.condition?.fieldId,q.condition?.compareMode===`field`?q.condition.compareFieldId:void 0].filter(R=>!!R);for(let R of G)if(R===U){let z=n.get(R)?.label??R;i.push({id:`diag-self-${q.id}-${S.id}-${E.id}-${R}`,severity:`warning`,kind:`self-dependency`,title:`Self-referential rule on ${z}`,detail:`A condition reading "${z}" drives an "${S.effect.effectType}" effect on "${z}" itself.`,nodeIds:[q.id,S.id,E.id],fieldIds:[R]})}else m.has(R)||m.set(R,/* @__PURE__ */ new Set),m.get(R).add(U)}}let y=/* @__PURE__ */ new Set,_=/* @__PURE__ */ new Set,h$1=[],T=/* @__PURE__ */ new Set,V=C=>{y.add(C),_.add(C),h$1.push(C);for(let S of m.get(C)??[])if(_.has(S)){let E=h$1.indexOf(S),U=[...h$1.slice(E),S],k=[...U].slice(0,-1).sort().join(`|`);if(!T.has(k)){T.add(k);let O=U.map(q=>n.get(q)?.label??q);i.push({id:`diag-fcycle-${k}`,severity:`error`,kind:`field-cycle`,title:`Circular field dependency: ${O.join(` → `)}`,detail:`Fields form a mutually dependent loop (${O.join(` → `)}), causing ambiguous UI state.`,nodeIds:[],fieldIds:U.slice(0,-1)})}}else y.has(S)||V(S);h$1.pop(),_.delete(C)};for(let C of m.keys())y.has(C)||V(C);for(let[C,S]of g.entries()){let E=n.get(C)?.label??C,U=S.filter(D=>D.effectType===`required`),k=S.filter(D=>D.effectType===`hidden`),O=S.filter(D=>D.effectType===`disabled`);if(U.length>0&&k.length>0){let D=U.some(B=>B.active)&&k.some(B=>B.active);i.push({id:`diag-conflict-req-hidden-${C}`,severity:D?`error`:`warning`,kind:`contradiction`,title:D?`Active conflict on ${E}: Required + Hidden`:`Potential conflict on ${E}: Required vs Hidden`,detail:D?`"${E}" is simultaneously marked Required and Hidden under the current test values.`:`"${E}" has rules that can make it both Required and Hidden; verify conditions stay mutually exclusive.`,nodeIds:[...U,...k].flatMap(B=>[B.effectNodeId,B.targetNodeId]),fieldIds:[C]})}if(U.length>0&&O.length>0){let D=U.some(B=>B.active)&&O.some(B=>B.active);i.push({id:`diag-conflict-req-disabled-${C}`,severity:D?`error`:`warning`,kind:`contradiction`,title:D?`Active conflict on ${E}: Required + Disabled`:`Potential conflict on ${E}: Required vs Disabled`,detail:D?`"${E}" is simultaneously Required and Disabled under the current test values, blocking form submission.`:`"${E}" has both Required and Disabled effects targeting it.`,nodeIds:[...U,...O].flatMap(B=>[B.effectNodeId,B.targetNodeId]),fieldIds:[C]})}let q=S.filter(D=>D.active&&(D.effectType===`setValue`||D.effectType===`clearValue`));new Set(q.map(D=>D.effectType===`clearValue`?`__clear__`:String(D.setValue??``))).size>1&&i.push({id:`diag-conflict-value-${C}`,severity:`error`,kind:`contradiction`,title:`Conflicting value assignment on ${E}`,detail:`Multiple active rules assign incompatible values to "${E}" under the current test values.`,nodeIds:q.flatMap(D=>[D.effectNodeId,D.targetNodeId]),fieldIds:[C]});let R=n.get(C),z=S.filter(D=>D.effectType===`min`&&D.setValue!==void 0&&D.setValue.trim()!==``),j=S.filter(D=>D.effectType===`max`&&D.setValue!==void 0&&D.setValue.trim()!==``);if(z.length>0&&j.length>0)for(let D of z)for(let B of j){let ne=De(R,D.setValue.trim()),oe=De(R,B.setValue.trim());if(ne!==null&&oe!==null&&ne>oe){let ae=D.active&&B.active;i.push({id:`diag-conflict-minmax-${C}-${D.effectNodeId}-${B.effectNodeId}`,severity:ae?`error`:`warning`,kind:`contradiction`,title:ae?`Impossible min/max range on ${E}`:`Potential min > max conflict on ${E}`,detail:`"${E}" has min (${D.setValue}) greater than max (${B.setValue}).`,nodeIds:[D.effectNodeId,B.effectNodeId,D.targetNodeId],fieldIds:[C]})}}let Q=S.filter(D=>D.effectType===`minLength`&&D.setValue!==void 0&&D.setValue.trim()!==``),K=S.filter(D=>D.effectType===`maxLength`&&D.setValue!==void 0&&D.setValue.trim()!==``);if(Q.length>0&&K.length>0)for(let D of Q)for(let B of K){let ne=ue(D.setValue.trim()),oe=ue(B.setValue.trim());if(ne!==null&&oe!==null&&ne>oe){let ae=D.active&&B.active;i.push({id:`diag-conflict-len-${C}-${D.effectNodeId}-${B.effectNodeId}`,severity:ae?`error`:`warning`,kind:`contradiction`,title:ae?`Impossible length range on ${E}`:`Potential minLength > maxLength conflict on ${E}`,detail:`"${E}" has minLength (${D.setValue}) greater than maxLength (${B.setValue}).`,nodeIds:[D.effectNodeId,B.effectNodeId,D.targetNodeId],fieldIds:[C]})}}}for(let C of o.nodes){let S=a.get(C.id)?.length??0,E=u.get(C.id)?.length??0;C.kind===`condition`&&E===0?i.push({id:`diag-orphan-${C.id}`,severity:`info`,kind:`unconnected`,title:`Unwired Condition block`,detail:`Condition "${$e(C.id,o)}" is not wired to any Group or Effect.`,nodeIds:[C.id],fieldIds:C.condition?.fieldId?[C.condition.fieldId]:[]}):C.kind===`group`&&(S===0||E===0)?i.push({id:`diag-orphan-${C.id}`,severity:`info`,kind:`unconnected`,title:`Incomplete Logic Group`,detail:`Logic Group (${C.group?.combinator??`AND`}) needs both incoming Conditions and an outgoing Effect/Group wire.`,nodeIds:[C.id],fieldIds:[]}):C.kind===`effect`&&(S===0||E===0)?i.push({id:`diag-orphan-${C.id}`,severity:`info`,kind:`unconnected`,title:`Incomplete Effect block`,detail:`Effect (${C.effect?.effectType??`required`}) needs an incoming Condition/Group and an outgoing Target field wire.`,nodeIds:[C.id],fieldIds:[]}):C.kind===`target`&&S===0&&i.push({id:`diag-orphan-${C.id}`,severity:`info`,kind:`unconnected`,title:`Unwired Target Field block`,detail:`Target "${n.get(C.target?.fieldId??``)?.label??C.target?.fieldId??``}" has no incoming Effect wire.`,nodeIds:[C.id],fieldIds:C.target?.fieldId?[C.target.fieldId]:[]})}for(let C of o.nodes)if(C.kind===`condition`&&C.condition){let S=n.get(C.condition.fieldId);C.condition.fieldId&&!S&&i.push({id:`diag-unmapped-cond-${C.id}`,severity:`warning`,kind:`unmapped-field`,title:`Missing schema field "${C.condition.fieldId}"`,detail:`Condition block references "${C.condition.fieldId}", which is not in the current schema fields.`,nodeIds:[C.id],fieldIds:[C.condition.fieldId]}),C.condition.compareMode===`field`&&C.condition.compareFieldId&&!n.has(C.condition.compareFieldId)&&i.push({id:`diag-unmapped-cmp-${C.id}`,severity:`warning`,kind:`unmapped-field`,title:`Missing comparison field "${C.condition.compareFieldId}"`,detail:`Condition compares against "${C.condition.compareFieldId}", which is not in the current schema fields.`,nodeIds:[C.id],fieldIds:[C.condition.compareFieldId]}),S&&!Un(C.condition.operator,S.type)&&i.push({id:`diag-op-${C.id}`,severity:`warning`,kind:`invalid-operator`,title:`Incompatible operator "${C.condition.operator}" on ${S.label}`,detail:`Operator "${C.condition.operator}" is not valid for field type "${S.type}".`,nodeIds:[C.id],fieldIds:[S.id]}),C.condition.operator===`matchesRegex`&&C.condition.value&&!Pt(C.condition.value)&&i.push({id:`diag-regex-${C.id}`,severity:`error`,kind:`invalid-regex`,title:`Invalid or unsafe regex pattern`,detail:`Regex /${C.condition.value}/ failed syntax or nested-quantifier safety validation.`,nodeIds:[C.id],fieldIds:C.condition.fieldId?[C.condition.fieldId]:[]})}else C.kind===`effect`&&C.effect?.effectType===`pattern`&&C.effect.setValue&&!Pt(C.effect.setValue)?i.push({id:`diag-regex-${C.id}`,severity:`error`,kind:`invalid-regex`,title:`Invalid or unsafe pattern effect`,detail:`Regex /${C.effect.setValue}/ failed syntax or nested-quantifier safety validation.`,nodeIds:[C.id],fieldIds:[]}):C.kind===`target`&&C.target?.fieldId&&!n.has(C.target.fieldId)&&i.push({id:`diag-unmapped-tgt-${C.id}`,severity:`warning`,kind:`unmapped-field`,title:`Missing target field "${C.target.fieldId}"`,detail:`Target block references "${C.target.fieldId}", which is not in the current schema fields.`,nodeIds:[C.id],fieldIds:[C.target.fieldId]});return e.passLimitReached&&i.push({id:`diag-pass-limit`,severity:`warning`,kind:`pass-limit`,title:`Evaluation pass limit reached (oscillating setValue/clearValue rules)`,detail:`Rule propagation did not stabilize within ${xi} passes. Check mutually triggering setValue/clearValue rules.`,nodeIds:[],fieldIds:[]}),i}function Yn(o,t,e){let i=Je(o,t),n=new Map(o.nodes.map(a=>[a.id,a])),r=new Map(o.fields.map(a=>[a.id,a]));return i.map(a=>{let u=n.get(a.effectNodeId),d=e.filter(y=>y.severity!==`info`&&(y.nodeIds.includes(a.effectNodeId)||y.nodeIds.includes(a.targetNodeId)||y.fieldIds.includes(a.targetFieldId))),m=o.edges.filter(y=>y.toNodeId===a.effectNodeId).map(y=>n.get(y.fromNodeId)).filter(y=>!!y),g=m.length===1&&m[0].kind===`condition`?m[0]:void 0;return k({id:a.id,effectNodeId:a.effectNodeId,targetNodeId:a.targetNodeId,conditionText:a.conditionText,drivingFields:a.drivingFieldIds.map(y=>r.get(y)?.label??y),effectType:a.effectType,effectValue:u?.effect?.setValue??``,targetFieldId:a.targetFieldId,targetFieldLabel:a.targetFieldLabel,message:u?.effect?.message??``,active:a.active,warningCount:d.length,warningText:d.map(y=>y.title).join(`; `),isSingleCondition:!!g,primaryConditionNodeId:g?.id,primaryFieldId:g?.condition?.fieldId,primaryOperator:g?.condition?.operator,primaryValue:g?.condition?.value??``,primaryCompareMode:g?.condition?.compareMode??`constant`,primaryCompareFieldId:g?.condition?.compareFieldId??``,enabled:u?.effect?.enabled!==!1,priority:u?.effect?.priority??100},u?.effect?.elseEffectType?{elseEffectType:u.effect.elseEffectType,elseEffectValue:u.effect.elseSetValue??``,elseMessage:u.effect.elseMessage??``}:{})})}function or(o){if(o.kind===`condition`)return 0}function Gn(o){let t=D(o.nodes,o.edges,{colGap:248,rowGap:138,startX:20,startY:20,fixedLayerFn:or}),e=1;for(let m of t)if(m.kind===`group`){let g=Math.round((m.x-20)/248);g>e&&(e=g)}let n=20+(t.some(m=>m.kind===`group`)?e+1:1)*248,r=n+248,a=t.map(m=>m.kind===`effect`&&m.x<n?l(k({},m),{x:n}):m.kind===`target`&&m.x<r?l(k({},m),{x:r}):m),u=/* @__PURE__ */ new Map;for(let m of a){let g=Math.round(m.x/20)*20,y=u.get(g)??[];y.push(m),u.set(g,y)}let d=/* @__PURE__ */ new Map;for(let m of u.values())m.sort((g,y)=>g.y-y.y),m.forEach((g,y)=>{d.set(g.id,l(k({},g),{y:Math.max(g.y,20+y*138)}))});return l(k({},o),{nodes:a.map(m=>d.get(m.id)??m)})}function Ce(o){return JSON.stringify(o,null,2)}function Pe(o){let t=JSON.parse(o);if(!t||typeof t!=`object`)throw new Error(`Rules JSON must be an object.`);if(!Array.isArray(t.fields)||t.fields.length===0)throw new Error(`Rules JSON must include a non-empty "fields" array.`);if(!Array.isArray(t.nodes)||!Array.isArray(t.edges))throw new Error(`Rules JSON must include "nodes" and "edges" arrays.`);let e=t.fields.map((d,m)=>({id:String(d.id||d.name||`field_${m}`),name:String(d.name||d.id||`field_${m}`),label:String(d.label||pe(String(d.name||d.id||`field_${m}`))),type:d.type||`string`,format:d.format,required:!!d.required,enumValues:Array.isArray(d.enumValues)?d.enumValues.map(String):void 0,defaultValue:d.defaultValue,description:d.description})),i=e[0].id,n=t.nodes.map((d,m)=>({id:String(d.id||`node_${m}`),kind:d.kind||`condition`,x:typeof d.x==`number`&&Number.isFinite(d.x)?d.x:40+m%4*260,y:typeof d.y==`number`&&Number.isFinite(d.y)?d.y:40+Math.floor(m/4)*140,condition:d.kind===`condition`?k(k({fieldId:d.condition?.fieldId||i,operator:d.condition?.operator||`equals`,value:String(d.condition?.value??``)},d.condition?.compareMode?{compareMode:d.condition.compareMode}:{}),d.condition?.compareFieldId?{compareFieldId:d.condition.compareFieldId}:{}):d.condition,group:d.kind===`group`?{combinator:d.group?.combinator===`OR`?`OR`:`AND`,negate:!!d.group?.negate,label:d.group?.label}:d.group,effect:d.kind===`effect`?k(k(k(k(k(k(k({effectType:d.effect?.effectType||`required`,setValue:d.effect?.setValue!==void 0?String(d.effect.setValue):void 0,message:d.effect?.message},d.effect?.enabled!==void 0?{enabled:d.effect.enabled!==!1}:{}),typeof d.effect?.priority==`number`?{priority:d.effect.priority}:{}),d.effect?.onlyIfEmpty!==void 0?{onlyIfEmpty:!!d.effect.onlyIfEmpty}:{}),d.effect?.resetOnFalse!==void 0?{resetOnFalse:!!d.effect.resetOnFalse}:{}),d.effect?.elseEffectType?{elseEffectType:d.effect.elseEffectType}:{}),d.effect?.elseSetValue!==void 0?{elseSetValue:String(d.effect.elseSetValue)}:{}),d.effect?.elseMessage!==void 0?{elseMessage:String(d.effect.elseMessage)}:{}):d.effect,target:d.kind===`target`?{fieldId:d.target?.fieldId||i}:d.target})),r=t.edges.filter(d=>d&&typeof d.fromNodeId==`string`&&typeof d.toNodeId==`string`).map((d,m)=>({id:String(d.id||`edge_${m}`),fromNodeId:d.fromNodeId,toNodeId:d.toNodeId})),a=k(k({},le(e)),t.testValues&&typeof t.testValues==`object`?t.testValues:{}),u=Array.isArray(t.scenarios)?t.scenarios.filter(d=>d&&typeof d==`object`).map((d,m)=>({id:String(d.id||`sc_${m+1}`),name:String(d.name||`Scenario ${m+1}`),values:d.values&&typeof d.values==`object`?k({},d.values):{}})):void 0;return k({version:1,name:String(t.name||`Imported Validation Rules`),fields:e,nodes:n,edges:r,testValues:a},u?.length?{scenarios:u}:{})}var yt=[{id:`enterprise-checkout`,name:`Enterprise Checkout & Tax`,description:`Nested (OR + AND) rules across accountType, country & orderTotal driving required, hidden & disabled fields`,doc:{version:1,name:`Enterprise Checkout Rules`,fields:[{id:`accountType`,name:`accountType`,label:`Account Type`,type:`enum`,enumValues:[`personal`,`business`,`enterprise`],defaultValue:`enterprise`,required:!0},{id:`billingCountry`,name:`billingCountry`,label:`Billing Country`,type:`enum`,enumValues:[`US`,`DE`,`FR`,`UK`,`IN`],defaultValue:`DE`,required:!0},{id:`orderTotal`,name:`orderTotal`,label:`Order Total`,type:`number`,defaultValue:2500},{id:`taxExempt`,name:`taxExempt`,label:`Tax Exempt`,type:`boolean`,defaultValue:!1},{id:`vatNumber`,name:`vatNumber`,label:`VAT / Tax ID`,type:`string`,defaultValue:``},{id:`poNumber`,name:`poNumber`,label:`Purchase Order #`,type:`string`,defaultValue:``},{id:`promoCode`,name:`promoCode`,label:`Promo Code`,type:`string`,defaultValue:``}],nodes:[{id:`c1`,kind:`condition`,x:20,y:20,condition:{fieldId:`accountType`,operator:`in`,value:`business, enterprise`}},{id:`c2`,kind:`condition`,x:20,y:158,condition:{fieldId:`billingCountry`,operator:`in`,value:`DE, FR, UK`}},{id:`c3`,kind:`condition`,x:20,y:296,condition:{fieldId:`orderTotal`,operator:`gte`,value:`1000`}},{id:`c4`,kind:`condition`,x:20,y:434,condition:{fieldId:`taxExempt`,operator:`isTrue`,value:``}},{id:`c5`,kind:`condition`,x:20,y:572,condition:{fieldId:`accountType`,operator:`equals`,value:`enterprise`}},{id:`g_or`,kind:`group`,x:268,y:220,group:{combinator:`OR`,label:`EU or High Value`}},{id:`g_and`,kind:`group`,x:516,y:110,group:{combinator:`AND`,label:`VAT Mandate`}},{id:`e_req_vat`,kind:`effect`,x:764,y:110,effect:{effectType:`required`,message:`VAT ID required for EU or ≥ $1,000 B2B orders`}},{id:`e_dis_po`,kind:`effect`,x:516,y:434,effect:{effectType:`disabled`,message:`Purchase Order # locked when Tax Exempt is checked`}},{id:`e_hide_promo`,kind:`effect`,x:516,y:572,effect:{effectType:`hidden`,message:`Enterprise contracts use negotiated pricing instead of promos`}},{id:`t_vat`,kind:`target`,x:1012,y:110,target:{fieldId:`vatNumber`}},{id:`t_po`,kind:`target`,x:764,y:434,target:{fieldId:`poNumber`}},{id:`t_promo`,kind:`target`,x:764,y:572,target:{fieldId:`promoCode`}}],edges:[{id:`e1`,fromNodeId:`c2`,toNodeId:`g_or`},{id:`e2`,fromNodeId:`c3`,toNodeId:`g_or`},{id:`e3`,fromNodeId:`c1`,toNodeId:`g_and`},{id:`e4`,fromNodeId:`g_or`,toNodeId:`g_and`},{id:`e5`,fromNodeId:`g_and`,toNodeId:`e_req_vat`},{id:`e6`,fromNodeId:`e_req_vat`,toNodeId:`t_vat`},{id:`e7`,fromNodeId:`c4`,toNodeId:`e_dis_po`},{id:`e8`,fromNodeId:`e_dis_po`,toNodeId:`t_po`},{id:`e9`,fromNodeId:`c5`,toNodeId:`e_hide_promo`},{id:`e10`,fromNodeId:`e_hide_promo`,toNodeId:`t_promo`}],testValues:{accountType:`enterprise`,billingCountry:`DE`,orderTotal:2500,taxExempt:!1,vatNumber:``,poNumber:``,promoCode:``}}},{id:`account-tax-exempt`,name:`Account Current / Saving & Tax Exempt`,description:`billingCountry required when accountType = current; auto-set taxExempt = true when accountType = saving and orderTotal has value`,doc:{version:1,name:`Account Type Tax Rules`,fields:[{id:`accountType`,name:`accountType`,label:`Account Type`,type:`enum`,enumValues:[`current`,`saving`,`business`],defaultValue:`saving`,required:!0},{id:`billingCountry`,name:`billingCountry`,label:`Billing Country`,type:`string`,defaultValue:``},{id:`orderTotal`,name:`orderTotal`,label:`Order Total`,type:`number`,defaultValue:500},{id:`taxExempt`,name:`taxExempt`,label:`Tax Exempt`,type:`boolean`,defaultValue:!1}],nodes:[{id:`ac_c1`,kind:`condition`,x:20,y:20,condition:{fieldId:`accountType`,operator:`equals`,value:`current`}},{id:`ac_e1`,kind:`effect`,x:516,y:20,effect:{effectType:`required`,message:`Billing country is required for Current accounts`}},{id:`ac_t1`,kind:`target`,x:764,y:20,target:{fieldId:`billingCountry`}},{id:`ac_c2`,kind:`condition`,x:20,y:170,condition:{fieldId:`orderTotal`,operator:`isNotEmpty`,value:``}},{id:`ac_c3`,kind:`condition`,x:20,y:310,condition:{fieldId:`accountType`,operator:`equals`,value:`saving`}},{id:`ac_g1`,kind:`group`,x:268,y:235,group:{combinator:`AND`,label:`Saving + Order Total`}},{id:`ac_e2`,kind:`effect`,x:516,y:235,effect:{effectType:`setValue`,setValue:`true`,message:`Saving accounts with an order total are automatically marked tax exempt`}},{id:`ac_t2`,kind:`target`,x:764,y:235,target:{fieldId:`taxExempt`}}],edges:[{id:`ae1`,fromNodeId:`ac_c1`,toNodeId:`ac_e1`},{id:`ae2`,fromNodeId:`ac_e1`,toNodeId:`ac_t1`},{id:`ae3`,fromNodeId:`ac_c2`,toNodeId:`ac_g1`},{id:`ae4`,fromNodeId:`ac_c3`,toNodeId:`ac_g1`},{id:`ae5`,fromNodeId:`ac_g1`,toNodeId:`ac_e2`},{id:`ae6`,fromNodeId:`ac_e2`,toNodeId:`ac_t2`}],testValues:{accountType:`saving`,billingCountry:``,orderTotal:500,taxExempt:!1}}},{id:`conflict-cycle-demo`,name:`Conflict & Cycle Audit Demo`,description:`Pre-wired contradiction (Required + Hidden) and A → B → A field cycle to preview diagnostics`,doc:{version:1,name:`Conflict & Cycle Demo`,fields:[{id:`employmentType`,name:`employmentType`,label:`Employment Type`,type:`enum`,enumValues:[`full_time`,`contractor`,`intern`],defaultValue:`contractor`},{id:`requiresSecurityReview`,name:`requiresSecurityReview`,label:`Security Review`,type:`boolean`,defaultValue:!0},{id:`agencyName`,name:`agencyName`,label:`Agency Name`,type:`string`,defaultValue:``}],nodes:[{id:`c1`,kind:`condition`,x:28,y:28,condition:{fieldId:`employmentType`,operator:`equals`,value:`contractor`}},{id:`c2`,kind:`condition`,x:28,y:174,condition:{fieldId:`requiresSecurityReview`,operator:`isTrue`,value:``}},{id:`c3`,kind:`condition`,x:28,y:320,condition:{fieldId:`agencyName`,operator:`isEmpty`,value:``}},{id:`g1`,kind:`group`,x:304,y:96,group:{combinator:`AND`,label:`Contractor + Review`}},{id:`e1`,kind:`effect`,x:580,y:28,effect:{effectType:`required`,message:`Contractors must supply Agency Name`}},{id:`e2`,kind:`effect`,x:580,y:174,effect:{effectType:`hidden`,message:`Hide Agency Name during security review (contradicts Required!)`}},{id:`e3`,kind:`effect`,x:580,y:320,effect:{effectType:`disabled`,message:`Creates cycle Agency Name → Security Review → Agency Name`}},{id:`t1`,kind:`target`,x:856,y:96,target:{fieldId:`agencyName`}},{id:`t2`,kind:`target`,x:856,y:320,target:{fieldId:`requiresSecurityReview`}}],edges:[{id:`ed1`,fromNodeId:`c1`,toNodeId:`g1`},{id:`ed2`,fromNodeId:`c2`,toNodeId:`g1`},{id:`ed3`,fromNodeId:`c1`,toNodeId:`e1`},{id:`ed4`,fromNodeId:`g1`,toNodeId:`e2`},{id:`ed5`,fromNodeId:`e1`,toNodeId:`t1`},{id:`ed6`,fromNodeId:`e2`,toNodeId:`t1`},{id:`ed7`,fromNodeId:`c3`,toNodeId:`e3`},{id:`ed8`,fromNodeId:`e3`,toNodeId:`t2`}],testValues:{employmentType:`contractor`,requiresSecurityReview:!0,agencyName:``}}},{id:`order-line-items`,name:`Line Items, Cross-Field & Constraints`,description:`Showcases FormArray rows (items[*].qty → discountCode required), cross-field < check, min constraint, and saved test scenarios`,doc:{version:1,name:`Order Line-Item Rules`,fields:[{id:`startTotal`,name:`startTotal`,label:`Min Order Total`,type:`number`,defaultValue:100},{id:`endTotal`,name:`endTotal`,label:`Submitted Total`,type:`number`,defaultValue:80},{id:`promoCode`,name:`promoCode`,label:`Promo Code`,type:`string`,defaultValue:`SAVE10`},{id:`items[*].qty`,name:`items[*].qty`,label:`Line Qty`,type:`integer`,defaultValue:12},{id:`items[*].discountCode`,name:`items[*].discountCode`,label:`Row Discount Code`,type:`string`,defaultValue:``}],nodes:[{id:`li_c1`,kind:`condition`,x:20,y:20,condition:{fieldId:`endTotal`,operator:`lt`,value:``,compareMode:`field`,compareFieldId:`startTotal`}},{id:`li_e1`,kind:`effect`,x:516,y:20,effect:{effectType:`customError`,setValue:`Below min`,message:`Submitted Total cannot be less than Min Order Total`,enabled:!0,priority:50}},{id:`li_t1`,kind:`target`,x:764,y:20,target:{fieldId:`endTotal`}},{id:`li_c2`,kind:`condition`,x:20,y:170,condition:{fieldId:`promoCode`,operator:`isNotEmpty`,value:``}},{id:`li_e2`,kind:`effect`,x:516,y:170,effect:{effectType:`pattern`,setValue:`^[A-Z0-9-]{4,}$`,message:`Promo code must be 4+ uppercase characters`,enabled:!0,priority:100}},{id:`li_t2`,kind:`target`,x:764,y:170,target:{fieldId:`promoCode`}},{id:`li_c3`,kind:`condition`,x:20,y:320,condition:{fieldId:`items[*].qty`,operator:`gte`,value:`10`}},{id:`li_e3`,kind:`effect`,x:516,y:320,effect:{effectType:`required`,message:`Bulk orders (qty ≥ 10) require a row discount code`,enabled:!0,priority:100}},{id:`li_t3`,kind:`target`,x:764,y:320,target:{fieldId:`items[*].discountCode`}}],edges:[{id:`le1`,fromNodeId:`li_c1`,toNodeId:`li_e1`},{id:`le2`,fromNodeId:`li_e1`,toNodeId:`li_t1`},{id:`le3`,fromNodeId:`li_c2`,toNodeId:`li_e2`},{id:`le4`,fromNodeId:`li_e2`,toNodeId:`li_t2`},{id:`le5`,fromNodeId:`li_c3`,toNodeId:`li_e3`},{id:`le6`,fromNodeId:`li_e3`,toNodeId:`li_t3`}],testValues:{startTotal:100,endTotal:80,promoCode:`SAVE10`,"items[*].qty":12,"items[*].discountCode":``,items:[{qty:12,discountCode:``},{qty:2,discountCode:``}]},scenarios:[{id:`sc_failing`,name:`Under Minimum Total`,values:{startTotal:100,endTotal:80,promoCode:`bad`,"items[*].qty":12,"items[*].discountCode":``}},{id:`sc_valid`,name:`Valid Order`,values:{startTotal:100,endTotal:150,promoCode:`SAVE10`,"items[*].qty":4,"items[*].discountCode":``}}]}}];var Kn=[{id:`conditional-required`,label:`Conditional Required`,description:`When field A matches, make field B required`},{id:`show-hide-else`,label:`Show / Hide Toggle (Else)`,description:`When flag is true make field optional, else hide it`},{id:`cross-field-range`,label:`Cross-Field Comparison`,description:`Flag error when end/total field is less than start/min field`},{id:`regex-format`,label:`Format / Regex Check`,description:`Enforce a regex pattern when field is provided`},{id:`auto-default`,label:`Auto-Set Default Value`,description:`Automatically populate target field when trigger is met`}];function Xn(o,t,e){if(t.length===0)return null;let i=(e?t.find(r=>r.id===e):void 0)??t[0],n=t.find(r=>r.id!==i.id)??i;switch(o){case`conditional-required`:{let r=t.find(u=>u.type===`boolean`||(u.enumValues?.length??0)>0)??i,a=t.find(u=>u.id!==r.id)??n;return{sourceFieldId:r.id,operator:r.type===`boolean`?`isTrue`:`equals`,value:r.enumValues?.[0]??``,effectType:`required`,targetFieldId:a.id,message:`${a.label} is required when ${r.label} is set.`}}case`show-hide-else`:{let r=t.find(u=>u.type===`boolean`)??i,a=t.find(u=>u.id!==r.id)??n;return{sourceFieldId:r.id,operator:r.type===`boolean`?`isTrue`:`isNotEmpty`,value:``,effectType:`optional`,elseEffectType:`hidden`,targetFieldId:a.id}}case`cross-field-range`:{let r=t.filter(g=>g.type===`date`||g.type===`datetime`||g.type===`time`),a=t.filter(g=>g.type===`number`||g.type===`integer`||g.type===`decimal`),u=r.length>=2?r:a.length>=2?a:[i,n],d=u[0],m=u[1]??u[0];return{sourceFieldId:m.id,operator:`lt`,value:``,compareMode:`field`,compareFieldId:d.id,effectType:`customError`,setValue:`${m.label} cannot be less than ${d.label}`,message:`{label} cannot be less than {otherLabel}.`,targetFieldId:m.id}}case`regex-format`:{let r=t.find(a=>a.type===`string`&&a.id!==i.id)??t.find(a=>a.type===`string`)??i;return{sourceFieldId:r.id,operator:`isNotEmpty`,value:``,effectType:`pattern`,setValue:`^[A-Z0-9-]{3,}$`,message:`${r.label} must contain 3+ uppercase letters/digits.`,targetFieldId:r.id}}case`auto-default`:{let r=t.find(d=>d.type===`boolean`)??i,a=t.find(d=>d.id!==r.id)??n,u=a.enumValues?.[0]??(a.type===`boolean`?`true`:a.type===`number`||a.type===`integer`?`1`:`AUTO`);return{sourceFieldId:r.id,operator:r.type===`boolean`?`isTrue`:`isNotEmpty`,value:``,effectType:`setValue`,setValue:u,targetFieldId:a.id}}}}function Ci(o,t){let e=o.toLowerCase().replace(/[^a-z0-9]+/g,` `).trim(),i=null;for(let n of t){let r=[n.id,n.name,n.label].map(u=>u.toLowerCase().replace(/[^a-z0-9]+/g,` `).trim()).filter(Boolean),a=n.id.replace(/([a-z])([A-Z])/g,`$1 $2`).toLowerCase().trim();a&&r.push(a);for(let u of r)if(e.includes(u)){let d=u.length;(!i||d>i.score)&&(i={field:n,score:d})}}return i?.field}function rr(o,t){let e=Ci(o,t);if(!e)return{ok:!1,error:`Could not match a driving field in "${o}".`};let i=e.type===`boolean`?`isTrue`:`equals`,n=``;if(/\bis\s+(?:not\s+empty|provided|present|filled)\b|\bhas\s+(?:a\s+)?value\b/i.test(o))i=`isNotEmpty`;else if(/\bis\s+(?:empty|blank|missing)\b/i.test(o))i=`isEmpty`;else if(/\bis\s+false\b/i.test(o))i=`isFalse`;else if(/\bis\s+true\b/i.test(o))i=`isTrue`;else{let d=o.match(/\bbetween\s+['"]?([^\s'"]+)['"]?\s+(?:and|to|\.\.)\s+['"]?([^\s'"]+)['"]?$/i)||o.match(/\bbetween\s+['"]?(.+?\.\..+?)['"]?$/i),m=o.match(/\blength\s*(>|>=|<|<=|is\s+(?:greater|more)\s+than|is\s+less\s+than)\s*(-?\d+)\s*$/i),g=o.match(/\bmatches(?:\s+regex)?\s+\/?(.+?)\/?$/i),y=o.match(/(?:\bis\s+not\s+one\s+of\b|\bnot\s+in\b|\bis\s+one\s+of\b|\bin\b)\s*\[?(.+?)\]?$/i),_=o.match(/(?:\bstarts\s+with\b|\bends\s+with\b|\bdoes\s+not\s+contain\b|\bdoesn't\s+contain\b|\bnot\s+contains?\b)\s*['"]?(.+?)['"]?$/i);if(d)i=`between`,n=d.length>=3&&d[2]?`${d[1].trim()}..${d[2].trim()}`:d[1].trim();else if(m){let h=m[1].toLowerCase();i=h.includes(`<`)||h.includes(`less`)?`lengthLt`:`lengthGt`,n=m[2].trim()}else if(g)i=`matchesRegex`,n=g[1].trim();else if(y)i=y[0].toLowerCase().includes(`not`)?`notIn`:`in`,n=y[1].replace(/\]$/,``).trim();else if(_){let h=_[0].toLowerCase();i=h.startsWith(`starts`)?`startsWith`:h.startsWith(`ends`)?`endsWith`:`notContains`,n=_[1].trim()}else{let h=o.match(/(?:\bdoes\s+not\s+equal\b|\bis\s+not\b|!=|<>|\bequals?\b|\bis\b|>=|<=|>|<|\bcontains?\b|=)\s*['"]?(.+?)['"]?$/i);if(h){let T=h[0].toLowerCase();n=h[1].trim(),T.startsWith(`does not`)||T.startsWith(`is not`)||T.startsWith(`!=`)||T.startsWith(`<>`)?i=`notEquals`:T.startsWith(`>=`)?i=`gte`:T.startsWith(`<=`)?i=`lte`:T.startsWith(`>`)?i=`gt`:T.startsWith(`<`)?i=`lt`:T.startsWith(`contain`)?i=`contains`:i=`equals`}}}let r=n?Ci(n,t):void 0,a=r&&r.id!==e.id?`field`:`constant`,u=a===`field`?r.id:void 0;return{ok:!0,cond:{sourceFieldId:e.id,operator:i,value:a===`field`?``:n,compareMode:a,compareFieldId:u}}}function Jn(o,t){let e=o.trim();if(!e)return{ok:!1,error:`Type a rule sentence first.`};if(t.length===0)return{ok:!1,error:`Add at least one schema field first.`};let i=e,n=e,r=e.match(/^(?:when|if)\s+(.+?)(?:\s+then\s+|,\s*)(.+)$/i),a=e.match(/^(.+?)\s+(?:when|if)\s+(.+)$/i);if(r)i=r[1],n=r[2];else if(a)n=a[1],i=a[2];else return{ok:!1,error:`Include "when" or "if" — e.g. "billingCountry is required when accountType is current".`};let u=i.replace(/(\bbetween\s+\S+)\s+and\s+(\S+)/gi,`$1..$2`),d=/\s+or\s+/i.test(u),m=d?`OR`:`AND`,g=u.split(d?/\s+or\s+/i:/\s+and\s+/i).map(C=>C.trim()).filter(Boolean),y=[];for(let C of g){let S=rr(C,t);if(!S.ok)return{ok:!1,error:S.error};y.push(S.cond)}if(y.length===0)return{ok:!1,error:`Could not parse condition in "${i}".`};let _=y[0],h=Ci(n,t)??t.find(C=>C.id===_.sourceFieldId);if(!h)return{ok:!1,error:`Could not match a target field in "${n}".`};let T=`required`,V;if(/\b(?:read\s*-?\s*only|readonly)\b/i.test(n))T=`readonly`;else if(/\b(?:disabled?|locked)\b/i.test(n))T=`disabled`;else if(/\b(?:hidden|hide)\b/i.test(n))T=`hidden`;else if(/\boptional\b/i.test(n))T=`optional`;else if(/\b(?:clear|reset|empty)\b/i.test(n))T=`clearValue`;else if(/\b(?:warn(?:ing)?)\b/i.test(n))T=`warning`,V=n.replace(/^.*?\bwarn(?:ing)?\s*(?::|with)?\s*/i,``).trim()||`Check this field`;else if(/\b(?:error|fail|reject|invalid)\b/i.test(n))T=`customError`,V=n.replace(/^.*?(?:error|fail|reject|invalid)\s*(?::|with)?\s*/i,``).trim()||`Rule validation failed`;else if(/\bmin(?:imum)?\s*length\s*(?:=|is|of)?\s*(\d+)/i.test(n))T=`minLength`,V=n.match(/\bmin(?:imum)?\s*length\s*(?:=|is|of)?\s*(\d+)/i)?.[1]??`1`;else if(/\bmax(?:imum)?\s*length\s*(?:=|is|of)?\s*(\d+)/i.test(n))T=`maxLength`,V=n.match(/\bmax(?:imum)?\s*length\s*(?:=|is|of)?\s*(\d+)/i)?.[1]??`50`;else if(/\bmin(?:imum)?\s*(?:=|is|of)?\s*(-?\d+(?:\.\d+)?)/i.test(n))T=`min`,V=n.match(/\bmin(?:imum)?\s*(?:=|is|of)?\s*(-?\d+(?:\.\d+)?)/i)?.[1]??`0`;else if(/\bmax(?:imum)?\s*(?:=|is|of)?\s*(-?\d+(?:\.\d+)?)/i.test(n))T=`max`,V=n.match(/\bmax(?:imum)?\s*(?:=|is|of)?\s*(-?\d+(?:\.\d+)?)/i)?.[1]??`0`;else if(/\brequired?\b/i.test(n))T=`required`;else{let C=n.match(/(?:\bhas\s+value(?:\s+as|\s+of)?|\bset\s+(?:value\s+)?(?:to|=)|\bdefaults?\s+to|=|\bis)\s*['"]?(.+?)['"]?$/i);C&&(T=`setValue`,V=C[1].trim())}return{ok:!0,spec:l(k({sourceFieldId:_.sourceFieldId,operator:_.operator,value:_.value,compareMode:_.compareMode,compareFieldId:_.compareFieldId},y.length>1?{additionalConditions:y.slice(1),combinator:m}:{}),{effectType:T,setValue:V,targetFieldId:h.id})}}function vt(o,t,e){let i=o.nodes.reduce((V,C)=>Math.max(V,C.y),-110),n=o.nodes.length===0?28:i+138,r=[{sourceFieldId:t.sourceFieldId,operator:t.operator,value:t.value,compareMode:t.compareMode,compareFieldId:t.compareFieldId},...t.additionalConditions??[]],a=[],u=[],d=[];r.forEach((V,C)=>{let S=e();d.push(S),a.push({id:S,kind:`condition`,x:20,y:n+C*138,condition:k({fieldId:V.sourceFieldId,operator:V.operator,value:V.value},V.compareMode===`field`&&V.compareFieldId?{compareMode:`field`,compareFieldId:V.compareFieldId}:{})})});let m=e(),g=e(),y=n+Math.round((r.length-1)*138/2),_;if(r.length>1){_=e();let V=t.combinator??`AND`;a.push({id:_,kind:`group`,x:268,y,group:{combinator:V,label:`${V} (${r.length} rules)`}});for(let C of d)u.push({id:e(),fromNodeId:C,toNodeId:_});u.push({id:e(),fromNodeId:_,toNodeId:m})}else u.push({id:e(),fromNodeId:d[0],toNodeId:m});let h=[`setValue`,`min`,`max`,`minLength`,`maxLength`,`pattern`,`customError`,`warning`].includes(t.effectType),T=t.elseEffectType?[`setValue`,`min`,`max`,`minLength`,`maxLength`,`pattern`,`customError`,`warning`].includes(t.elseEffectType):!1;return a.push({id:m,kind:`effect`,x:516,y,effect:k(k(k(l(k({effectType:t.effectType},h?{setValue:t.setValue??``}:{}),{message:t.effectType===`customError`?t.message||t.setValue||`Rule failed`:t.effectType===`warning`?t.message||t.setValue||`Check value`:t.message??``,enabled:!0,priority:100}),t.elseEffectType?{elseEffectType:t.elseEffectType}:{}),t.elseEffectType&&T?{elseSetValue:t.elseSetValue??``}:{}),t.elseMessage?{elseMessage:t.elseMessage}:{})}),a.push({id:g,kind:`target`,x:764,y,target:{fieldId:t.targetFieldId}}),u.push({id:e(),fromNodeId:m,toNodeId:g}),{doc:l(k({},o),{nodes:[...o.nodes,...a],edges:[...o.edges,...u]}),ids:k({conditionId:d[0],effectId:m,targetId:g},_?{groupId:_}:{})}}function Qn(o,t,e){let i=new Map(o.nodes.map(m=>[m.id,m]));if(!i.has(t))return{doc:o};let n=/* @__PURE__ */ new Set([t]),r=[t];for(;r.length>0;){let m=r.shift();for(let g of o.edges)g.toNodeId===m&&!n.has(g.fromNodeId)&&(n.add(g.fromNodeId),r.push(g.fromNodeId))}for(let m of o.edges)m.fromNodeId===t&&n.add(m.toNodeId);let a=/* @__PURE__ */ new Map,u=[];for(let m of n){let g=i.get(m);if(!g)continue;let y=e();a.set(m,y),u.push(l(k({},JSON.parse(JSON.stringify(g))),{id:y,y:g.y+138}))}let d=[];for(let m of o.edges)if(n.has(m.fromNodeId)&&n.has(m.toNodeId)){let g=a.get(m.fromNodeId),y=a.get(m.toNodeId);g&&y&&d.push({id:e(),fromNodeId:g,toNodeId:y})}return{doc:l(k({},o),{nodes:[...o.nodes,...u],edges:[...o.edges,...d]}),clonedEffectId:a.get(t)}}function qn(o){let t=Je(o),e=new Map(o.nodes.map(n=>[n.id,n])),i=/* @__PURE__ */ new Map;for(let n of t){let r=e.get(n.effectNodeId),a=`${n.effectNodeId}__${n.targetNodeId}`;i.set(a,{key:a,targetFieldId:n.targetFieldId,targetLabel:n.targetFieldLabel,effectType:n.effectType,setValue:r?.effect?.setValue??``,conditionText:n.conditionText,enabled:r?.effect?.enabled!==!1,priority:r?.effect?.priority??100,message:r?.effect?.message??``,sentence:n.sentence})}return i}function Zn(o,t){let e=[],i=new Map(o.fields.map(d=>[d.id,d])),n=new Map(t.fields.map(d=>[d.id,d]));for(let[d,m]of n){let g=i.get(d);if(!g){e.push({id:`fld-add-${d}`,scope:`field`,changeType:`added`,severity:m.required?`breaking`:`non-breaking`,target:d,title:`Added field "${m.label}"${m.required?` (required)`:``}`,detail:m.required?`New required field "${d}" (${m.type}) will reject older payloads that omit it.`:`New optional field "${d}" (${m.type}) added to schema.`});continue}g.type!==m.type&&e.push({id:`fld-type-${d}`,scope:`field`,changeType:`modified`,severity:`breaking`,target:d,title:`Changed type of "${m.label}": ${g.type} -> ${m.type}`,detail:`Field "${d}" type changed from ${g.type} to ${m.type}.`}),!g.required&&m.required?e.push({id:`fld-req-on-${d}`,scope:`field`,changeType:`modified`,severity:`breaking`,target:d,title:`"${m.label}" became baseline required`,detail:`Baseline required toggled from false to true on "${d}".`}):g.required&&!m.required&&e.push({id:`fld-req-off-${d}`,scope:`field`,changeType:`modified`,severity:`non-breaking`,target:d,title:`"${m.label}" became optional`,detail:`Baseline required relaxed from true to false on "${d}".`})}for(let[d,m]of i)n.has(d)||e.push({id:`fld-rem-${d}`,scope:`field`,changeType:`removed`,severity:`breaking`,target:d,title:`Removed field "${m.label}"`,detail:`Field "${d}" existed in baseline schema and was removed.`});let r=qn(o),a=qn(t),u=/* @__PURE__ */ new Set([`required`,`min`,`max`,`minLength`,`maxLength`,`pattern`,`customError`]);for(let[d,m]of a){let g=r.get(d);if(!g){let h=m.enabled&&u.has(m.effectType);e.push({id:`rule-add-${d}`,scope:`rule`,changeType:`added`,severity:h?`breaking`:`non-breaking`,target:m.targetFieldId,title:`Added ${m.effectType} rule on "${m.targetLabel}"`,detail:m.sentence});continue}let y=[],_=!1;g.conditionText!==m.conditionText&&(y.push(`Condition: "${g.conditionText}" -> "${m.conditionText}"`),_=!0),g.targetFieldId!==m.targetFieldId&&(y.push(`Target: ${g.targetFieldId} -> ${m.targetFieldId}`),_=!0),g.effectType!==m.effectType&&(y.push(`Effect: ${g.effectType} -> ${m.effectType}`),_=!0),g.setValue!==m.setValue&&(y.push(`Value/Constraint: "${g.setValue}" -> "${m.setValue}"`),(m.effectType===`min`&&Number(m.setValue)>Number(g.setValue)||m.effectType===`max`&&Number(m.setValue)<Number(g.setValue)||m.effectType===`pattern`||m.effectType===`customError`)&&(_=!0)),g.enabled!==m.enabled&&(y.push(`Enabled: ${g.enabled} -> ${m.enabled}`),m.enabled&&u.has(m.effectType)&&(_=!0)),g.priority!==m.priority&&y.push(`Priority: ${g.priority} -> ${m.priority}`),g.message!==m.message&&m.effectType===`customError`&&y.push(`Message: "${g.message}" -> "${m.message}"`),y.length>0&&e.push({id:`rule-mod-${d}`,scope:`rule`,changeType:`modified`,severity:_?`breaking`:`info`,target:m.targetFieldId,title:`Modified ${m.effectType} rule on "${m.targetLabel}"`,detail:y.join(` | `)})}for(let[d,m]of r)a.has(d)||e.push({id:`rule-rem-${d}`,scope:`rule`,changeType:`removed`,severity:m.enabled&&u.has(m.effectType)?`non-breaking`:`info`,target:m.targetFieldId,title:`Removed ${m.effectType} rule from "${m.targetLabel}"`,detail:m.sentence});return{baseName:o.name,targetName:t.name,breakingCount:e.filter(d=>d.severity===`breaking`).length,nonBreakingCount:e.filter(d=>d.severity===`non-breaking`).length,infoCount:e.filter(d=>d.severity===`info`).length,items:e}}var ar=(o,t)=>t.id;function lr(o,t){if(o&1){let e=RE();ni(0,`input`,36),Kf(`input`,function(n){Vl$1(e);let r=LE(2);return Hl$1(r.newFieldEnumCsv.set(n.target.value))}),fc()}if(o&2){let e=LE(2);Wf(`value`,e.newFieldEnumCsv())}}function sr(o,t){if(o&1){let e=RE();ni(0,`div`,12)(1,`div`,16)(2,`input`,17),Kf(`input`,function(n){Vl$1(e);let r=LE();return Hl$1(r.newFieldName.set(n.target.value))}),fc(),ni(3,`select`,18),Kf(`change`,function(n){Vl$1(e);let r=LE();return Hl$1(r.newFieldType.set(n.target.value))}),ni(4,`option`,19),uI(5,`string`),fc(),ni(6,`option`,20),uI(7,`number`),fc(),ni(8,`option`,21),uI(9,`integer`),fc(),ni(10,`option`,22),uI(11,`decimal`),fc(),ni(12,`option`,23),uI(13,`boolean`),fc(),ni(14,`option`,24),uI(15,`enum`),fc(),ni(16,`option`,25),uI(17,`date`),fc(),ni(18,`option`,26),uI(19,`datetime`),fc(),ni(20,`option`,27),uI(21,`time`),fc(),ni(22,`option`,28),uI(23,`guid`),fc(),ni(24,`option`,29),uI(25,`array`),fc(),ni(26,`option`,30),uI(27,`object`),fc()()(),wE(28,lr,1,1,`input`,31),ni(29,`label`,32)(30,`input`,33),Kf(`change`,function(n){Vl$1(e);let r=LE();return Hl$1(r.newFieldRequired.set(n.target.checked))}),fc(),ni(31,`span`),uI(32,`Always required`),fc()(),ni(33,`div`,34)(34,`button`,35),Kf(`click`,function(){Vl$1(e);let n=LE();return Hl$1(n.submitNewField())}),uI(35,`Add to Schema`),fc(),ni(36,`button`,35),Kf(`click`,function(){Vl$1(e);let n=LE();return Hl$1(n.addOpen.set(!1))}),uI(37,`Cancel`),fc()()()}if(o&2){let e=LE();Ay(2),Wf(`value`,e.newFieldName()),Ay(),Wf(`value`,e.newFieldType()),Ay(25),TE(e.newFieldType()===`enum`?28:-1),Ay(2),Wf(`checked`,e.newFieldRequired())}}function dr(o,t){o&1&&(ni(0,`em`,42),uI(1,`*`),fc())}function cr(o,t){if(o&1){let e=RE();ni(0,`button`,56),Kf(`click`,function(){Vl$1(e);let n=LE().$implicit,r=LE();return Hl$1(r.removeField.emit(n.id))}),ni(1,`mat-icon`),uI(2,`close`),fc()()}}function ur(o,t){if(o&1&&(ni(0,`span`,47),uI(1),fc()),o&2){let e=LE().$implicit;Ay(),yc(`enum(`,e.enumValues.length,`)`)}}function fr(o,t){o&1&&(ni(0,`span`,48),uI(1,`Disabled`),fc())}function pr(o,t){o&1&&(ni(0,`span`,48),uI(1,`Read-Only`),fc())}function mr(o,t){o&1&&(ni(0,`span`,49),uI(1,`Hidden`),fc())}function _r(o,t){o&1&&(ni(0,`span`,50),uI(1,`Auto-Set`),fc())}function gr(o,t){o&1&&(ni(0,`span`,48),uI(1,`Warn`),fc())}function hr(o,t){o&1&&(ni(0,`span`,51),uI(1,`Conflict`),fc())}function yr(o,t){if(o&1){let e=RE();ni(0,`input`,60),Kf(`input`,function(n){Vl$1(e);let r=LE(3);return Hl$1(r.editEnumCsv.set(n.target.value))}),fc()}if(o&2){let e=LE(3);Wf(`value`,e.editEnumCsv())}}function vr(o,t){if(o&1){let e=RE();ni(0,`div`,52)(1,`div`,16)(2,`input`,57),Kf(`input`,function(n){Vl$1(e);let r=LE(2);return Hl$1(r.editLabel.set(n.target.value))}),fc(),ni(3,`select`,58),Kf(`change`,function(n){Vl$1(e);let r=LE(2);return Hl$1(r.editType.set(n.target.value))}),ni(4,`option`,19),uI(5,`string`),fc(),ni(6,`option`,20),uI(7,`number`),fc(),ni(8,`option`,21),uI(9,`integer`),fc(),ni(10,`option`,22),uI(11,`decimal`),fc(),ni(12,`option`,23),uI(13,`boolean`),fc(),ni(14,`option`,24),uI(15,`enum`),fc(),ni(16,`option`,25),uI(17,`date`),fc(),ni(18,`option`,26),uI(19,`datetime`),fc(),ni(20,`option`,27),uI(21,`time`),fc(),ni(22,`option`,28),uI(23,`guid`),fc(),ni(24,`option`,29),uI(25,`array`),fc(),ni(26,`option`,30),uI(27,`object`),fc()()(),wE(28,yr,1,1,`input`,59),ni(29,`label`,32)(30,`input`,33),Kf(`change`,function(n){Vl$1(e);let r=LE(2);return Hl$1(r.editRequired.set(n.target.checked))}),fc(),ni(31,`span`),uI(32,`Always required`),fc()(),ni(33,`div`,34)(34,`button`,35),Kf(`click`,function(){Vl$1(e);let n=LE().$implicit,r=LE();return Hl$1(r.saveFieldEdit(n))}),uI(35,`Save`),fc(),ni(36,`button`,35),Kf(`click`,function(){Vl$1(e);let n=LE(2);return Hl$1(n.editingFieldId.set(null))}),uI(37,`Cancel`),fc()()()}if(o&2){let e=LE(2);Ay(2),Wf(`value`,e.editLabel()),Ay(),Wf(`value`,e.editType()),Ay(25),TE(e.editType()===`enum`?28:-1),Ay(2),Wf(`checked`,e.editRequired())}}function br(o,t){if(o&1){let e=RE();ni(0,`div`,37),Kf(`dragstart`,function(n){let r=Vl$1(e).$implicit,a=LE();return Hl$1(a.onFieldDragStart(n,r))})(`contextmenu`,function(n){let r=Vl$1(e).$implicit,a=LE();return Hl$1(a.fieldContextMenu.emit({event:n,field:r}))}),ni(1,`div`,38)(2,`button`,39),Kf(`click`,function(){let n=Vl$1(e).$implicit,r=LE();return Hl$1(r.fieldSelected.emit(n.id))}),ni(3,`span`,40),uI(4),fc(),ni(5,`span`,41),uI(6),wE(7,dr,2,0,`em`,42),fc()(),ni(8,`button`,43),Kf(`click`,function(){let n=Vl$1(e).$implicit,r=LE();return Hl$1(r.startEditField(n))}),ni(9,`mat-icon`),uI(10,`edit`),fc()(),wE(11,cr,3,0,`button`,44),fc(),ni(12,`div`,45)(13,`button`,46),Kf(`click`,function(n){let r=Vl$1(e).$implicit,a=LE();return Hl$1(a.toggleRequired(r,n))}),uI(14),fc(),wE(15,ur,2,1,`span`,47),wE(16,fr,2,0,`span`,48),wE(17,pr,2,0,`span`,48),wE(18,mr,2,0,`span`,49),wE(19,_r,2,0,`span`,50),wE(20,gr,2,0,`span`,48),wE(21,hr,2,0,`span`,51),fc(),wE(22,vr,38,4,`div`,52),ni(23,`div`,53)(24,`button`,54),Kf(`click`,function(){let n=Vl$1(e).$implicit,r=LE();return Hl$1(r.addConditionForField.emit(n.id))}),uI(25,` + Condition `),fc(),ni(26,`button`,55),Kf(`click`,function(){let n=Vl$1(e).$implicit,r=LE();return Hl$1(r.addTargetForField.emit(n.id))}),uI(27,` + Target `),fc()()()}if(o&2){let e=t.$implicit,i=LE(),n=i.fieldStates()[e.id];sp(`selected`,i.selectedFieldId()===e.id)(`is-hidden`,n?.hidden)(`is-conflict`,n?.conflict),Ay(2),Gf(`title`,e.label+` (`+e.name+`)`),Ay(2),pp(e.type),Ay(),Gf(`title`,e.name),Ay(),yc(` `,e.name),Ay(),TE(n?.required??e.required?7:-1),Ay(4),TE(i.fields().length>1?11:-1),Ay(2),sp(`req`,!!e.required||!!n?.required),Wf(`title`,e.required?`Required — click to unhighlight and make optional`:n?.required?`Required by active rule — click to pin always required`:`Optional — click to mark Required`),Gf(`aria-pressed`,!!e.required)(`aria-label`,`Toggle required for `+e.name),Ay(),yc(` `,n?.required&&!e.required?`Required (Rule)`:`Required`,` `),Ay(),TE(e.enumValues?.length?15:-1),Ay(),TE(n?.disabled?16:-1),Ay(),TE(n?.readonly?17:-1),Ay(),TE(n?.hidden?18:-1),Ay(),TE(n?.hasValueOverride?19:-1),Ay(),TE(n?.warnings?.length?20:-1),Ay(),TE(n?.conflict?21:-1),Ay(),TE(i.editingFieldId()===e.id?22:-1)}}function xr(o,t){o&1&&(ni(0,`div`,15),uI(1,`No matching fields. Add a field or import JSON / Schema.`),fc())}var Wt=class o{fields=mL.required();fieldStates=mL({});selectedFieldId=mL(null);fieldSelected=gL();addConditionForField=gL();addTargetForField=gL();createField=gL();updateField=gL();removeField=gL();fieldContextMenu=gL();fieldDragStart=gL();filterQuery=zn$1(``);sortMode=zn$1(`schema`);addOpen=zn$1(!1);newFieldName=zn$1(``);newFieldType=zn$1(`string`);newFieldEnumCsv=zn$1(``);newFieldRequired=zn$1(!1);editingFieldId=zn$1(null);editLabel=zn$1(``);editType=zn$1(`string`);editEnumCsv=zn$1(``);editRequired=zn$1(!1);filteredFields=HI(()=>{let t=this.filterQuery().trim().toLowerCase(),e=this.fields(),i=t?e.filter(a=>a.name.toLowerCase().includes(t)||a.label.toLowerCase().includes(t)||a.type.toLowerCase().includes(t)):e,n=this.sortMode();if(n===`schema`)return i;let r=this.fieldStates();return[...i].sort((a,u)=>{if(n===`asc`)return a.name.localeCompare(u.name);if(n===`desc`)return u.name.localeCompare(a.name);if(n===`type`)return a.type.localeCompare(u.type)||a.name.localeCompare(u.name);let d=+!!(r[a.id]?.required??a.required);return+!!(r[u.id]?.required??u.required)-d||a.name.localeCompare(u.name)})});toggleRequired(t,e){e?.stopPropagation(),this.fieldSelected.emit(t.id),this.updateField.emit(l(k({},t),{required:!t.required}))}onFieldDragStart(t,e){this.fieldDragStart.emit(e),t.dataTransfer&&(t.dataTransfer.setData(`application/x-vr-field`,e.id),t.dataTransfer.setData(`text/plain`,e.id),t.dataTransfer.effectAllowed=`copy`)}submitNewField(){let t=this.newFieldName().trim();if(!t)return;let e=t.replace(/\s+/g,`_`),i=this.newFieldType(),n=i===`enum`?this.newFieldEnumCsv().split(`,`).map(r=>r.trim()).filter(Boolean):void 0;this.createField.emit({id:e,name:e,label:pe(e),type:i,required:this.newFieldRequired(),enumValues:n&&n.length>0?n:i===`enum`?[`optionA`,`optionB`]:void 0,defaultValue:i===`boolean`?!1:i===`number`||i===`integer`||i===`decimal`?0:i===`array`?[]:i===`object`?{}:n?.[0]??``}),this.newFieldName.set(``),this.newFieldEnumCsv.set(``),this.newFieldRequired.set(!1),this.addOpen.set(!1)}startEditField(t){if(this.editingFieldId()===t.id){this.editingFieldId.set(null);return}this.editingFieldId.set(t.id),this.editLabel.set(t.label),this.editType.set(t.type),this.editEnumCsv.set(t.enumValues?.join(`, `)??``),this.editRequired.set(!!t.required)}saveFieldEdit(t){let e=this.editType(),i=e===`enum`?this.editEnumCsv().split(`,`).map(n=>n.trim()).filter(Boolean):void 0;this.updateField.emit(l(k({},t),{label:this.editLabel().trim()||t.label,type:e,required:this.editRequired(),enumValues:i&&i.length>0?i:e===`enum`?[`optionA`,`optionB`]:void 0,defaultValue:e===`boolean`?t.defaultValue===!0||t.defaultValue===`true`:e===`number`||e===`integer`||e===`decimal`?typeof t.defaultValue==`number`?t.defaultValue:0:i?.[0]??(typeof t.defaultValue==`string`?t.defaultValue:``)})),this.editingFieldId.set(null)}static ɵfac=function(e){return new(e||o)};static ɵcmp=eE({type:o,selectors:[[`app-schema-field-panel`]],inputs:{fields:[1,`fields`],fieldStates:[1,`fieldStates`],selectedFieldId:[1,`selectedFieldId`]},outputs:{fieldSelected:`fieldSelected`,addConditionForField:`addConditionForField`,addTargetForField:`addTargetForField`,createField:`createField`,updateField:`updateField`,removeField:`removeField`,fieldContextMenu:`fieldContextMenu`,fieldDragStart:`fieldDragStart`},decls:27,vars:11,consts:[[1,`sfp-panel`],[1,`sfp-search-row`],[`type`,`search`,`placeholder`,`Filter fields…`,`aria-label`,`Filter schema fields`,1,`sfp-search-input`,3,`input`,`value`],[`type`,`button`,`aria-label`,`Add custom field`,`title`,`Add a new schema field`,1,`sfp-action-btn`,3,`click`],[1,`sfp-sort-row`],[1,`sfp-sort-count`],[`aria-label`,`Sort schema fields`,`title`,`Sort schema fields`,1,`sfp-sort-select`,3,`change`,`value`],[`value`,`schema`,3,`selected`],[`value`,`asc`,3,`selected`],[`value`,`desc`,3,`selected`],[`value`,`type`,3,`selected`],[`value`,`required`,3,`selected`],[1,`sfp-add-drawer`],[1,`sfp-list`],[`draggable`,`true`,`title`,`Drag onto canvas to create a Condition or Target, or right-click for actions`,1,`sfp-row`,3,`selected`,`is-hidden`,`is-conflict`],[1,`sfp-empty`],[1,`sfp-add-grid`],[`type`,`text`,`placeholder`,`fieldName or items[*].qty`,`aria-label`,`New field name`,3,`input`,`value`],[`aria-label`,`New field type`,3,`change`,`value`],[`value`,`string`],[`value`,`number`],[`value`,`integer`],[`value`,`decimal`],[`value`,`boolean`],[`value`,`enum`],[`value`,`date`],[`value`,`datetime`],[`value`,`time`],[`value`,`guid`],[`value`,`array`],[`value`,`object`],[`type`,`text`,`placeholder`,`Enum choices: basic, pro, enterprise`,`aria-label`,`Enum values comma separated`,1,`sfp-search-input`,3,`value`],[1,`sfp-check-line`],[`type`,`checkbox`,3,`change`,`checked`],[1,`sfp-add-actions`],[`type`,`button`,1,`sfp-action-btn`,3,`click`],[`type`,`text`,`placeholder`,`Enum choices: basic, pro, enterprise`,`aria-label`,`Enum values comma separated`,1,`sfp-search-input`,3,`input`,`value`],[`draggable`,`true`,`title`,`Drag onto canvas to create a Condition or Target, or right-click for actions`,1,`sfp-row`,3,`dragstart`,`contextmenu`],[1,`sfp-row-head`],[`type`,`button`,1,`sfp-select-btn`,3,`click`],[1,`sfp-type-badge`],[1,`sfp-name`],[1,`sfp-req-star`],[`type`,`button`,`aria-label`,`Edit field`,`title`,`Edit field label, type & enum choices`,1,`sfp-action-btn`,`sfp-icon-btn`,3,`click`],[`type`,`button`,`aria-label`,`Remove field`,`title`,`Remove field from schema`,1,`sfp-action-btn`,`sfp-icon-btn`,`danger`],[1,`sfp-badges`],[`type`,`button`,1,`sfp-chip`,`sfp-req-btn`,3,`click`,`title`],[1,`sfp-chip`],[1,`sfp-chip`,`dis`],[1,`sfp-chip`,`hid`],[1,`sfp-chip`,`req`],[1,`sfp-chip`,`conflict`],[1,`sfp-edit-box`],[1,`sfp-row-actions`],[`type`,`button`,`title`,`Add Condition block driven by this field`,1,`sfp-action-btn`,3,`click`],[`type`,`button`,`title`,`Add Target block affected by rules`,1,`sfp-action-btn`,3,`click`],[`type`,`button`,`aria-label`,`Remove field`,`title`,`Remove field from schema`,1,`sfp-action-btn`,`sfp-icon-btn`,`danger`,3,`click`],[`type`,`text`,`placeholder`,`Display label`,`aria-label`,`Edit field label`,3,`input`,`value`],[`aria-label`,`Edit field type`,3,`change`,`value`],[`type`,`text`,`placeholder`,`current, saving, business`,`aria-label`,`Edit enum values comma separated`,1,`sfp-search-input`,3,`value`],[`type`,`text`,`placeholder`,`current, saving, business`,`aria-label`,`Edit enum values comma separated`,1,`sfp-search-input`,3,`input`,`value`]],template:function(e,i){e&1&&(ni(0,`div`,0)(1,`div`,1)(2,`input`,2),Kf(`input`,function(r){return i.filterQuery.set(r.target.value)}),fc(),ni(3,`button`,3),Kf(`click`,function(){return i.addOpen.set(!i.addOpen())}),ni(4,`mat-icon`),uI(5,`add`),fc(),ni(6,`span`),uI(7,`Field`),fc()()(),ni(8,`div`,4)(9,`span`,5),uI(10),fc(),ni(11,`select`,6),Kf(`change`,function(r){return i.sortMode.set(r.target.value)}),ni(12,`option`,7),uI(13,`Sort: Schema`),fc(),ni(14,`option`,8),uI(15,`Sort: A → Z`),fc(),ni(16,`option`,9),uI(17,`Sort: Z → A`),fc(),ni(18,`option`,10),uI(19,`Sort: Type`),fc(),ni(20,`option`,11),uI(21,`Sort: Required first`),fc()()(),wE(22,sr,38,4,`div`,12),ni(23,`div`,13),NE(24,br,28,26,`div`,14,ar,!1,xr,2,0,`div`,15),fc()()),e&2&&(Ay(2),Wf(`value`,i.filterQuery()),Ay(8),hp(``,i.filteredFields().length,`/`,i.fields().length,` fields`),Ay(),Wf(`value`,i.sortMode()),Ay(),Wf(`selected`,i.sortMode()===`schema`),Ay(2),Wf(`selected`,i.sortMode()===`asc`),Ay(2),Wf(`selected`,i.sortMode()===`desc`),Ay(2),Wf(`selected`,i.sortMode()===`type`),Ay(2),Wf(`selected`,i.sortMode()===`required`),Ay(2),TE(i.addOpen()?22:-1),Ay(2),xE(i.filteredFields()))},dependencies:[Ke$1,Ye],styles:[`[_nghost-%COMP%]{display:flex;flex-direction:column;min-height:0;height:100%}.sfp-panel[_ngcontent-%COMP%]{display:flex;flex-direction:column;height:100%;min-height:0;background:var(--%NS%dt-surface)}.sfp-search-row[_ngcontent-%COMP%]{display:flex;align-items:center;gap:6px;padding:8px 10px 6px;background:var(--%NS%dt-surface-header)}.sfp-sort-row[_ngcontent-%COMP%]{display:flex;align-items:center;justify-content:space-between;gap:6px;padding:0 10px 7px;border-bottom:1px solid var(--%NS%dt-border);background:var(--%NS%dt-surface-header)}.sfp-sort-count[_ngcontent-%COMP%]{font-size:var(--%NS%dt-font-xs);color:var(--%NS%dt-text-muted);font-weight:600}.sfp-sort-select[_ngcontent-%COMP%]{min-height:24px;max-width:132px;padding:2px 6px;border-radius:var(--%NS%dt-radius-pill);border:1px solid var(--%NS%dt-border);background:var(--%NS%dt-surface-2);color:var(--%NS%dt-text);font-family:var(--%NS%dt-font);font-size:var(--%NS%dt-font-xs);font-weight:600}.sfp-search-input[_ngcontent-%COMP%]{flex:1 1 auto;min-width:0;min-height:30px;padding:4px 10px;border-radius:var(--%NS%dt-radius-pill);border:1px solid var(--%NS%dt-border);background:var(--%NS%dt-surface-2);color:var(--%NS%dt-text);font-family:var(--%NS%dt-font);font-size:var(--%NS%dt-font-xs)}.sfp-search-input[_ngcontent-%COMP%]:focus{outline:none;border-color:var(--%NS%dt-accent)}.sfp-add-drawer[_ngcontent-%COMP%]{display:flex;flex-direction:column;gap:6px;padding:8px 10px;border-bottom:1px solid var(--%NS%dt-border);background:var(--%NS%dt-surface-2)}.sfp-add-grid[_ngcontent-%COMP%]{display:grid;grid-template-columns:1fr 100px;gap:6px}.sfp-add-grid[_ngcontent-%COMP%]   input[_ngcontent-%COMP%], .sfp-add-grid[_ngcontent-%COMP%]   select[_ngcontent-%COMP%]{min-width:0;min-height:30px;padding:4px 8px;border-radius:var(--%NS%dt-radius-sm);border:1px solid var(--%NS%dt-border);background:var(--%NS%dt-surface);color:var(--%NS%dt-text);font-family:var(--%NS%dt-font);font-size:var(--%NS%dt-font-xs)}.sfp-add-actions[_ngcontent-%COMP%]{display:flex;align-items:center;gap:6px;flex-wrap:wrap}.sfp-edit-box[_ngcontent-%COMP%]{display:flex;flex-direction:column;gap:6px;padding:8px;border-radius:var(--%NS%dt-radius-sm);border:1px solid var(--%NS%dt-border);background:var(--%NS%dt-surface-2)}.sfp-check-line[_ngcontent-%COMP%]{display:inline-flex;align-items:center;gap:6px;font-size:var(--%NS%dt-font-xs);color:var(--%NS%dt-text);cursor:pointer}.sfp-list[_ngcontent-%COMP%]{flex:1 1 auto;min-height:0;overflow-y:auto;padding:6px;display:flex;flex-direction:column;gap:6px;background:var(--%NS%dt-surface-2)}.sfp-row[_ngcontent-%COMP%]{display:flex;flex-direction:column;gap:6px;padding:8px 10px;border-radius:var(--%NS%dt-radius-md);border:1px solid var(--%NS%dt-border);background:var(--%NS%dt-surface);color:var(--%NS%dt-text)}.sfp-row.selected[_ngcontent-%COMP%]{border-color:var(--%NS%dt-accent);box-shadow:0 0 0 1px var(--%NS%dt-focus-ring)}.sfp-row.is-hidden[_ngcontent-%COMP%]{border-style:dashed;background:var(--%NS%dt-surface-header)}.sfp-row.is-conflict[_ngcontent-%COMP%]{border-color:var(--%NS%dt-error)}.sfp-row-head[_ngcontent-%COMP%]{display:flex;align-items:center;gap:6px;min-width:0}.sfp-select-btn[_ngcontent-%COMP%]{flex:1 1 auto;min-width:0;overflow:hidden;display:flex;align-items:center;gap:6px;padding:0;border:0;background:transparent;color:inherit;font:inherit;text-align:left;cursor:pointer}@media(max-width:760px){.sfp-select-btn[_ngcontent-%COMP%]{min-height:var(--%NS%dt-touch-min)}}.sfp-type-badge[_ngcontent-%COMP%]{font-size:var(--%NS%dt-font-xs);font-weight:700;padding:1px 5px;border-radius:var(--%NS%dt-radius-xs);font-family:var(--%NS%dt-code-font);background:var(--%NS%dt-surface-2);border:1px solid var(--%NS%dt-border);color:var(--%NS%dt-text);flex-shrink:0}.sfp-name[_ngcontent-%COMP%]{flex:1 1 auto;min-width:40px;font-size:var(--%NS%dt-font-xs);font-weight:600;font-family:var(--%NS%dt-code-font);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.sfp-req-star[_ngcontent-%COMP%]{color:var(--%NS%dt-diagram-req-star);font-style:normal;font-weight:700;margin-left:2px}.sfp-badges[_ngcontent-%COMP%]{display:flex;align-items:center;flex-wrap:wrap;gap:4px}.sfp-chip[_ngcontent-%COMP%]{font-size:var(--%NS%dt-font-xs);font-weight:700;padding:1px 6px;border-radius:var(--%NS%dt-radius-pill);border:1px solid var(--%NS%dt-border);background:var(--%NS%dt-surface-2);color:var(--%NS%dt-text-muted)}.sfp-chip.req[_ngcontent-%COMP%]{border-color:var(--%NS%dt-accent-border);background:var(--%NS%dt-accent-soft);color:var(--%NS%dt-accent-text)}.sfp-chip.dis[_ngcontent-%COMP%]{border-color:var(--%NS%dt-warning-border);background:var(--%NS%dt-warning-bg);color:var(--%NS%dt-warning)}.sfp-chip.hid[_ngcontent-%COMP%]{border-color:var(--%NS%dt-border-strong);background:var(--%NS%dt-surface-header);color:var(--%NS%dt-text-muted)}.sfp-chip.conflict[_ngcontent-%COMP%]{border-color:var(--%NS%dt-error-border);background:var(--%NS%dt-error-bg);color:var(--%NS%dt-error)}.sfp-row-actions[_ngcontent-%COMP%]{display:flex;align-items:center;flex-wrap:wrap;gap:4px}.sfp-action-btn[_ngcontent-%COMP%]{display:inline-flex;align-items:center;gap:3px;flex-shrink:0;min-height:24px;padding:2px 8px;border-radius:var(--%NS%dt-radius-pill);border:1px solid var(--%NS%dt-border);background:var(--%NS%dt-surface-2);color:var(--%NS%dt-text);font-family:var(--%NS%dt-font);font-size:var(--%NS%dt-font-xs);font-weight:600;cursor:pointer}.sfp-action-btn.sfp-icon-btn[_ngcontent-%COMP%]{width:24px;height:24px;padding:0;justify-content:center}.sfp-action-btn[_ngcontent-%COMP%]   mat-icon[_ngcontent-%COMP%]{font-size:14px;width:14px;height:14px}.sfp-action-btn[_ngcontent-%COMP%]:hover{border-color:var(--%NS%dt-accent-border);background:var(--%NS%dt-accent-soft);color:var(--%NS%dt-accent-text)}.sfp-action-btn.danger[_ngcontent-%COMP%]:hover{border-color:var(--%NS%dt-error-border);background:var(--%NS%dt-error-bg);color:var(--%NS%dt-error)}@media(max-width:760px){.sfp-action-btn[_ngcontent-%COMP%]{min-height:var(--%NS%dt-touch-min)}.sfp-action-btn.sfp-icon-btn[_ngcontent-%COMP%]{min-width:var(--%NS%dt-touch-min)}}.sfp-req-btn[_ngcontent-%COMP%]{font-family:var(--%NS%dt-font);cursor:pointer;transition:background .15s ease,border-color .15s ease,color .15s ease}.sfp-req-btn[_ngcontent-%COMP%]:hover:not(.req){border-color:var(--%NS%dt-border-strong);color:var(--%NS%dt-text)}@media(max-width:760px){.sfp-req-btn[_ngcontent-%COMP%]{min-height:var(--%NS%dt-touch-min)}}.sfp-empty[_ngcontent-%COMP%]{padding:20px 12px;text-align:center;font-size:var(--%NS%dt-font-xs);color:var(--%NS%dt-text-muted)}`]})};function A(o){return`'${(o??``).replace(/'/g,`''`)}'`}function Qe(o){return o.toLowerCase().replace(/[^a-z0-9]+/g,`-`).replace(/^-+|-+$/g,``)||`validation-rule-set`}function wi(o,t,e=/* @__PURE__ */ new Set){if(e.has(o))return{kind:`unwired`};let i=new Set(e);i.add(o);let n=t.nodes.find(u=>u.id===o);if(!n)return{kind:`unwired`};if(n.kind===`condition`&&n.condition)return k({kind:`condition`,fieldId:n.condition.fieldId,operator:n.condition.operator,value:n.condition.value},n.condition.compareMode===`field`&&n.condition.compareFieldId?{compareMode:`field`,compareFieldId:n.condition.compareFieldId}:{});let a=t.edges.filter(u=>u.toNodeId===o).map(u=>u.fromNodeId).map(u=>wi(u,t,i));return n.kind===`group`&&n.group?{kind:`group`,combinator:n.group.combinator,negate:!!n.group.negate,children:a}:a.length===1?a[0]:{kind:`group`,combinator:`OR`,negate:!1,children:a}}var Ht=/* @__PURE__ */ new Set([`setValue`,`min`,`max`,`minLength`,`maxLength`,`pattern`,`customError`,`warning`]);function Cr(o){let t=new Map(o.nodes.map(n=>[n.id,n])),e=new Map(o.fields.map(n=>[n.id,n])),i=[];for(let n of o.edges){let r=t.get(n.fromNodeId),a=t.get(n.toNodeId);if(!r||r.kind!==`effect`||!r.effect||!a||a.kind!==`target`||!a.target)continue;let u=wi(r.id,o),d=$e(r.id,o),m=e.get(a.target.fieldId)?.label??a.target.fieldId,g=r.effect.effectType,y=Ht.has(g)?r.effect.setValue??``:g===`clearValue`?``:null,_=r.effect.elseEffectType??null,h=_&&Ht.has(_)?r.effect.elseSetValue??``:_===`clearValue`?``:null,T=r.effect.elseMessage??null,V=typeof r.effect.priority==`number`&&Number.isFinite(r.effect.priority)?Math.round(r.effect.priority):100,C=r.effect.enabled!==!1;i.push({compiledId:`${r.id}__${a.id}`,targetFieldId:a.target.fieldId,effectType:g,effectValue:y,elseEffectType:_,elseEffectValue:h,elseEffectMessage:T,conditionExprJson:JSON.stringify(u),englishSummary:`When ${d} -> ${g}${y!==null?` (${y})`:``} ${m}`,effectMessage:r.effect.message??``,priority:V,isActive:C})}return i.sort((n,r)=>n.priority-r.priority||n.compiledId.localeCompare(r.compiledId)),i}function io(o){return o===`sqlserver`?`-- ============================================================================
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
END;`:o===`postgresql`?`-- ============================================================================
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
);`}function no(o,t,e){let i=A(e),n=A(JSON.stringify(o.fields)),r=o.scenarios?.length?A(JSON.stringify(o.scenarios)):`NULL`,a=Cr(o),u=o.nodes.map(_=>{let h=_.condition?.fieldId??_.target?.fieldId??null,T=_.condition?.operator??null,V=_.condition?_.condition.value:null,C=_.condition?.compareMode??(_.kind===`condition`?`constant`:null),S=_.condition?.compareMode===`field`?_.condition.compareFieldId??null:null,E=_.group?.combinator??null,U=_.group?.negate?1:0,k=_.effect?.effectType??null,O=k&&Ht.has(k)?_.effect.setValue??``:k===`clearValue`?``:null,q=_.effect?.message??null,G=_.effect?.elseEffectType??null,R=G&&Ht.has(G)?_.effect.elseSetValue??``:G===`clearValue`?``:null,z=_.effect?.elseMessage??null,j=_.effect?.enabled===!1?0:1,Q=typeof _.effect?.priority==`number`?Math.round(_.effect.priority):100,K=_.effect?.onlyIfEmpty?1:0,D=_.effect?.resetOnFalse?1:0,B=_.group?.label??null;return{id:_.id,kind:_.kind,fieldId:h,op:T,val:V,compareMode:C,compareFieldId:S,comb:E,neg:U,effType:k,effVal:O,effMsg:q,elseEffType:G,elseEffVal:R,elseEffMsg:z,isEnabled:j,priority:Q,onlyIfEmpty:K,resetOnFalse:D,label:B,x:Math.round(_.x),y:Math.round(_.y)}});if(t===`sqlserver`){let _=u.map(C=>A(C.id)).join(`, `),h=o.edges.map(C=>A(C.id)).join(`, `),T=a.map(C=>A(C.compiledId)).join(`, `),V=[`-- ============================================================================`,`-- Dynamic Save / Update Query (INSERT + UPDATE via MERGE) for: ${o.name}`,`-- Nodes: ${o.nodes.length} | Wires: ${o.edges.length} | Compiled Rules: ${a.length}`,`-- ============================================================================`,`BEGIN TRANSACTION;`,``,`-- 1. Insert or update rule set metadata`,`MERGE INTO dbo.vr_rule_sets AS target`,`USING (VALUES (${i}, ${A(o.name)}, ${o.version}, ${n}, ${r})) AS src (rule_set_key, name, version, schema_fields_json, scenarios_json)`,`ON target.rule_set_key = src.rule_set_key`,`WHEN MATCHED THEN`,`  UPDATE SET name = src.name, version = target.version + 1, schema_fields_json = src.schema_fields_json, scenarios_json = src.scenarios_json, updated_at = SYSUTCDATETIME()`,`WHEN NOT MATCHED THEN`,`  INSERT (rule_set_key, name, version, schema_fields_json, scenarios_json) VALUES (src.rule_set_key, src.name, src.version, src.schema_fields_json, src.scenarios_json);`,``,`-- 2. Remove deleted edges / blocks / compiled rules for this rule set`,o.edges.length?`DELETE FROM dbo.vr_rule_edges WHERE rule_set_key = ${i} AND edge_id NOT IN (${h});`:`DELETE FROM dbo.vr_rule_edges WHERE rule_set_key = ${i};`,u.length?`DELETE FROM dbo.vr_rule_blocks WHERE rule_set_key = ${i} AND block_id NOT IN (${_});`:`DELETE FROM dbo.vr_rule_blocks WHERE rule_set_key = ${i};`,a.length?`DELETE FROM dbo.vr_compiled_rules WHERE rule_set_key = ${i} AND compiled_rule_id NOT IN (${T});`:`DELETE FROM dbo.vr_compiled_rules WHERE rule_set_key = ${i};`];if(u.length>0){V.push(``,`-- 3. Upsert visual blocks (Condition / Group / Effect / Target)`);let C=u.map(S=>`  (${i}, ${A(S.id)}, ${A(S.kind)}, ${S.fieldId?A(S.fieldId):`NULL`}, ${S.op?A(S.op):`NULL`}, ${S.val!==null?A(S.val):`NULL`}, ${S.compareMode?A(S.compareMode):`NULL`}, ${S.compareFieldId?A(S.compareFieldId):`NULL`}, ${S.comb?A(S.comb):`NULL`}, ${S.neg}, ${S.effType?A(S.effType):`NULL`}, ${S.effVal!==null?A(S.effVal):`NULL`}, ${S.effMsg?A(S.effMsg):`NULL`}, ${S.elseEffType?A(S.elseEffType):`NULL`}, ${S.elseEffVal!==null?A(S.elseEffVal):`NULL`}, ${S.elseEffMsg?A(S.elseEffMsg):`NULL`}, ${S.isEnabled}, ${S.priority}, ${S.onlyIfEmpty}, ${S.resetOnFalse}, ${S.label?A(S.label):`NULL`}, ${S.x}, ${S.y})`).join(`,
`);V.push(`MERGE INTO dbo.vr_rule_blocks AS target`,`USING (VALUES
${C}
) AS src (rule_set_key, block_id, block_kind, field_id, operator, compare_value, compare_mode, compare_field_id, combinator, negate_flag, effect_type, effect_value, effect_message, else_effect_type, else_effect_value, else_effect_message, is_enabled, priority, only_if_empty, reset_on_false, label, pos_x, pos_y)`,`ON target.rule_set_key = src.rule_set_key AND target.block_id = src.block_id`,`WHEN MATCHED THEN`,`  UPDATE SET block_kind = src.block_kind, field_id = src.field_id, operator = src.operator, compare_value = src.compare_value, compare_mode = src.compare_mode, compare_field_id = src.compare_field_id, combinator = src.combinator, negate_flag = src.negate_flag, effect_type = src.effect_type, effect_value = src.effect_value, effect_message = src.effect_message, else_effect_type = src.else_effect_type, else_effect_value = src.else_effect_value, else_effect_message = src.else_effect_message, is_enabled = src.is_enabled, priority = src.priority, only_if_empty = src.only_if_empty, reset_on_false = src.reset_on_false, label = src.label, pos_x = src.pos_x, pos_y = src.pos_y`,`WHEN NOT MATCHED THEN`,`  INSERT (rule_set_key, block_id, block_kind, field_id, operator, compare_value, compare_mode, compare_field_id, combinator, negate_flag, effect_type, effect_value, effect_message, else_effect_type, else_effect_value, else_effect_message, is_enabled, priority, only_if_empty, reset_on_false, label, pos_x, pos_y)`,`  VALUES (src.rule_set_key, src.block_id, src.block_kind, src.field_id, src.operator, src.compare_value, src.compare_mode, src.compare_field_id, src.combinator, src.negate_flag, src.effect_type, src.effect_value, src.effect_message, src.else_effect_type, src.else_effect_value, src.else_effect_message, src.is_enabled, src.priority, src.only_if_empty, src.reset_on_false, src.label, src.pos_x, src.pos_y);`)}if(o.edges.length>0){V.push(``,`-- 4. Upsert block connection wires`);let C=o.edges.map(S=>`  (${i}, ${A(S.id)}, ${A(S.fromNodeId)}, ${A(S.toNodeId)})`).join(`,
`);V.push(`MERGE INTO dbo.vr_rule_edges AS target`,`USING (VALUES
${C}
) AS src (rule_set_key, edge_id, from_block_id, to_block_id)`,`ON target.rule_set_key = src.rule_set_key AND target.edge_id = src.edge_id`,`WHEN MATCHED THEN`,`  UPDATE SET from_block_id = src.from_block_id, to_block_id = src.to_block_id`,`WHEN NOT MATCHED THEN`,`  INSERT (rule_set_key, edge_id, from_block_id, to_block_id) VALUES (src.rule_set_key, src.edge_id, src.from_block_id, src.to_block_id);`)}if(a.length>0){V.push(``,`-- 5. Upsert compiled runtime rules (for fast API/backend lookup)`);let C=a.map(S=>`  (${i}, ${A(S.compiledId)}, ${A(S.targetFieldId)}, ${A(S.effectType)}, ${S.effectValue!==null?A(S.effectValue):`NULL`}, ${A(S.conditionExprJson)}, ${A(S.englishSummary)}, ${S.effectMessage?A(S.effectMessage):`NULL`}, ${S.priority}, ${S.isActive?1:0})`).join(`,
`);V.push(`MERGE INTO dbo.vr_compiled_rules AS target`,`USING (VALUES
${C}
) AS src (rule_set_key, compiled_rule_id, target_field_id, effect_type, effect_value, condition_expr_json, english_summary, effect_message, priority, is_active)`,`ON target.rule_set_key = src.rule_set_key AND target.compiled_rule_id = src.compiled_rule_id`,`WHEN MATCHED THEN`,`  UPDATE SET target_field_id = src.target_field_id, effect_type = src.effect_type, effect_value = src.effect_value, condition_expr_json = src.condition_expr_json, english_summary = src.english_summary, effect_message = src.effect_message, priority = src.priority, is_active = src.is_active`,`WHEN NOT MATCHED THEN`,`  INSERT (rule_set_key, compiled_rule_id, target_field_id, effect_type, effect_value, condition_expr_json, english_summary, effect_message, priority, is_active)`,`  VALUES (src.rule_set_key, src.compiled_rule_id, src.target_field_id, src.effect_type, src.effect_value, src.condition_expr_json, src.english_summary, src.effect_message, src.priority, src.is_active);`)}return V.push(``,`COMMIT TRANSACTION;`,``,`-- Verify saved rules:`,`SELECT target_field_id, effect_type, effect_value, priority, is_active, english_summary, condition_expr_json FROM dbo.vr_compiled_rules WHERE rule_set_key = ${i} ORDER BY priority;`),V.join(`
`)}if(t===`postgresql`){let _=u.map(C=>A(C.id)).join(`, `),h=o.edges.map(C=>A(C.id)).join(`, `),T=a.map(C=>A(C.compiledId)).join(`, `),V=[`-- ============================================================================`,`-- Dynamic Save / Update Query (INSERT ... ON CONFLICT DO UPDATE) for: ${o.name}`,`-- Nodes: ${o.nodes.length} | Wires: ${o.edges.length} | Compiled Rules: ${a.length}`,`-- ============================================================================`,`BEGIN;`,``,`INSERT INTO vr_rule_sets (rule_set_key, name, version, schema_fields_json, scenarios_json)`,`VALUES (${i}, ${A(o.name)}, ${o.version}, ${n}::jsonb, ${r===`NULL`?`NULL`:`${r}::jsonb`})`,`ON CONFLICT (rule_set_key) DO UPDATE SET`,`  name = EXCLUDED.name,`,`  version = vr_rule_sets.version + 1,`,`  schema_fields_json = EXCLUDED.schema_fields_json,`,`  scenarios_json = EXCLUDED.scenarios_json,`,`  updated_at = NOW();`,``,o.edges.length?`DELETE FROM vr_rule_edges WHERE rule_set_key = ${i} AND edge_id NOT IN (${h});`:`DELETE FROM vr_rule_edges WHERE rule_set_key = ${i};`,u.length?`DELETE FROM vr_rule_blocks WHERE rule_set_key = ${i} AND block_id NOT IN (${_});`:`DELETE FROM vr_rule_blocks WHERE rule_set_key = ${i};`,a.length?`DELETE FROM vr_compiled_rules WHERE rule_set_key = ${i} AND compiled_rule_id NOT IN (${T});`:`DELETE FROM vr_compiled_rules WHERE rule_set_key = ${i};`];if(u.length>0){let C=u.map(S=>`  (${i}, ${A(S.id)}, ${A(S.kind)}, ${S.fieldId?A(S.fieldId):`NULL`}, ${S.op?A(S.op):`NULL`}, ${S.val!==null?A(S.val):`NULL`}, ${S.compareMode?A(S.compareMode):`NULL`}, ${S.compareFieldId?A(S.compareFieldId):`NULL`}, ${S.comb?A(S.comb):`NULL`}, ${S.neg?`TRUE`:`FALSE`}, ${S.effType?A(S.effType):`NULL`}, ${S.effVal!==null?A(S.effVal):`NULL`}, ${S.effMsg?A(S.effMsg):`NULL`}, ${S.elseEffType?A(S.elseEffType):`NULL`}, ${S.elseEffVal!==null?A(S.elseEffVal):`NULL`}, ${S.elseEffMsg?A(S.elseEffMsg):`NULL`}, ${S.isEnabled?`TRUE`:`FALSE`}, ${S.priority}, ${S.onlyIfEmpty?`TRUE`:`FALSE`}, ${S.resetOnFalse?`TRUE`:`FALSE`}, ${S.label?A(S.label):`NULL`}, ${S.x}, ${S.y})`).join(`,
`);V.push(``,`INSERT INTO vr_rule_blocks (rule_set_key, block_id, block_kind, field_id, operator, compare_value, compare_mode, compare_field_id, combinator, negate_flag, effect_type, effect_value, effect_message, else_effect_type, else_effect_value, else_effect_message, is_enabled, priority, only_if_empty, reset_on_false, label, pos_x, pos_y)`,`VALUES
${C}`,`ON CONFLICT (rule_set_key, block_id) DO UPDATE SET`,`  block_kind = EXCLUDED.block_kind, field_id = EXCLUDED.field_id, operator = EXCLUDED.operator,`,`  compare_value = EXCLUDED.compare_value, compare_mode = EXCLUDED.compare_mode, compare_field_id = EXCLUDED.compare_field_id,`,`  combinator = EXCLUDED.combinator, negate_flag = EXCLUDED.negate_flag, effect_type = EXCLUDED.effect_type,`,`  effect_value = EXCLUDED.effect_value, effect_message = EXCLUDED.effect_message,`,`  else_effect_type = EXCLUDED.else_effect_type, else_effect_value = EXCLUDED.else_effect_value, else_effect_message = EXCLUDED.else_effect_message,`,`  is_enabled = EXCLUDED.is_enabled,`,`  priority = EXCLUDED.priority, only_if_empty = EXCLUDED.only_if_empty, reset_on_false = EXCLUDED.reset_on_false,`,`  label = EXCLUDED.label, pos_x = EXCLUDED.pos_x, pos_y = EXCLUDED.pos_y;`)}if(o.edges.length>0){let C=o.edges.map(S=>`  (${i}, ${A(S.id)}, ${A(S.fromNodeId)}, ${A(S.toNodeId)})`).join(`,
`);V.push(``,`INSERT INTO vr_rule_edges (rule_set_key, edge_id, from_block_id, to_block_id)`,`VALUES
${C}`,`ON CONFLICT (rule_set_key, edge_id) DO UPDATE SET`,`  from_block_id = EXCLUDED.from_block_id, to_block_id = EXCLUDED.to_block_id;`)}if(a.length>0){let C=a.map(S=>`  (${i}, ${A(S.compiledId)}, ${A(S.targetFieldId)}, ${A(S.effectType)}, ${S.effectValue!==null?A(S.effectValue):`NULL`}, ${A(S.conditionExprJson)}::jsonb, ${A(S.englishSummary)}, ${S.effectMessage?A(S.effectMessage):`NULL`}, ${S.priority}, ${S.isActive?`TRUE`:`FALSE`})`).join(`,
`);V.push(``,`INSERT INTO vr_compiled_rules (rule_set_key, compiled_rule_id, target_field_id, effect_type, effect_value, condition_expr_json, english_summary, effect_message, priority, is_active)`,`VALUES
${C}`,`ON CONFLICT (rule_set_key, compiled_rule_id) DO UPDATE SET`,`  target_field_id = EXCLUDED.target_field_id, effect_type = EXCLUDED.effect_type, effect_value = EXCLUDED.effect_value,`,`  condition_expr_json = EXCLUDED.condition_expr_json, english_summary = EXCLUDED.english_summary,`,`  effect_message = EXCLUDED.effect_message, priority = EXCLUDED.priority, is_active = EXCLUDED.is_active;`)}return V.push(``,`COMMIT;`,``,`SELECT target_field_id, effect_type, effect_value, priority, is_active, english_summary, condition_expr_json FROM vr_compiled_rules WHERE rule_set_key = ${i} ORDER BY priority;`),V.join(`
`)}let d=u.map(_=>A(_.id)).join(`, `),m=o.edges.map(_=>A(_.id)).join(`, `),g=a.map(_=>A(_.compiledId)).join(`, `),y=[`-- ============================================================================`,`-- Dynamic Save / Update Query (INSERT ... ON DUPLICATE KEY UPDATE) for: ${o.name}`,`-- Nodes: ${o.nodes.length} | Wires: ${o.edges.length} | Compiled Rules: ${a.length}`,`-- ============================================================================`,`START TRANSACTION;`,``,`INSERT INTO vr_rule_sets (rule_set_key, name, version, schema_fields_json, scenarios_json)`,`VALUES (${i}, ${A(o.name)}, ${o.version}, ${n}, ${r})`,`ON DUPLICATE KEY UPDATE`,`  name = VALUES(name),`,`  version = version + 1,`,`  schema_fields_json = VALUES(schema_fields_json),`,`  scenarios_json = VALUES(scenarios_json);`,``,o.edges.length?`DELETE FROM vr_rule_edges WHERE rule_set_key = ${i} AND edge_id NOT IN (${m});`:`DELETE FROM vr_rule_edges WHERE rule_set_key = ${i};`,u.length?`DELETE FROM vr_rule_blocks WHERE rule_set_key = ${i} AND block_id NOT IN (${d});`:`DELETE FROM vr_rule_blocks WHERE rule_set_key = ${i};`,a.length?`DELETE FROM vr_compiled_rules WHERE rule_set_key = ${i} AND compiled_rule_id NOT IN (${g});`:`DELETE FROM vr_compiled_rules WHERE rule_set_key = ${i};`];if(u.length>0){let _=u.map(h=>`  (${i}, ${A(h.id)}, ${A(h.kind)}, ${h.fieldId?A(h.fieldId):`NULL`}, ${h.op?A(h.op):`NULL`}, ${h.val!==null?A(h.val):`NULL`}, ${h.compareMode?A(h.compareMode):`NULL`}, ${h.compareFieldId?A(h.compareFieldId):`NULL`}, ${h.comb?A(h.comb):`NULL`}, ${h.neg}, ${h.effType?A(h.effType):`NULL`}, ${h.effVal!==null?A(h.effVal):`NULL`}, ${h.effMsg?A(h.effMsg):`NULL`}, ${h.elseEffType?A(h.elseEffType):`NULL`}, ${h.elseEffVal!==null?A(h.elseEffVal):`NULL`}, ${h.elseEffMsg?A(h.elseEffMsg):`NULL`}, ${h.isEnabled}, ${h.priority}, ${h.onlyIfEmpty}, ${h.resetOnFalse}, ${h.label?A(h.label):`NULL`}, ${h.x}, ${h.y})`).join(`,
`);y.push(``,`INSERT INTO vr_rule_blocks (rule_set_key, block_id, block_kind, field_id, operator, compare_value, compare_mode, compare_field_id, combinator, negate_flag, effect_type, effect_value, effect_message, else_effect_type, else_effect_value, else_effect_message, is_enabled, priority, only_if_empty, reset_on_false, label, pos_x, pos_y)`,`VALUES
${_}`,`ON DUPLICATE KEY UPDATE`,`  block_kind = VALUES(block_kind), field_id = VALUES(field_id), operator = VALUES(operator),`,`  compare_value = VALUES(compare_value), compare_mode = VALUES(compare_mode), compare_field_id = VALUES(compare_field_id),`,`  combinator = VALUES(combinator), negate_flag = VALUES(negate_flag), effect_type = VALUES(effect_type),`,`  effect_value = VALUES(effect_value), effect_message = VALUES(effect_message),`,`  else_effect_type = VALUES(else_effect_type), else_effect_value = VALUES(else_effect_value), else_effect_message = VALUES(else_effect_message),`,`  is_enabled = VALUES(is_enabled),`,`  priority = VALUES(priority), only_if_empty = VALUES(only_if_empty), reset_on_false = VALUES(reset_on_false),`,`  label = VALUES(label), pos_x = VALUES(pos_x), pos_y = VALUES(pos_y);`)}if(o.edges.length>0){let _=o.edges.map(h=>`  (${i}, ${A(h.id)}, ${A(h.fromNodeId)}, ${A(h.toNodeId)})`).join(`,
`);y.push(``,`INSERT INTO vr_rule_edges (rule_set_key, edge_id, from_block_id, to_block_id)`,`VALUES
${_}`,`ON DUPLICATE KEY UPDATE`,`  from_block_id = VALUES(from_block_id), to_block_id = VALUES(to_block_id);`)}if(a.length>0){let _=a.map(h=>`  (${i}, ${A(h.compiledId)}, ${A(h.targetFieldId)}, ${A(h.effectType)}, ${h.effectValue!==null?A(h.effectValue):`NULL`}, ${A(h.conditionExprJson)}, ${A(h.englishSummary)}, ${h.effectMessage?A(h.effectMessage):`NULL`}, ${h.priority}, ${h.isActive?1:0})`).join(`,
`);y.push(``,`INSERT INTO vr_compiled_rules (rule_set_key, compiled_rule_id, target_field_id, effect_type, effect_value, condition_expr_json, english_summary, effect_message, priority, is_active)`,`VALUES
${_}`,`ON DUPLICATE KEY UPDATE`,`  target_field_id = VALUES(target_field_id), effect_type = VALUES(effect_type), effect_value = VALUES(effect_value),`,`  condition_expr_json = VALUES(condition_expr_json), english_summary = VALUES(english_summary),`,`  effect_message = VALUES(effect_message), priority = VALUES(priority), is_active = VALUES(is_active);`)}return y.push(``,`COMMIT;`,``,`SELECT target_field_id, effect_type, effect_value, priority, is_active, english_summary, condition_expr_json FROM vr_compiled_rules WHERE rule_set_key = ${i} ORDER BY priority;`),y.join(`
`)}function Sr(o,t){let e=A(t),i=A(`${t},secondary-rules`);return o===`sqlserver`?`-- ============================================================================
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
EXEC dbo.usp_GetValidationRules @RuleSetKeys = ${i}, @IncludeGraph = 0;
-- 3) Fetch ALL active rule sets:
EXEC dbo.usp_GetValidationRules @RuleSetKeys = NULL, @OnlyActive = 1, @IncludeGraph = 1;`:o===`postgresql`?`-- ============================================================================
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
CALL sp_get_validation_rules(${i}, 1, 0);
-- 3) Fetch ALL active rule sets:
CALL sp_get_validation_rules(NULL, 1, 1);`}function ro(o,t){let e=(t.ruleSetKey||Qe(o.name)).trim();Xe(o);return t.mode===`ddl`?io(t.dialect):t.mode===`upsert`?no(o,t.dialect,e):t.mode===`sp`?Sr(t.dialect,e):`${io(t.dialect)}

${no(o,t.dialect,e)}`}function ao(o,t){let e=(t?.serviceName||`DynamicValidationRuleService`).replace(/[^a-zA-Z0-9_]/g,``)||`DynamicValidationRuleService`,i=t?.includePresetRules!==!1,n=`DEFAULT_VALIDATION_RULE_SET`;return`import {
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
${i?`
/** Exported rule graph ready to load or seed from your API/DB */
export const ${n}: ValidationRuleDocument = ${Ce(o)};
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
  readonly defaultRules: ValidationRuleDocument | undefined = ${i?n:`undefined`};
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
`}function xt(o){let e=o.replace(/\[\*\]/g,`Item`).replace(/[^a-zA-Z0-9]+(.)/g,(n,r)=>r.toUpperCase()).replace(/[^a-zA-Z0-9]/g,``)||`Field`,i=/^[0-9]/.test(e)?`Field${e}`:e;return i.charAt(0).toUpperCase()+i.slice(1)}function Y(o){return JSON.stringify(o??``)}function lo(o,t,e){if(o.kind===`unwired`)return`false`;if(o.kind===`group`){let g=(o.children??[]).map(h=>lo(h,t,e));if(g.length===0)return`false`;let y=o.combinator===`AND`?` && `:` || `,_=g.length===1?g[0]:`(${g.join(y)})`;return o.negate?`!(${_})`:_}let i=o.fieldId??``,r=`dto.${t.get(i)??xt(i)}`,a=o.compareMode===`field`&&!!o.compareFieldId,u=a?t.get(o.compareFieldId)??xt(o.compareFieldId):``,d=a?`dto.${u}`:Y(o.value),m=e.get(i)?.type;switch(o.operator){case`isEmpty`:return`IsBlank(${r})`;case`isNotEmpty`:return`!IsBlank(${r})`;case`isTrue`:return`EqualsTrue(${r})`;case`isFalse`:return`!EqualsTrue(${r})`;case`equals`:return m===`number`||m===`integer`||m===`decimal`?`CompareDec(${r}, ${d}) == 0`:m===`date`||m===`datetime`?`CompareDate(${r}, ${d}) == 0`:`TextEq(${r}, ${d})`;case`notEquals`:return m===`number`||m===`integer`||m===`decimal`?`CompareDec(${r}, ${d}) != 0`:m===`date`||m===`datetime`?`CompareDate(${r}, ${d}) != 0`:`!TextEq(${r}, ${d})`;case`in`:return`MatchesList(${r}, ${d})`;case`notIn`:return`!MatchesList(${r}, ${d})`;case`contains`:return`ContainsText(${r}, ${d})`;case`notContains`:return`!ContainsText(${r}, ${d})`;case`startsWith`:return`StartsText(${r}, ${d})`;case`endsWith`:return`EndsText(${r}, ${d})`;case`gt`:return m===`date`||m===`datetime`?`CompareDate(${r}, ${d}) > 0`:`CompareDec(${r}, ${d}) > 0`;case`gte`:return m===`date`||m===`datetime`?`CompareDate(${r}, ${d}) >= 0`:`CompareDec(${r}, ${d}) >= 0`;case`lt`:return m===`date`||m===`datetime`?`CompareDate(${r}, ${d}) < 0`:`CompareDec(${r}, ${d}) < 0`;case`lte`:return m===`date`||m===`datetime`?`CompareDate(${r}, ${d}) <= 0`:`CompareDec(${r}, ${d}) <= 0`;case`between`:return m===`date`||m===`datetime`?`IsBetweenDate(${r}, ${d})`:`IsBetweenDec(${r}, ${d})`;case`lengthGt`:return`(!IsBlank(${r}) && GetLen(${r}) > ParseIntSafe(${d}))`;case`lengthLt`:return`(!IsBlank(${r}) && GetLen(${r}) < ParseIntSafe(${d}))`;case`matchesRegex`:return`(!IsBlank(${r}) && Regex.IsMatch(${r}?.ToString() ?? "", ${d}))`;default:return`false`}}function so(o,t){let e=Je(o),i=t.className||Qe(o.name).replace(/[^A-Za-z0-9]/g,``)||`OrderPayload`,n=i.charAt(0).toUpperCase()+i.slice(1);if(t.target===`csharp`){let a=new Map(o.fields.map(k=>[k.id,k])),u=/* @__PURE__ */ new Map,d=/* @__PURE__ */ new Set;for(let k of o.fields){let O=xt(k.id);d.has(O)&&(O=`${O}${d.size+1}`),d.add(O),u.set(k.id,O)}let m=o.fields.map(k=>`    public ${k.type===`boolean`?`bool?`:k.type===`integer`?`long?`:k.type===`number`||k.type===`decimal`?`decimal?`:k.type===`date`||k.type===`datetime`?`DateTime?`:k.type===`guid`?`Guid?`:k.type===`array`?`List<string>?`:`string?`} ${u.get(k.id)} { get; set; }`).join(`
`),g=e.map((k,O)=>`        // Rule ${O+1}: ${k.sentence}`).join(`
`),y=new Map(o.nodes.map(k=>[k.id,k])),_=[],h=0;for(let k of o.edges){let O=y.get(k.fromNodeId),q=y.get(k.toNodeId);if(!O||O.kind!==`effect`||!O.effect||!q||q.kind!==`target`||!q.target)continue;let R=lo(wi(O.id,o),u,a),z=q.target.fieldId,j=a.get(z)?.label??z,Q=u.get(z)??xt(z),K=$e(O.id,o);_.push({index:h++,priority:O.effect.priority??100,enabled:O.effect.enabled!==!1,effectType:O.effect.effectType,setValue:O.effect.setValue??``,message:O.effect.message?.trim()??``,onlyIfEmpty:!!O.effect.onlyIfEmpty,elseEffectType:O.effect.elseEffectType,elseSetValue:O.effect.elseSetValue??``,elseMessage:O.effect.elseMessage?.trim()??``,targetFieldId:z,targetLabel:j,targetProp:Q,condExpr:R,sentence:`When ${K} -> ${O.effect.effectType} ${j}`})}_.sort((k,O)=>k.priority-O.priority||k.index-O.index);let T=[],V=[],C=[],S=(k,O,q,G,R,z,j)=>{let Q=a.get(R.targetFieldId);if(k===`hidden`)T.push(`        if (${j}) hiddenFields.Add(${Y(R.targetFieldId)}); // ${R.sentence}`);else if(k===`disabled`)T.push(`        if (${j}) disabledFields.Add(${Y(R.targetFieldId)}); // ${R.sentence}`);else if(k===`readonly`)T.push(`        if (${j}) readonlyFields.Add(${Y(R.targetFieldId)}); // ${R.sentence}`);else if(k===`optional`)T.push(`        if (${j}) optionalFields.Add(${Y(R.targetFieldId)}); // ${R.sentence}`);else if(k===`setValue`){let K=Q?.type===`boolean`?O.trim().toLowerCase()===`true`?`true`:`false`:Q?.type===`integer`?`${Math.trunc(Number(O)||0)}L`:Q?.type===`number`||Q?.type===`decimal`?`${Number(O)||0}m`:Y(O),D=G?`(${j}) && IsBlank(dto.${R.targetProp})`:j;V.push(`        // [Prio ${R.priority}] ${R.sentence}
        if (${D}) dto.${R.targetProp} = ${K};`)}else if(k===`clearValue`)V.push(`        // [Prio ${R.priority}] ${R.sentence}
        if (${j}) dto.${R.targetProp} = null;`);else if(k===`required`){let K=q||`${R.targetLabel} is required.`;C.push(`        // [Prio ${R.priority}] ${R.sentence}
        if ((${j}) && !hiddenFields.Contains(${Y(R.targetFieldId)}) && !disabledFields.Contains(${Y(R.targetFieldId)}) && !optionalFields.Contains(${Y(R.targetFieldId)}) && IsBlank(dto.${R.targetProp}))
        {
            errors.Add(new ValidationResult(${Y(K)}, new[] { ${Y(R.targetFieldId)} }));
        }`)}else if(k===`min`){let K=Number(O),D=Number.isFinite(K)?`${K}m`:`0m`,B=q||`${R.targetLabel} must be >= ${Number.isFinite(K)?K:0}.`;C.push(`        // [Prio ${R.priority}] ${R.sentence}
        if ((${j}) && !hiddenFields.Contains(${Y(R.targetFieldId)}) && !disabledFields.Contains(${Y(R.targetFieldId)}) && !IsBlank(dto.${R.targetProp}) && CompareDec(dto.${R.targetProp}, ${D}) < 0)
        {
            errors.Add(new ValidationResult(${Y(B)}, new[] { ${Y(R.targetFieldId)} }));
        }`)}else if(k===`max`){let K=Number(O),D=Number.isFinite(K)?`${K}m`:`0m`,B=q||`${R.targetLabel} must be <= ${Number.isFinite(K)?K:0}.`;C.push(`        // [Prio ${R.priority}] ${R.sentence}
        if ((${j}) && !hiddenFields.Contains(${Y(R.targetFieldId)}) && !disabledFields.Contains(${Y(R.targetFieldId)}) && !IsBlank(dto.${R.targetProp}) && CompareDec(dto.${R.targetProp}, ${D}) > 0)
        {
            errors.Add(new ValidationResult(${Y(B)}, new[] { ${Y(R.targetFieldId)} }));
        }`)}else if(k===`minLength`){let K=Math.max(0,Math.trunc(Number(O)||0)),D=q||`${R.targetLabel} must have at least ${K} characters/items.`;C.push(`        // [Prio ${R.priority}] ${R.sentence}
        if ((${j}) && !hiddenFields.Contains(${Y(R.targetFieldId)}) && !disabledFields.Contains(${Y(R.targetFieldId)}) && !IsBlank(dto.${R.targetProp}) && GetLen(dto.${R.targetProp}) < ${K})
        {
            errors.Add(new ValidationResult(${Y(D)}, new[] { ${Y(R.targetFieldId)} }));
        }`)}else if(k===`maxLength`){let K=Math.max(0,Math.trunc(Number(O)||0)),D=q||`${R.targetLabel} must have at most ${K} characters/items.`;C.push(`        // [Prio ${R.priority}] ${R.sentence}
        if ((${j}) && !hiddenFields.Contains(${Y(R.targetFieldId)}) && !disabledFields.Contains(${Y(R.targetFieldId)}) && !IsBlank(dto.${R.targetProp}) && GetLen(dto.${R.targetProp}) > ${K})
        {
            errors.Add(new ValidationResult(${Y(D)}, new[] { ${Y(R.targetFieldId)} }));
        }`)}else if(k===`pattern`){let K=q||`${R.targetLabel} does not match pattern /${O}/.`;C.push(`        // [Prio ${R.priority}] ${R.sentence}
        if ((${j}) && !hiddenFields.Contains(${Y(R.targetFieldId)}) && !disabledFields.Contains(${Y(R.targetFieldId)}) && !IsBlank(dto.${R.targetProp}) && !Regex.IsMatch(dto.${R.targetProp}?.ToString() ?? "", ${Y(O)}))
        {
            errors.Add(new ValidationResult(${Y(K)}, new[] { ${Y(R.targetFieldId)} }));
        }`)}else if(k===`customError`){let K=q||O||`Validation failed for ${R.targetLabel}.`;C.push(`        // [Prio ${R.priority}] ${R.sentence}
        if ((${j}) && !hiddenFields.Contains(${Y(R.targetFieldId)}) && !disabledFields.Contains(${Y(R.targetFieldId)}))
        {
            errors.Add(new ValidationResult(${Y(K)}, new[] { ${Y(R.targetFieldId)} }));
        }`)}else if(k===`warning`){let K=q||O||`Check ${R.targetLabel}.`;C.push(`        // [Prio ${R.priority} WARNING] ${R.sentence}: if (${j}) -> ${Y(K)}`)}};for(let k of _){let O=`cond_${k.index}`;if(!k.enabled){C.push(`        // [MUTED Prio ${k.priority}] ${k.sentence}`);continue}S(k.effectType,k.setValue,k.message,k.onlyIfEmpty,k,O,k.condExpr),k.elseEffectType&&S(k.elseEffectType,k.elseSetValue,k.elseMessage,k.onlyIfEmpty,k,`${O}_else`,`!(${k.condExpr})`)}let E=_.filter(k=>k.enabled&&[`required`,`min`,`max`,`pattern`,`customError`].includes(k.effectType)).map(k=>{if(k.effectType===`required`)return`        RuleFor(x => x.${k.targetProp}).NotEmpty().WithMessage(${Y(k.message||`${k.targetLabel} is required.`)}).When(dto => ${k.condExpr});`;if(k.effectType===`min`){let O=Number(k.setValue),q=Number.isFinite(O)?`${O}m`:`0m`;return`        RuleFor(x => x.${k.targetProp}).Must(v => v == null || CompareDec(v, ${q}) >= 0).WithMessage(${Y(k.message||`${k.targetLabel} must be >= ${Number.isFinite(O)?O:0}.`)}).When(dto => ${k.condExpr});`}if(k.effectType===`max`){let O=Number(k.setValue),q=Number.isFinite(O)?`${O}m`:`0m`;return`        RuleFor(x => x.${k.targetProp}).Must(v => v == null || CompareDec(v, ${q}) <= 0).WithMessage(${Y(k.message||`${k.targetLabel} must be <= ${Number.isFinite(O)?O:0}.`)}).When(dto => ${k.condExpr});`}return k.effectType===`pattern`?`        RuleFor(x => x.${k.targetProp} == null ? "" : x.${k.targetProp}.ToString()).Matches(${Y(k.setValue)}).WithMessage(${Y(k.message||`${k.targetLabel} format is invalid.`)}).When(dto => (${k.condExpr}) && dto.${k.targetProp} != null);`:k.effectType===`customError`?`        RuleFor(x => x.${k.targetProp}).Must(_ => false).WithMessage(${Y(k.message||k.setValue||`Validation failed`)}).When(dto => ${k.condExpr});`:`        // ${k.effectType} (${k.setValue}) on ${k.targetProp}`}).join(`
`),U=t.csharpStyle===`fluent`?`
// FluentValidation variant (requires FluentValidation NuGet package)
public class ${n}FluentValidator : FluentValidation.AbstractValidator<${n}Request>
{
    public ${n}FluentValidator()
    {
${E||`        // Add rules in the designer to emit FluentValidation constraints.`}
    }
}
`:``;return`using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.Globalization;
using System.Linq;
using System.Text.RegularExpressions;

public class ${n}Request : IValidatableObject
{
${m}

    public IEnumerable<ValidationResult> Validate(ValidationContext validationContext)
    {
${g||`        // No wired rules yet.`}
        return ${n}ServerValidator.Validate(this);
    }
}

public static class ${n}ServerValidator
{
    public static List<ValidationResult> Validate(${n}Request dto)
    {
        var errors = new List<ValidationResult>();
        var hiddenFields = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
        var disabledFields = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
        var readonlyFields = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
        var optionalFields = new HashSet<string>(StringComparer.OrdinalIgnoreCase);

        // 1. Dynamic value overrides (sorted by rule priority, multi-pass)
        for (int pass = 0; pass < 3; pass++)
        {
${V.join(`
`)||`            // No setValue / clearValue rules`}
        }

        // 2. Dynamic visibility / lock tracking
${T.join(`
`)||`        // No hidden / disabled / readonly / optional rules`}

        // 3. Baseline required checks
${o.fields.filter(k=>k.required).map(k=>{let O=u.get(k.id)??xt(k.id);return`        if (!hiddenFields.Contains(${Y(k.id)}) && !disabledFields.Contains(${Y(k.id)}) && !optionalFields.Contains(${Y(k.id)}) && IsBlank(dto.${O})) errors.Add(new ValidationResult(${Y(`${k.label} is required.`)}, new[] { ${Y(k.id)} }));`}).join(`
`)||`        // Optional baseline fields`}

        // 4. Compiled visual rules (required, min, max, minLength, maxLength, pattern, customError)
${C.join(`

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
${U}`}let r=i.replace(/[^A-Za-z0-9_]/g,``).toUpperCase()||`RULE_SET`;return`/* Self-contained backend validator generated for: ${o.name} (zero external imports) */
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

export const ${r}_RULE_DOC: ServerValidationRuleDocument = ${Ce(o)};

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
export function validate${n}OnServer(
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
`}function co(o,t=[]){let e=Je(o),i=o.fields.filter(m=>!Ne(m.id)),n=/* @__PURE__ */ new Map;for(let m of o.fields){let g=Ne(m.id);if(!g)continue;let y=n.get(g.arrayKey)??[];y.push({itemPath:g.itemPath,field:m}),n.set(g.arrayKey,y)}let r=i.map(m=>`      ${JSON.stringify(m.id)}: new FormControl(${JSON.stringify(o.testValues[m.id]??m.defaultValue??``)}),`);for(let[m,g]of n){let y=g.map(_=>`${JSON.stringify(_.itemPath)}: new FormControl(${JSON.stringify(_.field.defaultValue??``)})`).join(`, `);r.push(`      ${JSON.stringify(m)}: new FormArray([new FormGroup({ ${y} })]),`)}let a=r.join(`
`),u=t.map(m=>{let g=Xe(l(k({},o),{testValues:m.values})),y=[];for(let h of Object.values(g.fieldStates)){let T=!!Ne(h.fieldId);h.required&&y.push(`    expect(res.requiredFields[${JSON.stringify(h.fieldId)}]).toBe(true);`),h.hidden&&y.push(`    expect(res.hiddenFields[${JSON.stringify(h.fieldId)}]).toBe(true);`),h.disabled&&(y.push(`    expect(res.disabledFields[${JSON.stringify(h.fieldId)}]).toBe(true);`),T||y.push(`    expect(form.get(${JSON.stringify(h.fieldId)})!.disabled).toBe(true);`)),h.readonly&&y.push(`    expect(res.readonlyFields[${JSON.stringify(h.fieldId)}]).toBe(true);`),h.warnings?.length&&y.push(`    expect(res.warnings[${JSON.stringify(h.fieldId)}]?.length).toBeGreaterThan(0);`),h.hasValueOverride&&(y.push(`    expect(res.assignedValues[${JSON.stringify(h.fieldId)}]).toEqual(${JSON.stringify(h.assignedValue)});`),T||y.push(`    expect(form.get(${JSON.stringify(h.fieldId)})!.value).toEqual(${JSON.stringify(h.assignedValue)});`)),!T&&!h.disabled&&!h.hidden&&h.validationErrors.length>0&&(y.push(`    expect(res.fieldStates[${JSON.stringify(h.fieldId)}].validationErrors.length).toBeGreaterThan(0);`),y.push(`    expect(form.get(${JSON.stringify(h.fieldId)})!.invalid).toBe(true);`),h.customErrors.length>0&&y.push(`    expect(form.get(${JSON.stringify(h.fieldId)})!.errors?.['validationRuleError']).toBeTruthy();`))}let _={};for(let h of i)h.id in m.values&&(_[h.id]=m.values[h.id]);return`  it('evaluates saved scenario "${m.name.replace(/'/g,`\\'`)}"', () => {
    const form = buildForm();
    form.patchValue(${JSON.stringify(_)});
    const res = engine.applyToFormGroup(form, ruleDoc);
${y.length>0?y.join(`
`):`    expect(res).toBeTruthy();`}
  });`}).join(`

`);return`import { ${n.size>0?`FormArray, `:``}FormControl, FormGroup } from '@angular/forms';
import { describe, expect, it } from 'vitest';
import { ValidationRuleEngineService } from './validation-rule-engine.service';
import { ValidationRuleDocument } from './validation-rules.util';

const ruleDoc: ValidationRuleDocument = ${Ce(o)};

describe('${o.name.replace(/'/g,`\\'`)}', () => {
  const engine = new ValidationRuleEngineService();

  function buildForm() {
    return new FormGroup({
${a}
    });
  }

  it('applies baseline rules cleanly (${e.length} rule(s))', () => {
    const form = buildForm();
    const res = engine.applyToFormGroup(form, ruleDoc);
    expect(Object.keys(res.fieldStates).length).toBe(${o.fields.length});
  });

${u||`  // Save scenarios in the Live Test tab to emit assertion blocks for each case.`}
});
`}function Ei(o){try{let t=JSON.parse(o.trim()),e=i=>{let n=Array.isArray(i.blocks)?i.blocks:null,r=Array.isArray(i.edges)?i.edges:null;if(!n||!r)return null;let a=[],u=i.schema_fields_json;if(typeof u==`string`)try{a=JSON.parse(u)}catch{}else Array.isArray(u)&&(a=u);if(a.length===0){let _=/* @__PURE__ */ new Set;for(let h of n)for(let T of[`fieldId`,`field_id`,`compareFieldId`,`compare_field_id`]){let V=h[T];typeof V==`string`&&V.trim()&&_.add(V.trim())}a=Array.from(_).map(h=>({id:h,name:h,label:h.replace(/([a-z])([A-Z])/g,`$1 $2`).replace(/^./,T=>T.toUpperCase()),type:`string`,defaultValue:``}))}let d,m=i.scenarios_json;if(typeof m==`string`)try{d=JSON.parse(m)}catch{}else Array.isArray(m)&&(d=m);let g=n.map((_,h)=>{let T=String(_.kind??_.block_kind??`condition`),V={id:String(_.id??_.block_id??`b_${h+1}`),kind:T,x:Number(_.x??_.pos_x??20+h%4*248),y:Number(_.y??_.pos_y??20+Math.floor(h/4)*138)};if(T===`condition`){let C=_.compareFieldId??_.compare_field_id,S=_.compareMode??_.compare_mode;V.condition=k({fieldId:String(_.fieldId??_.field_id??a[0]?.id??``),operator:String(_.operator??`equals`),value:String(_.value??_.compare_value??``)},S===`field`&&C?{compareMode:`field`,compareFieldId:String(C)}:{})}else if(T===`group`)V.group=k({combinator:_.combinator===`OR`?`OR`:`AND`,negate:!!(_.negate??_.negate_flag)},_.label?{label:String(_.label)}:{});else if(T===`effect`){let C=_.setValue??_.effect_value,S=_.elseEffectType??_.else_effect_type,E=_.elseSetValue??_.else_effect_value,U=_.elseMessage??_.else_effect_message;V.effect=k(k(k(k(k(l(k(k({effectType:String(_.effectType??_.effect_type??`required`)},C!=null?{setValue:String(C)}:{}),_.message??_.effect_message?{message:String(_.message??_.effect_message)}:{}),{enabled:_.enabled!==!1&&_.is_enabled!==!1,priority:Number(_.priority??100)}),_.onlyIfEmpty??_.only_if_empty?{onlyIfEmpty:!!(_.onlyIfEmpty??_.only_if_empty)}:{}),_.resetOnFalse??_.reset_on_false?{resetOnFalse:!!(_.resetOnFalse??_.reset_on_false)}:{}),S?{elseEffectType:String(S)}:{}),E!=null?{elseSetValue:String(E)}:{}),U?{elseMessage:String(U)}:{})}else V.target={fieldId:String(_.fieldId??_.field_id??a[0]?.id??``)};return V}),y=r.map((_,h)=>({id:String(_.id??_.edge_id??`e_${h+1}`),fromNodeId:String(_.fromNodeId??_.from_block_id??``),toNodeId:String(_.toNodeId??_.to_block_id??``)}));return Pe(JSON.stringify(k({version:1,name:String(i.name??i.ruleSetName??`Imported DB Rules`),fields:a,nodes:g,edges:y,testValues:{}},Array.isArray(d)?{scenarios:d}:{})))};if(t&&typeof t==`object`&&!Array.isArray(t)){if(typeof t.schema_json==`string`)try{let n=Pe(t.schema_json);if(n)return{ok:!0,doc:n}}catch{}if(Array.isArray(t.blocks)&&Array.isArray(t.edges)){let n=e(t);if(n)return{ok:!0,doc:n}}if(Array.isArray(t.fields)&&Array.isArray(t.nodes)){let n=Pe(JSON.stringify(t));if(n)return{ok:!0,doc:n}}let i=Array.isArray(t.rules)?t.rules:Array.isArray(t.data)?t.data:null;if(i&&i.length>0)return oo(i,String(t.ruleSetName||t.name||`Imported DB Rules`))}if(Array.isArray(t)&&t.length>0){let i=t[0];if(i&&typeof i==`object`&&Array.isArray(i.blocks)&&Array.isArray(i.edges)){let n=e(i);if(n)return{ok:!0,doc:n}}return oo(t,`Imported DB Rules`)}return{ok:!1,error:`JSON is neither a valid ValidationRuleDocument nor DB rule rows.`}}catch(t){return{ok:!1,error:t instanceof Error?t.message:`Invalid JSON.`}}}function oo(o,t){let e=/* @__PURE__ */ new Set,i=[],n=[],r=1;for(let d of o){let m=String(d.condition_field??d.sourceFieldId??d.driving_field??``),g=String(d.target_field??d.targetFieldId??``);if(!m||!g)continue;e.add(m),e.add(g);let y=d.compare_field_id?String(d.compare_field_id):void 0,_=d.compare_mode===`field`||y?`field`:void 0;y&&e.add(y);let h=20+(r-1)*138,T=`db_c_${r}`,V=`db_e_${r}`,C=`db_t_${r}`;i.push({id:T,kind:`condition`,x:20,y:h,condition:k({fieldId:m,operator:String(d.operator??`equals`),value:String(d.compare_value??d.value??``)},_&&y?{compareMode:`field`,compareFieldId:y}:{})}),i.push({id:V,kind:`effect`,x:516,y:h,effect:k(k(k(k(k(l(k({effectType:String(d.effect_type??d.effectType??`required`)},d.effect_value!==void 0&&d.effect_value!==null?{setValue:String(d.effect_value)}:{}),{message:String(d.message??d.effect_message??``),enabled:d.enabled!==!1&&d.is_enabled!==!1&&d.is_active!==!1,priority:Number(d.priority??100)}),d.only_if_empty!==void 0?{onlyIfEmpty:!!d.only_if_empty}:{}),d.reset_on_false!==void 0?{resetOnFalse:!!d.reset_on_false}:{}),d.else_effect_type?{elseEffectType:String(d.else_effect_type)}:{}),d.else_effect_value!==void 0&&d.else_effect_value!==null?{elseSetValue:String(d.else_effect_value)}:{}),d.else_effect_message?{elseMessage:String(d.else_effect_message)}:{})}),i.push({id:C,kind:`target`,x:764,y:h,target:{fieldId:g}}),n.push({id:`db_ed1_${r}`,fromNodeId:T,toNodeId:V}),n.push({id:`db_ed2_${r}`,fromNodeId:V,toNodeId:C}),r++}if(i.length===0)return{ok:!1,error:`DB rows did not contain condition_field / target_field pairs.`};let a=Array.from(e).map(d=>({id:d,name:d,label:d.replace(/([a-z])([A-Z])/g,`$1 $2`).replace(/^./,m=>m.toUpperCase()),type:`string`,defaultValue:``})),u={};for(let d of a)u[d.id]=``;return{ok:!0,doc:{version:1,name:t,fields:a,nodes:i,edges:n,testValues:u}}}var kr=20;var ki=(()=>{class o{_ngZone=E$1(Ce$1);_platform=E$1(T);_renderer=E$1(rr$1).createRenderer(null,null);_cleanupGlobalListener;_scrolled=new ee;_scrolledCount=0;scrollContainers=/* @__PURE__ */ new Map;register(e){this.scrollContainers.has(e)||this.scrollContainers.set(e,e.elementScrolled().subscribe(()=>this._scrolled.next(e)))}deregister(e){let i=this.scrollContainers.get(e);i&&(i.unsubscribe(),this.scrollContainers.delete(e))}scrolled(e=kr){return this._platform.isBrowser?new S(i=>{this._cleanupGlobalListener||(this._cleanupGlobalListener=this._ngZone.runOutsideAngular(()=>this._renderer.listen(`document`,`scroll`,()=>this._scrolled.next())));let n=e>0?this._scrolled.pipe(vh(e)).subscribe(i):this._scrolled.subscribe(i);return this._scrolledCount++,()=>{n.unsubscribe(),this._scrolledCount--,this._scrolledCount||(this._cleanupGlobalListener?.(),this._cleanupGlobalListener=void 0)}}):oh()}ngOnDestroy(){this._cleanupGlobalListener?.(),this._cleanupGlobalListener=void 0,this.scrollContainers.forEach((e,i)=>this.deregister(i)),this._scrolled.complete()}ancestorScrolled(e,i){let n=this.getAncestorScrollContainers(e);return this.scrolled(i).pipe(zt$1(r=>!r||n.indexOf(r)>-1))}getAncestorScrollContainers(e){let i=[];return this.scrollContainers.forEach((n,r)=>{this._targetContainsElement(r,e)&&i.push(r)}),i}_targetContainsElement(e,i){let n=O(i),r=e.getElementRef().nativeElement;do if(n==r)return!0;while(n=n.parentElement);return!1}static ɵfac=function(i){return new(i||o)};static ɵprov=cr$1({token:o,factory:o.ɵfac})}return o})();var Tr=20;var Ct=(()=>{class o{_platform=E$1(T);_listeners;_viewportSize=null;_change=new ee;_document=E$1(Wn$1);constructor(){let e=E$1(Ce$1),i=E$1(rr$1).createRenderer(null,null);e.runOutsideAngular(()=>{if(this._platform.isBrowser){let n=r=>this._change.next(r);this._listeners=[i.listen(`window`,`resize`,n),i.listen(`window`,`orientationchange`,n)]}this.change().subscribe(()=>this._viewportSize=null)})}ngOnDestroy(){this._listeners?.forEach(e=>e()),this._change.complete()}getViewportSize(){this._viewportSize||this._updateViewportSize();let e={width:this._viewportSize.width,height:this._viewportSize.height};return this._platform.isBrowser||(this._viewportSize=null),e}getViewportRect(){let e=this.getViewportScrollPosition(),{width:i,height:n}=this.getViewportSize();return{top:e.top,left:e.left,bottom:e.top+n,right:e.left+i,height:n,width:i}}getViewportScrollPosition(){if(!this._platform.isBrowser)return{top:0,left:0};let e=this._document,i=this._getWindow(),n=e.documentElement,r=n.getBoundingClientRect();return{top:-r.top||e.body?.scrollTop||i.scrollY||n.scrollTop||0,left:-r.left||e.body?.scrollLeft||i.scrollX||n.scrollLeft||0}}change(e=Tr){return e>0?this._change.pipe(vh(e)):this._change}_getWindow(){return this._document.defaultView||window}_updateViewportSize(){let e=this._getWindow();this._viewportSize=this._platform.isBrowser?{width:e.innerWidth,height:e.innerHeight}:{width:0,height:0}}static ɵfac=function(i){return new(i||o)};static ɵprov=cr$1({token:o,factory:o.ɵfac})}return o})();var uo=(()=>{class o{static ɵfac=function(i){return new(i||o)};static ɵmod=nE({type:o});static ɵinj=pl$1({})}return o})();var Ti=(()=>{class o{static ɵfac=function(i){return new(i||o)};static ɵmod=nE({type:o});static ɵinj=pl$1({imports:[Wt$1,uo,Wt$1,uo]})}return o})();var St=class{_attachedHost=null;attach(t){return this._attachedHost=t,t.attach(this)}detach(){let t=this._attachedHost;t!=null&&(this._attachedHost=null,t.detach())}get isAttached(){return this._attachedHost!=null}setAttachedHost(t){this._attachedHost=t}};var Ri=class extends St{component;viewContainerRef;injector;projectableNodes;bindings;directives;constructor(t,e,i,n,r,a){super(),this.component=t,this.viewContainerRef=e,this.injector=i,this.projectableNodes=n,this.bindings=r||null,this.directives=a||null}};var wt=class extends St{templateRef;viewContainerRef;context;injector;constructor(t,e,i,n){super(),this.templateRef=t,this.viewContainerRef=e,this.context=i,this.injector=n}get origin(){return this.templateRef.elementRef}attach(t,e=this.context){return this.context=e,super.attach(t)}detach(){return this.context=void 0,super.detach()}};var Vi=class extends St{element;constructor(t){super(),this.element=t instanceof lr$1?t.nativeElement:t}};var Ni=class{_attachedPortal=null;_disposeFn=null;_isDisposed=!1;hasAttached(){return!!this._attachedPortal}attach(t){if(t instanceof Ri)return this._attachedPortal=t,this.attachComponentPortal(t);if(t instanceof wt)return this._attachedPortal=t,this.attachTemplatePortal(t);if(this.attachDomPortal&&t instanceof Vi)return this._attachedPortal=t,this.attachDomPortal(t)}attachDomPortal=null;detach(){this._attachedPortal&&(this._attachedPortal.setAttachedHost(null),this._attachedPortal=null),this._invokeDisposeFn()}dispose(){this.hasAttached()&&this.detach(),this._invokeDisposeFn(),this._isDisposed=!0}setDisposeFn(t){this._disposeFn=t}_invokeDisposeFn(){this._disposeFn&&(this._disposeFn(),this._disposeFn=null)}};var zt=class extends Ni{outletElement;_appRef;_defaultInjector;constructor(t,e,i){super(),this.outletElement=t,this._appRef=e,this._defaultInjector=i}attachComponentPortal(t){let e;if(t.viewContainerRef){let i=t.injector||t.viewContainerRef.injector,n=i.get(mn,null,{optional:!0})||void 0;e=t.viewContainerRef.createComponent(t.component,{index:t.viewContainerRef.length,injector:i,ngModuleRef:n,projectableNodes:t.projectableNodes||void 0,bindings:t.bindings||void 0,directives:t.directives||void 0}),this.setDisposeFn(()=>e.destroy())}else{let i=this._appRef,n=t.injector||this._defaultInjector||ue$1.NULL,r=n.get(ve,i.injector);e=bL(t.component,{elementInjector:n,environmentInjector:r,projectableNodes:t.projectableNodes||void 0,bindings:t.bindings||void 0,directives:t.directives||void 0}),i.attachView(e.hostView),this.setDisposeFn(()=>{i.viewCount>0&&i.detachView(e.hostView),e.destroy()})}return this.outletElement.appendChild(this._getComponentRootNode(e)),this._attachedPortal=t,e}attachTemplatePortal(t){let e=t.viewContainerRef,i=e.createEmbeddedView(t.templateRef,t.context,{injector:t.injector});return i.rootNodes.forEach(n=>this.outletElement.appendChild(n)),i.detectChanges(),this.setDisposeFn(()=>{let n=e.indexOf(i);n!==-1&&e.remove(n)}),this._attachedPortal=t,i}attachDomPortal=t=>{let e=t.element;e.parentNode;let i=this.outletElement.ownerDocument.createComment(`dom-portal`);e.parentNode.insertBefore(i,e),this.outletElement.appendChild(e),this._attachedPortal=t,super.setDisposeFn(()=>{i.parentNode&&i.parentNode.replaceChild(e,i)})};dispose(){super.dispose(),this.outletElement.remove()}_getComponentRootNode(t){return t.hostView.rootNodes[0]}};var po=(()=>{class o{static ɵfac=function(i){return new(i||o)};static ɵmod=nE({type:o});static ɵinj=pl$1({})}return o})();var mo=B$1();function xo(o){return new Yt(o.get(Ct),o.get(Wn$1))}var Yt=class{_viewportRuler;_previousHTMLStyles={top:``,left:``};_previousScrollPosition;_isEnabled=!1;_document;constructor(t,e){this._viewportRuler=t,this._document=e}attach(){}enable(){if(this._canBeEnabled()){let t=this._document.documentElement;this._previousScrollPosition=this._viewportRuler.getViewportScrollPosition(),this._previousHTMLStyles.left=t.style.left||``,this._previousHTMLStyles.top=t.style.top||``,t.style.left=W(-this._previousScrollPosition.left),t.style.top=W(-this._previousScrollPosition.top),t.classList.add(`cdk-global-scrollblock`),this._isEnabled=!0}}disable(){if(this._isEnabled){let t=this._document.documentElement,e=this._document.body,i=t.style,n=e.style,r=i.scrollBehavior||``,a=n.scrollBehavior||``;this._isEnabled=!1,i.left=this._previousHTMLStyles.left,i.top=this._previousHTMLStyles.top,t.classList.remove(`cdk-global-scrollblock`),mo&&(i.scrollBehavior=n.scrollBehavior=`auto`),window.scroll(this._previousScrollPosition.left,this._previousScrollPosition.top),mo&&(i.scrollBehavior=r,n.scrollBehavior=a)}}_canBeEnabled(){if(this._document.documentElement.classList.contains(`cdk-global-scrollblock`)||this._isEnabled)return!1;let e=this._document.documentElement,i=this._viewportRuler.getViewportSize();return e.scrollHeight>i.height||e.scrollWidth>i.width}};function Co(o,t){return new Gt(o.get(ki),o.get(Ce$1),o.get(Ct),t)}var Gt=class{_scrollDispatcher;_ngZone;_viewportRuler;_config;_scrollSubscription=null;_overlayRef;_initialScrollPosition;constructor(t,e,i,n){this._scrollDispatcher=t,this._ngZone=e,this._viewportRuler=i,this._config=n}attach(t){this._overlayRef,this._overlayRef=t}enable(){if(this._scrollSubscription)return;let t=this._scrollDispatcher.scrolled(0).pipe(zt$1(e=>!e||!this._overlayRef.overlayElement.contains(e.getElementRef().nativeElement)));this._config&&this._config.threshold&&this._config.threshold>1?(this._initialScrollPosition=this._viewportRuler.getViewportScrollPosition().top,this._scrollSubscription=t.subscribe(()=>{let e=this._viewportRuler.getViewportScrollPosition().top;Math.abs(e-this._initialScrollPosition)>this._config.threshold?this._detach():this._overlayRef.updatePosition()})):this._scrollSubscription=t.subscribe(this._detach)}disable(){this._scrollSubscription&&(this._scrollSubscription.unsubscribe(),this._scrollSubscription=null)}detach(){this.disable(),this._overlayRef=null}_detach=()=>{this.disable(),this._overlayRef.hasAttached()&&this._ngZone.run(()=>this._overlayRef.detach())}};var Et=class{enable(){}disable(){}attach(){}};function Fi(o,t){return t.some(e=>{let i=o.bottom<e.top,n=o.top>e.bottom,r=o.right<e.left,a=o.left>e.right;return i||n||r||a})}function _o(o,t){return t.some(e=>{let i=o.top<e.top,n=o.bottom>e.bottom,r=o.left<e.left,a=o.right>e.right;return i||n||r||a})}function Di(o,t){return new Kt(o.get(ki),o.get(Ct),o.get(Ce$1),t)}var Kt=class{_scrollDispatcher;_viewportRuler;_ngZone;_config;_scrollSubscription=null;_overlayRef;constructor(t,e,i,n){this._scrollDispatcher=t,this._viewportRuler=e,this._ngZone=i,this._config=n}attach(t){this._overlayRef,this._overlayRef=t}enable(){if(!this._scrollSubscription){let t=this._config?this._config.scrollThrottle:0;this._scrollSubscription=this._scrollDispatcher.scrolled(t).subscribe(()=>{if(this._overlayRef.updatePosition(),this._config&&this._config.autoClose){let e=this._overlayRef.overlayElement.getBoundingClientRect(),{width:i,height:n}=this._viewportRuler.getViewportSize();Fi(e,[{width:i,height:n,bottom:n,right:i,top:0,left:0}])&&(this.disable(),this._ngZone.run(()=>this._overlayRef.detach()))}})}}disable(){this._scrollSubscription&&(this._scrollSubscription.unsubscribe(),this._scrollSubscription=null)}detach(){this.disable(),this._overlayRef=null}};var So=(()=>{class o{_injector=E$1(ue$1);noop=()=>new Et;close=e=>Co(this._injector,e);block=()=>xo(this._injector);reposition=e=>Di(this._injector,e);static ɵfac=function(i){return new(i||o)};static ɵprov=cr$1({token:o,factory:o.ɵfac})}return o})();var kt=class{positionStrategy;scrollStrategy=new Et;panelClass=``;hasBackdrop=!1;backdropClass=`cdk-overlay-dark-backdrop`;disableAnimations;width;height;minWidth;minHeight;maxWidth;maxHeight;direction;disposeOnNavigation=!1;usePopover;eventPredicate;constructor(t){if(t){let e=Object.keys(t);for(let i of e)t[i]!==void 0&&(this[i]=t[i])}}};var Xt=class{connectionPair;scrollableViewProperties;constructor(t,e){this.connectionPair=t,this.scrollableViewProperties=e}};var wo=(()=>{class o{_attachedOverlays=[];_document=E$1(Wn$1);_isAttached=!1;ngOnDestroy(){this.detach()}add(e){this.remove(e),this._attachedOverlays.push(e)}remove(e){let i=this._attachedOverlays.indexOf(e);i>-1&&this._attachedOverlays.splice(i,1),this._attachedOverlays.length===0&&this.detach()}canReceiveEvent(e,i,n){return n.observers.length<1?!1:e.eventPredicate?e.eventPredicate(i):!0}static ɵfac=function(i){return new(i||o)};static ɵprov=cr$1({token:o,factory:o.ɵfac})}return o})();var Eo=(()=>{class o extends wo{_ngZone=E$1(Ce$1);_renderer=E$1(rr$1).createRenderer(null,null);_cleanupKeydown;add(e){super.add(e),this._isAttached||(this._ngZone.runOutsideAngular(()=>{this._cleanupKeydown=this._renderer.listen(`body`,`keydown`,this._keydownListener)}),this._isAttached=!0)}detach(){this._isAttached&&(this._cleanupKeydown?.(),this._isAttached=!1)}_keydownListener=e=>{let i=this._attachedOverlays;for(let n=i.length-1;n>-1;n--){let r=i[n];if(this.canReceiveEvent(r,e,r._keydownEvents)){this._ngZone.run(()=>r._keydownEvents.next(e));break}}};static ɵfac=function(i){return new(i||o)};static ɵprov=cr$1({token:o,factory:o.ɵfac})}return o})();var ko=(()=>{class o extends wo{_platform=E$1(T);_ngZone=E$1(Ce$1);_renderer=E$1(rr$1).createRenderer(null,null);_cursorOriginalValue;_cursorStyleIsSet=!1;_pointerDownEventTarget=null;_cleanups;add(e){if(super.add(e),!this._isAttached){let i=this._document.body,n={capture:!0},r=this._renderer;this._cleanups=this._ngZone.runOutsideAngular(()=>[r.listen(i,`pointerdown`,this._pointerDownListener,n),r.listen(i,`click`,this._clickListener,n),r.listen(i,`auxclick`,this._clickListener,n),r.listen(i,`contextmenu`,this._clickListener,n)]),this._platform.IOS&&!this._cursorStyleIsSet&&(this._cursorOriginalValue=i.style.cursor,i.style.cursor=`pointer`,this._cursorStyleIsSet=!0),this._isAttached=!0}}detach(){this._isAttached&&(this._cleanups?.forEach(e=>e()),this._cleanups=void 0,this._platform.IOS&&this._cursorStyleIsSet&&(this._document.body.style.cursor=this._cursorOriginalValue,this._cursorStyleIsSet=!1),this._isAttached=!1)}_pointerDownListener=e=>{this._pointerDownEventTarget=M(e)};_clickListener=e=>{let i=M(e),n=e.type===`click`&&this._pointerDownEventTarget?this._pointerDownEventTarget:i;this._pointerDownEventTarget=null;let r=this._attachedOverlays.slice();for(let a=r.length-1;a>-1;a--){let u=r[a],d=u._outsidePointerEvents;if(!(!u.hasAttached()||!this.canReceiveEvent(u,e,d))){if(go(u.overlayElement,i)||go(u.overlayElement,n))break;this._ngZone?this._ngZone.run(()=>d.next(e)):d.next(e)}}};static ɵfac=function(i){return new(i||o)};static ɵprov=cr$1({token:o,factory:o.ɵfac})}return o})();function go(o,t){let e=typeof ShadowRoot<`u`&&ShadowRoot,i=t;for(;i;){if(i===o)return!0;i=e&&i instanceof ShadowRoot?i.host:i.parentNode}return!1}var To=(()=>{class o{static ɵfac=function(i){return new(i||o)};static ɵcmp=eE({type:o,selectors:[[`ng-component`]],hostAttrs:[`cdk-overlay-style-loader`,``],decls:0,vars:0,template:function(i,n){},styles:[`.cdk-overlay-container, .cdk-global-overlay-wrapper {
  pointer-events: none;
  top: 0;
  left: 0;
  height: 100%;
  width: 100%;
}

.cdk-overlay-container {
  position: fixed;
}
@layer cdk-overlay {
  .cdk-overlay-container {
    z-index: 1000;
  }
}
.cdk-overlay-container:empty {
  display: none;
}

.cdk-global-overlay-wrapper {
  display: flex;
  position: absolute;
}
@layer cdk-overlay {
  .cdk-global-overlay-wrapper {
    z-index: 1000;
  }
}

.cdk-overlay-pane {
  position: absolute;
  pointer-events: auto;
  box-sizing: border-box;
  display: flex;
  max-width: 100%;
  max-height: 100%;
}
@layer cdk-overlay {
  .cdk-overlay-pane {
    z-index: 1000;
  }
}

.cdk-overlay-backdrop {
  position: absolute;
  top: 0;
  bottom: 0;
  left: 0;
  right: 0;
  pointer-events: auto;
  -webkit-tap-highlight-color: transparent;
  opacity: 0;
  touch-action: manipulation;
}
@layer cdk-overlay {
  .cdk-overlay-backdrop {
    z-index: 1000;
    transition: opacity 400ms cubic-bezier(0.25, 0.8, 0.25, 1);
  }
}
@media (prefers-reduced-motion) {
  .cdk-overlay-backdrop {
    transition-duration: 1ms;
  }
}

.cdk-overlay-backdrop-showing {
  opacity: 1;
}
@media (forced-colors: active) {
  .cdk-overlay-backdrop-showing {
    opacity: 0.6;
  }
}

@layer cdk-overlay {
  .cdk-overlay-dark-backdrop {
    background: rgba(0, 0, 0, 0.32);
  }
}

.cdk-overlay-transparent-backdrop {
  transition: visibility 1ms linear, opacity 1ms linear;
  visibility: hidden;
  opacity: 1;
}
.cdk-overlay-transparent-backdrop.cdk-overlay-backdrop-showing, .cdk-high-contrast-active .cdk-overlay-transparent-backdrop {
  opacity: 0;
  visibility: visible;
}

.cdk-overlay-backdrop-noop-animation {
  transition: none;
}

.cdk-overlay-connected-position-bounding-box {
  position: absolute;
  display: flex;
  flex-direction: column;
  min-width: 1px;
  min-height: 1px;
}
@layer cdk-overlay {
  .cdk-overlay-connected-position-bounding-box {
    z-index: 1000;
  }
}

.cdk-global-scrollblock {
  position: fixed;
  width: 100%;
  overflow-y: scroll;
}

.cdk-overlay-popover {
  background: none;
  border: none;
  padding: 0;
  outline: 0;
  overflow: visible;
  position: fixed;
  pointer-events: none;
  white-space: normal;
  color: inherit;
  text-decoration: none;
  width: 100%;
  height: 100%;
  inset: auto;
  top: 0;
  left: 0;
}
.cdk-overlay-popover::backdrop {
  display: none;
}
.cdk-overlay-popover .cdk-overlay-backdrop {
  position: fixed;
  z-index: auto;
}
`],encapsulation:2})}return o})();var Ro=(()=>{class o{_platform=E$1(T);_containerElement;_document=E$1(Wn$1);_styleLoader=E$1($t$1);ngOnDestroy(){this._containerElement?.remove()}getContainerElement(){return this._loadStyles(),this._containerElement||this._createContainer(),this._containerElement}_createContainer(){let e=`cdk-overlay-container`;if(this._platform.isBrowser||G()){let n=this._document.querySelectorAll(`.${e}[platform="server"], .${e}[platform="test"]`);for(let r=0;r<n.length;r++)n[r].remove()}let i=this._document.createElement(`div`);i.classList.add(e),G()?i.setAttribute(`platform`,`test`):this._platform.isBrowser||i.setAttribute(`platform`,`server`),this._document.body.appendChild(i),this._containerElement=i}_loadStyles(){this._styleLoader.load(To)}static ɵfac=function(i){return new(i||o)};static ɵprov=cr$1({token:o,factory:o.ɵfac})}return o})();var Li=class{_renderer;_ngZone;element;_cleanupClick;_cleanupTransitionEnd;_fallbackTimeout;constructor(t,e,i,n){this._renderer=e,this._ngZone=i,this.element=t.createElement(`div`),this.element.classList.add(`cdk-overlay-backdrop`),this._cleanupClick=e.listen(this.element,`click`,n)}detach(){this._ngZone.runOutsideAngular(()=>{let t=this.element;clearTimeout(this._fallbackTimeout),this._cleanupTransitionEnd?.(),this._cleanupTransitionEnd=this._renderer.listen(t,`transitionend`,this.dispose),this._fallbackTimeout=setTimeout(this.dispose,500),t.style.pointerEvents=`none`,t.classList.remove(`cdk-overlay-backdrop-showing`)})}dispose=()=>{clearTimeout(this._fallbackTimeout),this._cleanupClick?.(),this._cleanupTransitionEnd?.(),this._cleanupClick=this._cleanupTransitionEnd=this._fallbackTimeout=void 0,this.element.remove()}};function Oi(o){return o&&o.nodeType===1}var Ii=zn$1([]);var Jt=class{_portalOutlet;_host;_pane;_config;_ngZone;_keyboardDispatcher;_document;_location;_outsideClickDispatcher;_animationsDisabled;_injector;_renderer;_backdropClick=new ee;_attachments=new ee;_detachments=new ee;_positionStrategy;_scrollStrategy;_locationChanges;_backdropRef=null;_detachContentMutationObserver;_detachContentAfterRenderRef;_disposed=!1;_previousHostParent;_keydownEvents=new ee;_outsidePointerEvents=new ee;_afterNextRenderRef;constructor(t,e,i,n,r,a,u,d,m,g=!1,y,_){this._portalOutlet=t,this._host=e,this._pane=i,this._config=n,this._ngZone=r,this._keyboardDispatcher=a,this._document=u,this._location=d,this._outsideClickDispatcher=m,this._animationsDisabled=g,this._injector=y,this._renderer=_,n.scrollStrategy&&(this._scrollStrategy=n.scrollStrategy,this._scrollStrategy.attach(this)),this._positionStrategy=n.positionStrategy}get overlayElement(){return this._pane}get backdropElement(){return this._backdropRef?.element||null}get hostElement(){return this._host}get eventPredicate(){return this._config?.eventPredicate||null}attach(t){if(this._disposed)return null;this._attachHost();let e=this._portalOutlet.attach(t);if(this._positionStrategy?.attach(this),this._updateStackingOrder(),this._updateElementSize(),this._updateElementDirection(),Cp(()=>{Ii.update(i=>i.includes(this)?i:[...i,this])}),this._scrollStrategy&&this._scrollStrategy.enable(),this._afterNextRenderRef?.destroy(),this._afterNextRenderRef=fy(()=>{this.hasAttached()&&this.updatePosition()},{injector:this._injector}),this._togglePointerEvents(!0),this._config.hasBackdrop&&this._attachBackdrop(),this._config.panelClass&&this._toggleClasses(this._pane,this._config.panelClass,!0),this._attachments.next(),this._completeDetachContent(),this._keyboardDispatcher.add(this),this._config.disposeOnNavigation===!0||this._config.disposeOnNavigation===`pop-state`){let i=this._location.subscribe(()=>this.dispose());this._locationChanges=()=>i.unsubscribe()}else this._config.disposeOnNavigation===`url-change`&&(this._locationChanges=this._location.onUrlChange(()=>this.dispose()));return this._outsideClickDispatcher.add(this),typeof e?.onDestroy==`function`&&e.onDestroy(()=>{this.hasAttached()&&this._ngZone.runOutsideAngular(()=>Promise.resolve().then(()=>this.detach()))}),e}detach(){if(!this.hasAttached())return;this.detachBackdrop(),this._togglePointerEvents(!1),this._positionStrategy&&this._positionStrategy.detach&&this._positionStrategy.detach(),this._scrollStrategy&&this._scrollStrategy.disable();let t=this._portalOutlet.detach();return this._detachments.next(),this._completeDetachContent(),this._keyboardDispatcher.remove(this),this._detachContentWhenEmpty(),this._locationChanges?.(),this._outsideClickDispatcher.remove(this),Cp(()=>{Ii.update(e=>e.filter(i=>i!==this))}),t}dispose(){if(this._disposed)return;let t=this.hasAttached();this._positionStrategy&&this._positionStrategy.dispose(),this._disposeScrollStrategy(),this._backdropRef?.dispose(),this._locationChanges?.(),this._keyboardDispatcher.remove(this),this._portalOutlet.dispose(),this._attachments.complete(),this._backdropClick.complete(),this._keydownEvents.complete(),this._outsidePointerEvents.complete(),this._outsideClickDispatcher.remove(this),this._host?.remove(),this._afterNextRenderRef?.destroy(),this._previousHostParent=this._pane=this._host=this._backdropRef=null,t&&this._detachments.next(),this._detachments.complete(),this._completeDetachContent(),this._disposed=!0,Cp(()=>{Ii.update(e=>e.filter(i=>i!==this))})}hasAttached(){return this._portalOutlet.hasAttached()}backdropClick(){return this._backdropClick}attachments(){return this._attachments}detachments(){return this._detachments}keydownEvents(){return this._keydownEvents}outsidePointerEvents(){return this._outsidePointerEvents}getConfig(){return this._config}updatePosition(){this._positionStrategy&&this._positionStrategy.apply()}updatePositionStrategy(t){t!==this._positionStrategy&&(this._positionStrategy&&this._positionStrategy.dispose(),this._positionStrategy=t,this.hasAttached()&&(t.attach(this),this.updatePosition()))}updateSize(t){this._config=k(k({},this._config),t),this._updateElementSize()}setDirection(t){this._config=l(k({},this._config),{direction:t}),this._updateElementDirection()}addPanelClass(t){this._pane&&this._toggleClasses(this._pane,t,!0)}removePanelClass(t){this._pane&&this._toggleClasses(this._pane,t,!1)}getDirection(){let t=this._config.direction;return t?typeof t==`string`?t:t.value:`ltr`}updateScrollStrategy(t){t!==this._scrollStrategy&&(this._disposeScrollStrategy(),this._scrollStrategy=t,this.hasAttached()&&(t.attach(this),t.enable()))}_updateElementDirection(){this._host.setAttribute(`dir`,this.getDirection())}_updateElementSize(){if(!this._pane)return;let t=this._pane.style;t.width=W(this._config.width),t.height=W(this._config.height),t.minWidth=W(this._config.minWidth),t.minHeight=W(this._config.minHeight),t.maxWidth=W(this._config.maxWidth),t.maxHeight=W(this._config.maxHeight)}_togglePointerEvents(t){this._pane.style.pointerEvents=t?``:`none`}_attachHost(){if(!this._host.parentElement){let t=this._config.usePopover?this._positionStrategy?.getPopoverInsertionPoint?.():null;Oi(t)?t.after(this._host):t?.type===`parent`?t.element.appendChild(this._host):this._previousHostParent?.appendChild(this._host)}if(this._config.usePopover)try{this._host.showPopover()}catch{}}_attachBackdrop(){let t=`cdk-overlay-backdrop-showing`;this._backdropRef?.dispose(),this._backdropRef=new Li(this._document,this._renderer,this._ngZone,e=>{this._backdropClick.next(e)}),this._animationsDisabled&&this._backdropRef.element.classList.add(`cdk-overlay-backdrop-noop-animation`),this._config.backdropClass&&this._toggleClasses(this._backdropRef.element,this._config.backdropClass,!0),this._config.usePopover?this._host.prepend(this._backdropRef.element):this._host.parentElement.insertBefore(this._backdropRef.element,this._host),!this._animationsDisabled&&typeof requestAnimationFrame<`u`?this._ngZone.runOutsideAngular(()=>{requestAnimationFrame(()=>this._backdropRef?.element.classList.add(t))}):this._backdropRef.element.classList.add(t)}_updateStackingOrder(){!this._config.usePopover&&this._host.nextSibling&&this._host.parentNode.appendChild(this._host)}detachBackdrop(){this._animationsDisabled?(this._backdropRef?.dispose(),this._backdropRef=null):this._backdropRef?.detach()}_toggleClasses(t,e,i){let n=F(e||[]).filter(r=>!!r);n.length&&(i?t.classList.add(...n):t.classList.remove(...n))}_detachContentWhenEmpty(){let t=!1;try{this._detachContentAfterRenderRef=fy(()=>{t=!0,this._detachContent()},{injector:this._injector})}catch(e){if(t)throw e;this._detachContent()}globalThis.MutationObserver&&this._pane&&(this._detachContentMutationObserver||=new globalThis.MutationObserver(()=>{this._detachContent()}),this._detachContentMutationObserver.observe(this._pane,{childList:!0}))}_detachContent(){(!this._pane||!this._host||this._pane.children.length===0)&&(this._pane&&this._config.panelClass&&this._toggleClasses(this._pane,this._config.panelClass,!1),this._host&&this._host.parentElement&&(this._previousHostParent=this._host.parentElement,this._host.remove()),this._completeDetachContent())}_completeDetachContent(){this._detachContentAfterRenderRef?.destroy(),this._detachContentAfterRenderRef=void 0,this._detachContentMutationObserver?.disconnect()}_disposeScrollStrategy(){let t=this._scrollStrategy;t?.disable(),t?.detach?.()}};var ho=`cdk-overlay-connected-position-bounding-box`;var Rr=/([A-Za-z%]+)$/;function Ai(o,t){return new Qt(t,o.get(Ct),o.get(Wn$1),o.get(T),o.get(Ro))}var Qt=class{_viewportRuler;_document;_platform;_overlayContainer;_overlayRef;_isInitialRender=!1;_lastBoundingBoxSize={width:0,height:0};_isPushed=!1;_canPush=!0;_growAfterOpen=!1;_hasFlexibleDimensions=!0;_positionLocked=!1;_originRect;_overlayRect;_viewportRect;_containerRect;_viewportMargin=0;_scrollables=[];_preferredPositions=[];_origin;_pane;_isDisposed=!1;_boundingBox=null;_lastPosition=null;_lastScrollVisibility=null;_positionChanges=new ee;_resizeSubscription=Q.EMPTY;_offsetX=0;_offsetY=0;_transformOriginSelector;_appliedPanelClasses=[];_previousPushAmount=null;_popoverLocation=`global`;positionChanges=this._positionChanges;get positions(){return this._preferredPositions}constructor(t,e,i,n,r){this._viewportRuler=e,this._document=i,this._platform=n,this._overlayContainer=r,this.setOrigin(t)}attach(t){this._overlayRef&&this._overlayRef,this._validatePositions(),t.hostElement.classList.add(ho),this._overlayRef=t,this._boundingBox=t.hostElement,this._pane=t.overlayElement,this._isDisposed=!1,this._isInitialRender=!0,this._lastPosition=null,this._resizeSubscription.unsubscribe(),this._resizeSubscription=this._viewportRuler.change().subscribe(()=>{this._isInitialRender=!0,this.apply()})}apply(){if(this._isDisposed||!this._platform.isBrowser)return;if(!this._isInitialRender&&this._positionLocked&&this._lastPosition){this.reapplyLastPosition();return}this._clearPanelClasses(),this._resetOverlayElementStyles(),this._resetBoundingBoxStyles(),this._viewportRect=this._getNarrowedViewportRect(),this._originRect=this._getOriginRect(),this._overlayRect=this._pane.getBoundingClientRect(),this._containerRect=this._getContainerRect();let t=this._originRect,e=this._overlayRect,i=this._viewportRect,n=this._containerRect,r=[],a;for(let u of this._preferredPositions){let d=this._getOriginPoint(t,n,u),m=this._getOverlayPoint(d,e,u),g=this._getOverlayFit(m,e,i,u);if(g.isCompletelyWithinViewport){this._isPushed=!1,this._applyPosition(u,d);return}if(this._canFitWithFlexibleDimensions(g,m,i)){r.push({position:u,origin:d,overlayRect:e,boundingBoxRect:this._calculateBoundingBoxRect(d,u)});continue}(!a||a.overlayFit.visibleArea<g.visibleArea)&&(a={overlayFit:g,overlayPoint:m,originPoint:d,position:u,overlayRect:e})}if(r.length){let u=null,d=-1;for(let m of r){let g=m.boundingBoxRect.width*m.boundingBoxRect.height*(m.position.weight||1);g>d&&(d=g,u=m)}this._isPushed=!1,this._applyPosition(u.position,u.origin);return}if(this._canPush){this._isPushed=!0,this._applyPosition(a.position,a.originPoint);return}this._applyPosition(a.position,a.originPoint)}detach(){this._clearPanelClasses(),this._lastPosition=null,this._previousPushAmount=null,this._resizeSubscription.unsubscribe()}dispose(){this._isDisposed||(this._boundingBox&&Ze(this._boundingBox.style,{top:``,left:``,right:``,bottom:``,height:``,width:``,alignItems:``,justifyContent:``}),this._pane&&this._resetOverlayElementStyles(),this._overlayRef&&this._overlayRef.hostElement.classList.remove(ho),this.detach(),this._positionChanges.complete(),this._overlayRef=this._boundingBox=null,this._isDisposed=!0)}reapplyLastPosition(){if(this._isDisposed||!this._platform.isBrowser)return;let t=this._lastPosition;t?(this._originRect=this._getOriginRect(),this._overlayRect=this._pane.getBoundingClientRect(),this._viewportRect=this._getNarrowedViewportRect(),this._containerRect=this._getContainerRect(),this._applyPosition(t,this._getOriginPoint(this._originRect,this._containerRect,t))):this.apply()}withScrollableContainers(t){return this._scrollables=t,this}withPositions(t){return this._preferredPositions=t,t.indexOf(this._lastPosition)===-1&&(this._lastPosition=null),this._validatePositions(),this}withViewportMargin(t){return this._viewportMargin=t,this}withFlexibleDimensions(t=!0){return this._hasFlexibleDimensions=t,this}withGrowAfterOpen(t=!0){return this._growAfterOpen=t,this}withPush(t=!0){return this._canPush=t,this}withLockedPosition(t=!0){return this._positionLocked=t,this}setOrigin(t){return this._origin=t,this}withDefaultOffsetX(t){return this._offsetX=t,this}withDefaultOffsetY(t){return this._offsetY=t,this}withTransformOriginOn(t){return this._transformOriginSelector=t,this}withPopoverLocation(t){return this._popoverLocation=t,this}getPopoverInsertionPoint(){return this._popoverLocation===`global`?null:this._popoverLocation!==`inline`?this._popoverLocation:this._origin instanceof lr$1?this._origin.nativeElement:Oi(this._origin)?this._origin:null}_getOriginPoint(t,e,i){let n;if(i.originX==`center`)n=t.left+t.width/2;else{let a=this._isRtl()?t.right:t.left,u=this._isRtl()?t.left:t.right;n=i.originX==`start`?a:u}e.left<0&&(n-=e.left);let r;return i.originY==`center`?r=t.top+t.height/2:r=i.originY==`top`?t.top:t.bottom,e.top<0&&(r-=e.top),{x:n,y:r}}_getOverlayPoint(t,e,i){let n;i.overlayX==`center`?n=-e.width/2:i.overlayX===`start`?n=this._isRtl()?-e.width:0:n=this._isRtl()?0:-e.width;let r;return i.overlayY==`center`?r=-e.height/2:r=i.overlayY==`top`?0:-e.height,{x:t.x+n,y:t.y+r}}_getOverlayFit(t,e,i,n){let r=vo(e),{x:a,y:u}=t,d=this._getOffset(n,`x`),m=this._getOffset(n,`y`);d&&(a+=d),m&&(u+=m);let g=0-a,y=a+r.width-i.width,_=0-u,h=u+r.height-i.height,T=this._subtractOverflows(r.width,g,y),V=this._subtractOverflows(r.height,_,h),C=T*V;return{visibleArea:C,isCompletelyWithinViewport:r.width*r.height===C,fitsInViewportVertically:V===r.height,fitsInViewportHorizontally:T==r.width}}_canFitWithFlexibleDimensions(t,e,i){if(this._hasFlexibleDimensions){let n=i.bottom-e.y,r=i.right-e.x,a=yo(this._overlayRef.getConfig().minHeight),u=yo(this._overlayRef.getConfig().minWidth),d=t.fitsInViewportVertically||a!=null&&a<=n,m=t.fitsInViewportHorizontally||u!=null&&u<=r;return d&&m}return!1}_pushOverlayOnScreen(t,e,i){if(this._previousPushAmount&&this._positionLocked)return{x:t.x+this._previousPushAmount.x,y:t.y+this._previousPushAmount.y};let n=vo(e),r=this._viewportRect,a=Math.max(t.x+n.width-r.width,0),u=Math.max(t.y+n.height-r.height,0),d=Math.max(r.top-i.top-t.y,0),m=Math.max(r.left-i.left-t.x,0),g=0,y=0;return n.width<=r.width?g=m||-a:g=t.x<this._getViewportMarginStart()?r.left-i.left-t.x:0,n.height<=r.height?y=d||-u:y=t.y<this._getViewportMarginTop()?r.top-i.top-t.y:0,this._previousPushAmount={x:g,y},{x:t.x+g,y:t.y+y}}_applyPosition(t,e){if(this._setTransformOrigin(t),this._setOverlayElementStyles(e,t),this._setBoundingBoxStyles(e,t),t.panelClass&&this._addPanelClasses(t.panelClass),this._positionChanges.observers.length){let i=this._getScrollVisibility();if(t!==this._lastPosition||!this._lastScrollVisibility||!Vr(this._lastScrollVisibility,i)){let n=new Xt(t,i);this._positionChanges.next(n)}this._lastScrollVisibility=i}this._lastPosition=t,this._isInitialRender=!1}_setTransformOrigin(t){if(!this._transformOriginSelector)return;let e=this._boundingBox.querySelectorAll(this._transformOriginSelector),i,n=t.overlayY;t.overlayX===`center`?i=`center`:this._isRtl()?i=t.overlayX===`start`?`right`:`left`:i=t.overlayX===`start`?`left`:`right`;for(let r=0;r<e.length;r++)e[r].style.transformOrigin=`${i} ${n}`}_calculateBoundingBoxRect(t,e){let i=this._viewportRect,n=this._isRtl(),r,a,u;if(e.overlayY===`top`)a=t.y,r=i.height-a+this._getViewportMarginBottom();else if(e.overlayY===`bottom`)u=i.height-t.y+this._getViewportMarginTop()+this._getViewportMarginBottom(),r=i.height-u+this._getViewportMarginTop();else{let h=Math.min(i.bottom-t.y+i.top,t.y),T=this._lastBoundingBoxSize.height;r=h*2,a=t.y-h,r>T&&!this._isInitialRender&&!this._growAfterOpen&&(a=t.y-T/2)}let d=e.overlayX===`start`&&!n||e.overlayX===`end`&&n,m=e.overlayX===`end`&&!n||e.overlayX===`start`&&n,g,y,_;if(m)_=i.width-t.x+this._getViewportMarginStart()+this._getViewportMarginEnd(),g=t.x-this._getViewportMarginStart();else if(d)y=t.x,g=i.right-t.x-this._getViewportMarginEnd();else{let h=Math.min(i.right-t.x+i.left,t.x),T=this._lastBoundingBoxSize.width;g=h*2,y=t.x-h,g>T&&!this._isInitialRender&&!this._growAfterOpen&&(y=t.x-T/2)}return{top:a,left:y,bottom:u,right:_,width:g,height:r}}_setBoundingBoxStyles(t,e){let i=this._calculateBoundingBoxRect(t,e);!this._isInitialRender&&!this._growAfterOpen&&(i.height=Math.min(i.height,this._lastBoundingBoxSize.height),i.width=Math.min(i.width,this._lastBoundingBoxSize.width));let n={};if(this._hasExactPosition())n.top=n.left=`0`,n.bottom=n.right=`auto`,n.maxHeight=n.maxWidth=``,n.width=n.height=`100%`;else{let r=this._overlayRef.getConfig().maxHeight,a=this._overlayRef.getConfig().maxWidth;n.width=W(i.width),n.height=W(i.height),n.top=W(i.top)||`auto`,n.bottom=W(i.bottom)||`auto`,n.left=W(i.left)||`auto`,n.right=W(i.right)||`auto`,e.overlayX===`center`?n.alignItems=`center`:n.alignItems=e.overlayX===`end`?`flex-end`:`flex-start`,e.overlayY===`center`?n.justifyContent=`center`:n.justifyContent=e.overlayY===`bottom`?`flex-end`:`flex-start`,r&&(n.maxHeight=W(r)),a&&(n.maxWidth=W(a))}this._lastBoundingBoxSize=i,Ze(this._boundingBox.style,n)}_resetBoundingBoxStyles(){Ze(this._boundingBox.style,{top:`0`,left:`0`,right:`0`,bottom:`0`,height:``,width:``,alignItems:``,justifyContent:``})}_resetOverlayElementStyles(){Ze(this._pane.style,{top:``,left:``,bottom:``,right:``,position:``,transform:``})}_setOverlayElementStyles(t,e){let i={},n=this._hasExactPosition(),r=this._hasFlexibleDimensions,a=this._overlayRef.getConfig();if(n){let g=this._viewportRuler.getViewportScrollPosition();Ze(i,this._getExactOverlayY(e,t,g)),Ze(i,this._getExactOverlayX(e,t,g))}else i.position=`static`;let u=``,d=this._getOffset(e,`x`),m=this._getOffset(e,`y`);d&&(u+=`translateX(${d}px) `),m&&(u+=`translateY(${m}px)`),i.transform=u.trim(),a.maxHeight&&(n?i.maxHeight=W(a.maxHeight):r&&(i.maxHeight=``)),a.maxWidth&&(n?i.maxWidth=W(a.maxWidth):r&&(i.maxWidth=``)),Ze(this._pane.style,i)}_getExactOverlayY(t,e,i){let n={top:``,bottom:``},r=this._getOverlayPoint(e,this._overlayRect,t);if(this._isPushed&&(r=this._pushOverlayOnScreen(r,this._overlayRect,i)),t.overlayY===`bottom`)n.bottom=`${this._document.documentElement.clientHeight-(r.y+this._overlayRect.height)}px`;else n.top=W(r.y);return n}_getExactOverlayX(t,e,i){let n={left:``,right:``},r=this._getOverlayPoint(e,this._overlayRect,t);this._isPushed&&(r=this._pushOverlayOnScreen(r,this._overlayRect,i));let a;if(this._isRtl()?a=t.overlayX===`end`?`left`:`right`:a=t.overlayX===`end`?`right`:`left`,a===`right`)n.right=`${this._document.documentElement.clientWidth-(r.x+this._overlayRect.width)}px`;else n.left=W(r.x);return n}_getScrollVisibility(){let t=this._getOriginRect(),e=this._pane.getBoundingClientRect(),i=this._scrollables.map(n=>n.getElementRef().nativeElement.getBoundingClientRect());return{isOriginClipped:_o(t,i),isOriginOutsideView:Fi(t,i),isOverlayClipped:_o(e,i),isOverlayOutsideView:Fi(e,i)}}_subtractOverflows(t,...e){return e.reduce((i,n)=>i-Math.max(n,0),t)}_getNarrowedViewportRect(){let t=this._document.documentElement.clientWidth,e=this._document.documentElement.clientHeight,i=this._viewportRuler.getViewportScrollPosition();return{top:i.top+this._getViewportMarginTop(),left:i.left+this._getViewportMarginStart(),right:i.left+t-this._getViewportMarginEnd(),bottom:i.top+e-this._getViewportMarginBottom(),width:t-this._getViewportMarginStart()-this._getViewportMarginEnd(),height:e-this._getViewportMarginTop()-this._getViewportMarginBottom()}}_isRtl(){return this._overlayRef.getDirection()===`rtl`}_hasExactPosition(){return!this._hasFlexibleDimensions||this._isPushed}_getOffset(t,e){return e===`x`?t.offsetX==null?this._offsetX:t.offsetX:t.offsetY==null?this._offsetY:t.offsetY}_validatePositions(){}_addPanelClasses(t){this._pane&&F(t).forEach(e=>{e!==``&&this._appliedPanelClasses.indexOf(e)===-1&&(this._appliedPanelClasses.push(e),this._pane.classList.add(e))})}_clearPanelClasses(){this._pane&&(this._appliedPanelClasses.forEach(t=>{this._pane.classList.remove(t)}),this._appliedPanelClasses=[])}_getViewportMarginStart(){return typeof this._viewportMargin==`number`?this._viewportMargin:this._viewportMargin?.start??0}_getViewportMarginEnd(){return typeof this._viewportMargin==`number`?this._viewportMargin:this._viewportMargin?.end??0}_getViewportMarginTop(){return typeof this._viewportMargin==`number`?this._viewportMargin:this._viewportMargin?.top??0}_getViewportMarginBottom(){return typeof this._viewportMargin==`number`?this._viewportMargin:this._viewportMargin?.bottom??0}_getOriginRect(){let t=this._origin;if(t instanceof lr$1)return t.nativeElement.getBoundingClientRect();if(t instanceof Element)return t.getBoundingClientRect();let e=t.width||0,i=t.height||0;return{top:t.y,bottom:t.y+i,left:t.x,right:t.x+e,height:i,width:e}}_getContainerRect(){let t=this._overlayRef.getConfig().usePopover&&this._popoverLocation!==`global`,e=this._overlayContainer.getContainerElement();t&&(e.style.display=`block`);let i=e.getBoundingClientRect();return t&&(e.style.display=``),i}};function Ze(o,t){for(let e in t)Object.hasOwn(t,e)&&(o[e]=t[e]);return o}function yo(o){if(typeof o!=`number`&&o!=null){let[t,e]=o.split(Rr);return!e||e===`px`?parseFloat(t):null}return o||null}function vo(o){return{top:Math.floor(o.top),right:Math.floor(o.right),bottom:Math.floor(o.bottom),left:Math.floor(o.left),width:Math.floor(o.width),height:Math.floor(o.height)}}function Vr(o,t){return o===t?!0:o.isOriginClipped===t.isOriginClipped&&o.isOriginOutsideView===t.isOriginOutsideView&&o.isOverlayClipped===t.isOverlayClipped&&o.isOverlayOutsideView===t.isOverlayOutsideView}var bo=`cdk-global-overlay-wrapper`;function Vo(o){return new Zt}var Zt=class{_overlayRef;_cssPosition=`static`;_topOffset=``;_bottomOffset=``;_alignItems=``;_xPosition=``;_xOffset=``;_width=``;_height=``;_isDisposed=!1;attach(t){let e=t.getConfig();this._overlayRef=t,this._width&&!e.width&&t.updateSize({width:this._width}),this._height&&!e.height&&t.updateSize({height:this._height}),t.hostElement.classList.add(bo),this._isDisposed=!1}top(t=``){return this._bottomOffset=``,this._topOffset=t,this._alignItems=`flex-start`,this}left(t=``){return this._xOffset=t,this._xPosition=`left`,this}bottom(t=``){return this._topOffset=``,this._bottomOffset=t,this._alignItems=`flex-end`,this}right(t=``){return this._xOffset=t,this._xPosition=`right`,this}start(t=``){return this._xOffset=t,this._xPosition=`start`,this}end(t=``){return this._xOffset=t,this._xPosition=`end`,this}width(t=``){return this._overlayRef?this._overlayRef.updateSize({width:t}):this._width=t,this}height(t=``){return this._overlayRef?this._overlayRef.updateSize({height:t}):this._height=t,this}centerHorizontally(t=``){return this.left(t),this._xPosition=`center`,this}centerVertically(t=``){return this.top(t),this._alignItems=`center`,this}apply(){if(!this._overlayRef||!this._overlayRef.hasAttached())return;let t=this._overlayRef.overlayElement.style,e=this._overlayRef.hostElement.style,{width:n,height:r,maxWidth:a,maxHeight:u}=this._overlayRef.getConfig(),d=(n===`100%`||n===`100vw`)&&(!a||a===`100%`||a===`100vw`),m=(r===`100%`||r===`100vh`)&&(!u||u===`100%`||u===`100vh`),g=this._xPosition,y=this._xOffset,_=this._overlayRef.getConfig().direction===`rtl`,h=``,T=``,V=``;d?V=`flex-start`:g===`center`?(V=`center`,_?T=y:h=y):_?g===`left`||g===`end`?(V=`flex-end`,h=y):(g===`right`||g===`start`)&&(V=`flex-start`,T=y):g===`left`||g===`start`?(V=`flex-start`,h=y):(g===`right`||g===`end`)&&(V=`flex-end`,T=y),t.position=this._cssPosition,t.marginLeft=d?`0`:h,t.marginTop=m?`0`:this._topOffset,t.marginBottom=this._bottomOffset,t.marginRight=d?`0`:T,e.justifyContent=V,e.alignItems=m?`flex-start`:this._alignItems}dispose(){if(this._isDisposed||!this._overlayRef)return;let t=this._overlayRef.overlayElement.style,e=this._overlayRef.hostElement,i=e.style;e.classList.remove(bo),i.justifyContent=i.alignItems=t.marginTop=t.marginBottom=t.marginLeft=t.marginRight=t.position=``,this._overlayRef=null,this._isDisposed=!0}};var No=(()=>{class o{_injector=E$1(ue$1);global(){return Vo()}flexibleConnectedTo(e){return Ai(this._injector,e)}static ɵfac=function(i){return new(i||o)};static ɵprov=cr$1({token:o,factory:o.ɵfac})}return o})();var Mi=new k$1(`OVERLAY_DEFAULT_CONFIG`);function $i(o,t){o.get($t$1).load(To);let e=o.get(Ro),i=o.get(Wn$1),n=o.get(N$1),r=o.get(hi$1),a=o.get(Le),u=o.get(ga$1,null,{optional:!0})||o.get(rr$1).createRenderer(null,null),d=new kt(t),m=o.get(Mi,null,{optional:!0})?.usePopover??!0;d.direction=d.direction||a.value,!i.body||!(`showPopover`in i.body)?d.usePopover=!1:d.usePopover=t?.usePopover??m;let g=i.createElement(`div`),y=i.createElement(`div`);g.id=n.getId(`cdk-overlay-`),g.classList.add(`cdk-overlay-pane`),y.appendChild(g),d.usePopover&&(y.setAttribute(`popover`,`manual`),y.classList.add(`cdk-overlay-popover`));let _=d.usePopover?d.positionStrategy?.getPopoverInsertionPoint?.():null;return Oi(_)?_.after(y):_?.type===`parent`?_.element.appendChild(y):e.getContainerElement().appendChild(y),new Jt(new zt(g,r,o),y,g,d,o.get(Ce$1),o.get(Eo),i,o.get(Te),o.get(ko),t?.disableAnimations??o.get(hg,null,{optional:!0})===`NoopAnimations`,o.get(ve),u)}var Io=(()=>{class o{scrollStrategies=E$1(So);_positionBuilder=E$1(No);_injector=E$1(ue$1);create(e){return $i(this._injector,e)}position(){return this._positionBuilder}static ɵfac=function(i){return new(i||o)};static ɵprov=cr$1({token:o,factory:o.ɵfac})}return o})();var Nr=[{originX:`start`,originY:`bottom`,overlayX:`start`,overlayY:`top`},{originX:`start`,originY:`top`,overlayX:`start`,overlayY:`bottom`},{originX:`end`,originY:`top`,overlayX:`end`,overlayY:`bottom`},{originX:`end`,originY:`bottom`,overlayX:`end`,overlayY:`top`}];var Ir=new k$1(`cdk-connected-overlay-scroll-strategy`,{providedIn:`root`,factory:()=>{let o=E$1(ue$1);return()=>Di(o)}});var Tt=(()=>{class o{elementRef=E$1(lr$1);static ɵfac=function(i){return new(i||o)};static ɵdir=iE({type:o,selectors:[[``,`cdk-overlay-origin`,``],[``,`overlay-origin`,``],[``,`cdkOverlayOrigin`,``]],exportAs:[`cdkOverlayOrigin`]})}return o})();var Fo=new k$1(`cdk-connected-overlay-default-config`);var Pi=(()=>{class o{_dir=E$1(Le,{optional:!0});_injector=E$1(ue$1);_overlayRef;_templatePortal;_backdropSubscription=Q.EMPTY;_attachSubscription=Q.EMPTY;_detachSubscription=Q.EMPTY;_positionSubscription=Q.EMPTY;_offsetX;_offsetY;_position;_scrollStrategyFactory=E$1(Ir);_ngZone=E$1(Ce$1);origin;positions;positionStrategy;get offsetX(){return this._offsetX}set offsetX(e){this._offsetX=e,this._position&&this._updatePositionStrategy(this._position)}get offsetY(){return this._offsetY}set offsetY(e){this._offsetY=e,this._position&&this._updatePositionStrategy(this._position)}width;height;minWidth;minHeight;backdropClass;panelClass;viewportMargin=0;scrollStrategy;open=!1;disableClose=!1;transformOriginSelector;hasBackdrop=!1;lockPosition=!1;flexibleDimensions=!1;growAfterOpen=!1;push=!1;disposeOnNavigation=!1;usePopover;matchWidth=!1;set _config(e){typeof e!=`string`&&this._assignConfig(e)}backdropClick=new Oe$1;positionChange=new Oe$1;attach=new Oe$1;detach=new Oe$1;overlayKeydown=new Oe$1;overlayOutsideClick=new Oe$1;constructor(){let e=E$1(nr$1),i=E$1(pi),n=E$1(Fo,{optional:!0}),r=E$1(Mi,{optional:!0});this.usePopover=r?.usePopover===!1?null:`global`,this._templatePortal=new wt(e,i),this.scrollStrategy=this._scrollStrategyFactory(),n&&this._assignConfig(n)}get overlayRef(){return this._overlayRef}get dir(){return this._dir?this._dir.value:`ltr`}ngOnDestroy(){this._attachSubscription.unsubscribe(),this._detachSubscription.unsubscribe(),this._backdropSubscription.unsubscribe(),this._positionSubscription.unsubscribe(),this._overlayRef?.dispose()}ngOnChanges(e){this._position&&(this._updatePositionStrategy(this._position),this._overlayRef?.updateSize({width:this._getWidth(),minWidth:this.minWidth,height:this.height,minHeight:this.minHeight}),e.origin&&this.open&&this._position.apply()),e.open&&(this.open?this.attachOverlay():this.detachOverlay())}_createOverlay(){(!this.positions||!this.positions.length)&&(this.positions=Nr);let e=this._overlayRef=$i(this._injector,this._buildConfig());this._attachSubscription=e.attachments().subscribe(()=>this.attach.emit()),this._detachSubscription=e.detachments().subscribe(()=>this.detach.emit()),e.keydownEvents().subscribe(i=>{this.overlayKeydown.next(i),i.keyCode===27&&!this.disableClose&&!L(i)&&(i.preventDefault(),this.detachOverlay())}),this._overlayRef.outsidePointerEvents().subscribe(i=>{let n=this._getOriginElement(),r=M(i);(!n||n!==r&&!n.contains(r))&&this.overlayOutsideClick.next(i)})}_buildConfig(){let e=this._position=this.positionStrategy||this._createPositionStrategy(),i=new kt({direction:this._dir||`ltr`,positionStrategy:e,scrollStrategy:this.scrollStrategy,hasBackdrop:this.hasBackdrop,disposeOnNavigation:this.disposeOnNavigation,usePopover:!!this.usePopover});return(this.height||this.height===0)&&(i.height=this.height),(this.minWidth||this.minWidth===0)&&(i.minWidth=this.minWidth),(this.minHeight||this.minHeight===0)&&(i.minHeight=this.minHeight),this.backdropClass&&(i.backdropClass=this.backdropClass),this.panelClass&&(i.panelClass=this.panelClass),i}_updatePositionStrategy(e){let i=this.positions.map(n=>({originX:n.originX,originY:n.originY,overlayX:n.overlayX,overlayY:n.overlayY,offsetX:n.offsetX||this.offsetX,offsetY:n.offsetY||this.offsetY,panelClass:n.panelClass||void 0}));return e.setOrigin(this._getOrigin()).withPositions(i).withFlexibleDimensions(this.flexibleDimensions).withPush(this.push).withGrowAfterOpen(this.growAfterOpen).withViewportMargin(this.viewportMargin).withLockedPosition(this.lockPosition).withTransformOriginOn(this.transformOriginSelector).withPopoverLocation(this.usePopover===null?`global`:this.usePopover)}_createPositionStrategy(){let e=Ai(this._injector,this._getOrigin());return this._updatePositionStrategy(e),e}_getOrigin(){return this.origin instanceof Tt?this.origin.elementRef:this.origin}_getOriginElement(){return this.origin instanceof Tt?this.origin.elementRef.nativeElement:this.origin instanceof lr$1?this.origin.nativeElement:typeof Element<`u`&&this.origin instanceof Element?this.origin:null}_getWidth(){return this.width?this.width:this.matchWidth?this._getOriginElement()?.getBoundingClientRect?.().width:void 0}attachOverlay(){this._overlayRef||this._createOverlay();let e=this._overlayRef;e.getConfig().hasBackdrop=this.hasBackdrop,e.updateSize({width:this._getWidth()}),e.hasAttached()||e.attach(this._templatePortal),this.hasBackdrop?this._backdropSubscription=e.backdropClick().subscribe(i=>this.backdropClick.emit(i)):this._backdropSubscription.unsubscribe(),this._positionSubscription.unsubscribe(),this.positionChange.observers.length>0&&(this._positionSubscription=this._position.positionChanges.pipe(kh(()=>this.positionChange.observers.length>0)).subscribe(i=>{this._ngZone.run(()=>this.positionChange.emit(i)),this.positionChange.observers.length===0&&this._positionSubscription.unsubscribe()})),this.open=!0}detachOverlay(){this._overlayRef?.detach(),this._backdropSubscription.unsubscribe(),this._positionSubscription.unsubscribe(),this.open=!1}_assignConfig(e){this.origin=e.origin??this.origin,this.positions=e.positions??this.positions,this.positionStrategy=e.positionStrategy??this.positionStrategy,this.offsetX=e.offsetX??this.offsetX,this.offsetY=e.offsetY??this.offsetY,this.width=e.width??this.width,this.height=e.height??this.height,this.minWidth=e.minWidth??this.minWidth,this.minHeight=e.minHeight??this.minHeight,this.backdropClass=e.backdropClass??this.backdropClass,this.panelClass=e.panelClass??this.panelClass,this.viewportMargin=e.viewportMargin??this.viewportMargin,this.scrollStrategy=e.scrollStrategy??this.scrollStrategy,this.disableClose=e.disableClose??this.disableClose,this.transformOriginSelector=e.transformOriginSelector??this.transformOriginSelector,this.hasBackdrop=e.hasBackdrop??this.hasBackdrop,this.lockPosition=e.lockPosition??this.lockPosition,this.flexibleDimensions=e.flexibleDimensions??this.flexibleDimensions,this.growAfterOpen=e.growAfterOpen??this.growAfterOpen,this.push=e.push??this.push,this.disposeOnNavigation=e.disposeOnNavigation??this.disposeOnNavigation,this.usePopover=e.usePopover??this.usePopover,this.matchWidth=e.matchWidth??this.matchWidth}static ɵfac=function(i){return new(i||o)};static ɵdir=iE({type:o,selectors:[[``,`cdk-connected-overlay`,``],[``,`connected-overlay`,``],[``,`cdkConnectedOverlay`,``]],inputs:{origin:[0,`cdkConnectedOverlayOrigin`,`origin`],positions:[0,`cdkConnectedOverlayPositions`,`positions`],positionStrategy:[0,`cdkConnectedOverlayPositionStrategy`,`positionStrategy`],offsetX:[0,`cdkConnectedOverlayOffsetX`,`offsetX`],offsetY:[0,`cdkConnectedOverlayOffsetY`,`offsetY`],width:[0,`cdkConnectedOverlayWidth`,`width`],height:[0,`cdkConnectedOverlayHeight`,`height`],minWidth:[0,`cdkConnectedOverlayMinWidth`,`minWidth`],minHeight:[0,`cdkConnectedOverlayMinHeight`,`minHeight`],backdropClass:[0,`cdkConnectedOverlayBackdropClass`,`backdropClass`],panelClass:[0,`cdkConnectedOverlayPanelClass`,`panelClass`],viewportMargin:[0,`cdkConnectedOverlayViewportMargin`,`viewportMargin`],scrollStrategy:[0,`cdkConnectedOverlayScrollStrategy`,`scrollStrategy`],open:[0,`cdkConnectedOverlayOpen`,`open`],disableClose:[0,`cdkConnectedOverlayDisableClose`,`disableClose`],transformOriginSelector:[0,`cdkConnectedOverlayTransformOriginOn`,`transformOriginSelector`],hasBackdrop:[2,`cdkConnectedOverlayHasBackdrop`,`hasBackdrop`,DL],lockPosition:[2,`cdkConnectedOverlayLockPosition`,`lockPosition`,DL],flexibleDimensions:[2,`cdkConnectedOverlayFlexibleDimensions`,`flexibleDimensions`,DL],growAfterOpen:[2,`cdkConnectedOverlayGrowAfterOpen`,`growAfterOpen`,DL],push:[2,`cdkConnectedOverlayPush`,`push`,DL],disposeOnNavigation:[2,`cdkConnectedOverlayDisposeOnNavigation`,`disposeOnNavigation`,e=>e===`url-change`||e===`pop-state`?e:DL(e)],usePopover:[0,`cdkConnectedOverlayUsePopover`,`usePopover`],matchWidth:[2,`cdkConnectedOverlayMatchWidth`,`matchWidth`,DL],_config:[0,`cdkConnectedOverlay`,`_config`]},outputs:{backdropClick:`backdropClick`,positionChange:`positionChange`,attach:`attach`,detach:`detach`,overlayKeydown:`overlayKeydown`,overlayOutsideClick:`overlayOutsideClick`},exportAs:[`cdkConnectedOverlay`],features:[_g]})}return o})();var Bi=(()=>{class o{static ɵfac=function(i){return new(i||o)};static ɵmod=nE({type:o});static ɵinj=pl$1({providers:[Io],imports:[Wt$1,po,Ti,Ti]})}return o})();var Lr=[`triggerBtn`];var Dr=[`searchInput`];var Or=(o,t)=>t.id;function Ar(o,t){if(o&1&&(ni(0,`span`,6),uI(1),fc()),o&2){let e=LE();Ay(),pp(e.type)}}function Mr(o,t){if(o&1&&wE(0,Ar,2,1,`span`,6),o&2){let e=LE();TE(e.compact()?-1:0)}}function $r(o,t){o&1&&(ni(0,`em`,23),uI(1,`*`),fc())}function Pr(o,t){if(o&1&&(ni(0,`span`,24),uI(1),fc()),o&2){let e=LE().$implicit;Ay(),pp(e.name)}}function Br(o,t){o&1&&(ni(0,`span`,25),uI(1,`same`),fc())}function qr(o,t){if(o&1){let e=RE();ni(0,`button`,20),Kf(`mouseenter`,function(){let n=Vl$1(e).$index,r=LE(2);return Hl$1(r.highlightIdx.set(n))})(`click`,function(){let n=Vl$1(e).$implicit,r=LE(2);return Hl$1(r.pickField(n.id))}),ni(1,`span`,21)(2,`span`,22),uI(3),wE(4,$r,2,0,`em`,23),fc(),wE(5,Pr,2,1,`span`,24),fc(),wE(6,Br,2,0,`span`,25),ni(7,`span`,6),uI(8),fc()()}if(o&2){let e=t.$implicit,i=t.$index,n=LE(2);sp(`selected`,e.id===n.value())(`highlighted`,i===n.highlightIdx()),Gf(`aria-selected`,e.id===n.value()),Ay(3),yc(` `,e.label),Ay(),TE(e.required?4:-1),Ay(),TE(e.name!==e.label?5:-1),Ay(),TE(n.excludeFieldId()===e.id?6:-1),Ay(2),pp(e.type)}}function Ur(o,t){if(o&1&&(ni(0,`div`,19),uI(1),fc()),o&2){let e=LE(2);Ay(),yc(`No fields match "`,e.query(),`"`)}}function jr(o,t){if(o&1){let e=RE();ni(0,`div`,7),Kf(`pointerdown`,function(n){return n.stopPropagation()})(`click`,function(n){return n.stopPropagation()}),ni(1,`div`,8)(2,`div`,9)(3,`mat-icon`,10),uI(4,`search`),fc(),ni(5,`input`,11,1),Kf(`input`,function(n){Vl$1(e);let r=LE();return Hl$1(r.onQueryInput(n.target.value))})(`keydown`,function(n){Vl$1(e);let r=LE();return Hl$1(r.onSearchKeydown(n))}),fc()(),ni(7,`div`,12)(8,`button`,13),Kf(`click`,function(){Vl$1(e);let n=LE();return Hl$1(n.sortMode.set(`schema`))}),uI(9,` Order `),fc(),ni(10,`button`,14),Kf(`click`,function(){Vl$1(e);let n=LE();return Hl$1(n.sortMode.set(`asc`))}),uI(11,` A–Z `),fc(),ni(12,`button`,15),Kf(`click`,function(){Vl$1(e);let n=LE();return Hl$1(n.sortMode.set(`desc`))}),uI(13,` Z–A `),fc(),ni(14,`button`,16),Kf(`click`,function(){Vl$1(e);let n=LE();return Hl$1(n.sortMode.set(`type`))}),uI(15,` Type `),fc()()(),ni(16,`div`,17),NE(17,qr,9,10,`button`,18,Or,!1,Ur,2,1,`div`,19),fc()()}if(o&2){let e=LE();Gf(`aria-label`,e.ariaLabel()+` options`),Ay(5),Wf(`value`,e.query()),Ay(3),sp(`active`,e.sortMode()===`schema`),Ay(2),sp(`active`,e.sortMode()===`asc`),Ay(2),sp(`active`,e.sortMode()===`desc`),Ay(2),sp(`active`,e.sortMode()===`type`),Ay(3),xE(e.visibleFields())}}var Wr=[{originX:`start`,originY:`bottom`,overlayX:`start`,overlayY:`top`,offsetY:4},{originX:`end`,originY:`bottom`,overlayX:`end`,overlayY:`top`,offsetY:4},{originX:`start`,originY:`top`,overlayX:`start`,overlayY:`bottom`,offsetY:-4},{originX:`end`,originY:`top`,overlayX:`end`,overlayY:`bottom`,offsetY:-4}];var ei=class o{fields=mL.required();value=mL(``);excludeFieldId=mL(void 0);compact=mL(!1);placeholder=mL(`Select field…`);ariaLabel=mL(`Select field`);valueChange=gL();triggerBtn;searchInput;positions=Wr;open=zn$1(!1);query=zn$1(``);sortMode=zn$1(`schema`);highlightIdx=zn$1(0);selectedField=HI(()=>{let t=this.value();return t?this.fields().find(e=>e.id===t):void 0});displayLabel=HI(()=>{let t=this.selectedField();if(t)return t.label;let e=this.value();return e?`${e} (missing)`:this.placeholder()});triggerTooltip=HI(()=>{let t=this.selectedField();return t?`${t.label} (${t.name} \xB7 ${t.type})${t.required?` *required`:``}`:this.displayLabel()});visibleFields=HI(()=>{let t=this.query().trim().toLowerCase(),e=this.fields().filter(n=>t?n.label.toLowerCase().includes(t)||n.name.toLowerCase().includes(t)||n.id.toLowerCase().includes(t)||n.type.toLowerCase().includes(t):!0),i=this.sortMode();return i===`schema`?e:[...e].sort((n,r)=>i===`asc`?n.label.localeCompare(r.label)||n.name.localeCompare(r.name):i===`desc`?r.label.localeCompare(n.label)||r.name.localeCompare(n.name):n.type.localeCompare(r.type)||n.label.localeCompare(r.label))});toggleOpen(t){if(t?.stopPropagation(),!this.open()){this.query.set(``);let i=this.visibleFields().findIndex(n=>n.id===this.value());this.highlightIdx.set(i>=0?i:0),this.open.set(!0),setTimeout(()=>this.searchInput?.nativeElement?.focus(),0)}else this.close()}close(){this.open.set(!1)}onOutsideClick(t){let e=t.target;e&&this.triggerBtn?.nativeElement.contains(e)||this.close()}onOverlayKeydown(t){t.key===`Escape`&&(t.preventDefault(),t.stopPropagation(),this.close(),this.triggerBtn?.nativeElement.focus())}onQueryInput(t){this.query.set(t),this.highlightIdx.set(0)}onSearchKeydown(t){let e=this.visibleFields();if(t.key===`ArrowDown`)t.preventDefault(),e.length>0&&this.highlightIdx.set((this.highlightIdx()+1)%e.length);else if(t.key===`ArrowUp`)t.preventDefault(),e.length>0&&this.highlightIdx.set((this.highlightIdx()-1+e.length)%e.length);else if(t.key===`Enter`){t.preventDefault();let i=e[this.highlightIdx()]??(e.length===1?e[0]:void 0);i&&this.pickField(i.id)}else t.key===`Escape`&&(t.preventDefault(),t.stopPropagation(),this.close(),this.triggerBtn?.nativeElement.focus())}pickField(t){this.valueChange.emit(t),this.close()}static ɵfac=function(e){return new(e||o)};static ɵcmp=eE({type:o,selectors:[[`app-field-select`]],viewQuery:function(e,i){if(e&1&&np(Lr,5)(Dr,5),e&2){let n;HE(n=UE())&&(i.triggerBtn=n.first),HE(n=UE())&&(i.searchInput=n.first)}},inputs:{fields:[1,`fields`],value:[1,`value`],excludeFieldId:[1,`excludeFieldId`],compact:[1,`compact`],placeholder:[1,`placeholder`],ariaLabel:[1,`ariaLabel`]},outputs:{valueChange:`valueChange`},decls:9,vars:14,consts:[[`triggerBtn`,``,`origin`,`cdkOverlayOrigin`],[`searchInput`,``],[`cdkOverlayOrigin`,``,`type`,`button`,1,`vr-fs-trigger`,3,`pointerdown`,`click`],[1,`vr-fs-val`],[1,`vr-fs-caret`],[`cdkConnectedOverlay`,``,3,`overlayOutsideClick`,`overlayKeydown`,`detach`,`cdkConnectedOverlayOrigin`,`cdkConnectedOverlayOpen`,`cdkConnectedOverlayPositions`,`cdkConnectedOverlayViewportMargin`,`cdkConnectedOverlayFlexibleDimensions`],[1,`vr-fs-type`],[`role`,`listbox`,1,`vr-fs-menu`,3,`pointerdown`,`click`],[1,`vr-fs-head`],[1,`vr-fs-search-wrap`],[1,`vr-fs-search-ico`],[`type`,`search`,`placeholder`,`Search fields…`,`aria-label`,`Search fields`,1,`vr-fs-search`,3,`input`,`keydown`,`value`],[`role`,`group`,`aria-label`,`Sort fields`,1,`vr-fs-sort-row`],[`type`,`button`,`title`,`Original schema order`,1,`vr-fs-sort-btn`,3,`click`],[`type`,`button`,`title`,`Sort A to Z`,1,`vr-fs-sort-btn`,3,`click`],[`type`,`button`,`title`,`Sort Z to A`,1,`vr-fs-sort-btn`,3,`click`],[`type`,`button`,`title`,`Sort by field type`,1,`vr-fs-sort-btn`,3,`click`],[1,`vr-fs-list`],[`type`,`button`,`role`,`option`,1,`vr-fs-opt`,3,`selected`,`highlighted`],[1,`vr-fs-empty`],[`type`,`button`,`role`,`option`,1,`vr-fs-opt`,3,`mouseenter`,`click`],[1,`vr-fs-opt-main`],[1,`vr-fs-opt-label`],[1,`vr-fs-req`],[1,`vr-fs-opt-id`],[1,`vr-fs-self-tag`]],template:function(e,i){if(e&1&&(ni(0,`button`,2,0),Kf(`pointerdown`,function(r){return r.stopPropagation()})(`click`,function(r){return i.toggleOpen(r)}),ni(3,`span`,3),uI(4),fc(),wE(5,Mr,1,1),ni(6,`mat-icon`,4),uI(7,`expand_more`),fc()(),Uf(8,jr,20,11,`ng-template`,5),Kf(`overlayOutsideClick`,function(r){return i.onOutsideClick(r)})(`overlayKeydown`,function(r){return i.onOverlayKeydown(r)})(`detach`,function(){return i.close()})),e&2){let n,r=BE(2);sp(`compact`,i.compact())(`missing`,!!i.value()&&!i.selectedField()),Gf(`aria-label`,i.ariaLabel())(`aria-expanded`,i.open())(`title`,i.triggerTooltip()),Ay(4),pp(i.displayLabel()),Ay(),TE((n=i.selectedField())?5:-1,n),Ay(3),Wf(`cdkConnectedOverlayOrigin`,r)(`cdkConnectedOverlayOpen`,i.open())(`cdkConnectedOverlayPositions`,i.positions)(`cdkConnectedOverlayViewportMargin`,8)(`cdkConnectedOverlayFlexibleDimensions`,!0)}},dependencies:[Bi,Pi,Tt,Ke$1,Ye],encapsulation:2})};var Hr=[`fieldPanel`];var zr=[`canvasViewport`];var fe=(o,t)=>t.id;var rt=(o,t)=>t.value;var Yr=(o,t)=>t.arrayKey;var Gr=(o,t)=>t.fieldId;var Kr=(o,t)=>t.field.id;function Xr(o,t){if(o&1&&(ni(0,`option`,16),uI(1),fc()),o&2){let e=t.$implicit,i=LE();Wf(`value`,e.id)(`selected`,e.id===i.selectedPresetId()),Ay(),pp(e.name)}}function Jr(o,t){if(o&1&&(ni(0,`span`,17),uI(1),fc()),o&2){let e=LE();Ay(),pp(e.copyNote())}}function Qr(o,t){o&1&&uI(0,` Import Validation Rules JSON `)}function Zr(o,t){o&1&&uI(0,` Import Fields (TypeScript, C#, Java, SQL DDL, JSON, YAML, GraphQL, Zod, CSV) `)}function ea(o,t){o&1&&uI(0,` Load Baseline v1 Rules JSON (for Version Diff) `)}function ta(o,t){o&1&&uI(0,` Export Validation Rules JSON `)}function ia(o,t){if(o&1){let e=RE();ni(0,`button`,41),Kf(`click`,function(){Vl$1(e);let n=LE(2);return Hl$1(n.applyRulesJsonImport())}),uI(1,`Apply Rules JSON`),fc()}}function na(o,t){if(o&1){let e=RE();ni(0,`button`,41),Kf(`click`,function(){Vl$1(e);let n=LE(2);return Hl$1(n.applyFieldsJsonImport())}),uI(1,`Load Fields`),fc()}}function oa(o,t){if(o&1){let e=RE();ni(0,`button`,41),Kf(`click`,function(){Vl$1(e);let n=LE(2);return Hl$1(n.applyBaselineImport())}),uI(1,`Load Baseline v1`),fc()}}function ra(o,t){if(o&1){let e=RE();ni(0,`button`,38),Kf(`click`,function(){Vl$1(e);let n=LE(2);return Hl$1(n.copyRulesJson())}),uI(1,`Copy JSON`),fc(),ni(2,`button`,41),Kf(`click`,function(){Vl$1(e);let n=LE(2);return Hl$1(n.downloadRulesJson())}),uI(3,`Download .json`),fc()}}function aa(o,t){if(o&1&&zf(0,`app-code-editor`,40),o&2){let e=LE(2);Wf(`value`,e.exportedJson())(`readOnly`,!0)}}function la(o,t){if(o&1&&(ni(0,`div`,43),uI(1),fc()),o&2){let e=LE(3);Ay(),pp(e.importError())}}function sa(o,t){if(o&1){let e=RE();ni(0,`app-code-editor`,42),vp(`valueChange`,function(n){Vl$1(e);let r=LE(2);return gI(r.importText,n)||(r.importText=n),Hl$1(n)}),fc(),wE(1,la,2,1,`div`,43)}if(o&2){let e=LE(2);yp(`value`,e.importText),Wf(`language`,e.ioDrawer()===`import-fields`?`plaintext`:`json`),Ay(),TE(e.importError()?1:-1)}}function da(o,t){if(o&1){let e=RE();ni(0,`div`,22)(1,`div`,35)(2,`span`,36),wE(3,Qr,1,0)(4,Zr,1,0)(5,ea,1,0)(6,ta,1,0),fc(),ni(7,`div`,12),wE(8,ia,2,0,`button`,37)(9,na,2,0,`button`,37)(10,oa,2,0,`button`,37)(11,ra,4,0),ni(12,`button`,38),Kf(`click`,function(){Vl$1(e);let n=LE();return Hl$1(n.ioDrawer.set(`none`))}),uI(13,`Close`),fc()()(),ni(14,`div`,39),wE(15,aa,1,2,`app-code-editor`,40)(16,sa,2,3),fc()()}if(o&2){let e=LE();Ay(3),TE(e.ioDrawer()===`import-rules`?3:e.ioDrawer()===`import-fields`?4:e.ioDrawer()===`import-baseline`?5:6),Ay(5),TE(e.ioDrawer()===`import-rules`?8:e.ioDrawer()===`import-fields`?9:e.ioDrawer()===`import-baseline`?10:11),Ay(7),TE(e.ioDrawer()===`export-rules`?15:16)}}function ca(o,t){if(o&1){let e=RE();ni(0,`mat-card`,24)(1,`div`,44)(2,`span`,36),uI(3),fc(),ni(4,`button`,45),Kf(`click`,function(){Vl$1(e);let n=LE();return Hl$1(n.fieldsCollapsed.set(!0))}),ni(5,`mat-icon`),uI(6,`chevron_left`),fc()()(),ni(7,`app-schema-field-panel`,46,0),Kf(`fieldSelected`,function(n){Vl$1(e);let r=LE();return Hl$1(r.selectedFieldId.set(n))})(`addConditionForField`,function(n){Vl$1(e);let r=LE();return Hl$1(r.addBlock(`condition`,{fieldId:n}))})(`addTargetForField`,function(n){Vl$1(e);let r=LE();return Hl$1(r.addBlock(`target`,{fieldId:n}))})(`createField`,function(n){Vl$1(e);let r=LE();return Hl$1(r.addField(n))})(`updateField`,function(n){Vl$1(e);let r=LE();return Hl$1(r.updateField(n))})(`removeField`,function(n){Vl$1(e);let r=LE();return Hl$1(r.removeField(n))})(`fieldDragStart`,function(n){Vl$1(e);let r=LE();return Hl$1(r.draggedFieldId.set(n.id))})(`fieldContextMenu`,function(n){Vl$1(e);let r=LE();return Hl$1(r.openFieldContextMenu(n))}),fc()()}if(o&2){let e=LE();Ay(3),yc(`Schema Fields (`,e.doc().fields.length,`)`),Ay(4),Wf(`fields`,e.doc().fields)(`fieldStates`,e.evalResult().fieldStates)(`selectedFieldId`,e.selectedFieldId())}}function ua(o,t){if(o&1){let e=RE();ni(0,`button`,47),Kf(`click`,function(){Vl$1(e);let n=LE();return Hl$1(n.fieldsCollapsed.set(!1))}),ni(1,`mat-icon`),uI(2,`view_list`),fc()()}}function fa(o,t){if(o&1){let e=RE();ni(0,`button`,48),Kf(`click`,function(){Vl$1(e);let n=LE();return Hl$1(n.cycleWheelMode())}),uI(1),fc(),ni(2,`button`,49),Kf(`click`,function(){Vl$1(e);let n=LE();return Hl$1(n.adjustZoom(-.1))}),ni(3,`mat-icon`),uI(4,`remove`),fc()(),ni(5,`span`,50),uI(6),fc(),ni(7,`button`,51),Kf(`click`,function(){Vl$1(e);let n=LE();return Hl$1(n.adjustZoom(.1))}),ni(8,`mat-icon`),uI(9,`add`),fc()(),ni(10,`button`,52),Kf(`click`,function(){Vl$1(e);let n=LE();return Hl$1(n.fitToView())}),ni(11,`mat-icon`),uI(12,`fit_screen`),fc()(),ni(13,`button`,53),Kf(`click`,function(){Vl$1(e);let n=LE();return Hl$1(n.resetView())}),ni(14,`mat-icon`),uI(15,`center_focus_strong`),fc()()}if(o&2){let e=LE();Wf(`title`,e.wheelTooltip()),Ay(),yc(` `,e.wheelLabel(),` `),Ay(5),yc(``,(e.zoom()*100).toFixed(0),`%`)}}function pa(o,t){if(o&1&&(ni(0,`option`,16),uI(1),fc()),o&2){let e=t.$implicit,i=LE(3);Wf(`value`,e.value)(`selected`,e.value===i.quickOperator()),Ay(),pp(e.label)}}function ma(o,t){if(o&1){let e=RE();ni(0,`app-field-select`,87),Kf(`valueChange`,function(n){Vl$1(e);let r=LE(4);return Hl$1(r.quickCompareFieldId.set(n))}),fc()}if(o&2){let e=LE(4);Wf(`fields`,e.doc().fields)(`value`,e.quickCompareFieldId()||e.pickOtherFieldId(e.quickSourceFieldId()))(`excludeFieldId`,e.quickSourceFieldId())}}function _a(o,t){if(o&1&&(ni(0,`option`,16),uI(1),fc()),o&2){let e=t.$implicit,i=LE(5);Wf(`value`,e)(`selected`,e===i.quickValue()),Ay(),pp(e)}}function ga(o,t){if(o&1){let e=RE();ni(0,`select`,88),Kf(`change`,function(n){Vl$1(e);let r=LE(4);return Hl$1(r.quickValue.set(n.target.value))}),NE(1,_a,2,3,`option`,16,SE),fc()}if(o&2){let e=LE(4);Wf(`value`,e.quickValue()),Ay(),xE(e.quickSourceField().enumValues)}}function ha(o,t){if(o&1){let e=RE();ni(0,`input`,89),Kf(`input`,function(n){Vl$1(e);let r=LE(4);return Hl$1(r.quickValue.set(n.target.value))}),fc()}if(o&2){let e=LE(4);Wf(`value`,e.quickValue())}}function ya(o,t){if(o&1){let e=RE();ni(0,`select`,81),Kf(`change`,function(n){Vl$1(e);let r=LE(3);return Hl$1(r.setQuickCompareMode(n.target.value))}),ni(1,`option`,82),uI(2,`Value`),fc(),ni(3,`option`,83),uI(4,`Field`),fc()(),wE(5,ma,1,3,`app-field-select`,84)(6,ga,3,1,`select`,85)(7,ha,1,1,`input`,86)}if(o&2){let e=LE(3);Wf(`value`,e.quickCompareMode()),Ay(),Wf(`selected`,e.quickCompareMode()===`constant`),Ay(2),Wf(`selected`,e.quickCompareMode()===`field`),Ay(2),TE(e.quickCompareMode()===`field`?5:e.quickSourceField()?.enumValues?.length&&e.quickOperator()!==`in`&&e.quickOperator()!==`notIn`?6:7)}}function va(o,t){if(o&1){let e=RE();ni(0,`input`,90),Kf(`input`,function(n){Vl$1(e);let r=LE(3);return Hl$1(r.quickSetValue.set(n.target.value))}),fc()}if(o&2){let e=LE(3);Wf(`value`,e.quickSetValue())(`placeholder`,e.quickEffectType()===`customError`?`Error message`:e.quickEffectType()===`warning`?`Warning message`:e.quickEffectType()===`pattern`?`Regex pattern`:`Value`)}}function ba(o,t){if(o&1&&(ni(0,`option`,16),uI(1),fc()),o&2){let e=t.$implicit,i=LE().$implicit;Wf(`value`,e.value)(`selected`,e.value===i.operator),Ay(),pp(e.label)}}function xa(o,t){if(o&1){let e=RE();ni(0,`app-field-select`,99),Kf(`valueChange`,function(n){Vl$1(e),LE(2);let r=yI(0),a=LE(4);return Hl$1(a.updateQuickExtraCondition(r,{compareFieldId:n}))}),fc()}if(o&2){let e=LE(2).$implicit,i=LE(4);Wf(`fields`,i.doc().fields)(`value`,e.compareFieldId||i.pickOtherFieldId(e.sourceFieldId))(`excludeFieldId`,e.sourceFieldId)}}function Ca(o,t){if(o&1){let e=RE();ni(0,`input`,100),Kf(`input`,function(n){Vl$1(e),LE(2);let r=yI(0),a=LE(4);return Hl$1(a.updateQuickExtraCondition(r,{value:n.target.value}))}),fc()}if(o&2){let e=LE(2).$implicit;Wf(`value`,e.value)}}function Sa(o,t){if(o&1){let e=RE();ni(0,`select`,96),Kf(`change`,function(n){Vl$1(e),LE();let r=yI(0),a=LE(4);return Hl$1(a.updateQuickExtraCondition(r,{compareMode:n.target.value}))}),ni(1,`option`,82),uI(2,`Value`),fc(),ni(3,`option`,83),uI(4,`Field`),fc()(),wE(5,xa,1,3,`app-field-select`,97)(6,Ca,1,1,`input`,98)}if(o&2){let e=LE().$implicit;Wf(`value`,e.compareMode??`constant`),Ay(),Wf(`selected`,(e.compareMode??`constant`)===`constant`),Ay(2),Wf(`selected`,e.compareMode===`field`),Ay(2),TE(e.compareMode===`field`?5:6)}}function wa(o,t){if(o&1){let e=RE();Ip(0),ni(1,`div`,12)(2,`span`,56),uI(3),fc(),ni(4,`app-field-select`,93),Kf(`valueChange`,function(n){Vl$1(e);let r=yI(0),a=LE(4);return Hl$1(a.updateQuickExtraCondition(r,{sourceFieldId:n}))}),fc(),ni(5,`select`,94),Kf(`change`,function(n){Vl$1(e);let r=yI(0),a=LE(4);return Hl$1(a.updateQuickExtraCondition(r,{operator:n.target.value}))}),NE(6,ba,2,3,`option`,16,rt),fc(),wE(8,Sa,7,4),ni(9,`button`,95),Kf(`click`,function(){Vl$1(e);let n=yI(0),r=LE(4);return Hl$1(r.removeQuickExtraCondition(n))}),uI(10,`×`),fc()()}if(o&2){let e=t.$implicit,i=t.$index,n=LE(4);mI(i),Ay(3),pp(n.quickCombinator()),Ay(),Wf(`fields`,n.doc().fields)(`value`,e.sourceFieldId),Ay(),Wf(`value`,e.operator),Ay(),xE(n.getOperatorsForFieldId(e.sourceFieldId,e.operator)),Ay(2),TE(n.operatorNeedsValueFor(e.operator)?8:-1)}}function Ea(o,t){if(o&1){let e=RE();ni(0,`div`,77)(1,`div`,12)(2,`span`,56),uI(3,`Combine with`),fc(),ni(4,`div`,91)(5,`button`,92),Kf(`click`,function(){Vl$1(e);let n=LE(3);return Hl$1(n.quickCombinator.set(`AND`))}),uI(6,`AND (All)`),fc(),ni(7,`button`,92),Kf(`click`,function(){Vl$1(e);let n=LE(3);return Hl$1(n.quickCombinator.set(`OR`))}),uI(8,`OR (Any)`),fc()()(),NE(9,wa,11,6,`div`,12,CE),fc()}if(o&2){let e=LE(3);Ay(5),sp(`active`,e.quickCombinator()===`AND`),Ay(2),sp(`active`,e.quickCombinator()===`OR`),Ay(2),xE(e.quickExtraConditions())}}function ka(o,t){if(o&1){let e=RE();ni(0,`input`,101),Kf(`input`,function(n){Vl$1(e);let r=LE(3);return Hl$1(r.quickElseSetValue.set(n.target.value))}),fc()}if(o&2){let e=LE(3);Wf(`value`,e.quickElseSetValue())(`placeholder`,e.quickElseEffectType()===`warning`?`Else warning text`:`Else value`)}}function Ta(o,t){if(o&1&&(ni(0,`div`,43),uI(1),fc()),o&2){let e=LE(3);Ay(),pp(e.quickRuleError())}}function Ra(o,t){if(o&1){let e=RE();ni(0,`div`,54)(1,`div`,12)(2,`input`,55),Kf(`input`,function(n){Vl$1(e);let r=LE(2);return Hl$1(r.quickEnglishText.set(n.target.value))})(`keydown.enter`,function(){Vl$1(e);let n=LE(2);return Hl$1(n.buildFromEnglishSentence())}),fc(),ni(3,`button`,41),Kf(`click`,function(){Vl$1(e);let n=LE(2);return Hl$1(n.buildFromEnglishSentence())}),ni(4,`mat-icon`),uI(5,`auto_fix_high`),fc(),ni(6,`span`),uI(7,`Build from Text`),fc()()(),ni(8,`div`,12)(9,`span`,56),uI(10,`When`),fc(),ni(11,`app-field-select`,57),Kf(`valueChange`,function(n){Vl$1(e);let r=LE(2);return Hl$1(r.onQuickSourceFieldChange(n))}),fc(),ni(12,`select`,58),Kf(`change`,function(n){Vl$1(e);let r=LE(2);return Hl$1(r.quickOperator.set(n.target.value))}),NE(13,pa,2,3,`option`,16,rt),fc(),wE(15,ya,8,4),ni(16,`span`,56),uI(17,`make`),fc(),ni(18,`app-field-select`,59),Kf(`valueChange`,function(n){Vl$1(e);let r=LE(2);return Hl$1(r.quickTargetFieldId.set(n))}),fc(),ni(19,`select`,60),Kf(`change`,function(n){Vl$1(e);let r=LE(2);return Hl$1(r.quickEffectType.set(n.target.value))}),ni(20,`option`,61),uI(21,`Required`),fc(),ni(22,`option`,62),uI(23,`Optional`),fc(),ni(24,`option`,63),uI(25,`Disabled`),fc(),ni(26,`option`,64),uI(27,`Read-Only`),fc(),ni(28,`option`,65),uI(29,`Hidden`),fc(),ni(30,`option`,66),uI(31,`Set Value`),fc(),ni(32,`option`,67),uI(33,`Clear Value`),fc(),ni(34,`option`,68),uI(35,`Min Value`),fc(),ni(36,`option`,69),uI(37,`Max Value`),fc(),ni(38,`option`,70),uI(39,`Min Length`),fc(),ni(40,`option`,71),uI(41,`Max Length`),fc(),ni(42,`option`,72),uI(43,`Regex Pattern`),fc(),ni(44,`option`,73),uI(45,`Warning`),fc(),ni(46,`option`,74),uI(47,`Custom Error`),fc()(),wE(48,va,1,2,`input`,75),ni(49,`button`,76),Kf(`click`,function(){Vl$1(e);let n=LE(2);return Hl$1(n.addQuickExtraCondition())}),uI(50,` + Condition `),fc(),ni(51,`button`,41),Kf(`click`,function(){Vl$1(e);let n=LE(2);return Hl$1(n.addQuickRule())}),ni(52,`mat-icon`),uI(53,`add_task`),fc(),ni(54,`span`),uI(55,`Add & Wire`),fc()()(),wE(56,Ea,11,4,`div`,77),ni(57,`div`,12)(58,`span`,56),uI(59,`Else`),fc(),ni(60,`select`,78),Kf(`change`,function(n){Vl$1(e);let r=LE(2);return Hl$1(r.quickElseEffectType.set(n.target.value))}),ni(61,`option`,79),uI(62,`None (No inverse action)`),fc(),ni(63,`option`,61),uI(64,`Required`),fc(),ni(65,`option`,62),uI(66,`Optional`),fc(),ni(67,`option`,63),uI(68,`Disabled`),fc(),ni(69,`option`,64),uI(70,`Read-Only`),fc(),ni(71,`option`,65),uI(72,`Hidden`),fc(),ni(73,`option`,66),uI(74,`Set Value`),fc(),ni(75,`option`,67),uI(76,`Clear Value`),fc(),ni(77,`option`,73),uI(78,`Warning`),fc()(),wE(79,ka,1,2,`input`,80),fc(),wE(80,Ta,2,1,`div`,43),fc()}if(o&2){let e=LE(2);Ay(2),Wf(`value`,e.quickEnglishText()),Ay(9),Wf(`fields`,e.doc().fields)(`value`,e.quickSourceFieldId()),Ay(),Wf(`value`,e.quickOperator()),Ay(),xE(e.quickSourceOperators()),Ay(2),TE(e.quickNeedsValue()?15:-1),Ay(3),Wf(`fields`,e.doc().fields)(`value`,e.quickTargetFieldId()),Ay(),Wf(`value`,e.quickEffectType()),Ay(),Wf(`selected`,e.quickEffectType()===`required`),Ay(2),Wf(`selected`,e.quickEffectType()===`optional`),Ay(2),Wf(`selected`,e.quickEffectType()===`disabled`),Ay(2),Wf(`selected`,e.quickEffectType()===`readonly`),Ay(2),Wf(`selected`,e.quickEffectType()===`hidden`),Ay(2),Wf(`selected`,e.quickEffectType()===`setValue`),Ay(2),Wf(`selected`,e.quickEffectType()===`clearValue`),Ay(2),Wf(`selected`,e.quickEffectType()===`min`),Ay(2),Wf(`selected`,e.quickEffectType()===`max`),Ay(2),Wf(`selected`,e.quickEffectType()===`minLength`),Ay(2),Wf(`selected`,e.quickEffectType()===`maxLength`),Ay(2),Wf(`selected`,e.quickEffectType()===`pattern`),Ay(2),Wf(`selected`,e.quickEffectType()===`warning`),Ay(2),Wf(`selected`,e.quickEffectType()===`customError`),Ay(2),TE(e.quickEffectType()===`setValue`||e.quickEffectType()===`min`||e.quickEffectType()===`max`||e.quickEffectType()===`minLength`||e.quickEffectType()===`maxLength`||e.quickEffectType()===`pattern`||e.quickEffectType()===`warning`||e.quickEffectType()===`customError`?48:-1),Ay(8),TE(e.quickExtraConditions().length>0?56:-1),Ay(4),Wf(`value`,e.quickElseEffectType()),Ay(),Wf(`selected`,e.quickElseEffectType()===``),Ay(2),Wf(`selected`,e.quickElseEffectType()===`required`),Ay(2),Wf(`selected`,e.quickElseEffectType()===`optional`),Ay(2),Wf(`selected`,e.quickElseEffectType()===`disabled`),Ay(2),Wf(`selected`,e.quickElseEffectType()===`readonly`),Ay(2),Wf(`selected`,e.quickElseEffectType()===`hidden`),Ay(2),Wf(`selected`,e.quickElseEffectType()===`setValue`),Ay(2),Wf(`selected`,e.quickElseEffectType()===`clearValue`),Ay(2),Wf(`selected`,e.quickElseEffectType()===`warning`),Ay(2),TE(e.quickElseEffectType()===`setValue`||e.quickElseEffectType()===`warning`?79:-1),Ay(),TE(e.quickRuleError()?80:-1)}}function Va(o,t){if(o&1&&wE(0,Ra,81,36,`div`,54),o&2){let e=LE();TE(e.quickRuleOpen()?0:-1)}}function Na(o,t){if(o&1&&(ni(0,`option`,106),uI(1),fc()),o&2){let e=t.$implicit;Wf(`value`,e.id),Ay(),pp(e.label)}}function Ia(o,t){if(o&1&&(ni(0,`option`,16),uI(1),fc()),o&2){let e=t.$implicit,i=LE(3);Wf(`value`,e.id)(`selected`,e.id===i.selectedNodeId()),Ay(),hp(``,e.kind.toUpperCase(),`: `,i.nodeSummaryTitle(e))}}function Fa(o,t){if(o&1){let e=RE();ni(0,`select`,129),Kf(`change`,function(n){Vl$1(e);let r=LE(2);return Hl$1(r.jumpToBlock(n.target.value))}),NE(1,Ia,2,4,`option`,16,fe),fc()}if(o&2){let e=LE(2);Wf(`value`,e.selectedNodeId()),Ay(),xE(e.doc().nodes)}}function La(o,t){o&1&&(ni(0,`strong`),uI(1,`Wiring active:`),fc(),uI(2,` Click a highlighted ○ in port (or Esc) `))}function Da(o,t){if(o&1&&uI(0),o&2){let e=LE(2);hp(` Drag blocks · Click out → in to wire · `,e.activeConditionCount(),`/`,e.totalConditionCount(),` conditions active `)}}function Oa(o,t){if(o&1&&(ni(0,`div`,120)(1,`mat-icon`),uI(2,`info`),fc(),ni(3,`span`),uI(4),fc()()),o&2){let e=LE(2);Ay(4),pp(e.wireFeedback())}}function Aa(o,t){if(o&1){let e=RE();Yl$1(),ni(0,`path`,130),Kf(`contextmenu`,function(n){let r=Vl$1(e).$implicit,a=LE(2);return Hl$1(a.openEdgeContextMenu(n,r.id))})(`click`,function(n){let r=Vl$1(e).$implicit,a=LE(2);return Hl$1(a.removeEdge(r.id,n))}),fc()}if(o&2){let e=t.$implicit;sp(`active`,e.active)(`error`,e.error)(`muted`,e.muted)(`chain-hit`,e.chainHit)(`dimmed`,e.dimmed),Gf(`d`,e.path)}}function Ma(o,t){o&1&&(Yl$1(),zf(0,`path`,125)),o&2&&Gf(`d`,t)}function $a(o,t){if(o&1){let e=RE();ni(0,`button`,131),Kf(`contextmenu`,function(n){let r=Vl$1(e).$implicit,a=LE(2);return Hl$1(a.openEdgeContextMenu(n,r.id))})(`click`,function(n){let r=Vl$1(e).$implicit,a=LE(2);return Hl$1(a.removeEdge(r.id,n))}),ni(1,`mat-icon`),uI(2,`close`),fc()()}if(o&2){let e=t.$implicit;ip(`left`,e.midX-10,`px`)(`top`,e.midY-10,`px`)}}function Pa(o,t){o&1&&uI(0,` CYCLE `)}function Ba(o,t){o&1&&uI(0,` MUTED `)}function qa(o,t){if(o&1&&uI(0),o&2){LE();let e=yI(0);yc(` `,e?.active?`APPLIED`:`IDLE`,` `)}}function Ua(o,t){if(o&1&&uI(0),o&2){LE();let e=yI(0);yc(` `,e?.active?`TRUE`:`FALSE`,` `)}}function ja(o,t){o&1&&uI(0,` UNWIRED `)}function Wa(o,t){if(o&1){let e=RE();ni(0,`button`,146),Kf(`click`,function(n){Vl$1(e);let r=LE().$implicit,a=LE(2);return Hl$1(a.toggleGroupCombinatorInline(r.id,n))}),uI(1),fc(),ni(2,`button`,147),Kf(`click`,function(n){Vl$1(e);let r=LE().$implicit,a=LE(2);return Hl$1(a.toggleGroupNegateInline(r.id,n))}),uI(3),fc()}if(o&2){let e=LE().$implicit;Ay(),yc(` `,e.group.combinator,` `),Ay(),sp(`active`,!!e.group.negate),Ay(),yc(` `,e.group.negate?`NOT`:`+`,` `)}}function Ha(o,t){if(o&1){let e=RE();ni(0,`button`,148),Kf(`click`,function(n){Vl$1(e);let r=LE().$implicit,a=LE(2);return Hl$1(a.toggleEffectMuted(r.id,n))}),uI(1),fc()}if(o&2){let e=LE().$implicit;sp(`muted`,e.effect.enabled===!1),Wf(`title`,(e.effect.enabled===!1?`Unmute`:`Mute`)+` rule · Priority `+(e.effect.priority??100)),Ay(),yc(` P`,e.effect.priority??100,` `)}}function za(o,t){if(o&1&&(ni(0,`option`,16),uI(1),fc()),o&2){let e=t.$implicit,i=LE(2).$implicit;Wf(`value`,e.value)(`selected`,e.value===i.condition.operator),Ay(),pp(e.label)}}function Ya(o,t){if(o&1){let e=RE();ni(0,`app-field-select`,160),Kf(`valueChange`,function(n){Vl$1(e);let r=LE(3).$implicit,a=LE(2);return Hl$1(a.updateConditionNodeById(r.id,{compareFieldId:n}))}),fc()}if(o&2){let e=LE(3).$implicit,i=LE(2);Wf(`fields`,i.doc().fields)(`value`,e.condition.compareFieldId||i.pickOtherFieldId(e.condition.fieldId))(`excludeFieldId`,e.condition.fieldId)(`compact`,!0)}}function Ga(o,t){if(o&1&&(ni(0,`option`,16),uI(1),fc()),o&2){let e=t.$implicit,i=LE(4).$implicit;Wf(`value`,e)(`selected`,e===i.condition.value),Ay(),pp(e)}}function Ka(o,t){if(o&1){let e=RE();ni(0,`select`,161),Kf(`change`,function(n){Vl$1(e);let r=LE(3).$implicit,a=LE(2);return Hl$1(a.updateConditionNodeById(r.id,{value:n.target.value}))}),NE(1,Ga,2,3,`option`,16,SE),fc()}if(o&2){LE(2);let e=yI(0),i=LE().$implicit;Wf(`value`,i.condition.value),Ay(),xE(e.enumValues)}}function Xa(o,t){if(o&1){let e=RE();ni(0,`select`,162),Kf(`change`,function(n){Vl$1(e);let r=LE(3).$implicit,a=LE(2);return Hl$1(a.updateConditionNodeById(r.id,{value:n.target.value}))}),ni(1,`option`,163),uI(2,`true`),fc(),ni(3,`option`,164),uI(4,`false`),fc()()}if(o&2){let e=LE(3).$implicit;Wf(`value`,e.condition.value||`true`),Ay(),Wf(`selected`,(e.condition.value||`true`)===`true`),Ay(2),Wf(`selected`,e.condition.value===`false`)}}function Ja(o,t){if(o&1){let e=RE();ni(0,`input`,165),Kf(`input`,function(n){Vl$1(e);let r=LE(3).$implicit,a=LE(2);return Hl$1(a.updateConditionNodeById(r.id,{value:n.target.value}))}),fc()}if(o&2){LE(2);let e=yI(0),i=LE().$implicit,n=LE(2);Wf(`type`,n.fieldInputType(e?.type))(`value`,i.condition.value)}}function Qa(o,t){if(o&1){let e=RE();ni(0,`div`,150)(1,`div`,153)(2,`button`,154),Kf(`click`,function(){Vl$1(e);let n=LE(2).$implicit,r=LE(2);return Hl$1(r.setConditionCompareMode(n.id,`constant`))}),uI(3,` Val `),fc(),ni(4,`button`,155),Kf(`click`,function(){Vl$1(e);let n=LE(2).$implicit,r=LE(2);return Hl$1(r.setConditionCompareMode(n.id,`field`))}),uI(5,` Field `),fc()(),wE(6,Ya,1,4,`app-field-select`,156)(7,Ka,3,1,`select`,157)(8,Xa,5,3,`select`,158)(9,Ja,1,2,`input`,159),fc()}if(o&2){LE();let e=yI(0),i=LE().$implicit;Ay(2),sp(`active`,(i.condition.compareMode??`constant`)===`constant`),Ay(2),sp(`active`,i.condition.compareMode===`field`),Ay(2),TE(i.condition.compareMode===`field`?6:e?.type===`enum`&&e?.enumValues?.length&&i.condition.operator!==`in`&&i.condition.operator!==`notIn`?7:e?.type===`boolean`?8:9)}}function Za(o,t){if(o&1){let e=RE();Ip(0),ni(1,`div`,149),Kf(`pointerdown`,function(n){return n.stopPropagation()})(`click`,function(n){return n.stopPropagation()}),ni(2,`div`,150)(3,`app-field-select`,151),Kf(`valueChange`,function(n){Vl$1(e);let r=LE().$implicit,a=LE(2);return Hl$1(a.updateConditionNodeById(r.id,{fieldId:n}))}),fc(),ni(4,`select`,152),Kf(`change`,function(n){Vl$1(e);let r=LE().$implicit,a=LE(2);return Hl$1(a.updateConditionNodeById(r.id,{operator:n.target.value}))}),NE(5,za,2,3,`option`,16,rt),fc()(),wE(7,Qa,10,5,`div`,150),fc()}if(o&2){let e=LE().$implicit,i=LE(2);mI(i.getFieldById(e.condition.fieldId)),Ay(3),Wf(`fields`,i.doc().fields)(`value`,e.condition.fieldId)(`compact`,!0),Ay(),Wf(`value`,e.condition.operator),Ay(),xE(i.getOperatorsForFieldId(e.condition.fieldId,e.condition.operator)),Ay(2),TE(i.operatorNeedsValueFor(e.condition.operator)?7:-1)}}function el(o,t){if(o&1){let e=RE();ni(0,`button`,166),Kf(`pointerup`,function(n){Vl$1(e);let r=LE().$implicit,a=LE(2);return Hl$1(a.onInputPortPointerUp(r.id,n))})(`click`,function(n){Vl$1(e);let r=LE().$implicit,a=LE(2);return Hl$1(a.completeWiring(r.id,n))}),zf(1,`span`,167),ni(2,`span`),uI(3,`in`),fc()()}if(o&2){let e=LE().$implicit,i=LE(2);sp(`ready`,i.canAcceptWire(e)),Gf(`aria-label`,`Connect input to `+i.nodeSummaryTitle(e))}}function tl(o,t){o&1&&(ni(0,`span`,144),uI(1,`Condition`),fc())}function il(o,t){if(o&1){let e=RE();ni(0,`button`,168),Kf(`pointerdown`,function(n){Vl$1(e);let r=LE().$implicit,a=LE(2);return Hl$1(a.onOutputPortPointerDown(r.id,n))})(`click`,function(n){Vl$1(e);let r=LE().$implicit,a=LE(2);return Hl$1(a.onOutputPortClick(r.id,n))}),ni(1,`span`),uI(2,`out`),fc(),zf(3,`span`,167),fc()}if(o&2){let e=LE().$implicit,i=LE(2);sp(`wiring`,i.wiringFromNodeId()===e.id),Gf(`aria-label`,`Start wire from `+i.nodeSummaryTitle(e))}}function nl(o,t){o&1&&(ni(0,`span`,144),uI(1,`Target`),fc())}function ol(o,t){if(o&1){let e=RE();Ip(0),ni(1,`div`,132),Kf(`pointerdown`,function(n){let r=Vl$1(e).$implicit,a=LE(2);return Hl$1(a.onNodePointerDown(r,n))})(`contextmenu`,function(n){let r=Vl$1(e).$implicit,a=LE(2);return Hl$1(a.openNodeContextMenu(n,r))})(`click`,function(n){let r=Vl$1(e).$implicit,a=LE(2);return Hl$1(a.selectNode(r.id,n))}),ni(2,`div`,133)(3,`mat-icon`,134),uI(4),fc(),ni(5,`span`,135),uI(6),fc(),ni(7,`span`,136),wE(8,Pa,1,0)(9,Ba,1,0)(10,qa,1,1)(11,Ua,1,1)(12,ja,1,0),fc(),ni(13,`button`,137),Kf(`click`,function(n){let r=Vl$1(e).$implicit,a=LE(2);return Hl$1(a.removeNode(r.id,n))}),ni(14,`mat-icon`),uI(15,`close`),fc()()(),ni(16,`div`,138)(17,`div`,139),uI(18),fc(),wE(19,Wa,4,4),wE(20,Ha,2,4,`button`,140),fc(),wE(21,Za,8,6,`div`,141),ni(22,`div`,142),wE(23,el,4,3,`button`,143)(24,tl,2,0,`span`,144),wE(25,il,4,3,`button`,145)(26,nl,2,0,`span`,144),fc()()}if(o&2){let e=t.$implicit,i=LE(2),n=mI(i.evalResult().nodeStates[e.id]),r=i.diagnosticNodeIds().has(e.id),a=i.selectedChainIds().nodes.has(e.id),u=i.searchMatchNodeIds(),d=i.focusChainOnly()&&i.selectedChainIds().nodes.size>0&&!a||u!==null&&!u.has(e.id);Ay(),XE(`vr-node kind-`+e.kind),ip(`left`,e.x,`px`)(`top`,e.y,`px`)(`width`,i.nodeWidth,`px`),sp(`selected`,i.selectedNodeId()===e.id||i.selectedNodeIds().has(e.id))(`chain-hit`,a&&i.selectedNodeId()!==e.id)(`search-hit`,u!==null&&u.has(e.id))(`dimmed`,d)(`state-true`,n?.evaluated&&n?.active)(`state-false`,n?.evaluated&&!n?.active)(`state-error`,r||n?.inCycle)(`state-muted`,e.kind===`effect`&&e.effect?.enabled===!1)(`wire-ready`,i.canAcceptWire(e)),Ay(3),pp(i.nodeIcon(e)),Ay(),Gf(`title`,i.nodeSummaryTitle(e)),Ay(),pp(i.nodeSummaryTitle(e)),Ay(),sp(`true`,n?.active)(`muted`,e.kind===`effect`&&e.effect?.enabled===!1),Ay(),TE(n?.inCycle?8:e.kind===`effect`&&e.effect?.enabled===!1?9:e.kind===`target`?10:n?.evaluated?11:12),Ay(9),Gf(`title`,i.nodeSubtitle(e)),Ay(),pp(i.nodeSubtitle(e)),Ay(),TE(e.kind===`group`&&e.group?19:-1),Ay(),TE(e.kind===`effect`&&e.effect?20:-1),Ay(),TE(i.selectedNodeId()===e.id&&e.kind===`condition`&&e.condition?21:-1),Ay(2),TE(e.kind!==`condition`?23:24),Ay(2),TE(e.kind!==`target`?25:26)}}function rl(o,t){if(o&1&&(ni(0,`div`,169),Kf(`pointerdown`,function(i){return i.stopPropagation()}),ni(1,`strong`),uI(2),fc(),ni(3,`span`),uI(4,`Use `),ni(5,`b`),uI(6,`+ Condition`),fc(),uI(7,`, `),ni(8,`b`),uI(9,`+ Quick Rule`),fc(),uI(10,`, or the left Schema Fields panel to wire rules for the imported fields.`),fc()()),o&2){let e=LE(2);Ay(2),yc(`Schema loaded (`,e.doc().fields.length,` fields)`)}}function al(o,t){if(o&1){let e=RE();ni(0,`div`,102)(1,`button`,103),Kf(`click`,function(){Vl$1(e);let n=LE();return Hl$1(n.toggleQuickRuleBar())}),ni(2,`mat-icon`),uI(3,`bolt`),fc(),ni(4,`span`),uI(5),fc()(),ni(6,`select`,104),Kf(`change`,function(n){return Vl$1(e),LE().insertRulePattern(n.target.value),Hl$1(n.target.value=``)}),ni(7,`option`,105),uI(8,`+ Insert Pattern…`),fc(),NE(9,Na,2,2,`option`,106,fe),fc(),ni(11,`button`,107),Kf(`click`,function(){Vl$1(e);let n=LE();return Hl$1(n.addBlock(`condition`))}),uI(12,` + Condition `),fc(),ni(13,`button`,108),Kf(`click`,function(){Vl$1(e);let n=LE();return Hl$1(n.addBlock(`group`,{combinator:`AND`}))}),uI(14,` + AND Group `),fc(),ni(15,`button`,109),Kf(`click`,function(){Vl$1(e);let n=LE();return Hl$1(n.addBlock(`group`,{combinator:`OR`}))}),uI(16,` + OR Group `),fc(),ni(17,`button`,110),Kf(`click`,function(){Vl$1(e);let n=LE();return Hl$1(n.addBlock(`effect`,{effectType:`required`}))}),uI(18,` + Required `),fc(),ni(19,`button`,111),Kf(`click`,function(){Vl$1(e);let n=LE();return Hl$1(n.addBlock(`effect`,{effectType:`disabled`}))}),uI(20,` + Disabled `),fc(),ni(21,`button`,112),Kf(`click`,function(){Vl$1(e);let n=LE();return Hl$1(n.addBlock(`effect`,{effectType:`hidden`}))}),uI(22,` + Hidden `),fc(),ni(23,`button`,113),Kf(`click`,function(){Vl$1(e);let n=LE();return Hl$1(n.addBlock(`effect`,{effectType:`setValue`}))}),uI(24,` + Set Value `),fc(),ni(25,`button`,114),Kf(`click`,function(){Vl$1(e);let n=LE();return Hl$1(n.addBlock(`effect`,{effectType:`clearValue`}))}),uI(26,` + Clear `),fc(),ni(27,`button`,115),Kf(`click`,function(){Vl$1(e);let n=LE();return Hl$1(n.addBlock(`target`))}),uI(28,` + Target `),fc(),ni(29,`button`,116),Kf(`click`,function(){Vl$1(e);let n=LE();return Hl$1(n.focusChainOnly.set(!n.focusChainOnly()))}),uI(30,` Focus Chain `),fc(),ni(31,`input`,117),Kf(`input`,function(n){Vl$1(e);let r=LE();return Hl$1(r.canvasSearch.set(n.target.value))}),fc(),wE(32,Fa,3,1,`select`,118),ni(33,`span`,119),wE(34,La,3,0)(35,Da,1,2),fc()(),wE(36,Oa,5,1,`div`,120),ni(37,`div`,121,1),Kf(`pointerdown`,function(n){Vl$1(e);let r=LE();return Hl$1(r.startCanvasPan(n))})(`dragover`,function(n){Vl$1(e);let r=LE();return Hl$1(r.onCanvasDragOver(n))})(`drop`,function(n){Vl$1(e);let r=LE();return Hl$1(r.onCanvasDrop(n))})(`contextmenu`,function(n){Vl$1(e);let r=LE();return Hl$1(r.openCanvasContextMenu(n))})(`click`,function(){Vl$1(e);let n=LE();return Hl$1(n.onCanvasClick())}),ni(39,`div`,122),Yl$1(),ni(40,`svg`,123),NE(41,Aa,1,11,`path`,124,fe),wE(43,Ma,1,1,`path`,125),fc(),NE(44,$a,3,4,`button`,126,fe),NE(46,ol,27,42,`div`,127,fe),fc(),wE(48,rl,11,1,`div`,128),fc()}if(o&2){let e,i=LE();Ay(),sp(`active`,i.quickRuleOpen()),Ay(4),pp(i.quickRuleOpen()?`Close Quick Rule`:`+ Quick Rule`),Ay(),Wf(`value`,``),Ay(3),xE(i.patternTemplates),Ay(20),sp(`active`,i.focusChainOnly()),Ay(2),Wf(`value`,i.canvasSearch()),Ay(),TE(i.doc().nodes.length>0?32:-1),Ay(2),TE(i.wiringFromNodeId()?34:35),Ay(2),TE(i.wireFeedback()?36:-1),Ay(),ip(`background-position`,i.panX()+`px `+i.panY()+`px`)(`background-size`,20*i.zoom()+`px `+20*i.zoom()+`px`),Ay(2),ip(`width`,i.stageBounds().width,`px`)(`height`,i.stageBounds().height,`px`)(`transform`,`translate(`+i.panX()+`px, `+i.panY()+`px) scale(`+i.zoom()+`)`),Ay(),Gf(`width`,i.stageBounds().width)(`height`,i.stageBounds().height),Ay(),xE(i.renderedWires()),Ay(2),TE((e=i.previewWirePath())?43:-1,e),Ay(),xE(i.renderedWires()),Ay(2),xE(i.doc().nodes),Ay(2),TE(i.doc().nodes.length===0?48:-1)}}function ll(o,t){if(o&1&&(ni(0,`option`,16),uI(1),fc()),o&2){let e=t.$implicit,i=LE(2).$implicit;Wf(`value`,e.value)(`selected`,e.value===i.primaryOperator),Ay(),pp(e.label)}}function sl(o,t){if(o&1){let e=RE();ni(0,`app-field-select`,194),Kf(`valueChange`,function(n){Vl$1(e);let r=LE(3).$implicit,a=LE(2);return Hl$1(a.updateConditionNodeById(r.primaryConditionNodeId,{compareFieldId:n}))}),fc()}if(o&2){let e=LE(3).$implicit,i=LE(2);Wf(`fields`,i.doc().fields)(`value`,e.primaryCompareFieldId||i.pickOtherFieldId(e.primaryFieldId))(`excludeFieldId`,e.primaryFieldId)(`compact`,!0)(`ariaLabel`,`Compare field for `+e.targetFieldLabel)}}function dl(o,t){if(o&1&&(ni(0,`option`,16),uI(1),fc()),o&2){let e=t.$implicit,i=LE(4).$implicit;Wf(`value`,e)(`selected`,e===i.primaryValue),Ay(),pp(e)}}function cl(o,t){if(o&1){let e=RE();ni(0,`select`,181),Kf(`change`,function(n){Vl$1(e);let r=LE(3).$implicit,a=LE(2);return Hl$1(a.updateConditionNodeById(r.primaryConditionNodeId,{value:n.target.value}))}),NE(1,dl,2,3,`option`,16,SE),fc()}if(o&2){LE();let e=yI(0),i=LE(2).$implicit;Wf(`value`,i.primaryValue),Gf(`aria-label`,`Condition value for `+i.targetFieldLabel),Ay(),xE(e.enumValues)}}function ul(o,t){if(o&1){let e=RE();ni(0,`input`,195),Kf(`input`,function(n){Vl$1(e);let r=LE(3).$implicit,a=LE(2);return Hl$1(a.updateConditionNodeById(r.primaryConditionNodeId,{value:n.target.value}))}),fc()}if(o&2){let e=LE(3).$implicit;Wf(`value`,e.primaryValue),Gf(`aria-label`,`Condition value for `+e.targetFieldLabel)}}function fl(o,t){if(o&1){let e=RE();Ip(0),ni(1,`select`,181),Kf(`change`,function(n){Vl$1(e);let r=LE(2).$implicit,a=LE(2);return Hl$1(a.setConditionCompareMode(r.primaryConditionNodeId,n.target.value))}),ni(2,`option`,82),uI(3,`Val`),fc(),ni(4,`option`,83),uI(5,`Fld`),fc()(),wE(6,sl,1,5,`app-field-select`,191)(7,cl,3,2,`select`,192)(8,ul,1,2,`input`,193)}if(o&2){let e=LE(2).$implicit,i=mI(LE(2).getFieldById(e.primaryFieldId));Ay(),Wf(`value`,e.primaryCompareMode??`constant`),Gf(`aria-label`,`Compare mode for `+e.targetFieldLabel),Ay(),Wf(`selected`,(e.primaryCompareMode??`constant`)===`constant`),Ay(2),Wf(`selected`,e.primaryCompareMode===`field`),Ay(2),TE(e.primaryCompareMode===`field`?6:i?.enumValues?.length&&e.primaryOperator!==`in`&&e.primaryOperator!==`notIn`?7:8)}}function pl(o,t){if(o&1){let e=RE();ni(0,`div`,12)(1,`app-field-select`,185),Kf(`valueChange`,function(n){Vl$1(e);let r=LE().$implicit,a=LE(2);return Hl$1(a.updateConditionNodeById(r.primaryConditionNodeId,{fieldId:n}))}),fc(),ni(2,`select`,181),Kf(`change`,function(n){Vl$1(e);let r=LE().$implicit,a=LE(2);return Hl$1(a.updateConditionNodeById(r.primaryConditionNodeId,{operator:n.target.value}))}),NE(3,ll,2,3,`option`,16,rt),fc(),wE(5,fl,9,6),fc()}if(o&2){let e=LE().$implicit,i=LE(2);Ay(),Wf(`fields`,i.doc().fields)(`value`,e.primaryFieldId||``)(`compact`,!0)(`ariaLabel`,`Condition field for `+e.targetFieldLabel),Ay(),Wf(`value`,e.primaryOperator),Gf(`aria-label`,`Condition operator for `+e.targetFieldLabel),Ay(),xE(i.getOperatorsForFieldId(e.primaryFieldId,e.primaryOperator)),Ay(2),TE(i.operatorNeedsValueFor(e.primaryOperator)?5:-1)}}function ml(o,t){if(o&1){let e=RE();ni(0,`div`,12)(1,`span`,56),uI(2,`Group logic:`),fc(),ni(3,`button`,199),Kf(`click`,function(){Vl$1(e);let n=LE(3).$implicit,r=LE(2);return Hl$1(r.toggleGroupCombinatorForEffect(n.effectNodeId))}),uI(4),fc(),ni(5,`button`,200),Kf(`click`,function(n){Vl$1(e),LE();let r=yI(0),a=LE(4);return Hl$1(a.toggleGroupNegateInline(r.id,n))}),uI(6),fc()()}if(o&2){LE();let e=yI(0);Ay(4),yc(` `,e.group.combinator,` `),Ay(),sp(`active`,!!e.group.negate),Ay(),yc(` `,e.group.negate?`NOT`:`+ NOT`,` `)}}function _l(o,t){if(o&1&&(ni(0,`option`,16),uI(1),fc()),o&2){let e=t.$implicit,i=LE(2).$implicit;Wf(`value`,e.value)(`selected`,e.value===i.condition.operator),Ay(),pp(e.label)}}function gl(o,t){if(o&1){let e=RE();ni(0,`app-field-select`,206),Kf(`valueChange`,function(n){Vl$1(e);let r=LE(3).$implicit,a=LE(5);return Hl$1(a.updateConditionNodeById(r.id,{compareFieldId:n}))}),fc()}if(o&2){let e=LE(3).$implicit,i=LE(5);Wf(`fields`,i.doc().fields)(`value`,e.condition.compareFieldId||i.pickOtherFieldId(e.condition.fieldId))(`excludeFieldId`,e.condition.fieldId)(`compact`,!0)}}function hl(o,t){if(o&1){let e=RE();ni(0,`input`,207),Kf(`input`,function(n){Vl$1(e);let r=LE(3).$implicit,a=LE(5);return Hl$1(a.updateConditionNodeById(r.id,{value:n.target.value}))}),fc()}if(o&2){let e=LE(3).$implicit;Wf(`value`,e.condition.value)}}function yl(o,t){if(o&1){let e=RE();ni(0,`select`,203),Kf(`change`,function(n){Vl$1(e);let r=LE(2).$implicit,a=LE(5);return Hl$1(a.setConditionCompareMode(r.id,n.target.value))}),ni(1,`option`,82),uI(2,`Val`),fc(),ni(3,`option`,83),uI(4,`Fld`),fc()(),wE(5,gl,1,4,`app-field-select`,204)(6,hl,1,1,`input`,205)}if(o&2){let e=LE(2).$implicit;Wf(`value`,e.condition.compareMode??`constant`),Ay(),Wf(`selected`,(e.condition.compareMode??`constant`)===`constant`),Ay(2),Wf(`selected`,e.condition.compareMode===`field`),Ay(2),TE(e.condition.compareMode===`field`?5:6)}}function vl(o,t){if(o&1){let e=RE();ni(0,`div`,12)(1,`app-field-select`,201),Kf(`valueChange`,function(n){Vl$1(e);let r=LE().$implicit,a=LE(5);return Hl$1(a.updateConditionNodeById(r.id,{fieldId:n}))}),fc(),ni(2,`select`,202),Kf(`change`,function(n){Vl$1(e);let r=LE().$implicit,a=LE(5);return Hl$1(a.updateConditionNodeById(r.id,{operator:n.target.value}))}),NE(3,_l,2,3,`option`,16,rt),fc(),wE(5,yl,7,4),fc()}if(o&2){let e=LE().$implicit,i=LE(5);Ay(),Wf(`fields`,i.doc().fields)(`value`,e.condition.fieldId)(`compact`,!0),Ay(),Wf(`value`,e.condition.operator),Ay(),xE(i.getOperatorsForFieldId(e.condition.fieldId,e.condition.operator)),Ay(2),TE(i.operatorNeedsValueFor(e.condition.operator)?5:-1)}}function bl(o,t){if(o&1&&wE(0,vl,6,5,`div`,12),o&2){let e=t.$implicit;TE(e.condition?0:-1)}}function xl(o,t){if(o&1&&(Ip(0),ni(1,`div`,198),wE(2,ml,7,4,`div`,12),NE(3,bl,1,1,null,null,fe),fc()),o&2){let e=LE(2).$implicit,i=LE(2),n=mI(i.getGroupNodeForEffect(e.effectNodeId));Ay(2),TE(n?.group?2:-1),Ay(),xE(i.getUpstreamConditionNodesForEffect(e.effectNodeId))}}function Cl(o,t){if(o&1){let e=RE();ni(0,`div`,196)(1,`span`,197),uI(2),fc(),ni(3,`button`,175),Kf(`click`,function(){Vl$1(e);let n=LE().$implicit,r=LE(2);return Hl$1(r.toggleTableRowExpand(n.id))}),uI(4),fc()(),wE(5,xl,5,2,`div`,198)}if(o&2){let e=LE().$implicit,i=LE(2);Ay(),Gf(`title`,e.conditionText),Ay(),pp(e.conditionText),Ay(2),yc(` `,i.isTableRowExpanded(e.id)?`Hide`:`Edit`,` `),Ay(),TE(i.isTableRowExpanded(e.id)?5:-1)}}function Sl(o,t){if(o&1&&(ni(0,`div`,180),uI(1),fc()),o&2){let e=LE().$implicit;Gf(`title`,e.warningText),Ay(),pp(e.warningText)}}function wl(o,t){if(o&1){let e=RE();ni(0,`input`,208),Kf(`input`,function(n){Vl$1(e);let r=LE().$implicit,a=LE(2);return Hl$1(a.updateEffectNode(r.effectNodeId,{setValue:n.target.value}))}),fc()}if(o&2){let e=LE().$implicit;Wf(`value`,e.effectValue)(`placeholder`,e.effectType===`pattern`?`regex`:e.effectType===`customError`?`error`:e.effectType===`warning`?`warning`:`value`),Gf(`aria-label`,`Effect argument for `+e.targetFieldLabel)}}function El(o,t){if(o&1){let e=RE();ni(0,`input`,208),Kf(`input`,function(n){Vl$1(e);let r=LE().$implicit,a=LE(2);return Hl$1(a.updateEffectNode(r.effectNodeId,{elseSetValue:n.target.value}))}),fc()}if(o&2){let e=LE().$implicit;Wf(`value`,e.elseEffectValue||``)(`placeholder`,e.elseEffectType===`warning`?`else warning`:`else value`),Gf(`aria-label`,`Else effect argument for `+e.targetFieldLabel)}}function kl(o,t){if(o&1){let e=RE();ni(0,`tr`)(1,`td`)(2,`input`,179),Kf(`change`,function(n){let r=Vl$1(e).$implicit,a=LE(2);return Hl$1(a.updateEffectNode(r.effectNodeId,{enabled:n.target.checked}))}),fc()(),ni(3,`td`),wE(4,pl,6,7,`div`,12)(5,Cl,6,4),wE(6,Sl,2,2,`div`,180),fc(),ni(7,`td`)(8,`div`,12)(9,`select`,181),Kf(`change`,function(n){let r=Vl$1(e).$implicit,a=LE(2);return Hl$1(a.updateEffectNode(r.effectNodeId,{effectType:n.target.value}))}),ni(10,`option`,61),uI(11,`required`),fc(),ni(12,`option`,62),uI(13,`optional`),fc(),ni(14,`option`,63),uI(15,`disabled`),fc(),ni(16,`option`,64),uI(17,`readonly`),fc(),ni(18,`option`,65),uI(19,`hidden`),fc(),ni(20,`option`,66),uI(21,`setValue`),fc(),ni(22,`option`,67),uI(23,`clearValue`),fc(),ni(24,`option`,68),uI(25,`min`),fc(),ni(26,`option`,69),uI(27,`max`),fc(),ni(28,`option`,70),uI(29,`minLength`),fc(),ni(30,`option`,71),uI(31,`maxLength`),fc(),ni(32,`option`,72),uI(33,`pattern`),fc(),ni(34,`option`,73),uI(35,`warning`),fc(),ni(36,`option`,74),uI(37,`customError`),fc()(),wE(38,wl,1,3,`input`,182),ni(39,`input`,183),Kf(`input`,function(n){let r=Vl$1(e).$implicit,a=LE(2);return Hl$1(a.updateEffectNode(r.effectNodeId,{message:n.target.value}))}),fc(),ni(40,`select`,184),Kf(`change`,function(n){let r=Vl$1(e).$implicit,a=LE(2);return Hl$1(a.updateEffectNode(r.effectNodeId,{elseEffectType:n.target.value}))}),ni(41,`option`,79),uI(42,`Else: none`),fc(),ni(43,`option`,61),uI(44,`Else: required`),fc(),ni(45,`option`,62),uI(46,`Else: optional`),fc(),ni(47,`option`,63),uI(48,`Else: disabled`),fc(),ni(49,`option`,64),uI(50,`Else: readonly`),fc(),ni(51,`option`,65),uI(52,`Else: hidden`),fc(),ni(53,`option`,66),uI(54,`Else: setValue`),fc(),ni(55,`option`,67),uI(56,`Else: clear`),fc(),ni(57,`option`,73),uI(58,`Else: warning`),fc()(),wE(59,El,1,3,`input`,182),fc()(),ni(60,`td`)(61,`app-field-select`,185),Kf(`valueChange`,function(n){let r=Vl$1(e).$implicit,a=LE(2);return Hl$1(a.updateTargetNodeById(r.targetNodeId,n))}),fc()(),ni(62,`td`)(63,`input`,186),Kf(`input`,function(n){let r=Vl$1(e).$implicit,a=LE(2);return Hl$1(a.updateEffectPriority(r.effectNodeId,n.target.value))}),fc()(),ni(64,`td`)(65,`span`,187),uI(66),fc()(),ni(67,`td`)(68,`div`,12)(69,`button`,188),Kf(`click`,function(){let n=Vl$1(e).$implicit,r=LE(2);return Hl$1(r.addConditionToRule(n.effectNodeId))}),uI(70,` + Cond `),fc(),ni(71,`button`,175),Kf(`click`,function(){let n=Vl$1(e).$implicit,r=LE(2);return Hl$1(r.focusNodeFromOutside(n.effectNodeId))}),uI(72,` Inspect `),fc(),ni(73,`button`,189),Kf(`click`,function(){let n=Vl$1(e).$implicit,r=LE(2);return Hl$1(r.cloneRule(n.effectNodeId))}),uI(74,` Clone `),fc(),ni(75,`button`,190),Kf(`click`,function(){let n=Vl$1(e).$implicit,r=LE(2);return Hl$1(r.removeNode(n.effectNodeId))}),uI(76,` Delete `),fc()()()()}if(o&2){let e=t.$implicit,i=LE(2);sp(`row-active`,e.active)(`row-warn`,e.warningCount>0),Ay(2),Wf(`checked`,e.enabled),Gf(`aria-label`,`Enable rule for `+e.targetFieldLabel),Ay(2),TE(e.isSingleCondition&&e.primaryConditionNodeId?4:5),Ay(2),TE(e.warningCount>0?6:-1),Ay(3),Wf(`value`,e.effectType),Gf(`aria-label`,`Effect for `+e.targetFieldLabel),Ay(),Wf(`selected`,e.effectType===`required`),Ay(2),Wf(`selected`,e.effectType===`optional`),Ay(2),Wf(`selected`,e.effectType===`disabled`),Ay(2),Wf(`selected`,e.effectType===`readonly`),Ay(2),Wf(`selected`,e.effectType===`hidden`),Ay(2),Wf(`selected`,e.effectType===`setValue`),Ay(2),Wf(`selected`,e.effectType===`clearValue`),Ay(2),Wf(`selected`,e.effectType===`min`),Ay(2),Wf(`selected`,e.effectType===`max`),Ay(2),Wf(`selected`,e.effectType===`minLength`),Ay(2),Wf(`selected`,e.effectType===`maxLength`),Ay(2),Wf(`selected`,e.effectType===`pattern`),Ay(2),Wf(`selected`,e.effectType===`warning`),Ay(2),Wf(`selected`,e.effectType===`customError`),Ay(2),TE(e.effectType===`setValue`||e.effectType===`min`||e.effectType===`max`||e.effectType===`minLength`||e.effectType===`maxLength`||e.effectType===`pattern`||e.effectType===`warning`||e.effectType===`customError`?38:-1),Ay(),Wf(`value`,e.message),Gf(`aria-label`,`Rule message for `+e.targetFieldLabel),Ay(),Wf(`value`,e.elseEffectType||``),Gf(`aria-label`,`Else effect for `+e.targetFieldLabel),Ay(),Wf(`selected`,!e.elseEffectType),Ay(2),Wf(`selected`,e.elseEffectType===`required`),Ay(2),Wf(`selected`,e.elseEffectType===`optional`),Ay(2),Wf(`selected`,e.elseEffectType===`disabled`),Ay(2),Wf(`selected`,e.elseEffectType===`readonly`),Ay(2),Wf(`selected`,e.elseEffectType===`hidden`),Ay(2),Wf(`selected`,e.elseEffectType===`setValue`),Ay(2),Wf(`selected`,e.elseEffectType===`clearValue`),Ay(2),Wf(`selected`,e.elseEffectType===`warning`),Ay(2),TE(e.elseEffectType===`setValue`||e.elseEffectType===`warning`?59:-1),Ay(2),Wf(`fields`,i.doc().fields)(`value`,e.targetFieldId)(`compact`,!0)(`ariaLabel`,`Target field for rule `+e.id),Ay(2),Wf(`value`,e.priority),Gf(`aria-label`,`Priority for rule `+e.id),Ay(2),sp(`on`,e.active),Ay(),yc(` `,e.enabled?e.active?`TRUE`:`FALSE`:`MUTED`,` `)}}function Tl(o,t){o&1&&(ni(0,`tr`)(1,`td`,209),uI(2,` No complete rules yet. Click `),ni(3,`strong`),uI(4,`+ Add Quick Rule`),fc(),uI(5,` above or wire blocks on the Canvas. `),fc()())}function Rl(o,t){if(o&1){let e=RE();ni(0,`div`,170)(1,`button`,171),Kf(`click`,function(){Vl$1(e);let n=LE();return Hl$1(n.toggleQuickRuleBar())}),ni(2,`mat-icon`),uI(3,`bolt`),fc(),ni(4,`span`),uI(5),fc()(),ni(6,`input`,172),Kf(`input`,function(n){Vl$1(e);let r=LE();return Hl$1(r.tableSearch.set(n.target.value))}),fc(),ni(7,`div`,173)(8,`button`,92),Kf(`click`,function(){Vl$1(e);let n=LE();return Hl$1(n.tableFilter.set(`all`))}),uI(9),fc(),ni(10,`button`,92),Kf(`click`,function(){Vl$1(e);let n=LE();return Hl$1(n.tableFilter.set(`active`))}),uI(11,`True`),fc(),ni(12,`button`,92),Kf(`click`,function(){Vl$1(e);let n=LE();return Hl$1(n.tableFilter.set(`muted`))}),uI(13,`Muted`),fc(),ni(14,`button`,92),Kf(`click`,function(){Vl$1(e);let n=LE();return Hl$1(n.tableFilter.set(`warnings`))}),uI(15,`Audit`),fc()(),ni(16,`div`,30)(17,`button`,174),Kf(`click`,function(){Vl$1(e);let n=LE();return Hl$1(n.addDefaultTableRule())}),uI(18,` + New Rule Row `),fc(),ni(19,`button`,175),Kf(`click`,function(){Vl$1(e);let n=LE();return Hl$1(n.setAllEffectsEnabled(!0))}),uI(20,`Enable All`),fc(),ni(21,`button`,175),Kf(`click`,function(){Vl$1(e);let n=LE();return Hl$1(n.setAllEffectsEnabled(!1))}),uI(22,`Mute All`),fc()()(),ni(23,`div`,176)(24,`table`,177)(25,`thead`)(26,`tr`)(27,`th`),uI(28,`On`),fc(),ni(29,`th`),uI(30,`Condition (When)`),fc(),ni(31,`th`),uI(32,`Effect & Value`),fc(),ni(33,`th`),uI(34,`Target Field`),fc(),ni(35,`th`),uI(36,`Prio`),fc(),ni(37,`th`),uI(38,`Live State`),fc(),ni(39,`th`),uI(40,`Actions`),fc()()(),ni(41,`tbody`),NE(42,kl,77,48,`tr`,178,fe,!1,Tl,6,0,`tr`),fc()()()}if(o&2){let e=LE();Ay(),sp(`active`,e.quickRuleOpen()),Ay(4),pp(e.quickRuleOpen()?`Hide Quick Rule`:`+ Add Quick Rule`),Ay(),Wf(`value`,e.tableSearch()),Ay(2),sp(`active`,e.tableFilter()===`all`),Ay(),yc(`All (`,e.tableRows().length,`)`),Ay(),sp(`active`,e.tableFilter()===`active`),Ay(2),sp(`active`,e.tableFilter()===`muted`),Ay(2),sp(`active`,e.tableFilter()===`warnings`),Ay(28),xE(e.filteredTableRows())}}function Vl(o,t){if(o&1){let e=RE();ni(0,`div`,33)(1,`div`,210)(2,`div`,211)(3,`button`,92),Kf(`click`,function(){Vl$1(e);let n=LE();return Hl$1(n.sqlDialect.set(`sqlserver`))}),uI(4,`SQL Server`),fc(),ni(5,`button`,92),Kf(`click`,function(){Vl$1(e);let n=LE();return Hl$1(n.sqlDialect.set(`postgresql`))}),uI(6,`PostgreSQL`),fc(),ni(7,`button`,92),Kf(`click`,function(){Vl$1(e);let n=LE();return Hl$1(n.sqlDialect.set(`mysql`))}),uI(8,`MySQL`),fc()(),ni(9,`div`,212)(10,`button`,92),Kf(`click`,function(){Vl$1(e);let n=LE();return Hl$1(n.sqlMode.set(`full`))}),uI(11,`DDL + Upsert`),fc(),ni(12,`button`,92),Kf(`click`,function(){Vl$1(e);let n=LE();return Hl$1(n.sqlMode.set(`ddl`))}),uI(13,`CREATE Tables`),fc(),ni(14,`button`,92),Kf(`click`,function(){Vl$1(e);let n=LE();return Hl$1(n.sqlMode.set(`upsert`))}),uI(15,`INSERT / UPDATE`),fc(),ni(16,`button`,213),Kf(`click`,function(){Vl$1(e);let n=LE();return Hl$1(n.sqlMode.set(`sp`))}),uI(17,`Get Rule SP (API)`),fc()(),ni(18,`div`,30)(19,`button`,38),Kf(`click`,function(){Vl$1(e);let n=LE();return Hl$1(n.copySqlScript())}),ni(20,`mat-icon`),uI(21,`content_copy`),fc(),ni(22,`span`),uI(23,`Copy SQL`),fc()(),ni(24,`button`,41),Kf(`click`,function(){Vl$1(e);let n=LE();return Hl$1(n.downloadSqlScript())}),ni(25,`mat-icon`),uI(26,`download`),fc(),ni(27,`span`),uI(28,`Download .sql`),fc()()()(),ni(29,`div`,214),zf(30,`app-code-editor`,215),fc()()}if(o&2){let e=LE();Ay(3),sp(`active`,e.sqlDialect()===`sqlserver`),Ay(2),sp(`active`,e.sqlDialect()===`postgresql`),Ay(2),sp(`active`,e.sqlDialect()===`mysql`),Ay(3),sp(`active`,e.sqlMode()===`full`),Ay(2),sp(`active`,e.sqlMode()===`ddl`),Ay(2),sp(`active`,e.sqlMode()===`upsert`),Ay(2),sp(`active`,e.sqlMode()===`sp`),Ay(14),Wf(`value`,e.generatedSqlScript())(`readOnly`,!0)}}function Nl(o,t){if(o&1){let e=RE();ni(0,`div`,33)(1,`div`,210)(2,`label`,13)(3,`span`),uI(4,`Service Class`),fc(),ni(5,`input`,216),Kf(`input`,function(n){Vl$1(e);let r=LE();return Hl$1(r.serviceClassName.set(n.target.value))}),fc()(),ni(6,`label`,217)(7,`input`,179),Kf(`change`,function(n){Vl$1(e);let r=LE();return Hl$1(r.includePresetInService.set(n.target.checked))}),fc(),ni(8,`span`),uI(9,`Embed current rule set constant`),fc()(),ni(10,`div`,30)(11,`button`,38),Kf(`click`,function(){Vl$1(e);let n=LE();return Hl$1(n.copyAngularService())}),ni(12,`mat-icon`),uI(13,`content_copy`),fc(),ni(14,`span`),uI(15,`Copy Service (.ts)`),fc()(),ni(16,`button`,41),Kf(`click`,function(){Vl$1(e);let n=LE();return Hl$1(n.downloadAngularService())}),ni(17,`mat-icon`),uI(18,`download`),fc(),ni(19,`span`),uI(20,`Download .ts`),fc()()()(),ni(21,`div`,214),zf(22,`app-code-editor`,218),fc()()}if(o&2){let e=LE();Ay(5),Wf(`value`,e.serviceClassName()),Ay(2),Wf(`checked`,e.includePresetInService()),Ay(15),Wf(`value`,e.generatedAngularService())(`readOnly`,!0)}}function Il(o,t){if(o&1){let e=RE();ni(0,`div`,220)(1,`button`,92),Kf(`click`,function(){Vl$1(e);let n=LE(2);return Hl$1(n.csharpStyle.set(`validatable`))}),uI(2,`IValidatableObject`),fc(),ni(3,`button`,92),Kf(`click`,function(){Vl$1(e);let n=LE(2);return Hl$1(n.csharpStyle.set(`fluent`))}),uI(4,`+ FluentValidation`),fc()()}if(o&2){let e=LE(2);Ay(),sp(`active`,e.csharpStyle()===`validatable`),Ay(2),sp(`active`,e.csharpStyle()===`fluent`)}}function Fl(o,t){if(o&1){let e=RE();ni(0,`div`,33)(1,`div`,210)(2,`div`,219)(3,`button`,92),Kf(`click`,function(){Vl$1(e);let n=LE();return Hl$1(n.serverTarget.set(`typescript`))}),uI(4,`TypeScript Server`),fc(),ni(5,`button`,92),Kf(`click`,function(){Vl$1(e);let n=LE();return Hl$1(n.serverTarget.set(`csharp`))}),uI(6,`C# Validator`),fc(),ni(7,`button`,92),Kf(`click`,function(){Vl$1(e);let n=LE();return Hl$1(n.serverTarget.set(`spec`))}),uI(8,`Form Tests (.spec.ts)`),fc()(),wE(9,Il,5,4,`div`,220),ni(10,`div`,30)(11,`button`,38),Kf(`click`,function(){Vl$1(e);let n=LE();return Hl$1(n.copyServerOrSpecCode())}),ni(12,`mat-icon`),uI(13,`content_copy`),fc(),ni(14,`span`),uI(15,`Copy Code`),fc()(),ni(16,`button`,41),Kf(`click`,function(){Vl$1(e);let n=LE();return Hl$1(n.downloadServerOrSpecCode())}),ni(17,`mat-icon`),uI(18,`download`),fc(),ni(19,`span`),uI(20,`Download`),fc()()()(),ni(21,`div`,214),zf(22,`app-code-editor`,221),fc()()}if(o&2){let e=LE();Ay(3),sp(`active`,e.serverTarget()===`typescript`),Ay(2),sp(`active`,e.serverTarget()===`csharp`),Ay(2),sp(`active`,e.serverTarget()===`spec`),Ay(2),TE(e.serverTarget()===`csharp`?9:-1),Ay(13),Wf(`value`,e.generatedServerOrSpecCode())(`readOnly`,!0)(`language`,e.serverTarget()===`csharp`?`csharp`:`typescript`)}}function Ll(o,t){if(o&1&&(ni(0,`option`,16),uI(1),fc()),o&2){let e=t.$implicit,i=LE(2);Wf(`value`,e.value)(`selected`,e.value===i.condition.operator),Ay(),pp(e.label)}}function Dl(o,t){if(o&1){let e=RE();ni(0,`div`,230)(1,`span`),uI(2,`Compare Target Field`),fc(),ni(3,`app-field-select`,236),Kf(`valueChange`,function(n){Vl$1(e);let r=LE(6);return Hl$1(r.updateSelectedCondition({compareFieldId:n}))}),fc()()}if(o&2){let e=LE(3),i=LE(3);Ay(3),Wf(`fields`,i.doc().fields)(`value`,e.condition.compareFieldId||i.pickOtherFieldId(e.condition.fieldId))(`excludeFieldId`,e.condition.fieldId)}}function Ol(o,t){if(o&1){let e=RE();ni(0,`button`,238),Kf(`click`,function(){let n=Vl$1(e).$implicit,r=LE(8);return Hl$1(r.toggleEnumChoiceInCondition(n))}),uI(1),fc()}if(o&2){let e=t.$implicit,i=LE(8);sp(`active`,i.isEnumChoiceSelected(e)),Gf(`aria-pressed`,i.isEnumChoiceSelected(e)),Ay(),yc(` `,e,` `)}}function Al(o,t){if(o&1&&(ni(0,`div`,230)(1,`span`),uI(2,`Pick Enum Values`),fc(),ni(3,`div`,12),NE(4,Ol,2,4,`button`,237,SE),fc()()),o&2){LE();let e=yI(0);Ay(4),xE(e.enumValues)}}function Ml(o,t){if(o&1&&(ni(0,`option`,16),uI(1),fc()),o&2){let e=t.$implicit,i=LE(5);Wf(`value`,e)(`selected`,e===i.condition.value),Ay(),pp(e)}}function $l(o,t){if(o&1){let e=RE();ni(0,`label`,230)(1,`span`),uI(2,`Comparison Value`),fc(),ni(3,`select`,233),Kf(`change`,function(n){Vl$1(e);let r=LE(7);return Hl$1(r.updateSelectedCondition({value:n.target.value}))}),NE(4,Ml,2,3,`option`,16,SE),fc()()}if(o&2){LE();let e=yI(0),i=LE(3);Ay(3),Wf(`value`,i.condition.value),Ay(),xE(e.enumValues)}}function Pl(o,t){if(o&1){let e=RE();ni(0,`label`,230)(1,`span`),uI(2,`Comparison Value`),fc(),ni(3,`select`,233),Kf(`change`,function(n){Vl$1(e);let r=LE(7);return Hl$1(r.updateSelectedCondition({value:n.target.value}))}),ni(4,`option`,163),uI(5,`true`),fc(),ni(6,`option`,164),uI(7,`false`),fc()()()}if(o&2){let e=LE(4);Ay(3),Wf(`value`,e.condition.value||`true`),Ay(),Wf(`selected`,(e.condition.value||`true`)===`true`),Ay(2),Wf(`selected`,e.condition.value===`false`)}}function Bl(o,t){if(o&1){let e=RE();ni(0,`label`,230)(1,`span`),uI(2,`Comparison Value`),fc(),ni(3,`input`,239),Kf(`input`,function(n){Vl$1(e);let r=LE(7);return Hl$1(r.updateSelectedCondition({value:n.target.value}))}),fc()()}if(o&2){LE();let e=yI(0),i=LE(3),n=LE(3);Ay(3),Wf(`type`,n.fieldInputType(e?.type))(`value`,i.condition.value)}}function ql(o,t){if(o&1&&(Ip(0),wE(1,Al,6,0,`div`,230)(2,$l,6,1,`label`,230)(3,Pl,8,3,`label`,230)(4,Bl,4,2,`label`,230)),o&2){let e=LE(3),i=mI(LE(3).selectedConditionField());Ay(),TE(i?.type===`enum`&&i?.enumValues?.length&&(e.condition.operator===`in`||e.condition.operator===`notIn`)?1:i?.type===`enum`&&i?.enumValues?.length?2:i?.type===`boolean`?3:4)}}function Ul(o,t){if(o&1){let e=RE();ni(0,`div`,230)(1,`span`),uI(2,`Compare Against`),fc(),ni(3,`div`,235)(4,`button`,92),Kf(`click`,function(){Vl$1(e);let n=LE(2),r=LE(3);return Hl$1(r.setConditionCompareMode(n.id,`constant`))}),uI(5,` Constant `),fc(),ni(6,`button`,92),Kf(`click`,function(){Vl$1(e);let n=LE(2),r=LE(3);return Hl$1(r.setConditionCompareMode(n.id,`field`))}),uI(7,` Other Field `),fc()()(),wE(8,Dl,4,3,`div`,230)(9,ql,5,2)}if(o&2){let e=LE(2);Ay(4),sp(`active`,(e.condition.compareMode??`constant`)===`constant`),Ay(2),sp(`active`,e.condition.compareMode===`field`),Ay(2),TE(e.condition.compareMode===`field`?8:9)}}function jl(o,t){if(o&1){let e=RE();ni(0,`div`,230)(1,`span`),uI(2,`Driving Field`),fc(),ni(3,`app-field-select`,232),Kf(`valueChange`,function(n){Vl$1(e);let r=LE(4);return Hl$1(r.updateSelectedCondition({fieldId:n}))}),fc()(),ni(4,`label`,230)(5,`span`),uI(6,`Operator`),fc(),ni(7,`select`,233),Kf(`change`,function(n){Vl$1(e);let r=LE(4);return Hl$1(r.updateSelectedCondition({operator:n.target.value}))}),NE(8,Ll,2,3,`option`,16,rt),fc()(),wE(10,Ul,10,5),ni(11,`div`,12)(12,`button`,234),Kf(`click`,function(){Vl$1(e);let n=LE(),r=LE(3);return Hl$1(r.addBlock(`group`,{combinator:`AND`,connectFromId:n.id}))}),uI(13,` → + AND Group `),fc(),ni(14,`button`,234),Kf(`click`,function(){Vl$1(e);let n=LE(),r=LE(3);return Hl$1(r.addBlock(`group`,{combinator:`OR`,connectFromId:n.id}))}),uI(15,` → + OR Group `),fc(),ni(16,`button`,234),Kf(`click`,function(){Vl$1(e);let n=LE(),r=LE(3);return Hl$1(r.addBlock(`effect`,{effectType:`required`,connectFromId:n.id}))}),uI(17,` → + Effect `),fc()()}if(o&2){let e=LE(),i=LE(3);Ay(3),Wf(`fields`,i.doc().fields)(`value`,e.condition.fieldId),Ay(4),Wf(`value`,e.condition.operator),Ay(),xE(i.selectedConditionOperators()),Ay(2),TE(i.selectedConditionNeedsValue()?10:-1)}}function Wl(o,t){if(o&1){let e=RE();ni(0,`div`,230)(1,`span`),uI(2,`Logic Combinator`),fc(),ni(3,`div`,240)(4,`button`,92),Kf(`click`,function(){Vl$1(e);let n=LE(4);return Hl$1(n.updateSelectedGroup({combinator:`AND`}))}),uI(5,` AND (All) `),fc(),ni(6,`button`,92),Kf(`click`,function(){Vl$1(e);let n=LE(4);return Hl$1(n.updateSelectedGroup({combinator:`OR`}))}),uI(7,` OR (Any) `),fc()()(),ni(8,`label`,217)(9,`input`,179),Kf(`change`,function(n){Vl$1(e);let r=LE(4);return Hl$1(r.updateSelectedGroup({negate:n.target.checked}))}),fc(),ni(10,`span`),uI(11,`Negate result (NOT group)`),fc()(),ni(12,`label`,230)(13,`span`),uI(14,`Group Label`),fc(),ni(15,`input`,241),Kf(`input`,function(n){Vl$1(e);let r=LE(4);return Hl$1(r.updateSelectedGroup({label:n.target.value}))}),fc()(),ni(16,`div`,12)(17,`button`,234),Kf(`click`,function(){Vl$1(e);let n=LE(),r=LE(3);return Hl$1(r.addBlock(`condition`,{connectToId:n.id}))}),uI(18,` + Nest Condition `),fc(),ni(19,`button`,234),Kf(`click`,function(){Vl$1(e);let n=LE(),r=LE(3);return Hl$1(r.addBlock(`group`,{combinator:`OR`,connectToId:n.id}))}),uI(20,` + Nest Sub-Group `),fc(),ni(21,`button`,234),Kf(`click`,function(){Vl$1(e);let n=LE(),r=LE(3);return Hl$1(r.addBlock(`effect`,{effectType:`required`,connectFromId:n.id}))}),uI(22,` → + Effect `),fc()()}if(o&2){let e=LE();Ay(4),sp(`active`,e.group.combinator===`AND`),Ay(2),sp(`active`,e.group.combinator===`OR`),Ay(3),Wf(`checked`,!!e.group.negate),Ay(6),Wf(`value`,e.group.label||``)}}function Hl(o,t){if(o&1){let e=RE();ni(0,`label`,217)(1,`input`,179),Kf(`change`,function(n){Vl$1(e);let r=LE(3),a=LE(3);return Hl$1(a.updateEffectNode(r.id,{onlyIfEmpty:n.target.checked}))}),fc(),ni(2,`span`),uI(3,`Only if empty`),fc()()}if(o&2){let e=LE(3);Ay(),Wf(`checked`,!!e.effect.onlyIfEmpty)}}function zl(o,t){if(o&1){let e=RE();ni(0,`div`,196),wE(1,Hl,4,1,`label`,217),ni(2,`label`,217)(3,`input`,179),Kf(`change`,function(n){Vl$1(e);let r=LE(2),a=LE(3);return Hl$1(a.updateEffectNode(r.id,{resetOnFalse:n.target.checked}))}),fc(),ni(4,`span`),uI(5,`Reset when rule turns false`),fc()()()}if(o&2){let e=LE(2);Ay(),TE(e.effect.effectType===`setValue`?1:-1),Ay(2),Wf(`checked`,!!e.effect.resetOnFalse)}}function Yl(o,t){if(o&1){let e=RE();ni(0,`label`,230)(1,`span`),uI(2),fc(),ni(3,`input`,249),Kf(`input`,function(n){Vl$1(e);let r=LE(2),a=LE(3);return Hl$1(a.updateEffectNode(r.id,{setValue:n.target.value}))}),fc()()}if(o&2){let e=LE(2),i=LE(3).selectedEffectTargetField();Ay(2),yc(` `,e.effect.effectType===`pattern`?`Regex Pattern`:e.effect.effectType===`customError`?`Error Text`:e.effect.effectType===`warning`?`Warning Text`:e.effect.effectType===`minLength`||e.effect.effectType===`maxLength`?`Length Limit`:i?.type===`date`||i?.type===`datetime`||i?.type===`time`?`Bound Value`:`Constraint Number`,` `),Ay(),Wf(`type`,e.effect.effectType===`min`||e.effect.effectType===`max`?i?.type===`date`?`date`:i?.type===`datetime`?`datetime-local`:i?.type===`time`?`time`:`number`:e.effect.effectType===`minLength`||e.effect.effectType===`maxLength`?`number`:`text`)(`value`,e.effect.setValue??``)}}function Gl(o,t){if(o&1){let e=RE();ni(0,`label`,230)(1,`span`),uI(2),fc(),ni(3,`select`,233),Kf(`change`,function(n){Vl$1(e);let r=LE(3),a=LE(3);return Hl$1(a.updateEffectNode(r.id,{setValue:n.target.value}))}),ni(4,`option`,163),uI(5,`true`),fc(),ni(6,`option`,164),uI(7,`false`),fc()()()}if(o&2){LE();let e=yI(0),i=LE(2);Ay(2),yc(`Value to Assign (`,e.label,`)`),Ay(),Wf(`value`,i.effect.setValue||`true`),Ay(),Wf(`selected`,(i.effect.setValue||`true`)===`true`),Ay(2),Wf(`selected`,i.effect.setValue===`false`)}}function Kl(o,t){if(o&1&&(ni(0,`option`,16),uI(1),fc()),o&2){let e=t.$implicit;LE(2);let i=yI(0),n=LE(2);Wf(`value`,e)(`selected`,e===(n.effect.setValue||i.enumValues[0])),Ay(),pp(e)}}function Xl(o,t){if(o&1){let e=RE();ni(0,`label`,230)(1,`span`),uI(2),fc(),ni(3,`select`,233),Kf(`change`,function(n){Vl$1(e);let r=LE(3),a=LE(3);return Hl$1(a.updateEffectNode(r.id,{setValue:n.target.value}))}),NE(4,Kl,2,3,`option`,16,SE),fc()()}if(o&2){LE();let e=yI(0),i=LE(2);Ay(2),yc(`Value to Assign (`,e.label,`)`),Ay(),Wf(`value`,i.effect.setValue||e.enumValues[0]),Ay(),xE(e.enumValues)}}function Jl(o,t){if(o&1){let e=RE();ni(0,`label`,230)(1,`span`),uI(2,`Value to Assign`),fc(),ni(3,`input`,250),Kf(`input`,function(n){Vl$1(e);let r=LE(3),a=LE(3);return Hl$1(a.updateEffectNode(r.id,{setValue:n.target.value}))}),fc()()}if(o&2){LE();let e=yI(0),i=LE(2),n=LE(3);Ay(3),Wf(`type`,n.fieldInputType(e?.type))(`value`,i.effect.setValue??``)}}function Ql(o,t){if(o&1&&(Ip(0),wE(1,Gl,8,4,`label`,230)(2,Xl,6,2,`label`,230)(3,Jl,4,2,`label`,230)),o&2){let e=mI(LE(5).selectedEffectTargetField());Ay(),TE(e?.type===`boolean`?1:e?.type===`enum`&&e?.enumValues?.length?2:3)}}function Zl(o,t){if(o&1){let e=RE();ni(0,`label`,230)(1,`span`),uI(2),fc(),ni(3,`input`,251),Kf(`input`,function(n){Vl$1(e);let r=LE(2),a=LE(3);return Hl$1(a.updateEffectNode(r.id,{elseSetValue:n.target.value}))}),fc()()}if(o&2){let e=LE(2);Ay(2),pp(e.effect.elseEffectType===`warning`?`Else Warning Text`:`Else Value`),Ay(),Wf(`value`,e.effect.elseSetValue??``)}}function es(o,t){if(o&1){let e=RE();ni(0,`div`,230)(1,`span`),uI(2,`Effect Applied to Target`),fc(),ni(3,`div`,242)(4,`button`,243),Kf(`click`,function(){Vl$1(e);let n=LE(),r=LE(3);return Hl$1(r.updateEffectNode(n.id,{effectType:`required`}))}),uI(5,`Required`),fc(),ni(6,`button`,243),Kf(`click`,function(){Vl$1(e);let n=LE(),r=LE(3);return Hl$1(r.updateEffectNode(n.id,{effectType:`optional`}))}),uI(7,`Optional`),fc(),ni(8,`button`,243),Kf(`click`,function(){Vl$1(e);let n=LE(),r=LE(3);return Hl$1(r.updateEffectNode(n.id,{effectType:`disabled`}))}),uI(9,`Disabled`),fc(),ni(10,`button`,243),Kf(`click`,function(){Vl$1(e);let n=LE(),r=LE(3);return Hl$1(r.updateEffectNode(n.id,{effectType:`readonly`}))}),uI(11,`Read-Only`),fc(),ni(12,`button`,243),Kf(`click`,function(){Vl$1(e);let n=LE(),r=LE(3);return Hl$1(r.updateEffectNode(n.id,{effectType:`hidden`}))}),uI(13,`Hidden`),fc(),ni(14,`button`,243),Kf(`click`,function(){Vl$1(e);let n=LE(),r=LE(3);return Hl$1(r.updateEffectNode(n.id,{effectType:`setValue`}))}),uI(15,`Set Value`),fc(),ni(16,`button`,243),Kf(`click`,function(){Vl$1(e);let n=LE(),r=LE(3);return Hl$1(r.updateEffectNode(n.id,{effectType:`clearValue`}))}),uI(17,`Clear`),fc(),ni(18,`button`,243),Kf(`click`,function(){Vl$1(e);let n=LE(),r=LE(3);return Hl$1(r.updateEffectNode(n.id,{effectType:`min`}))}),uI(19,`Min`),fc(),ni(20,`button`,243),Kf(`click`,function(){Vl$1(e);let n=LE(),r=LE(3);return Hl$1(r.updateEffectNode(n.id,{effectType:`max`}))}),uI(21,`Max`),fc(),ni(22,`button`,243),Kf(`click`,function(){Vl$1(e);let n=LE(),r=LE(3);return Hl$1(r.updateEffectNode(n.id,{effectType:`minLength`}))}),uI(23,`Min Len`),fc(),ni(24,`button`,243),Kf(`click`,function(){Vl$1(e);let n=LE(),r=LE(3);return Hl$1(r.updateEffectNode(n.id,{effectType:`maxLength`}))}),uI(25,`Max Len`),fc(),ni(26,`button`,243),Kf(`click`,function(){Vl$1(e);let n=LE(),r=LE(3);return Hl$1(r.updateEffectNode(n.id,{effectType:`pattern`}))}),uI(27,`Regex`),fc(),ni(28,`button`,243),Kf(`click`,function(){Vl$1(e);let n=LE(),r=LE(3);return Hl$1(r.updateEffectNode(n.id,{effectType:`warning`}))}),uI(29,`Warning`),fc(),ni(30,`button`,243),Kf(`click`,function(){Vl$1(e);let n=LE(),r=LE(3);return Hl$1(r.updateEffectNode(n.id,{effectType:`customError`}))}),uI(31,`Error`),fc()()(),ni(32,`div`,196)(33,`label`,217)(34,`input`,179),Kf(`change`,function(n){Vl$1(e);let r=LE(),a=LE(3);return Hl$1(a.updateEffectNode(r.id,{enabled:n.target.checked}))}),fc(),ni(35,`span`),uI(36,`Rule Enabled`),fc()(),ni(37,`label`,13)(38,`span`),uI(39,`Priority`),fc(),ni(40,`input`,244),Kf(`input`,function(n){Vl$1(e);let r=LE(),a=LE(3);return Hl$1(a.updateEffectPriority(r.id,n.target.value))}),fc()()(),wE(41,zl,6,2,`div`,196),wE(42,Yl,4,3,`label`,230),wE(43,Ql,4,2),ni(44,`label`,230)(45,`span`),uI(46,`Validation / Helper Message`),fc(),ni(47,`input`,245),Kf(`input`,function(n){Vl$1(e);let r=LE(),a=LE(3);return Hl$1(a.updateEffectNode(r.id,{message:n.target.value}))}),fc()(),ni(48,`label`,230)(49,`span`),uI(50,`Else Effect (When Condition is False)`),fc(),ni(51,`select`,233),Kf(`change`,function(n){Vl$1(e);let r=LE(),a=LE(3);return Hl$1(a.updateEffectNode(r.id,{elseEffectType:n.target.value}))}),ni(52,`option`,79),uI(53,`None (No inverse action)`),fc(),ni(54,`option`,61),uI(55,`Required`),fc(),ni(56,`option`,62),uI(57,`Optional`),fc(),ni(58,`option`,63),uI(59,`Disabled`),fc(),ni(60,`option`,64),uI(61,`Read-Only`),fc(),ni(62,`option`,65),uI(63,`Hidden`),fc(),ni(64,`option`,66),uI(65,`Set Value`),fc(),ni(66,`option`,67),uI(67,`Clear Value`),fc(),ni(68,`option`,73),uI(69,`Warning`),fc()()(),wE(70,Zl,4,2,`label`,230),ni(71,`div`,246)(72,`app-field-select`,247),Kf(`valueChange`,function(n){Vl$1(e);let r=LE(4);return Hl$1(r.quickTargetFieldId.set(n))}),fc(),ni(73,`button`,234),Kf(`click`,function(){Vl$1(e);let n=LE(),r=LE(3);return Hl$1(r.addBlock(`target`,{fieldId:r.quickTargetFieldId(),connectFromId:n.id}))}),uI(74,` → + Target `),fc(),ni(75,`button`,248),Kf(`click`,function(){Vl$1(e);let n=LE(),r=LE(3);return Hl$1(r.cloneRule(n.id))}),uI(76,` Clone Rule `),fc()()}if(o&2){let e=LE(),i=LE(3);Ay(4),sp(`active`,e.effect.effectType===`required`),Gf(`aria-checked`,e.effect.effectType===`required`),Ay(2),sp(`active`,e.effect.effectType===`optional`),Gf(`aria-checked`,e.effect.effectType===`optional`),Ay(2),sp(`active`,e.effect.effectType===`disabled`),Gf(`aria-checked`,e.effect.effectType===`disabled`),Ay(2),sp(`active`,e.effect.effectType===`readonly`),Gf(`aria-checked`,e.effect.effectType===`readonly`),Ay(2),sp(`active`,e.effect.effectType===`hidden`),Gf(`aria-checked`,e.effect.effectType===`hidden`),Ay(2),sp(`active`,e.effect.effectType===`setValue`),Gf(`aria-checked`,e.effect.effectType===`setValue`),Ay(2),sp(`active`,e.effect.effectType===`clearValue`),Gf(`aria-checked`,e.effect.effectType===`clearValue`),Ay(2),sp(`active`,e.effect.effectType===`min`),Gf(`aria-checked`,e.effect.effectType===`min`),Ay(2),sp(`active`,e.effect.effectType===`max`),Gf(`aria-checked`,e.effect.effectType===`max`),Ay(2),sp(`active`,e.effect.effectType===`minLength`),Gf(`aria-checked`,e.effect.effectType===`minLength`),Ay(2),sp(`active`,e.effect.effectType===`maxLength`),Gf(`aria-checked`,e.effect.effectType===`maxLength`),Ay(2),sp(`active`,e.effect.effectType===`pattern`),Gf(`aria-checked`,e.effect.effectType===`pattern`),Ay(2),sp(`active`,e.effect.effectType===`warning`),Gf(`aria-checked`,e.effect.effectType===`warning`),Ay(2),sp(`active`,e.effect.effectType===`customError`),Gf(`aria-checked`,e.effect.effectType===`customError`),Ay(4),Wf(`checked`,e.effect.enabled!==!1),Ay(6),Wf(`value`,e.effect.priority??100),Ay(),TE(e.effect.effectType===`setValue`||e.effect.effectType===`clearValue`?41:-1),Ay(),TE(e.effect.effectType===`min`||e.effect.effectType===`max`||e.effect.effectType===`minLength`||e.effect.effectType===`maxLength`||e.effect.effectType===`pattern`||e.effect.effectType===`warning`||e.effect.effectType===`customError`?42:-1),Ay(),TE(e.effect.effectType===`setValue`?43:-1),Ay(4),Wf(`value`,e.effect.message||``),Ay(4),Wf(`value`,e.effect.elseEffectType||``),Ay(),Wf(`selected`,!e.effect.elseEffectType),Ay(2),Wf(`selected`,e.effect.elseEffectType===`required`),Ay(2),Wf(`selected`,e.effect.elseEffectType===`optional`),Ay(2),Wf(`selected`,e.effect.elseEffectType===`disabled`),Ay(2),Wf(`selected`,e.effect.elseEffectType===`readonly`),Ay(2),Wf(`selected`,e.effect.elseEffectType===`hidden`),Ay(2),Wf(`selected`,e.effect.elseEffectType===`setValue`),Ay(2),Wf(`selected`,e.effect.elseEffectType===`clearValue`),Ay(2),Wf(`selected`,e.effect.elseEffectType===`warning`),Ay(2),TE(e.effect.elseEffectType===`setValue`||e.effect.elseEffectType===`warning`?70:-1),Ay(2),Wf(`fields`,i.doc().fields)(`value`,i.quickTargetFieldId())}}function ts(o,t){if(o&1){let e=RE();ni(0,`div`,230)(1,`span`),uI(2,`Target Field`),fc(),ni(3,`app-field-select`,252),Kf(`valueChange`,function(n){Vl$1(e);let r=LE(4);return Hl$1(r.updateSelectedTargetField(n))}),fc()()}if(o&2){let e=LE(),i=LE(3);Ay(3),Wf(`fields`,i.doc().fields)(`value`,e.target.fieldId)}}function is(o,t){if(o&1&&(ni(0,`div`,225)(1,`div`,229)(2,`mat-icon`),uI(3),fc(),ni(4,`span`),uI(5),fc()(),wE(6,jl,18,4)(7,Wl,23,6)(8,es,77,61)(9,ts,4,2,`div`,230),ni(10,`div`,231)(11,`strong`),uI(12,`Plain-English Preview`),fc(),ni(13,`p`),uI(14),fc()()()),o&2){let e=t,i=LE(3);Ay(3),pp(i.nodeIcon(e)),Ay(2),pp(i.nodeSummaryTitle(e)),Ay(),TE(e.kind===`condition`&&e.condition?6:e.kind===`group`&&e.group?7:e.kind===`effect`&&e.effect?8:e.kind===`target`&&e.target?9:-1),Ay(8),pp(i.selectedNodePlainEnglish())}}function ns(o,t){if(o&1){let e=RE();ni(0,`button`,253),Kf(`click`,function(){let n=Vl$1(e).$implicit,r=LE(3);return Hl$1(r.focusNodeFromOutside(n.effectNodeId))}),ni(1,`span`,187),uI(2),fc(),ni(3,`span`),uI(4),fc()()}if(o&2){let e=t.$implicit;sp(`active`,e.active)(`conflict`,e.hasConflict),Ay(),sp(`on`,e.active),Ay(),pp(e.active?`TRUE`:`FALSE`),Ay(2),pp(e.sentence)}}function os(o,t){o&1&&(ni(0,`div`,228),uI(1,`Connect Condition/Group → Effect → Target blocks to generate plain-English rules.`),fc())}function rs(o,t){if(o&1&&(wE(0,is,15,4,`div`,225),ni(1,`div`,226)(2,`strong`),uI(3),fc(),NE(4,ns,5,8,`button`,227,fe,!1,os,2,0,`div`,228),fc()),o&2){let e,i=LE(2);TE((e=i.selectedNode())?0:-1,e),Ay(3),yc(`All Rules in Plain English (`,i.ruleSummaries().length,`)`),Ay(),xE(i.ruleSummaries())}}function as(o,t){if(o&1&&(ni(0,`div`)(1,`strong`),uI(2),fc(),uI(3),fc()),o&2){let e=t.$implicit;Ay(2),yc(``,e.label,`:`),Ay(),yc(` `,e.errors.join(` · `))}}function ls(o,t){if(o&1&&(ni(0,`div`,255),NE(1,as,4,2,`div`,null,Gr),fc()),o&2){let e=LE(3);Ay(),xE(e.liveValidationSummary().failingFields)}}function ss(o,t){if(o&1){let e=RE();ni(0,`span`,257)(1,`button`,260),Kf(`click`,function(){let n=Vl$1(e).$implicit,r=LE(3);return Hl$1(r.applyScenario(n.values))}),uI(2),fc(),ni(3,`button`,261),Kf(`click`,function(){let n=Vl$1(e).$implicit,r=LE(3);return Hl$1(r.removeScenario(n.id))}),uI(4,`×`),fc()()}if(o&2){let e=t.$implicit;Ay(2),pp(e.name),Ay(),Gf(`aria-label`,`Delete `+e.name)}}function ds(o,t){o&1&&(ni(0,`em`,265),uI(1,`*`),fc())}function cs(o,t){if(o&1){let e=RE();ni(0,`button`,278),Kf(`click`,function(){Vl$1(e);let n=LE(2).$implicit,r=LE(3);return Hl$1(r.focusRuleForTargetField(n.id,`required`))}),uI(1,`Required`),fc()}}function us(o,t){if(o&1){let e=RE();ni(0,`button`,279),Kf(`click`,function(){Vl$1(e);let n=LE(2).$implicit,r=LE(3);return Hl$1(r.focusRuleForTargetField(n.id,`disabled`))}),uI(1,`Disabled`),fc()}}function fs(o,t){if(o&1){let e=RE();ni(0,`button`,279),Kf(`click`,function(){Vl$1(e);let n=LE(2).$implicit,r=LE(3);return Hl$1(r.focusRuleForTargetField(n.id,`readonly`))}),uI(1,`Read-Only`),fc()}}function ps(o,t){if(o&1){let e=RE();ni(0,`button`,280),Kf(`click`,function(){Vl$1(e);let n=LE(2).$implicit,r=LE(3);return Hl$1(r.focusRuleForTargetField(n.id,`hidden`))}),uI(1,`Hidden`),fc()}}function ms(o,t){if(o&1){let e=RE();ni(0,`button`,278),Kf(`click`,function(){Vl$1(e);let n=LE(2).$implicit,r=LE(3);return Hl$1(r.focusRuleForTargetField(n.id,`setValue`))}),uI(1,`Auto-Set`),fc()}}function _s(o,t){if(o&1){let e=RE();ni(0,`button`,279),Kf(`click`,function(){Vl$1(e);let n=LE(2).$implicit,r=LE(3);return Hl$1(r.focusRuleForTargetField(n.id,`warning`))}),uI(1,`Warning`),fc()}}function gs(o,t){o&1&&(ni(0,`span`,270),uI(1,`Conflict`),fc())}function hs(o,t){o&1&&(ni(0,`div`,272),uI(1,`Hidden by active rule (uncheck "Lock/Hide" above to inspect value)`),fc())}function ys(o,t){if(o&1){let e=RE();ni(0,`label`,217)(1,`input`,281),Kf(`change`,function(n){Vl$1(e);let r=LE(2).$implicit,a=LE(3);return Hl$1(a.setTestValue(r,n.target.checked))}),fc(),ni(2,`span`),uI(3),fc()()}if(o&2){LE();let e=yI(0),i=yI(1),n=LE().$implicit,r=LE(3);Ay(),Wf(`id`,`vr-test-`+n.id)(`disabled`,i||r.realFormMode()&&!!e?.readonly)(`checked`,!!(e?.hasValueOverride?e.assignedValue:r.doc().testValues[n.id])),Ay(2),pp((e?.hasValueOverride?e.assignedValue:r.doc().testValues[n.id])?`Checked (true)`:`Unchecked (false)`)}}function vs(o,t){if(o&1&&(ni(0,`option`,16),uI(1),fc()),o&2){let e=t.$implicit;LE(2);let i=yI(0),n=LE().$implicit,r=LE(3);Wf(`value`,e)(`selected`,e===(i?.hasValueOverride?i.assignedValue:r.doc().testValues[n.id]??``)),Ay(),pp(e)}}function bs(o,t){if(o&1){let e=RE();ni(0,`select`,282),Kf(`change`,function(n){Vl$1(e);let r=LE(2).$implicit,a=LE(3);return Hl$1(a.setTestValue(r,n.target.value))}),ni(1,`option`,105),uI(2,`-- Blank / Unset --`),fc(),NE(3,vs,2,3,`option`,16,SE),fc()}if(o&2){LE();let e=yI(0),i=yI(1),n=LE().$implicit,r=LE(3);Wf(`id`,`vr-test-`+n.id)(`disabled`,i||r.realFormMode()&&!!e?.readonly)(`value`,e?.hasValueOverride?e.assignedValue:r.doc().testValues[n.id]??``),Ay(3),xE(n.enumValues)}}function xs(o,t){if(o&1){let e=RE();ni(0,`input`,283),Kf(`input`,function(n){Vl$1(e);let r=LE(2).$implicit,a=LE(3);return Hl$1(a.setTestValue(r,n.target.value))}),fc()}if(o&2){LE();let e=yI(0),i=yI(1),n=LE().$implicit,r=LE(3);Wf(`id`,`vr-test-`+n.id)(`disabled`,i)(`readOnly`,r.realFormMode()&&!!e?.readonly)(`type`,r.fieldInputType(n.type))(`value`,e?.hasValueOverride?e.assignedValue:r.doc().testValues[n.id]??``)(`placeholder`,e?.disabled?`Disabled by active rule`:e?.readonly?`Read-only by active rule`:e?.hidden?`Hidden by active rule`:`Enter test value…`)}}function Cs(o,t){if(o&1&&(ni(0,`div`,275),uI(1),fc()),o&2){LE();let e=yI(0);Ay(),pp(e.messages.join(` • `))}}function Ss(o,t){if(o&1&&(ni(0,`div`,276),uI(1),fc()),o&2){LE();let e=yI(0);Ay(),pp(e.warnings.join(` • `))}}function ws(o,t){if(o&1&&(ni(0,`div`,277),uI(1),fc()),o&2){LE();let e=yI(0);Ay(),pp(e.validationErrors.join(` • `))}}function Es(o,t){if(o&1&&(ni(0,`div`,277),uI(1),fc()),o&2){LE();let e=yI(0);Ay(),pp(e.conflictDetail)}}function ks(o,t){if(o&1){let e=RE();Ip(0)(1),ni(2,`div`,263)(3,`div`,264)(4,`label`),uI(5),wE(6,ds,2,0,`em`,265),fc(),ni(7,`div`,266),wE(8,cs,2,0,`button`,267),wE(9,us,2,0,`button`,268),wE(10,fs,2,0,`button`,268),wE(11,ps,2,0,`button`,269),wE(12,ms,2,0,`button`,267),wE(13,_s,2,0,`button`,268),wE(14,gs,2,0,`span`,270),ni(15,`button`,271),Kf(`click`,function(){Vl$1(e);let n=LE().$implicit,r=LE(3);return Hl$1(r.openQuickRuleForField(n.id))}),uI(16,`+ Rule`),fc()()(),wE(17,hs,2,0,`div`,272)(18,ys,4,4,`label`,217)(19,bs,5,3,`select`,273)(20,xs,1,6,`input`,274),wE(21,Cs,2,1,`div`,275),wE(22,Ss,2,1,`div`,276),wE(23,ws,2,1,`div`,277),wE(24,Es,2,1,`div`,277),fc()}if(o&2){let e=LE().$implicit,i=LE(3),n=mI(i.evalResult().fieldStates[e.id]);Ay(),mI(i.realFormMode()&&!!n?.disabled);let r=i.realFormMode()&&!!n?.hidden;Ay(),sp(`is-req`,n?.required)(`is-dis`,n?.disabled)(`is-hid`,n?.hidden)(`is-conflict`,n?.conflict),Ay(2),Gf(`for`,`vr-test-`+e.id),Ay(),yc(` `,e.label),Ay(),TE(n?.required?6:-1),Ay(2),TE(n?.required?8:-1),Ay(),TE(n?.disabled?9:-1),Ay(),TE(n?.readonly?10:-1),Ay(),TE(n?.hidden?11:-1),Ay(),TE(n?.hasValueOverride?12:-1),Ay(),TE(n?.warnings?.length?13:-1),Ay(),TE(n?.conflict?14:-1),Ay(3),TE(r?17:e.type===`boolean`?18:e.type===`enum`&&e.enumValues?.length?19:20),Ay(4),TE(n?.messages?.length?21:-1),Ay(),TE(n?.warnings?.length?22:-1),Ay(),TE(n?.validationErrors?.length?23:-1),Ay(),TE(n?.conflictDetail?24:-1)}}function Ts(o,t){if(o&1&&wE(0,ks,25,25,`div`,262),o&2){let e=t.$implicit,i=LE(3);TE(i.isArrayWildcardField(e.id)?-1:0)}}function Rs(o,t){o&1&&(ni(0,`em`,265),uI(1,`*`),fc())}function Vs(o,t){o&1&&uI(0,` (disabled) `)}function Ns(o,t){o&1&&uI(0,` (read-only) `)}function Is(o,t){if(o&1){let e=RE();ni(0,`label`,217)(1,`input`,287),Kf(`change`,function(n){Vl$1(e);let r=LE().$implicit;LE();let a=yI(0),u=LE().$implicit,d=LE(3);return Hl$1(d.updateArrayTestCell(u.arrayKey,a,r,n.target.checked))}),fc(),ni(2,`span`),uI(3),fc()()}if(o&2){let e=LE().$implicit,i=yI(0),n=LE().$implicit,r=LE(4);Ay(),Wf(`disabled`,r.realFormMode()&&(!!i?.disabled||!!i?.readonly))(`checked`,!!n[e.itemPath]),Ay(2),pp(n[e.itemPath]?`Checked (true)`:`Unchecked (false)`)}}function Fs(o,t){if(o&1&&(ni(0,`option`,16),uI(1),fc()),o&2){let e=t.$implicit,i=LE(2).$implicit,n=LE().$implicit;Wf(`value`,e)(`selected`,e===(n[i.itemPath]??``)),Ay(),pp(e)}}function Ls(o,t){if(o&1){let e=RE();ni(0,`select`,288),Kf(`change`,function(n){Vl$1(e);let r=LE().$implicit;LE();let a=yI(0),u=LE().$implicit,d=LE(3);return Hl$1(d.updateArrayTestCell(u.arrayKey,a,r,n.target.value))}),ni(1,`option`,105),uI(2,`-- Blank --`),fc(),NE(3,Fs,2,3,`option`,16,SE),fc()}if(o&2){let e=LE().$implicit,i=yI(0),n=LE().$implicit,r=LE(4);Wf(`disabled`,r.realFormMode()&&(!!i?.disabled||!!i?.readonly))(`value`,n[e.itemPath]??``),Ay(3),xE(e.field.enumValues)}}function Ds(o,t){if(o&1){let e=RE();ni(0,`input`,289),Kf(`input`,function(n){Vl$1(e);let r=LE().$implicit;LE();let a=yI(0),u=LE().$implicit,d=LE(3);return Hl$1(d.updateArrayTestCell(u.arrayKey,a,r,n.target.value))}),fc()}if(o&2){let e=LE().$implicit,i=yI(0),n=LE().$implicit,r=LE(4);Wf(`type`,r.fieldInputType(e.field.type))(`disabled`,r.realFormMode()&&!!i?.disabled)(`readOnly`,r.realFormMode()&&!!i?.readonly)(`value`,n[e.itemPath]??``)}}function Os(o,t){if(o&1&&(ni(0,`span`,276),uI(1),fc()),o&2){LE();let e=yI(0);Ay(),pp(e.warnings.join(` • `))}}function As(o,t){if(o&1&&(ni(0,`span`,277),uI(1),fc()),o&2){LE();let e=yI(0);Ay(),pp(e.validationErrors.join(` • `))}}function Ms(o,t){if(o&1&&(Ip(0),ni(1,`div`,230)(2,`span`),uI(3),wE(4,Rs,2,0,`em`,265),wE(5,Vs,1,0),wE(6,Ns,1,0),fc(),wE(7,Is,4,3,`label`,217)(8,Ls,5,2,`select`,285)(9,Ds,1,4,`input`,286),wE(10,Os,2,1,`span`,276),wE(11,As,2,1,`span`,277),fc()),o&2){let e=t.$implicit;LE();let i=yI(1),n=mI(i?.[e.field.id]);Ay(3),yc(` `,e.field.label),Ay(),TE(n?.required?4:-1),Ay(),TE(n?.disabled?5:-1),Ay(),TE(n?.readonly?6:-1),Ay(),TE(e.field.type===`boolean`?7:e.field.type===`enum`&&e.field.enumValues?.length?8:9),Ay(3),TE(n?.warnings?.length?10:-1),Ay(),TE(n?.validationErrors?.length?11:-1)}}function $s(o,t){if(o&1){let e=RE();Ip(0)(1),ni(2,`div`,284)(3,`div`,196)(4,`span`),uI(5),fc(),ni(6,`button`,175),Kf(`click`,function(){Vl$1(e);let n=yI(0),r=LE().$implicit,a=LE(3);return Hl$1(a.removeArrayTestRow(r.arrayKey,n))}),uI(7,`Remove`),fc()(),NE(8,Ms,12,8,`div`,230,Kr),fc()}if(o&2){let e=t.$index,i=LE().$implicit,n=LE(3),r=mI(e);Ay(),mI(n.evalResult().arrayRowStates?.[i.arrayKey]?.[r]),Ay(4),yc(`Row #`,r+1),Ay(3),xE(i.cols)}}function Ps(o,t){o&1&&(ni(0,`div`,228),uI(1,`Click "+ Add Row" to simulate FormArray items interactively.`),fc())}function Bs(o,t){if(o&1){let e=RE();ni(0,`div`,259)(1,`div`,254)(2,`strong`),uI(3),fc(),ni(4,`button`,234),Kf(`click`,function(){let n=Vl$1(e).$implicit,r=LE(3);return Hl$1(r.addArrayTestRow(n.arrayKey))}),uI(5,`+ Add Row`),fc()(),NE(6,$s,10,3,`div`,284,CE,!1,Ps,2,0,`div`,228),fc()}if(o&2){let e=t.$implicit,i=LE(3).getArrayTestRows(e.arrayKey);Ay(3),hp(`FormArray: `,e.arrayKey,` (`,i.length,` rows)`),Ay(3),xE(i)}}function qs(o,t){if(o&1){let e=RE();ni(0,`div`,254)(1,`span`,187),uI(2),fc(),ni(3,`span`),uI(4),fc(),ni(5,`label`,217)(6,`input`,179),Kf(`change`,function(n){Vl$1(e);let r=LE(2);return Hl$1(r.realFormMode.set(n.target.checked))}),fc(),ni(7,`span`),uI(8,`Lock/Hide`),fc()(),ni(9,`button`,234),Kf(`click`,function(){Vl$1(e);let n=LE(2);return Hl$1(n.resetTestValues())}),uI(10,`Reset`),fc()(),wE(11,ls,3,0,`div`,255),ni(12,`div`,12)(13,`input`,256),Kf(`input`,function(n){Vl$1(e);let r=LE(2);return Hl$1(r.newScenarioName.set(n.target.value))}),fc(),ni(14,`button`,234),Kf(`click`,function(){Vl$1(e);let n=LE(2);return Hl$1(n.saveCurrentScenario())}),uI(15,`+ Save Case`),fc(),NE(16,ss,5,2,`span`,257,fe),fc(),ni(18,`div`,258),NE(19,Ts,1,1,null,null,fe),NE(21,Bs,9,3,`div`,259,Yr),fc()}if(o&2){let e=LE(2);Ay(),sp(`on`,e.liveValidationSummary().valid)(`err`,!e.liveValidationSummary().valid),Ay(),yc(` `,e.liveValidationSummary().valid?`FORM VALID`:e.liveValidationSummary().totalErrors+` ERROR(S)`,` `),Ay(2),yc(`Active: `,e.evalResult().activeEffectCount),Ay(2),Wf(`checked`,e.realFormMode()),Ay(5),TE(e.liveValidationSummary().valid?-1:11),Ay(2),Wf(`value`,e.newScenarioName()),Ay(3),xE(e.savedScenarios()),Ay(3),xE(e.doc().fields),Ay(2),xE(e.arrayFieldGroups())}}function Us(o,t){if(o&1&&(ni(0,`div`)(1,`span`,296),uI(2),fc(),ni(3,`div`,297)(4,`strong`),uI(5),fc(),ni(6,`span`),uI(7),fc()()()),o&2){let e=t.$implicit;XE(`vr-diff-item sev-`+e.severity),Ay(2),pp(e.severity.toUpperCase()),Ay(3),pp(e.title),Ay(2),pp(e.detail)}}function js(o,t){if(o&1&&(ni(0,`div`,228),uI(1),fc()),o&2){let e=LE(3);Ay(),yc(`Matches baseline "`,e.versionDiff().baseName,`" with 0 breaking changes.`)}}function Ws(o,t){if(o&1){let e=RE();ni(0,`button`,234),Kf(`click`,function(){Vl$1(e);let n=LE().$implicit,r=LE(3);return Hl$1(r.focusNodeFromOutside(n.nodeIds[0]))}),uI(1,` Jump to Block `),fc()}}function Hs(o,t){if(o&1){let e=RE();ni(0,`button`,234),Kf(`click`,function(){Vl$1(e);let n=LE().$implicit,r=LE(3);return Hl$1(r.removeNode(n.nodeIds[0]))}),uI(1,` Remove Orphan `),fc()}}function zs(o,t){if(o&1){let e=RE();ni(0,`button`,234),Kf(`click`,function(){Vl$1(e);let n=LE().$implicit,r=LE(3);return Hl$1(r.muteConflictingEffect(n))}),uI(1,` Mute Conflicting `),fc()}}function Ys(o,t){if(o&1){let e=RE();ni(0,`app-field-select`,300),Kf(`valueChange`,function(n){Vl$1(e);let r=LE().$implicit,a=LE(3);return Hl$1(a.setRemapTargetForDiag(r.id,n))}),fc(),ni(1,`button`,234),Kf(`click`,function(){Vl$1(e);let n=LE().$implicit,r=LE(3);return Hl$1(r.remapMissingField(n.fieldIds[0],r.getRemapTargetForDiag(n)))}),uI(2,` Remap Field `),fc()}if(o&2){let e=LE().$implicit,i=LE(3);Wf(`fields`,i.doc().fields)(`value`,i.getRemapTargetForDiag(e))(`compact`,!0)}}function Gs(o,t){if(o&1&&(ni(0,`div`)(1,`div`,298)(2,`span`,296),uI(3),fc(),ni(4,`strong`),uI(5),fc()(),ni(6,`p`),uI(7),fc(),ni(8,`div`,12),wE(9,Ws,2,0,`button`,299),wE(10,Hs,2,0,`button`,299),wE(11,zs,2,0,`button`,299),wE(12,Ys,3,3),fc()()),o&2){let e=t.$implicit,i=LE(3);XE(`vr-diag-card sev-`+e.severity),Ay(3),pp(e.severity.toUpperCase()),Ay(2),pp(e.title),Ay(2),pp(e.detail),Ay(2),TE(e.nodeIds.length>0?9:-1),Ay(),TE(e.kind===`unconnected`&&e.nodeIds.length>0?10:-1),Ay(),TE(e.kind===`contradiction`&&e.nodeIds.length>0?11:-1),Ay(),TE(e.kind===`unmapped-field`&&e.fieldIds.length>0&&i.doc().fields.length>0?12:-1)}}function Ks(o,t){o&1&&(ni(0,`div`,228),uI(1,`No conflicts, circular dependencies, or unwired blocks found.`),fc())}function Xs(o,t){if(o&1){let e=RE();ni(0,`div`,290)(1,`div`,196)(2,`strong`),uI(3,`Version Diff vs Baseline`),fc(),ni(4,`span`,228),uI(5),fc()(),ni(6,`div`,12)(7,`button`,291),Kf(`click`,function(){Vl$1(e);let n=LE(2);return Hl$1(n.captureBaseline())}),uI(8,` Set Baseline `),fc(),ni(9,`button`,292),Kf(`click`,function(){Vl$1(e);let n=LE(2);return Hl$1(n.openIoDrawer(`import-baseline`))}),uI(10,` Load v1 JSON `),fc(),ni(11,`button`,293),Kf(`click`,function(){Vl$1(e);let n=LE(2);return Hl$1(n.openVersionDiffInContractDiff())}),uI(12,` Contract Diff `),fc()(),NE(13,Us,8,5,`div`,294,fe,!1,js,2,1,`div`,228),fc(),ni(16,`div`,295),NE(17,Gs,13,9,`div`,294,fe,!1,Ks,2,0,`div`,228),fc()}if(o&2){let e=LE(2);Ay(5),hp(` `,e.versionDiff().breakingCount,` breaking · `,e.versionDiff().items.length,` total `),Ay(8),xE(e.versionDiff().items),Ay(4),xE(e.diagnostics())}}function Js(o,t){if(o&1){let e=RE();ni(0,`mat-card`,34)(1,`div`,222)(2,`div`,223)(3,`button`,29),Kf(`click`,function(){Vl$1(e);let n=LE();return Hl$1(n.rightTab.set(`inspector`))}),uI(4,` Inspector `),fc(),ni(5,`button`,29),Kf(`click`,function(){Vl$1(e);let n=LE();return Hl$1(n.rightTab.set(`test`))}),uI(6,` Live Test `),fc(),ni(7,`button`,29),Kf(`click`,function(){Vl$1(e);let n=LE();return Hl$1(n.rightTab.set(`diagnostics`))}),uI(8),fc()()(),ni(9,`div`,224),wE(10,rs,7,3)(11,qs,23,9)(12,Xs,20,4),fc()()}if(o&2){let e=LE();Ay(3),sp(`active`,e.rightTab()===`inspector`),Gf(`aria-selected`,e.rightTab()===`inspector`),Ay(2),sp(`active`,e.rightTab()===`test`),Gf(`aria-selected`,e.rightTab()===`test`),Ay(2),sp(`active`,e.rightTab()===`diagnostics`),Gf(`aria-selected`,e.rightTab()===`diagnostics`),Ay(),yc(` Audit (`,e.errorOrWarningCount(),`) `),Ay(2),TE(e.rightTab()===`inspector`?10:e.rightTab()===`test`?11:12)}}var Lo=class o{toolActions=E$1(Ut$1);handoff=E$1(ts$1);ctxMenu=E$1(f);destroyRef=E$1(ae);fieldPanel;_canvasViewport;set canvasViewport(t){this.wheelCleanup?.(),this.wheelCleanup=null,this._canvasViewport=t;let e=t?.nativeElement;if(e){let i=n=>this.wheelCtrl.handleWheel(n,e,this.vpState);e.addEventListener(`wheel`,i,{passive:!1}),this.wheelCleanup=()=>e.removeEventListener(`wheel`,i)}}presets=yt;patternTemplates=Kn;nodeWidth=Me;doc=zn$1(this.cloneDoc(yt[0].doc));selectedPresetId=zn$1(yt[0].id);selectedNodeId=zn$1(`g_and`);selectedNodeIds=zn$1(/* @__PURE__ */ new Set([`g_and`]));selectedFieldId=zn$1(`accountType`);wiringFromNodeId=zn$1(null);pointerPos=zn$1(null);focusChainOnly=zn$1(!1);canvasSearch=zn$1(``);draggedFieldId=zn$1(null);remapTargetByDiag=zn$1({});centerView=zn$1(`canvas`);serverTarget=zn$1(`typescript`);csharpStyle=zn$1(`validatable`);rightTab=zn$1(`inspector`);fieldsCollapsed=zn$1(!1);inspectorCollapsed=zn$1(!1);isFullscreen=zn$1(!1);allowCycleEdges=zn$1(!1);sqlDialect=zn$1(`sqlserver`);sqlMode=zn$1(`full`);serviceClassName=zn$1(`DynamicValidationRuleService`);includePresetInService=zn$1(!0);copyNote=zn$1(``);quickTargetFieldId=zn$1(``);quickRuleOpen=zn$1(!1);quickEnglishText=zn$1(``);quickSourceFieldId=zn$1(``);quickOperator=zn$1(`equals`);quickValue=zn$1(``);quickCompareMode=zn$1(`constant`);quickCompareFieldId=zn$1(``);quickEffectType=zn$1(`required`);quickSetValue=zn$1(``);quickCombinator=zn$1(`AND`);quickExtraConditions=zn$1([]);quickElseEffectType=zn$1(``);quickElseSetValue=zn$1(``);quickRuleError=zn$1(``);realFormMode=zn$1(!0);savedScenarios=HI(()=>this.doc().scenarios??[]);newScenarioName=zn$1(``);baselineDoc=zn$1(this.cloneDoc(yt[0].doc));tableSearch=zn$1(``);tableFilter=zn$1(`all`);ioDrawer=zn$1(`none`);importText=zn$1(``);importError=zn$1(``);wireFeedback=zn$1(``);history=new r(50);canUndo=zn$1(!1);canRedo=zn$1(!1);vpState=de();zoom=this.vpState.zoom;panX=this.vpState.panX;panY=this.vpState.panY;wheelMode=this.vpState.wheelMode;wheelLabel=HI(()=>pe$1(this.wheelMode()));wheelTooltip=HI(()=>he(this.wheelMode()));wheelCtrl=new P;wheelCleanup=null;dragNodeState=null;panCanvasState=null;wireDragState=null;suppressNextPortClick=!1;seq=200;expandedTableRowIds=zn$1(/* @__PURE__ */ new Set);searchMatchNodeIds=HI(()=>{let t=this.canvasSearch().trim().toLowerCase();if(!t)return null;let e=/* @__PURE__ */ new Set;for(let i of this.doc().nodes)[this.nodeSummaryTitle(i),this.nodeSubtitle(i),i.condition?.fieldId,i.condition?.compareFieldId,i.target?.fieldId,i.effect?.message,i.group?.label].filter(Boolean).join(` `).toLowerCase().includes(t)&&e.add(i.id);return e});evalResult=HI(()=>Xe(this.doc()));diagnostics=HI(()=>zn(this.doc(),this.evalResult()));versionDiff=HI(()=>Zn(this.baselineDoc(),this.doc()));ruleSummaries=HI(()=>Je(this.doc(),this.evalResult()));tableRows=HI(()=>Yn(this.doc(),this.evalResult(),this.diagnostics()));filteredTableRows=HI(()=>{let t=this.tableSearch().trim().toLowerCase(),e=this.tableFilter();return this.tableRows().filter(i=>e===`active`&&(!i.enabled||!i.active)||e===`muted`&&i.enabled||e===`warnings`&&i.warningCount===0?!1:t?i.conditionText.toLowerCase().includes(t)||i.targetFieldLabel.toLowerCase().includes(t)||i.targetFieldId.toLowerCase().includes(t)||i.effectType.toLowerCase().includes(t)||i.effectValue.toLowerCase().includes(t)||i.message.toLowerCase().includes(t):!0)});liveValidationSummary=HI(()=>{let t=this.evalResult(),e=[],i=new Map(this.doc().fields.map(r=>[r.id,r])),n=0;for(let[r,a]of Object.entries(t.fieldStates))a.validationErrors.length>0&&!Ne(r)&&(n+=a.validationErrors.length,e.push({fieldId:r,label:i.get(r)?.label??r,errors:a.validationErrors}));if(t.arrayRowStates)for(let[r,a]of Object.entries(t.arrayRowStates))a.forEach((u,d)=>{for(let[m,g]of Object.entries(u))g.validationErrors.length>0&&(n+=g.validationErrors.length,e.push({fieldId:`${r}[${d}]`,label:`${i.get(m)?.label??m} #${d+1}`,errors:g.validationErrors}))});return{valid:n===0,totalErrors:n,failingFields:e}});arrayFieldGroups=HI(()=>{let t=/* @__PURE__ */ new Map;for(let e of this.doc().fields){let i=Ne(e.id);if(!i)continue;let n=t.get(i.arrayKey)??[];n.push({field:e,itemPath:i.itemPath}),t.set(i.arrayKey,n)}return Array.from(t.entries()).map(([e,i])=>({arrayKey:e,cols:i}))});selectedChainIds=HI(()=>{let t=this.selectedNodeId(),e=this.doc(),i=/* @__PURE__ */ new Set,n=/* @__PURE__ */ new Set;if(!t||!e.nodes.some(u=>u.id===t))return{nodes:i,edges:n};i.add(t);let r=[t];for(;r.length>0;){let u=r.shift();for(let d of e.edges)d.toNodeId===u&&(n.add(d.id),i.has(d.fromNodeId)||(i.add(d.fromNodeId),r.push(d.fromNodeId)))}let a=[t];for(;a.length>0;){let u=a.shift();for(let d of e.edges)d.fromNodeId===u&&(n.add(d.id),i.has(d.toNodeId)||(i.add(d.toNodeId),a.push(d.toNodeId)))}return{nodes:i,edges:n}});activeConditionCount=HI(()=>{let t=this.evalResult().nodeStates;return this.doc().nodes.filter(e=>e.kind===`condition`&&t[e.id]?.active).length});totalConditionCount=HI(()=>this.doc().nodes.filter(t=>t.kind===`condition`).length);errorOrWarningCount=HI(()=>this.diagnostics().filter(t=>t.severity===`error`||t.severity===`warning`).length);diagnosticNodeIds=HI(()=>{let t=/* @__PURE__ */ new Set;for(let e of this.diagnostics())if(e.severity===`error`||e.severity===`warning`)for(let i of e.nodeIds)t.add(i);return t});selectedNode=HI(()=>{let t=this.selectedNodeId();return this.doc().nodes.find(e=>e.id===t)??this.doc().nodes[0]??null});selectedNodePlainEnglish=HI(()=>{let t=this.selectedNode();return t?$e(t.id,this.doc()):``});selectedConditionField=HI(()=>{let t=this.selectedNode();if(!(!t||t.kind!==`condition`||!t.condition))return this.doc().fields.find(e=>e.id===t.condition.fieldId)});selectedConditionOperators=HI(()=>{let t=this.selectedNode();return!t||t.kind!==`condition`||!t.condition?Ge:this.getOperatorsForFieldId(t.condition.fieldId,t.condition.operator)});selectedConditionNeedsValue=HI(()=>{let t=this.selectedNode();return!t||t.kind!==`condition`||!t.condition?!0:gt(t.condition.operator)});quickSourceField=HI(()=>{let t=this.quickSourceFieldId()||this.doc().fields[0]?.id;return this.doc().fields.find(e=>e.id===t)});quickSourceOperators=HI(()=>Ke(this.quickSourceField()));quickNeedsValue=HI(()=>gt(this.quickOperator()));selectedEffectTargetField=HI(()=>{let t=this.selectedNode();if(!t||t.kind!==`effect`)return;let e=this.doc(),i=e.edges.find(a=>a.fromNodeId===t.id),r=(i?e.nodes.find(a=>a.id===i.toNodeId&&a.kind===`target`):void 0)?.target?.fieldId;return r?e.fields.find(a=>a.id===r):void 0});exportedJson=HI(()=>Ce(this.doc()));generatedSqlScript=HI(()=>ro(this.doc(),{dialect:this.sqlDialect(),mode:this.sqlMode(),ruleSetKey:Qe(this.doc().name)}));generatedAngularService=HI(()=>ao(this.doc(),{serviceName:this.serviceClassName(),includePresetRules:this.includePresetInService()}));generatedServerOrSpecCode=HI(()=>{let t=this.serverTarget();return t===`spec`?co(this.doc(),this.savedScenarios()):so(this.doc(),{target:t,csharpStyle:this.csharpStyle()})});stageBounds=HI(()=>x(this.doc().nodes,Me,{minWidth:1180,minHeight:540,padX:80,padY:180}));renderedWires=HI(()=>{let t=this.doc(),e=this.evalResult().nodeStates,i=this.diagnosticNodeIds(),n=new Map(t.nodes.map(a=>[a.id,a])),r=[];for(let a of t.edges){let u=n.get(a.fromNodeId),d=n.get(a.toNodeId);if(!u||!d)continue;let m=u.x+Me,g=u.y+Ut,y=d.x,_=d.y+Ut,h=N(m,g,y,_),T=!!e[u.id]?.active,C=!!(e[u.id]?.inCycle||e[d.id]?.inCycle)||i.has(u.id)&&i.has(d.id),S=u.kind===`effect`&&u.effect?.enabled===!1||d.kind===`effect`&&d.effect?.enabled===!1,E=this.selectedChainIds().edges,U=this.focusChainOnly()&&E.size>0&&!E.has(a.id),k=this.searchMatchNodeIds(),O=k!==null&&!k.has(u.id)&&!k.has(d.id);r.push({id:a.id,path:h.path,midX:h.midX,midY:h.midY,active:T&&!C&&!S,error:C,muted:S,chainHit:E.has(a.id),dimmed:U||O})}return r});previewWirePath=HI(()=>{let t=this.wiringFromNodeId(),e=this.pointerPos();if(!t||!e)return``;let i=this.doc().nodes.find(n=>n.id===t);return i?N(i.x+Me,i.y+Ut,e.x,e.y).path:``});ngOnInit(){this.toolActions.register(this.destroyRef,()=>[{id:`vr-auto-layout`,label:`Auto-Layout Validation Graph`,icon:`auto_awesome_mosaic`,category:`Validation Rule Designer`,run:()=>this.autoLayout()},{id:`vr-fit-view`,label:`Fit Graph to Viewport`,icon:`fit_screen`,category:`Validation Rule Designer`,run:()=>this.fitToView()},{id:`vr-sql-view`,label:`Open DB Schema & Dynamic SQL`,icon:`storage`,category:`Validation Rule Designer`,run:()=>this.centerView.set(`sql`)},{id:`vr-angular-service`,label:`Open Generic Angular Service (.ts)`,icon:`code`,category:`Validation Rule Designer`,run:()=>this.centerView.set(`angular`)}]);let t=this.handoff.consume(`validation-rules`);if(t!==null&&t.trim()){let e=!1;try{let i=Pe(t);this.doc.set(i),this.baselineDoc.set(this.cloneDoc(i)),this.selectedNodeId.set(i.nodes[0]?.id??``),e=!0}catch{try{let i=At(t);i.fields.length>0&&(this.doc.update(n=>l(k({},n),{fields:i.fields})),this.selectedFieldId.set(i.fields[0].id),e=!0)}catch{}}if(!e){let i=np$1(`validation-rules`);if(i)try{let n=Pe(i);this.doc.set(n),this.baselineDoc.set(this.cloneDoc(n)),this.selectedNodeId.set(n.nodes[0]?.id??``)}catch{}}}else{let e=np$1(`validation-rules`);if(e)try{let i=Pe(e);this.doc.set(i),this.baselineDoc.set(this.cloneDoc(i)),this.selectedNodeId.set(i.nodes[0]?.id??``)}catch{}}if(this.syncSeqFromDoc(this.doc()),this.quickTargetFieldId()||this.quickTargetFieldId.set(this.doc().fields[0]?.id??``),typeof window<`u`){let e=n=>this.handleWindowPointerMove(n),i=n=>this.handleWindowPointerUp(n);window.addEventListener(`pointermove`,e),window.addEventListener(`pointerup`,i),this.destroyRef.onDestroy(()=>{window.removeEventListener(`pointermove`,e),window.removeEventListener(`pointerup`,i),this.wheelCleanup?.(),this.ctxMenu.close()})}}ngAfterViewInit(){typeof requestAnimationFrame<`u`&&requestAnimationFrame(()=>this.fitToView())}onKeyDown(t){let e=t.target;if(!(e&&(e.tagName===`INPUT`||e.tagName===`TEXTAREA`||e.tagName===`SELECT`||e.isContentEditable))){if((t.ctrlKey||t.metaKey)&&t.key.toLowerCase()===`z`&&!t.shiftKey)t.preventDefault(),this.undo();else if((t.ctrlKey||t.metaKey)&&(t.key.toLowerCase()===`y`||t.key.toLowerCase()===`z`&&t.shiftKey))t.preventDefault(),this.redo();else if(t.key.toLowerCase()===`f`)t.preventDefault(),this.toggleFullscreen();else if(t.key===`Escape`)this.ctxMenu.close(),this.wiringFromNodeId()?this.wiringFromNodeId.set(null):this.isFullscreen()&&this.isFullscreen.set(!1);else if((t.key===`Delete`||t.key===`Backspace`)&&this.centerView()===`canvas`){let i=this.selectedNode();i&&(t.preventDefault(),this.removeNode(i.id))}else if(t.shiftKey&&t.key===`F10`){let i=this.selectedNode();if(i){t.preventDefault();let n=new MouseEvent(`contextmenu`,{clientX:420,clientY:280,bubbles:!0});this.openNodeContextMenu(n,i)}}}}loadPreset(t){let e=this.presets.find(n=>n.id===t)??this.presets[0];this.selectedPresetId.set(e.id);let i=this.cloneDoc(e.doc);this.syncSeqFromDoc(i),this.baselineDoc.set(this.cloneDoc(e.doc)),this.commitDoc(i),this.selectedNodeId.set(e.doc.nodes[0]?.id??``),this.selectedFieldId.set(i.fields[0]?.id??null),this.syncQuickFieldIds(i.fields),this.wiringFromNodeId.set(null),this.centerView.set(`canvas`),setTimeout(()=>this.fitToView(),0)}updateRuleSetName(t){let e=this.doc();this.doc.set(l(k({},e),{name:t})),this.persistDoc(l(k({},e),{name:t}))}toggleFullscreen(){this.isFullscreen.set(!this.isFullscreen()),setTimeout(()=>this.fitToView(),30)}fitToView(){let t=this._canvasViewport?.nativeElement,e=this.doc().nodes;if(!t||e.length===0){this.resetView();return}let i=t.clientWidth,n=t.clientHeight;if(i<=40||n<=40)return;let r=1/0,a=1/0,u=-1/0,d=-1/0;for(let _ of e)_.x<r&&(r=_.x),_.y<a&&(a=_.y),_.x+Me>u&&(u=_.x+Me),_.y+118>d&&(d=_.y+118);let m=Math.max(200,u-r+40),g=Math.max(180,d-a+40),y=Y$1(Math.min(1,Math.min(i/m,n/g)),.25,1.25);this.zoom.set(y),this.panX.set(Math.round((i-m*y)/2-(r-20)*y)),this.panY.set(Math.round(Math.max(12,(n-g*y)/2-(a-20)*y)))}undo(){let t=this.history.undo(this.doc());t&&(this.doc.set(t),t.nodes.some(e=>e.id===this.selectedNodeId())||this.selectedNodeId.set(t.nodes[0]?.id??``),this.syncHistoryFlags(),this.persistDoc(t))}redo(){let t=this.history.redo(this.doc());t&&(this.doc.set(t),t.nodes.some(e=>e.id===this.selectedNodeId())||this.selectedNodeId.set(t.nodes[0]?.id??``),this.syncHistoryFlags(),this.persistDoc(t))}autoLayout(){let t=Gn(this.doc());this.commitDoc(t),setTimeout(()=>this.fitToView(),0)}addField(t){let e=this.doc();if(e.fields.some(n=>n.id===t.id))return;let i=l(k({},e),{fields:[...e.fields,t],testValues:l(k({},e.testValues),{[t.id]:t.defaultValue??``})});this.commitDoc(i),this.selectedFieldId.set(t.id),this.quickTargetFieldId.set(t.id)}updateField(t){let e=this.doc(),i=e.fields.map(a=>a.id===t.id?t:a),n=e.testValues[t.id],r=n;t.type===`enum`&&t.enumValues?.length&&!t.enumValues.includes(String(n??``))?r=t.enumValues[0]:t.type===`boolean`&&typeof n!=`boolean`&&(r=!!t.defaultValue),this.commitDoc(l(k({},e),{fields:i,testValues:l(k({},e.testValues),{[t.id]:r})}))}removeField(t){let e=this.doc();if(e.fields.length<=1)return;let i=e.fields.filter(u=>u.id!==t),n=new Set(e.nodes.filter(u=>u.kind===`condition`&&u.condition?.fieldId===t||u.kind===`target`&&u.target?.fieldId===t).map(u=>u.id)),r=k({},e.testValues);delete r[t];let a=l(k({},e),{fields:i,nodes:e.nodes.filter(u=>!n.has(u.id)),edges:e.edges.filter(u=>!n.has(u.fromNodeId)&&!n.has(u.toNodeId)),testValues:r});this.commitDoc(a),this.selectedFieldId()===t&&this.selectedFieldId.set(i[0]?.id??null),this.syncQuickFieldIds(i)}addBlock(t,e){let i=this.doc(),n=this.selectedNode(),r=this.nextUniqueId(`vr`),a=e?.fieldId??this.selectedFieldId()??i.fields[0]?.id??`field`,u=i.fields.find(S=>S.id===a),d=e?.connectFromId?i.nodes.find(S=>S.id===e.connectFromId):e?.connectToId?i.nodes.find(S=>S.id===e.connectToId):n,m=t===`condition`?20:t===`group`?268:t===`effect`?516:764,g=typeof e?.x==`number`?Math.max(10,Math.round(e.x/10)*10):e?.connectFromId&&d?d.x+248:e?.connectToId&&d?Math.max(20,d.x-248):m+i.nodes.filter(S=>S.kind===t).length%2*24,y=i.nodes.filter(S=>S.kind===t).length,_=typeof e?.y==`number`?Math.max(10,Math.round(e.y/10)*10):(e?.connectFromId||e?.connectToId)&&d?Math.max(20,d.y+y%3*56):20+y*138,h=k(k(k(k({id:r,kind:t,x:g,y:_},t===`condition`?{condition:{fieldId:a,operator:u?.type===`boolean`?`isTrue`:u?.type===`number`||u?.type===`integer`||u?.type===`decimal`?`gte`:`equals`,value:u?.enumValues?.[0]??(u?.type===`number`||u?.type===`integer`||u?.type===`decimal`?`100`:``)}}:{}),t===`group`?{group:{combinator:e?.combinator??`AND`,negate:!!e?.negate,label:`${e?.negate?`NOT `:``}${e?.combinator??`AND`} Group`}}:{}),t===`effect`?{effect:l(k({effectType:e?.effectType??`required`},e?.effectType===`setValue`?{setValue:`true`}:{}),{message:``})}:{}),t===`target`?{target:{fieldId:a}}:{}),T=[...i.edges],V=[...i.nodes,h],C=e?.connectFromId??n?.id;C&&ht(V,T,C,r,this.allowCycleEdges()).ok?T.push({id:this.nextUniqueId(`ve`),fromNodeId:C,toNodeId:r}):e?.connectToId&&ht(V,T,r,e.connectToId,this.allowCycleEdges()).ok&&T.push({id:this.nextUniqueId(`ve`),fromNodeId:r,toNodeId:e.connectToId}),this.commitDoc(l(k({},i),{nodes:V,edges:T})),this.selectedNodeId.set(r),this.rightTab.set(`inspector`),this.centerView.set(`canvas`)}removeNode(t,e){e?.stopPropagation();let i=this.doc(),n=l(k({},i),{nodes:i.nodes.filter(r=>r.id!==t),edges:i.edges.filter(r=>r.fromNodeId!==t&&r.toNodeId!==t)});this.commitDoc(n),this.selectedNodeId()===t&&this.selectedNodeId.set(n.nodes[0]?.id??``),this.wiringFromNodeId()===t&&this.wiringFromNodeId.set(null)}removeEdge(t,e){e?.stopPropagation();let i=this.doc();this.commitDoc(l(k({},i),{edges:i.edges.filter(n=>n.id!==t)}))}startWiring(t,e){if(e.stopPropagation(),this.wireFeedback.set(``),this.wiringFromNodeId()===t){this.wiringFromNodeId.set(null);return}this.wiringFromNodeId.set(t)}completeWiring(t,e){e.stopPropagation();let i=this.wiringFromNodeId();if(this.wiringFromNodeId.set(null),!i)return;let n=this.doc(),r=n.nodes.find(m=>m.id===i),a=n.nodes.find(m=>m.id===t);if(r&&a&&(r.kind===`condition`||r.kind===`group`)&&a.kind===`target`){let m=this.nextUniqueId(`vr`),g=Math.round((r.x+a.x)/2),y=Math.round((r.y+a.y)/2),_={id:m,kind:`effect`,x:Math.max(20,g),y:Math.max(20,y),effect:{effectType:`required`,message:``}},h=l(k({},n),{nodes:[...n.nodes,_],edges:[...n.edges,{id:this.nextUniqueId(`ve`),fromNodeId:i,toNodeId:m},{id:this.nextUniqueId(`ve`),fromNodeId:m,toNodeId:t}]});this.commitDoc(h),this.selectedNodeId.set(m),this.rightTab.set(`inspector`),this.wireFeedback.set(`Auto-inserted a Required effect block between Condition and Target.`);return}let u=ht(n.nodes,n.edges,i,t,this.allowCycleEdges());if(!u.ok){this.wireFeedback.set(u.reason??`Incompatible block ports.`);return}this.wireFeedback.set(``);let d=l(k({},n),{edges:[...n.edges,{id:this.nextUniqueId(`ve`),fromNodeId:i,toNodeId:t}]});this.commitDoc(d),this.selectedNodeId.set(t)}canAcceptWire(t){let e=this.wiringFromNodeId();return e?ht(this.doc().nodes,this.doc().edges,e,t.id,this.allowCycleEdges()).ok:!1}onOutputPortPointerDown(t,e){e.stopPropagation(),this.wireDragState={fromNodeId:t,startX:e.clientX,startY:e.clientY,dragged:!1}}onOutputPortClick(t,e){if(this.suppressNextPortClick){this.suppressNextPortClick=!1,e.stopPropagation();return}this.startWiring(t,e)}onInputPortPointerUp(t,e){if(!this.wireDragState||!this.wireDragState.dragged)return;e.stopPropagation();let i=this.wireDragState.fromNodeId;this.wireDragState=null,this.suppressNextPortClick=!0,setTimeout(()=>this.suppressNextPortClick=!1,0),this.wiringFromNodeId.set(i),this.completeWiring(t,e)}onCanvasDragOver(t){t.preventDefault(),t.dataTransfer&&(t.dataTransfer.dropEffect=`copy`)}onCanvasDrop(t){t.preventDefault();let e=t.dataTransfer?.getData(`application/x-vr-field`)||this.draggedFieldId();if(this.draggedFieldId.set(null),!e)return;let i=this.doc().fields.find(r=>r.id===e);if(!i)return;let n=this.clientToStagePoint(t);this.ctxMenu.open(t,{title:`Drop Field: ${i.label}`,items:[{label:`+ Add Condition (${i.label})`,icon:`filter_alt`,action:()=>this.addBlock(`condition`,{fieldId:i.id,x:n.x,y:n.y})},{label:`+ Add Target (${i.label})`,icon:`gps_fixed`,action:()=>this.addBlock(`target`,{fieldId:i.id,x:n.x,y:n.y})},{kind:`separator`},{label:`Open Quick Rule for ${i.label}`,icon:`bolt`,action:()=>this.openQuickRuleForField(i.id)}]})}openDropWireMenu(t,e,i){let n=this.doc().nodes.find(a=>a.id===t);if(!n)return;let r=[];if(n.kind===`condition`||n.kind===`group`)r.push({label:`→ + AND Group`,icon:`join_inner`,action:()=>this.addBlock(`group`,{combinator:`AND`,connectFromId:t,x:i.x,y:i.y})},{label:`→ + OR Group`,icon:`alt_route`,action:()=>this.addBlock(`group`,{combinator:`OR`,connectFromId:t,x:i.x,y:i.y})},{kind:`separator`},{label:`→ + Required Effect`,icon:`star`,action:()=>this.addBlock(`effect`,{effectType:`required`,connectFromId:t,x:i.x,y:i.y})},{label:`→ + Disabled Effect`,icon:`block`,action:()=>this.addBlock(`effect`,{effectType:`disabled`,connectFromId:t,x:i.x,y:i.y})},{label:`→ + Read-Only Effect`,icon:`lock`,action:()=>this.addBlock(`effect`,{effectType:`readonly`,connectFromId:t,x:i.x,y:i.y})},{label:`→ + Hidden Effect`,icon:`visibility_off`,action:()=>this.addBlock(`effect`,{effectType:`hidden`,connectFromId:t,x:i.x,y:i.y})},{label:`→ + Set Value Effect`,icon:`edit_note`,action:()=>this.addBlock(`effect`,{effectType:`setValue`,connectFromId:t,x:i.x,y:i.y})});else if(n.kind===`effect`)for(let a of this.doc().fields)r.push({label:`\u2192 Target: ${a.label}`,icon:`gps_fixed`,action:()=>this.addBlock(`target`,{fieldId:a.id,connectFromId:t,x:i.x,y:i.y})});r.length>0&&this.ctxMenu.open(e,{title:`Wire from ${this.nodeSummaryTitle(n)}`,items:r})}selectNode(t,e){e?.stopPropagation(),e?.shiftKey?this.selectedNodeIds.update(i=>{let n=new Set(i);return n.has(t)?n.delete(t):n.add(t),n}):this.selectedNodeIds.set(/* @__PURE__ */ new Set([t])),this.selectedNodeId.set(t)}onNodePointerDown(t,e){if(e.target?.closest(`button, input, select`))return;e.stopPropagation(),e.shiftKey?this.selectedNodeIds.update(a=>{let u=new Set(a);return u.add(t.id),u}):this.selectedNodeIds().has(t.id)||this.selectedNodeIds.set(/* @__PURE__ */ new Set([t.id])),this.selectedNodeId.set(t.id);let n=this.selectedNodeIds().has(t.id)?this.selectedNodeIds():/* @__PURE__ */ new Set([t.id]),r=/* @__PURE__ */ new Map;for(let a of this.doc().nodes)n.has(a.id)&&r.set(a.id,{x:a.x,y:a.y});this.dragNodeState={nodeId:t.id,startX:e.clientX,startY:e.clientY,origPositions:r,moved:!1,origDoc:this.cloneDoc(this.doc())}}toggleGroupCombinatorInline(t,e){e.stopPropagation();let i=this.doc(),n=i.nodes.map(r=>r.id===t&&r.group?l(k({},r),{group:l(k({},r.group),{combinator:r.group.combinator===`AND`?`OR`:`AND`})}):r);this.commitDoc(l(k({},i),{nodes:n}))}toggleGroupNegateInline(t,e){e.stopPropagation();let i=this.doc(),n=i.nodes.map(r=>r.id===t&&r.group?l(k({},r),{group:l(k({},r.group),{negate:!r.group.negate})}):r);this.commitDoc(l(k({},i),{nodes:n}))}startCanvasPan(t){let e=t.target;e?.closest(`.vr-node`)||e?.closest(`button`)||(this.panCanvasState={startX:t.clientX,startY:t.clientY,origPanX:this.panX(),origPanY:this.panY()})}onCanvasClick(){this.wiringFromNodeId()&&this.wiringFromNodeId.set(null),this.wireFeedback.set(``)}updateSelectedCondition(t){let e=this.selectedNode();!e||e.kind!==`condition`||!e.condition||this.updateConditionNodeById(e.id,t)}setConditionCompareMode(t,e){let i=this.doc().nodes.find(a=>a.id===t&&a.kind===`condition`),n=i?.condition?.compareFieldId,r=e===`field`?n&&this.doc().fields.some(a=>a.id===n)?n:this.pickOtherFieldId(i?.condition?.fieldId):n;this.updateConditionNodeById(t,k({compareMode:e},r?{compareFieldId:r}:{}))}pickOtherFieldId(t){let e=this.doc().fields;return e.find(i=>i.id!==t)?.id??e[0]?.id??``}setQuickCompareMode(t){if(this.quickCompareMode.set(t),t===`field`){let e=this.quickCompareFieldId(),i=this.quickSourceFieldId();(!e||e===i||!this.doc().fields.some(n=>n.id===e))&&this.quickCompareFieldId.set(this.pickOtherFieldId(i))}}updateConditionNodeById(t,e){let i=this.doc(),n=i.nodes.map(r=>{if(r.id!==t||r.kind!==`condition`||!r.condition)return r;let a=k(k({},r.condition),e);if(e.fieldId&&!e.operator){let u=i.fields.find(m=>m.id===e.fieldId),d=Ke(u).map(m=>m.value);d.includes(a.operator)||(a.operator=d[0]??`equals`),u?.enumValues?.length&&!e.value&&(a.value=u.enumValues[0])}return l(k({},r),{condition:a})});this.commitDoc(l(k({},i),{nodes:n}))}updateTargetNodeById(t,e){let i=this.doc(),n=i.nodes.map(r=>r.id===t&&r.kind===`target`?l(k({},r),{target:{fieldId:e}}):r);this.commitDoc(l(k({},i),{nodes:n}))}toggleQuickRuleBar(){let t=!this.quickRuleOpen();if(this.quickRuleOpen.set(t),this.quickRuleError.set(``),t){let e=this.doc().fields,i=e[0],n=e[1]??e[0];!this.quickSourceFieldId()&&i&&(this.quickSourceFieldId.set(i.id),this.onQuickSourceFieldChange(i.id)),!this.quickTargetFieldId()&&n&&this.quickTargetFieldId.set(n.id)}}onQuickSourceFieldChange(t){this.quickSourceFieldId.set(t);let e=this.doc().fields.find(n=>n.id===t),i=Ke(e);i.some(n=>n.value===this.quickOperator())||this.quickOperator.set(i[0]?.value??`equals`),e?.enumValues?.length?this.quickValue.set(e.enumValues[0]):e?.type===`boolean`&&this.quickValue.set(``)}addQuickExtraCondition(){let t=this.doc().fields;if(t.length===0)return;let e=t[1]??t[0],i=Ke(e);this.quickExtraConditions.update(n=>[...n,{sourceFieldId:e.id,operator:i[0]?.value??`equals`,value:e.enumValues?.[0]??``,compareMode:`constant`}])}updateQuickExtraCondition(t,e){let i=this.doc().fields;this.quickExtraConditions.update(n=>n.map((r,a)=>{if(a!==t)return r;let u=k(k({},r),e);if(e.sourceFieldId&&!e.operator){let d=i.find(g=>g.id===e.sourceFieldId),m=Ke(d);m.some(g=>g.value===u.operator)||(u.operator=m[0]?.value??`equals`),d?.enumValues?.length&&e.value===void 0&&(u.value=d.enumValues[0])}return e.compareMode===`field`&&!u.compareFieldId&&(u.compareFieldId=this.pickOtherFieldId(u.sourceFieldId)),u}))}removeQuickExtraCondition(t){this.quickExtraConditions.update(e=>e.filter((i,n)=>n!==t))}addQuickRule(){let t=this.doc().fields,e=this.quickSourceFieldId()||t[0]?.id,i=this.quickTargetFieldId()||t[1]?.id||t[0]?.id;if(!e||!i){this.quickRuleError.set(`Add at least one Schema Field first.`);return}this.quickRuleError.set(``);let n=this.quickExtraConditions(),r=this.quickElseEffectType(),a=vt(this.doc(),k(l(k({sourceFieldId:e,operator:this.quickOperator(),value:this.quickValue(),compareMode:this.quickCompareMode(),compareFieldId:this.quickCompareFieldId()||t[1]?.id||t[0]?.id},n.length>0?{additionalConditions:n,combinator:this.quickCombinator()}:{}),{effectType:this.quickEffectType(),setValue:this.quickSetValue(),targetFieldId:i}),r?{elseEffectType:r,elseSetValue:this.quickElseSetValue()}:{}),()=>this.nextUniqueId(`vr`));this.commitDoc(a.doc),this.selectedNodeId.set(a.ids.effectId),this.selectedNodeIds.set(/* @__PURE__ */ new Set([a.ids.effectId])),this.quickExtraConditions.set([]),this.quickElseEffectType.set(``),this.quickElseSetValue.set(``),this.flashCopyNote(`Added & wired rule!`),setTimeout(()=>this.fitToView(),0)}insertRulePattern(t){if(!t)return;let e=Xn(t,this.doc().fields,this.selectedFieldId());if(!e){this.flashCopyNote(`Add at least one field first.`);return}let i=vt(this.doc(),e,()=>this.nextUniqueId(`vr`));this.commitDoc(i.doc),this.selectedNodeId.set(i.ids.effectId),this.selectedNodeIds.set(/* @__PURE__ */ new Set([i.ids.effectId])),this.centerView.set(`canvas`),this.flashCopyNote(`Inserted rule pattern!`),setTimeout(()=>this.fitToView(),0)}addConditionToRule(t){let e=this.doc(),i=e.nodes.find(h=>h.id===t&&h.kind===`effect`);if(!i)return;let r=e.edges.filter(h=>h.toNodeId===t).map(h=>e.nodes.find(T=>T.id===h.fromNodeId)).filter(h=>!!h),a=e.fields[0];if(!a)return;let u=this.nextUniqueId(`vr`),d={id:u,kind:`condition`,x:Math.max(20,i.x-496),y:i.y+138,condition:{fieldId:a.id,operator:a.type===`boolean`?`isTrue`:`equals`,value:a.enumValues?.[0]??``}},m=r.find(h=>h.kind===`group`),g=[...e.nodes,d],y=[...e.edges];if(m)y.push({id:this.nextUniqueId(`ve`),fromNodeId:u,toNodeId:m.id});else if(r.length===1&&r[0].kind===`condition`){let h=r[0],T=this.nextUniqueId(`vr`),V={id:T,kind:`group`,x:Math.max(20,Math.round((h.x+i.x)/2)),y:i.y,group:{combinator:`AND`,label:`AND Group`}};g.push(V),y=y.filter(C=>!(C.fromNodeId===h.id&&C.toNodeId===t)),y.push({id:this.nextUniqueId(`ve`),fromNodeId:h.id,toNodeId:T},{id:this.nextUniqueId(`ve`),fromNodeId:u,toNodeId:T},{id:this.nextUniqueId(`ve`),fromNodeId:T,toNodeId:t})}else y.push({id:this.nextUniqueId(`ve`),fromNodeId:u,toNodeId:t});this.commitDoc(l(k({},e),{nodes:g,edges:y}));let _=this.tableRows().find(h=>h.effectNodeId===t);_&&this.expandedTableRowIds.update(h=>new Set(h).add(_.id)),this.flashCopyNote(`Added condition to rule.`)}addDefaultTableRule(){let t=this.doc().fields;if(t.length===0)return;let e=t[0],i=t[1]??t[0],n=vt(this.doc(),{sourceFieldId:e.id,operator:e.type===`boolean`?`isTrue`:`equals`,value:e.enumValues?.[0]??``,effectType:`required`,targetFieldId:i.id},()=>this.nextUniqueId(`vr`));this.commitDoc(n.doc),this.selectedNodeId.set(n.ids.effectId),this.flashCopyNote(`Added new rule row.`)}focusRuleForTargetField(t,e){let i=this.doc(),n=new Map(i.nodes.map(d=>[d.id,d])),r=this.evalResult().nodeStates,a=[];for(let d of i.edges){let m=n.get(d.fromNodeId),g=n.get(d.toNodeId);m?.kind===`effect`&&g?.kind===`target`&&g.target?.fieldId===t&&(!e||m.effect?.effectType===e||m.effect?.elseEffectType===e)&&a.push(m)}let u=a.find(d=>r[d.id]?.active)??a[0];u&&(this.selectedNodeIds.set(/* @__PURE__ */ new Set([u.id])),this.focusNodeFromOutside(u.id),this.jumpToBlock(u.id))}openQuickRuleForField(t){if(this.quickRuleOpen.set(!0),this.quickTargetFieldId.set(t),!this.quickSourceFieldId()){let e=this.doc().fields.find(i=>i.id!==t)??this.doc().fields[0];e&&this.onQuickSourceFieldChange(e.id)}this.centerView()!==`canvas`&&this.centerView()!==`table`&&this.centerView.set(`canvas`)}getRemapTargetForDiag(t){return this.remapTargetByDiag()[t.id]||this.doc().fields[0]?.id||``}setRemapTargetForDiag(t,e){this.remapTargetByDiag.update(i=>l(k({},i),{[t]:e}))}remapMissingField(t,e){if(!t||!e||t===e)return;let i=this.doc(),n=i.nodes.map(r=>{if(r.kind===`condition`&&r.condition){let a=k({},r.condition);return a.fieldId===t&&(a.fieldId=e),a.compareFieldId===t&&(a.compareFieldId=e),l(k({},r),{condition:a})}return r.kind===`target`&&r.target?.fieldId===t?l(k({},r),{target:{fieldId:e}}):r});this.commitDoc(l(k({},i),{nodes:n})),this.flashCopyNote(`Remapped "${t}" \u2192 "${e}"`)}muteConflictingEffect(t){let e=this.doc(),i=t.nodeIds.filter(r=>e.nodes.some(a=>a.id===r&&a.kind===`effect`&&a.effect?.enabled!==!1)),n=i[i.length-1];n&&(this.updateEffectNode(n,{enabled:!1}),this.flashCopyNote(`Muted conflicting rule.`))}buildFromEnglishSentence(){let t=Jn(this.quickEnglishText(),this.doc().fields);if(!t.ok||!t.spec){this.quickRuleError.set(t.error??`Could not parse rule sentence.`);return}this.quickRuleError.set(``),this.quickSourceFieldId.set(t.spec.sourceFieldId),this.quickOperator.set(t.spec.operator),this.quickValue.set(t.spec.value),this.quickCompareMode.set(t.spec.compareMode??`constant`),this.quickCompareFieldId.set(t.spec.compareFieldId??this.pickOtherFieldId(t.spec.sourceFieldId)),this.quickEffectType.set(t.spec.effectType),this.quickSetValue.set(t.spec.setValue??``),this.quickTargetFieldId.set(t.spec.targetFieldId);let e=vt(this.doc(),t.spec,()=>this.nextUniqueId(`vr`));this.commitDoc(e.doc),this.selectedNodeId.set(e.ids.effectId),this.quickEnglishText.set(``),this.flashCopyNote(`Rule created from plain English!`),setTimeout(()=>this.fitToView(),0)}cloneRule(t){let e=Qn(this.doc(),t,()=>this.nextUniqueId(`vr`));this.commitDoc(e.doc),e.clonedEffectId&&this.selectedNodeId.set(e.clonedEffectId),this.flashCopyNote(`Duplicated rule chain.`)}getOperatorsForFieldId(t,e){let n=Ke(t?this.doc().fields.find(r=>r.id===t):void 0);if(e&&!n.some(r=>r.value===e)){let r=Ge.find(a=>a.value===e);if(r)return[...n,l(k({},r),{label:`${r.label} (custom)`})]}return n}getGroupNodeForEffect(t){let e=this.doc(),i=e.edges.find(n=>n.toNodeId===t);if(i)return e.nodes.find(n=>n.id===i.fromNodeId&&n.kind===`group`)}toggleGroupCombinatorForEffect(t){let e=this.getGroupNodeForEffect(t);e&&this.toggleGroupCombinatorInline(e.id,new Event(`click`))}updateEffectPriority(t,e){let i=String(e??``).trim();if(!i)return;let n=Number(i);Number.isFinite(n)&&this.updateEffectNode(t,{priority:Math.round(n)})}fieldInputType(t){return t===`number`||t===`integer`||t===`decimal`?`number`:t===`date`?`date`:t===`datetime`?`datetime-local`:t===`time`?`time`:`text`}getFieldById(t){return t?this.doc().fields.find(e=>e.id===t):void 0}operatorNeedsValueFor(t){return t?gt(t):!0}saveCurrentScenario(){let t=this.doc(),e=t.scenarios??[],i=this.newScenarioName().trim()||`Scenario ${e.length+1}`,n={id:this.nextUniqueId(`sc`),name:i,values:JSON.parse(JSON.stringify(t.testValues))};this.commitDoc(l(k({},t),{scenarios:[...e,n]})),this.newScenarioName.set(``)}applyScenario(t){let e=this.doc(),i=l(k({},e),{testValues:JSON.parse(JSON.stringify(t))});this.doc.set(i),this.persistDoc(i)}removeScenario(t){let e=this.doc(),i=(e.scenarios??[]).filter(n=>n.id!==t);this.commitDoc(l(k({},e),{scenarios:i}))}toggleEffectMuted(t,e){e?.stopPropagation();let i=this.doc().nodes.find(n=>n.id===t&&n.kind===`effect`);i?.effect&&this.updateEffectNode(t,{enabled:i.effect.enabled===!1})}setAllEffectsEnabled(t){let e=this.doc(),i=e.nodes.map(n=>n.kind===`effect`&&n.effect?l(k({},n),{effect:l(k({},n.effect),{enabled:t})}):n);this.commitDoc(l(k({},e),{nodes:i})),this.flashCopyNote(t?`Enabled all rules.`:`Muted all rules.`)}jumpToBlock(t){if(!t)return;this.selectedNodeId.set(t),this.centerView.set(`canvas`);let e=this._canvasViewport?.nativeElement,i=this.doc().nodes.find(n=>n.id===t);if(e&&i){let n=this.zoom();this.panX.set(Math.round(e.clientWidth/2-(i.x+Me/2)*n)),this.panY.set(Math.round(e.clientHeight/2-(i.y+52)*n))}}isArrayWildcardField(t){return!!Ne(t)}getArrayTestRows(t){let e=this.doc().testValues[t];return Array.isArray(e)?e:[]}addArrayTestRow(t){let e=this.arrayFieldGroups().find(u=>u.arrayKey===t),i={};for(let u of e?.cols??[])i[u.itemPath]=u.field.defaultValue??``;let n=this.doc(),r=this.getArrayTestRows(t),a=l(k({},n),{testValues:l(k({},n.testValues),{[t]:[...r,i]})});this.doc.set(a),this.persistDoc(a)}updateArrayTestCell(t,e,i,n){let r=i.field,a=n;r.type===`number`||r.type===`integer`||r.type===`decimal`?a=n===``?``:Number.isFinite(Number(n))?Number(n):n:r.type===`boolean`&&(a=!!n);let u=this.doc(),m=this.getArrayTestRows(t).map((y,_)=>_===e?l(k({},y),{[i.itemPath]:a}):y),g=l(k({},u),{testValues:l(k({},u.testValues),{[t]:m})});this.doc.set(g),this.persistDoc(g)}removeArrayTestRow(t,e){let i=this.doc(),n=this.getArrayTestRows(t).filter((a,u)=>u!==e),r=l(k({},i),{testValues:l(k({},i.testValues),{[t]:n})});this.doc.set(r),this.persistDoc(r)}captureBaseline(){this.baselineDoc.set(this.cloneDoc(this.doc())),this.flashCopyNote(`Baseline snapshot updated.`)}openVersionDiffInContractDiff(){this.handoff.send(`contract-diff`,Ce(this.baselineDoc()),{v2:Ce(this.doc())})}toggleEnumChoiceInCondition(t){let e=this.selectedNode();if(!e||e.kind!==`condition`||!e.condition)return;let i=e.condition.value.split(`,`).map(a=>a.trim()).filter(Boolean),r=i.some(a=>a.toLowerCase()===t.toLowerCase())?i.filter(a=>a.toLowerCase()!==t.toLowerCase()):[...i,t];this.updateSelectedCondition({value:r.join(`, `)})}isEnumChoiceSelected(t){let e=this.selectedNode();return!e||e.kind!==`condition`||!e.condition?!1:e.condition.value.split(`,`).map(i=>i.trim().toLowerCase()).includes(t.toLowerCase())}updateSelectedGroup(t){let e=this.selectedNode();if(!e||e.kind!==`group`||!e.group)return;let i=this.doc(),n=i.nodes.map(r=>r.id===e.id&&r.group?l(k({},r),{group:k(k({},r.group),t)}):r);this.commitDoc(l(k({},i),{nodes:n}))}updateEffectNode(t,e){let i=this.doc(),n=i.nodes.map(r=>{if(r.id!==t||!r.effect)return r;let a=k(k({},r.effect),e);if(e.effectType===`setValue`&&a.setValue===void 0){let u=i.edges.find(g=>g.fromNodeId===t),d=u?i.nodes.find(g=>g.id===u.toNodeId&&g.kind===`target`):void 0,m=d?.target?.fieldId?i.fields.find(g=>g.id===d.target.fieldId):void 0;a.setValue=m?.enumValues?.[0]??(m?.type===`boolean`?`true`:m?.defaultValue!==void 0?String(m.defaultValue):`true`)}return e.elseEffectType===``?(delete a.elseEffectType,delete a.elseSetValue,delete a.elseMessage):e.elseEffectType===`setValue`&&a.elseSetValue===void 0&&(a.elseSetValue=`true`),l(k({},r),{effect:a})});this.commitDoc(l(k({},i),{nodes:n}))}toggleTableRowExpand(t){this.expandedTableRowIds.update(e=>{let i=new Set(e);return i.has(t)?i.delete(t):i.add(t),i})}isTableRowExpanded(t){return this.expandedTableRowIds().has(t)}getUpstreamConditionNodesForEffect(t){let e=this.doc(),i=new Map(e.nodes.map(u=>[u.id,u])),n=/* @__PURE__ */ new Set,r=[],a=u=>{if(n.has(u))return;n.add(u);let d=i.get(u);if(d){if(d.kind===`condition`){r.push(d);return}for(let m of e.edges)m.toNodeId===u&&a(m.fromNodeId)}};return a(t),r}updateSelectedTargetField(t){let e=this.selectedNode();if(!e||e.kind!==`target`)return;let i=this.doc(),n=i.nodes.map(r=>r.id===e.id?l(k({},r),{target:{fieldId:t}}):r);this.commitDoc(l(k({},i),{nodes:n}))}setTestValue(t,e){let i=e;if(t.type===`number`||t.type===`integer`||t.type===`decimal`)if(e===``||e===null)i=``;else{let a=Number(e);i=Number.isFinite(a)?a:e}else t.type===`boolean`&&(i=!!e);let n=this.doc(),r=l(k({},n),{testValues:l(k({},n.testValues),{[t.id]:i})});this.doc.set(r),this.persistDoc(r)}resetTestValues(){let t=this.doc(),e=l(k({},t),{testValues:le(t.fields)});this.doc.set(e),this.persistDoc(e)}adjustZoom(t){let e=this._canvasViewport?.nativeElement.getBoundingClientRect(),i=e?e.width/2:360,n=e?e.height/2:240;H(this.vpState,i,n,this.zoom()+t)}resetView(){this.zoom.set(1),this.panX.set(0),this.panY.set(0)}cycleWheelMode(){this.wheelMode.set(fe$1(this.wheelMode()))}openIoDrawer(t){if(this.importError.set(``),this.ioDrawer()===t){this.ioDrawer.set(`none`);return}t===`import-rules`?this.importText.set(this.exportedJson()):t===`import-baseline`?this.importText.set(Ce(this.baselineDoc())):t===`import-fields`&&this.importText.set(JSON.stringify({planTier:`enterprise`,country:`DE`,seats:25,annualBilling:!0,vatNumber:``},null,2)),this.ioDrawer.set(t)}applyRulesJsonImport(){let t=Ei(this.importText());if(!t.ok||!t.doc){this.importError.set(t.error??`Invalid Validation Rules JSON`);return}this.syncSeqFromDoc(t.doc),this.commitDoc(t.doc),this.selectedNodeId.set(t.doc.nodes[0]?.id??``),this.ioDrawer.set(`none`),this.importError.set(``),this.flashCopyNote(`Imported rule set cleanly`),setTimeout(()=>this.fitToView(),0)}applyBaselineImport(){let t=Ei(this.importText());if(!t.ok||!t.doc){this.importError.set(t.error??`Invalid baseline Validation Rules JSON`);return}this.baselineDoc.set(t.doc),this.ioDrawer.set(`none`),this.importError.set(``),this.inspectorCollapsed.set(!1),this.rightTab.set(`diagnostics`),this.flashCopyNote(`Baseline v1 loaded for comparison`)}applyFieldsJsonImport(){try{let{fields:t,testValues:e,sourceKind:i}=At(this.importText()),n=this.doc(),r=new Set(t.map(V=>V.id)),a=/* @__PURE__ */ new Set;for(let V of n.nodes)V.kind===`condition`&&V.condition?.fieldId&&a.add(V.condition.fieldId),V.kind===`condition`&&V.condition?.compareMode===`field`&&V.condition.compareFieldId&&a.add(V.condition.compareFieldId),V.kind===`target`&&V.target?.fieldId&&a.add(V.target.fieldId);let u=a.size>0&&Array.from(a).every(V=>r.has(V)),m=a.size>0&&Array.from(a).some(V=>r.has(V)),g=m?n.nodes:[],y=m?n.edges:[],_=m?n.scenarios:[],h=k({},e);if(m)for(let V of t)V.id in n.testValues&&!(V.id in h)&&(h[V.id]=n.testValues[V.id]);this.commitDoc(l(k({},n),{fields:t,nodes:g,edges:y,scenarios:_,testValues:h})),m?u||(this.inspectorCollapsed.set(!1),this.rightTab.set(`diagnostics`)):(this.selectedNodeId.set(``),this.wiringFromNodeId.set(null),this.resetView()),this.selectedFieldId.set(t[0]?.id??null),this.syncQuickFieldIds(t),this.ioDrawer.set(`none`),this.importError.set(``);let T={"sql-ddl":`SQL column(s)`,"json-schema":`JSON Schema field(s)`,json:`JSON field(s)`,typescript:`TypeScript field(s)`,csharp:`C# property field(s)`,java:`Java field(s)`,go:`Go struct field(s)`,python:`Python model field(s)`,graphql:`GraphQL field(s)`,prisma:`Prisma field(s)`,zod:`Zod schema field(s)`,openapi:`OpenAPI field(s)`,yaml:`YAML field(s)`,csv:`CSV column(s)`,"field-list":`field(s)`};this.flashCopyNote(u?`Loaded ${t.length} ${T[i]??`schema field(s)`}`:m?`Loaded ${t.length} ${T[i]??`schema field(s)`} (kept rules \u2014 check Audit for unmapped fields)`:`Loaded ${t.length} ${T[i]??`schema field(s)`} (canvas cleared for new schema)`)}catch(t){this.importError.set(t instanceof Error?t.message:`Could not parse TypeScript, C#, Java, SQL DDL, JSON/JSON Schema, YAML, GraphQL, Zod, or CSV fields.`)}}async copyRulesJson(){await d(this.exportedJson()),this.flashCopyNote(`Rules JSON copied`)}downloadRulesJson(){r$1(`${Qe(this.doc().name)}.rules.json`,this.exportedJson(),`application/json;charset=utf-8`)}async copySqlScript(){await d(this.generatedSqlScript()),this.flashCopyNote(`SQL script copied`)}downloadSqlScript(){let t=this.sqlMode()===`sp`?`.sp`:``;r$1(`${Qe(this.doc().name)}.${this.sqlDialect()}${t}.sql`,this.generatedSqlScript(),`text/plain;charset=utf-8`)}async copyAngularService(){await d(this.generatedAngularService()),this.flashCopyNote(`Angular service copied`)}downloadAngularService(){r$1(`dynamic-validation-rule.service.ts`,this.generatedAngularService(),`text/typescript;charset=utf-8`)}async copyServerOrSpecCode(){await d(this.generatedServerOrSpecCode()),this.flashCopyNote(`Generated validator / spec copied`)}downloadServerOrSpecCode(){let t=this.serverTarget(),e=Qe(this.doc().name),i=t===`csharp`?`${e}.validator.cs`:t===`spec`?`${e}.rules.spec.ts`:`${e}.server-validator.ts`;r$1(i,this.generatedServerOrSpecCode(),`text/plain;charset=utf-8`)}focusNodeFromOutside(t){this.selectedNodeId.set(t),this.centerView.set(`canvas`),this.rightTab.set(`inspector`)}duplicateNode(t){let e=this.doc(),i=e.nodes.find(r=>r.id===t);if(!i)return;let n=JSON.parse(JSON.stringify(i));n.id=this.nextUniqueId(`vr`),n.x=i.x+30,n.y=i.y+42,this.commitDoc(l(k({},e),{nodes:[...e.nodes,n]})),this.selectedNodeId.set(n.id),this.rightTab.set(`inspector`)}disconnectNodeEdges(t){let e=this.doc(),i=e.edges.filter(n=>n.fromNodeId!==t&&n.toNodeId!==t);i.length!==e.edges.length&&this.commitDoc(l(k({},e),{edges:i}))}openCanvasContextMenu(t){let e=t.target;if(e?.closest(`.vr-node`)||e?.closest(`.vr-edge-del`))return;let i=this.clientToStagePoint(t),n=this.doc().fields,r=n.map(u=>({label:`${u.label} (${u.type})`,icon:`filter_alt`,action:()=>this.addBlock(`condition`,{fieldId:u.id,x:i.x,y:i.y})})),a=n.map(u=>({label:u.label,icon:`gps_fixed`,action:()=>this.addBlock(`target`,{fieldId:u.id,x:i.x,y:i.y})}));this.ctxMenu.open(t,{title:`Validation Rule Canvas`,items:[{label:`Add Condition Block Here`,icon:`filter_alt`,children:r},{label:`Add Logic Group Here`,icon:`join_inner`,children:[{label:`AND Group (All must match)`,icon:`join_inner`,action:()=>this.addBlock(`group`,{combinator:`AND`,x:i.x,y:i.y})},{label:`OR Group (Any matches)`,icon:`alt_route`,action:()=>this.addBlock(`group`,{combinator:`OR`,x:i.x,y:i.y})},{label:`NOT Group (Negated AND)`,icon:`block`,action:()=>this.addBlock(`group`,{combinator:`AND`,negate:!0,x:i.x,y:i.y})}]},{label:`Add Effect Block Here`,icon:`bolt`,children:[{label:`Set Required`,icon:`star`,action:()=>this.addBlock(`effect`,{effectType:`required`,x:i.x,y:i.y})},{label:`Set Optional`,icon:`star_border`,action:()=>this.addBlock(`effect`,{effectType:`optional`,x:i.x,y:i.y})},{label:`Set Disabled`,icon:`block`,action:()=>this.addBlock(`effect`,{effectType:`disabled`,x:i.x,y:i.y})},{label:`Set Read-Only`,icon:`lock`,action:()=>this.addBlock(`effect`,{effectType:`readonly`,x:i.x,y:i.y})},{label:`Set Hidden`,icon:`visibility_off`,action:()=>this.addBlock(`effect`,{effectType:`hidden`,x:i.x,y:i.y})},{label:`Set Field Value`,icon:`edit_note`,action:()=>this.addBlock(`effect`,{effectType:`setValue`,x:i.x,y:i.y})},{label:`Clear Field Value`,icon:`backspace`,action:()=>this.addBlock(`effect`,{effectType:`clearValue`,x:i.x,y:i.y})},{label:`Set Warning`,icon:`warning_amber`,action:()=>this.addBlock(`effect`,{effectType:`warning`,x:i.x,y:i.y})}]},{label:`Add Target Field Here`,icon:`gps_fixed`,children:a},{kind:`separator`},{label:`Auto Layout Graph`,icon:`auto_awesome_mosaic`,action:()=>this.autoLayout()},{label:`Fit Graph to View`,icon:`fit_screen`,action:()=>this.fitToView()},{label:`Undo`,icon:`undo`,shortcut:`Ctrl+Z`,disabled:!this.canUndo(),action:()=>this.undo()},{label:`Redo`,icon:`redo`,shortcut:`Ctrl+Y`,disabled:!this.canRedo(),action:()=>this.redo()},{kind:`separator`},{label:`Open Rules Table View`,icon:`table_rows`,action:()=>this.centerView.set(`table`)},{label:`Open SQL Schema & Upsert Query`,icon:`storage`,action:()=>this.centerView.set(`sql`)},{label:`Open Angular Service (.ts)`,icon:`code`,action:()=>this.centerView.set(`angular`)},{label:`Open Live Test Simulator`,icon:`play_circle`,action:()=>{this.inspectorCollapsed.set(!1),this.rightTab.set(`test`)}},{kind:`separator`},{label:`Copy SQL Upsert Script`,icon:`content_copy`,action:()=>{this.copySqlScript()}},{label:`Copy Get Rule Stored Proc (API)`,icon:`storage`,action:()=>{this.sqlMode.set(`sp`),this.copySqlScript()}},{label:`Copy Angular Service (.ts)`,icon:`content_copy`,action:()=>{this.copyAngularService()}}]})}openNodeContextMenu(t,e){t.stopPropagation(),this.selectedNodeId.set(e.id);let i=this.doc().fields,n=this.doc().edges.filter(a=>a.fromNodeId===e.id||a.toNodeId===e.id).length,r=[];e.kind===`condition`&&e.condition?r.push({label:`Switch Driving Field`,icon:`swap_horiz`,children:i.map(a=>({label:`${a.label} (${a.type})`,checked:a.id===e.condition?.fieldId,action:()=>this.updateSelectedCondition({fieldId:a.id})}))},{label:`Wire into Next Step`,icon:`arrow_forward`,children:[{label:`→ + AND Group`,icon:`join_inner`,action:()=>this.addBlock(`group`,{combinator:`AND`,connectFromId:e.id})},{label:`→ + OR Group`,icon:`alt_route`,action:()=>this.addBlock(`group`,{combinator:`OR`,connectFromId:e.id})},{label:`→ + Required Effect`,icon:`star`,action:()=>this.addBlock(`effect`,{effectType:`required`,connectFromId:e.id})},{label:`→ + Disabled Effect`,icon:`block`,action:()=>this.addBlock(`effect`,{effectType:`disabled`,connectFromId:e.id})},{label:`→ + Hidden Effect`,icon:`visibility_off`,action:()=>this.addBlock(`effect`,{effectType:`hidden`,connectFromId:e.id})}]}):e.kind===`group`&&e.group?r.push({label:`Combine with AND (All)`,icon:`join_inner`,checked:e.group.combinator===`AND`,action:()=>this.updateSelectedGroup({combinator:`AND`})},{label:`Combine with OR (Any)`,icon:`alt_route`,checked:e.group.combinator===`OR`,action:()=>this.updateSelectedGroup({combinator:`OR`})},{label:`Negate Result (NOT)`,icon:`block`,checked:!!e.group.negate,action:()=>this.updateSelectedGroup({negate:!e.group.negate})},{kind:`separator`},{label:`+ Nest Condition into Group`,icon:`filter_alt`,action:()=>this.addBlock(`condition`,{connectToId:e.id})},{label:`+ Nest Sub-Group into Group`,icon:`alt_route`,action:()=>this.addBlock(`group`,{combinator:`OR`,connectToId:e.id})},{label:`→ + Connect Effect Block`,icon:`star`,action:()=>this.addBlock(`effect`,{effectType:`required`,connectFromId:e.id})}):e.kind===`effect`&&e.effect?r.push({label:e.effect.enabled===!1?`Unmute Rule`:`Mute Rule (Keep Wired)`,icon:e.effect.enabled===!1?`volume_up`:`volume_off`,action:()=>this.toggleEffectMuted(e.id)},{kind:`separator`},{label:`Effect: Required`,icon:`star`,checked:e.effect.effectType===`required`,action:()=>this.updateEffectNode(e.id,{effectType:`required`})},{label:`Effect: Optional`,icon:`star_border`,checked:e.effect.effectType===`optional`,action:()=>this.updateEffectNode(e.id,{effectType:`optional`})},{label:`Effect: Disabled`,icon:`block`,checked:e.effect.effectType===`disabled`,action:()=>this.updateEffectNode(e.id,{effectType:`disabled`})},{label:`Effect: Read-Only`,icon:`lock`,checked:e.effect.effectType===`readonly`,action:()=>this.updateEffectNode(e.id,{effectType:`readonly`})},{label:`Effect: Hidden`,icon:`visibility_off`,checked:e.effect.effectType===`hidden`,action:()=>this.updateEffectNode(e.id,{effectType:`hidden`})},{label:`Effect: Set Value`,icon:`edit_note`,checked:e.effect.effectType===`setValue`,action:()=>this.updateEffectNode(e.id,{effectType:`setValue`})},{label:`Effect: Clear Value`,icon:`backspace`,checked:e.effect.effectType===`clearValue`,action:()=>this.updateEffectNode(e.id,{effectType:`clearValue`})},{label:`Effect: Min Value`,icon:`vertical_align_bottom`,checked:e.effect.effectType===`min`,action:()=>this.updateEffectNode(e.id,{effectType:`min`})},{label:`Effect: Max Value`,icon:`vertical_align_top`,checked:e.effect.effectType===`max`,action:()=>this.updateEffectNode(e.id,{effectType:`max`})},{label:`Effect: Min Length`,icon:`short_text`,checked:e.effect.effectType===`minLength`,action:()=>this.updateEffectNode(e.id,{effectType:`minLength`})},{label:`Effect: Max Length`,icon:`notes`,checked:e.effect.effectType===`maxLength`,action:()=>this.updateEffectNode(e.id,{effectType:`maxLength`})},{label:`Effect: Regex Pattern`,icon:`regular_expression`,checked:e.effect.effectType===`pattern`,action:()=>this.updateEffectNode(e.id,{effectType:`pattern`})},{label:`Effect: Warning`,icon:`warning_amber`,checked:e.effect.effectType===`warning`,action:()=>this.updateEffectNode(e.id,{effectType:`warning`})},{label:`Effect: Custom Error`,icon:`error_outline`,checked:e.effect.effectType===`customError`,action:()=>this.updateEffectNode(e.id,{effectType:`customError`})},{label:`→ Connect Target Field`,icon:`gps_fixed`,children:i.map(a=>({label:a.label,icon:`gps_fixed`,action:()=>this.addBlock(`target`,{fieldId:a.id,connectFromId:e.id})}))}):e.kind===`target`&&e.target&&r.push({label:`Change Target Field`,icon:`swap_horiz`,children:i.map(a=>({label:a.label,checked:a.id===e.target?.fieldId,action:()=>this.updateSelectedTargetField(a.id)}))},{label:`+ Add Incoming Effect`,icon:`star`,action:()=>this.addBlock(`effect`,{effectType:`required`,connectToId:e.id})}),r.push({kind:`separator`}),e.kind!==`target`&&r.push({label:`Start Wire from Output Port`,icon:`cable`,action:()=>this.wiringFromNodeId.set(e.id)}),this.wiringFromNodeId()&&e.kind!==`condition`&&this.wiringFromNodeId()!==e.id&&r.push({label:`Complete Active Wire into Input`,icon:`link`,action:()=>this.completeWiring(e.id,t)}),r.push({label:`Duplicate Block`,icon:`content_copy`,action:()=>this.duplicateNode(e.id)},{label:`Inspect in Sidebar`,icon:`tune`,action:()=>{this.inspectorCollapsed.set(!1),this.rightTab.set(`inspector`)}},{label:`Disconnect All Wires`,icon:`link_off`,disabled:n===0,disabledReason:`Block has no connected wires`,action:()=>this.disconnectNodeEdges(e.id)},{kind:`separator`},{label:`Delete Block`,icon:`delete_outline`,shortcut:`Del`,danger:!0,action:()=>this.removeNode(e.id)}),this.ctxMenu.open(t,{title:this.nodeSummaryTitle(e),items:r})}openEdgeContextMenu(t,e){t.stopPropagation();let i=this.doc().edges.find(n=>n.id===e);i&&this.ctxMenu.open(t,{title:`Rule Connection Wire`,items:[{label:`Inspect Source Block`,icon:`west`,action:()=>this.focusNodeFromOutside(i.fromNodeId)},{label:`Inspect Target Block`,icon:`east`,action:()=>this.focusNodeFromOutside(i.toNodeId)},{kind:`separator`},{label:`Disconnect Wire`,icon:`link_off`,danger:!0,action:()=>this.removeEdge(e)}]})}openFieldContextMenu(t){let{event:e,field:i}=t;this.selectedFieldId.set(i.id),this.ctxMenu.open(e,{title:`${i.label} (${i.type})`,items:[{label:i.required?`Mark Optional (Not Always Required)`:`Mark Always Required (*)`,icon:i.required?`star_border`:`star`,action:()=>this.updateField(l(k({},i),{required:!i.required}))},{label:`Edit Field Properties (${i.label})`,icon:`edit`,action:()=>{this.fieldsCollapsed.set(!1),this.fieldPanel?.startEditField(i)}},{label:`+ Add Condition on ${i.label}`,icon:`filter_alt`,action:()=>this.addBlock(`condition`,{fieldId:i.id})},{label:`+ Add Target for ${i.label}`,icon:`gps_fixed`,action:()=>this.addBlock(`target`,{fieldId:i.id})},{label:`Edit Value in Live Test`,icon:`play_circle`,action:()=>{this.inspectorCollapsed.set(!1),this.rightTab.set(`test`)}},{kind:`separator`},{label:`Remove Field from Schema`,icon:`delete_outline`,danger:!0,disabled:this.doc().fields.length<=1,disabledReason:`Keep at least 1 field in schema`,action:()=>this.removeField(i.id)}]})}clientToStagePoint(t){let e=this._canvasViewport?.nativeElement;if(!e)return{x:180,y:120};let i=e.getBoundingClientRect();return{x:(t.clientX-i.left-this.panX())/this.zoom(),y:(t.clientY-i.top-this.panY())/this.zoom()}}fieldLabel(t){return this.doc().fields.find(e=>e.id===t)?.label??t}nodeSummaryTitle(t){if(t.kind===`condition`)return this.fieldLabel(t.condition?.fieldId??``);if(t.kind===`group`)return`${t.group?.negate?`NOT `:``}${t.group?.combinator??`AND`} Group`;if(t.kind===`effect`){let e=t.effect?.effectType??`required`;return e===`setValue`?`Set Value (${t.effect?.setValue??``})`:e===`clearValue`?`Clear Value`:e===`min`||e===`max`||e===`minLength`||e===`maxLength`||e===`pattern`?`${e.toUpperCase()} (${t.effect?.setValue??``})`:e===`warning`?`Warning`:e===`customError`?`Custom Error`:`Set ${e.charAt(0).toUpperCase()+e.slice(1)}`}return`Target: ${this.fieldLabel(t.target?.fieldId??``)}`}nodeSubtitle(t){if(t.kind===`condition`&&t.condition){let i={equals:`=`,notEquals:`≠`,gt:`>`,gte:`≥`,lt:`<`,lte:`≤`,contains:`contains`,notContains:`!contains`,startsWith:`starts`,endsWith:`ends`,in:`in`,notIn:`not in`,between:`between`,lengthGt:`len >`,lengthLt:`len <`,matchesRegex:`regex`,isEmpty:`is empty`,isNotEmpty:`is filled`,isTrue:`is true`,isFalse:`is false`}[t.condition.operator]??t.condition.operator;if(!gt(t.condition.operator))return i;return`${i} ${t.condition.compareMode===`field`&&t.condition.compareFieldId?`\u21C4 ${this.fieldLabel(t.condition.compareFieldId)}`:t.condition.value||`""`}`}if(t.kind===`group`)return t.group?.label?.trim()||`Combine incoming conditions`;if(t.kind===`effect`){let e=t.effect?.elseEffectType?` \xB7 else ${t.effect.elseEffectType}`:``;return(t.effect?.message?.trim()||(t.effect?.enabled===!1?`Rule is muted`:`Apply UI & validation rule`))+e}return t.target?.fieldId??``}nodeIcon(t){return t.kind===`condition`?`filter_alt`:t.kind===`group`?t.group?.combinator===`OR`?`alt_route`:`join_inner`:t.kind===`effect`?t.effect?.enabled===!1?`volume_off`:t.effect?.effectType===`disabled`?`block`:t.effect?.effectType===`readonly`?`lock`:t.effect?.effectType===`optional`?`star_border`:t.effect?.effectType===`hidden`?`visibility_off`:t.effect?.effectType===`setValue`?`edit_note`:t.effect?.effectType===`clearValue`?`backspace`:t.effect?.effectType===`min`||t.effect?.effectType===`max`||t.effect?.effectType===`minLength`||t.effect?.effectType===`maxLength`?`straighten`:t.effect?.effectType===`pattern`?`code`:t.effect?.effectType===`warning`?`warning_amber`:t.effect?.effectType===`customError`?`error_outline`:`star`:`gps_fixed`}syncQuickFieldIds(t){let e=new Set(t.map(i=>i.id));if(!e.has(this.quickSourceFieldId())){let i=t[0];i?this.onQuickSourceFieldChange(i.id):this.quickSourceFieldId.set(``)}e.has(this.quickTargetFieldId())||this.quickTargetFieldId.set((t[1]??t[0])?.id??``),e.has(this.quickCompareFieldId())||this.quickCompareFieldId.set(this.pickOtherFieldId(this.quickSourceFieldId()))}flashCopyNote(t){this.copyNote.set(t),setTimeout(()=>this.copyNote.set(``),2200)}handleWindowPointerMove(t){let e=this.zoom();if(this.dragNodeState){let i=(t.clientX-this.dragNodeState.startX)/e,n=(t.clientY-this.dragNodeState.startY)/e,r=Math.round(i/10)*10,a=Math.round(n/10)*10;(r!==0||a!==0)&&(this.dragNodeState.moved=!0);let u=this.dragNodeState.origPositions;this.doc.update(d=>l(k({},d),{nodes:d.nodes.map(m=>{let g=u.get(m.id);return g?l(k({},m),{x:Math.max(10,g.x+r),y:Math.max(10,g.y+a)}):m})}))}else if(this.panCanvasState){let i=t.clientX-this.panCanvasState.startX,n=t.clientY-this.panCanvasState.startY;this.panX.set(Math.round(this.panCanvasState.origPanX+i)),this.panY.set(Math.round(this.panCanvasState.origPanY+n))}else if(this.wireDragState&&this._canvasViewport?.nativeElement){if(!this.wireDragState.dragged&&Math.hypot(t.clientX-this.wireDragState.startX,t.clientY-this.wireDragState.startY)>8&&(this.wireDragState.dragged=!0,this.wiringFromNodeId.set(this.wireDragState.fromNodeId)),this.wireDragState.dragged){let i=this._canvasViewport.nativeElement.getBoundingClientRect();this.pointerPos.set({x:(t.clientX-i.left-this.panX())/e,y:(t.clientY-i.top-this.panY())/e})}}else if(this.wiringFromNodeId()&&this._canvasViewport?.nativeElement){let i=this._canvasViewport.nativeElement.getBoundingClientRect();this.pointerPos.set({x:(t.clientX-i.left-this.panX())/e,y:(t.clientY-i.top-this.panY())/e})}}handleWindowPointerUp(t){if(this.dragNodeState&&(this.dragNodeState.moved&&(this.history.push(this.dragNodeState.origDoc),this.syncHistoryFlags()),this.dragNodeState=null,this.persistDoc(this.doc())),this.wireDragState){let e=this.wireDragState;if(this.wireDragState=null,e.dragged&&t&&this._canvasViewport?.nativeElement){let i=this._canvasViewport.nativeElement.getBoundingClientRect(),n=t.clientX>=i.left&&t.clientX<=i.right&&t.clientY>=i.top&&t.clientY<=i.bottom;this.wiringFromNodeId.set(null),this.suppressNextPortClick=!0,setTimeout(()=>this.suppressNextPortClick=!1,0),n&&this.openDropWireMenu(e.fromNodeId,t,this.clientToStagePoint(t))}}this.panCanvasState=null}commitDoc(t){this.history.push(this.cloneDoc(this.doc())),this.doc.set(t),this.syncHistoryFlags(),this.persistDoc(t)}syncHistoryFlags(){this.canUndo.set(this.history.canUndo),this.canRedo.set(this.history.canRedo)}persistDoc(t){tp(`validation-rules`,Ce(t))}syncSeqFromDoc(t){let e=this.seq,i=n=>{let r=/(\d+)$/.exec(n);r&&(e=Math.max(e,Number(r[1])))};t.nodes.forEach(n=>i(n.id)),t.edges.forEach(n=>i(n.id)),t.scenarios?.forEach(n=>i(n.id)),this.seq=e}nextUniqueId(t=`vr`){let e=this.doc(),i=/* @__PURE__ */ new Set([...e.nodes.map(r=>r.id),...e.edges.map(r=>r.id),...(e.scenarios??[]).map(r=>r.id)]),n=`${t}_${++this.seq}`;for(;i.has(n);)n=`${t}_${++this.seq}`;return n}cloneDoc(t){return JSON.parse(JSON.stringify(t))}static ɵfac=function(e){return new(e||o)};static ɵcmp=eE({type:o,selectors:[[`app-validation-rules`]],viewQuery:function(e,i){if(e&1&&np(Hr,5)(zr,5),e&2){let n;HE(n=UE())&&(i.fieldPanel=n.first),HE(n=UE())&&(i.canvasViewport=n.first)}},hostBindings:function(e,i){e&1&&Kf(`keydown`,function(r){return i.onKeyDown(r)},zm)},decls:98,vars:48,consts:[[`fieldPanel`,``],[`canvasViewport`,``],[`toolPath`,`validation-rules`,3,`hasOptions`],[`shellHeaderActions`,``,1,`dt-header-actions`],[`type`,`button`,`aria-label`,`Undo`,`title`,`Undo (Ctrl+Z)`,1,`dt-btn-secondary`,3,`click`,`disabled`],[`type`,`button`,`aria-label`,`Redo`,`title`,`Redo (Ctrl+Y)`,1,`dt-btn-secondary`,3,`click`,`disabled`],[`type`,`button`,`title`,`Auto-arrange Condition → Group → Effect → Target blocks`,1,`dt-btn-secondary`,3,`click`],[`type`,`button`,`title`,`Generate DB tables and dynamic INSERT/UPDATE SQL from this rule graph`,1,`dt-btn-secondary`,3,`click`],[`type`,`button`,`title`,`Copy or download generic Angular validation rule service (.ts)`,1,`dt-btn-primary`,3,`click`],[1,`vr-shell`],[1,`vr-top-card`],[1,`vr-row`,`between`,`vr-top-pad`],[1,`vr-row`],[1,`vr-inline-field`],[`type`,`text`,`placeholder`,`Rule set name`,`aria-label`,`Rule set name`,1,`vr-name-input`,3,`input`,`value`],[`aria-label`,`Load validation preset`,1,`vr-preset-select`,3,`change`,`value`],[3,`value`,`selected`],[`role`,`status`,1,`vr-copy-badge`],[`type`,`button`,`title`,`Import fields from TypeScript, C#, Java, SQL DDL, JSON, JSON Schema, OpenAPI, YAML, GraphQL, Prisma, Zod, or CSV`,1,`pill-btn`,3,`click`],[`type`,`button`,`title`,`Import Validation Rules JSON`,1,`pill-btn`,3,`click`],[`type`,`button`,`title`,`View, copy, or download Validation Rules JSON`,1,`pill-btn`,3,`click`],[`type`,`button`,1,`pill-btn`,3,`click`,`title`],[1,`vr-io-drawer`],[1,`vr-workspace`],[1,`vr-fields-card`],[1,`vr-center-card`],[1,`dt-panel-header`,`vr-center-head`],[`type`,`button`,`aria-label`,`Show Fields panel`,`title`,`Show Schema Fields panel`,1,`vr-mini-btn`],[`role`,`tablist`,`aria-label`,`Rule designer views`,1,`seg-group`],[`type`,`button`,`role`,`tab`,1,`seg-btn`,3,`click`],[1,`vr-row`,`push-right`],[`type`,`button`,`title`,`Inspect conflicts & cycle warnings`,1,`pill-btn`,`vr-warn-pill`,3,`click`],[`type`,`button`,1,`vr-mini-btn`,3,`click`,`title`],[1,`vr-codegen-pane`],[1,`vr-right-card`],[1,`dt-panel-header`,`vr-io-head`],[1,`dt-panel-title`],[`type`,`button`,1,`dt-btn-primary`],[`type`,`button`,1,`dt-btn-secondary`,3,`click`],[1,`vr-io-body`],[`language`,`json`,`height`,`190px`,`ariaLabel`,`Exported validation rules JSON`,3,`value`,`readOnly`],[`type`,`button`,1,`dt-btn-primary`,3,`click`],[`height`,`190px`,`ariaLabel`,`Import schema or rules editor`,3,`valueChange`,`value`,`language`],[`role`,`alert`,1,`vr-error-bar`],[1,`dt-panel-header`,`vr-panel-head`],[`type`,`button`,`aria-label`,`Hide Fields panel`,`title`,`Collapse Fields panel for wider canvas`,1,`vr-mini-btn`,3,`click`],[3,`fieldSelected`,`addConditionForField`,`addTargetForField`,`createField`,`updateField`,`removeField`,`fieldDragStart`,`fieldContextMenu`,`fields`,`fieldStates`,`selectedFieldId`],[`type`,`button`,`aria-label`,`Show Fields panel`,`title`,`Show Schema Fields panel`,1,`vr-mini-btn`,3,`click`],[`type`,`button`,1,`seg-btn`,3,`click`,`title`],[`type`,`button`,`aria-label`,`Zoom out`,`title`,`Zoom out`,1,`vr-mini-btn`,3,`click`],[1,`vr-zoom-pct`],[`type`,`button`,`aria-label`,`Zoom in`,`title`,`Zoom in`,1,`vr-mini-btn`,3,`click`],[`type`,`button`,`aria-label`,`Fit graph to view`,`title`,`Fit entire graph in view`,1,`vr-mini-btn`,3,`click`],[`type`,`button`,`aria-label`,`Reset zoom and pan`,`title`,`Reset zoom & pan (100%)`,1,`vr-mini-btn`,3,`click`],[`aria-label`,`One-click quick rule builder`,1,`vr-quick-drawer`],[`type`,`text`,`placeholder`,`Plain English: e.g. "billingCountry is required when accountType is current"`,`aria-label`,`Plain English quick rule`,1,`vr-ctrl`,`vr-quick-english-input`,3,`input`,`keydown.enter`,`value`],[1,`vr-q-word`],[`ariaLabel`,`Quick rule driving field`,3,`valueChange`,`fields`,`value`],[`aria-label`,`Quick rule operator`,1,`vr-ctrl`,3,`change`,`value`],[`ariaLabel`,`Quick rule target field`,3,`valueChange`,`fields`,`value`],[`aria-label`,`Quick rule effect`,1,`vr-ctrl`,3,`change`,`value`],[`value`,`required`,3,`selected`],[`value`,`optional`,3,`selected`],[`value`,`disabled`,3,`selected`],[`value`,`readonly`,3,`selected`],[`value`,`hidden`,3,`selected`],[`value`,`setValue`,3,`selected`],[`value`,`clearValue`,3,`selected`],[`value`,`min`,3,`selected`],[`value`,`max`,3,`selected`],[`value`,`minLength`,3,`selected`],[`value`,`maxLength`,3,`selected`],[`value`,`pattern`,3,`selected`],[`value`,`warning`,3,`selected`],[`value`,`customError`,3,`selected`],[`type`,`text`,`aria-label`,`Quick rule effect argument`,1,`vr-ctrl`,`vr-inline-input`,3,`value`,`placeholder`],[`type`,`button`,`title`,`Add another AND/OR condition to this rule`,1,`pill-btn`,3,`click`],[1,`vr-quick-extra-list`],[`aria-label`,`Quick rule else effect`,1,`vr-ctrl`,3,`change`,`value`],[`value`,``,3,`selected`],[`type`,`text`,`aria-label`,`Quick rule else argument`,1,`vr-ctrl`,`vr-inline-input`,3,`value`,`placeholder`],[`aria-label`,`Quick rule comparison target mode`,1,`vr-ctrl`,3,`change`,`value`],[`value`,`constant`,3,`selected`],[`value`,`field`,3,`selected`],[`ariaLabel`,`Quick rule right-hand comparison field`,3,`fields`,`value`,`excludeFieldId`],[`aria-label`,`Quick rule comparison value`,1,`vr-ctrl`,3,`value`],[`type`,`text`,`placeholder`,`Value`,`aria-label`,`Quick rule comparison value`,1,`vr-ctrl`,`vr-inline-input`,3,`value`],[`ariaLabel`,`Quick rule right-hand comparison field`,3,`valueChange`,`fields`,`value`,`excludeFieldId`],[`aria-label`,`Quick rule comparison value`,1,`vr-ctrl`,3,`change`,`value`],[`type`,`text`,`placeholder`,`Value`,`aria-label`,`Quick rule comparison value`,1,`vr-ctrl`,`vr-inline-input`,3,`input`,`value`],[`type`,`text`,`aria-label`,`Quick rule effect argument`,1,`vr-ctrl`,`vr-inline-input`,3,`input`,`value`,`placeholder`],[`role`,`radiogroup`,`aria-label`,`Quick rule combinator`,1,`seg-group`],[`type`,`button`,1,`seg-btn`,3,`click`],[`ariaLabel`,`Extra condition field`,3,`valueChange`,`fields`,`value`],[`aria-label`,`Extra condition operator`,1,`vr-ctrl`,3,`change`,`value`],[`type`,`button`,`aria-label`,`Remove extra condition`,1,`vr-table-btn`,3,`click`],[`aria-label`,`Extra condition comparison mode`,1,`vr-ctrl`,3,`change`,`value`],[`ariaLabel`,`Extra condition compare field`,3,`fields`,`value`,`excludeFieldId`],[`type`,`text`,`placeholder`,`Value`,`aria-label`,`Extra condition value`,1,`vr-ctrl`,`vr-inline-input`,3,`value`],[`ariaLabel`,`Extra condition compare field`,3,`valueChange`,`fields`,`value`,`excludeFieldId`],[`type`,`text`,`placeholder`,`Value`,`aria-label`,`Extra condition value`,1,`vr-ctrl`,`vr-inline-input`,3,`input`,`value`],[`type`,`text`,`aria-label`,`Quick rule else argument`,1,`vr-ctrl`,`vr-inline-input`,3,`input`,`value`,`placeholder`],[`aria-label`,`Add rule blocks`,1,`vr-canvas-palette`],[`type`,`button`,`title`,`Open 1-click Quick Rule & Plain English rule builder`,1,`vr-add-chip`,`quick`,3,`click`],[`aria-label`,`Insert reusable rule pattern`,`title`,`Append a common pre-wired rule pattern using your current fields`,1,`vr-jump-select`,3,`change`,`value`],[`value`,``],[3,`value`],[`type`,`button`,`title`,`Add a driving Condition block`,1,`vr-add-chip`,`cond`,3,`click`],[`type`,`button`,`title`,`Add nested AND group`,1,`vr-add-chip`,`grp`,3,`click`],[`type`,`button`,`title`,`Add nested OR group`,1,`vr-add-chip`,`grp`,3,`click`],[`type`,`button`,`title`,`Add Required effect`,1,`vr-add-chip`,`eff`,3,`click`],[`type`,`button`,`title`,`Add Disabled effect`,1,`vr-add-chip`,`eff`,3,`click`],[`type`,`button`,`title`,`Add Hidden effect`,1,`vr-add-chip`,`eff`,3,`click`],[`type`,`button`,`title`,`Add Set Value effect`,1,`vr-add-chip`,`eff`,3,`click`],[`type`,`button`,`title`,`Add Clear Value effect`,1,`vr-add-chip`,`eff`,3,`click`],[`type`,`button`,`title`,`Add Target Field block`,1,`vr-add-chip`,`tgt`,3,`click`],[`type`,`button`,`title`,`Dim unrelated blocks & wires outside the selected chain`,1,`vr-add-chip`,3,`click`],[`type`,`search`,`placeholder`,`Find block…`,`aria-label`,`Search blocks on canvas`,1,`vr-ctrl`,`vr-canvas-search`,3,`input`,`value`],[`aria-label`,`Jump to rule block on canvas`,`title`,`Jump directly to any block on canvas`,1,`vr-jump-select`,3,`value`],[1,`vr-canvas-tip`],[`role`,`status`,1,`vr-wire-alert`],[1,`vr-canvas-viewport`,`graph-viewport`,3,`pointerdown`,`dragover`,`drop`,`contextmenu`,`click`],[1,`vr-canvas-stage`],[1,`vr-svg-layer`],[1,`vr-wire`,3,`active`,`error`,`muted`,`chain-hit`,`dimmed`],[1,`vr-wire`,`preview`],[`type`,`button`,`aria-label`,`Disconnect rule wire`,`title`,`Disconnect wire (Right-click for wire options)`,1,`vr-edge-del`,3,`left`,`top`],[3,`class`,`selected`,`chain-hit`,`search-hit`,`dimmed`,`state-true`,`state-false`,`state-error`,`state-muted`,`wire-ready`,`left`,`top`,`width`],[1,`vr-diag-card`,`vr-canvas-empty`],[`aria-label`,`Jump to rule block on canvas`,`title`,`Jump directly to any block on canvas`,1,`vr-jump-select`,3,`change`,`value`],[1,`vr-wire`,3,`contextmenu`,`click`],[`type`,`button`,`aria-label`,`Disconnect rule wire`,`title`,`Disconnect wire (Right-click for wire options)`,1,`vr-edge-del`,3,`contextmenu`,`click`],[3,`pointerdown`,`contextmenu`,`click`],[1,`vr-node-head`],[1,`vr-node-ico`],[1,`vr-node-title`],[1,`vr-state-badge`],[`type`,`button`,`aria-label`,`Delete rule block`,`title`,`Delete block`,1,`vr-node-del`,3,`click`],[1,`vr-node-sub-row`],[1,`vr-node-sub`],[`type`,`button`,1,`vr-node-prio-chip`,3,`muted`,`title`],[1,`vr-node-inline-edit`],[1,`vr-node-ports`],[`type`,`button`,`title`,`Input port (drop wire or click after selecting upstream output)`,1,`vr-port`,`in`,3,`ready`],[1,`vr-kind-pill`],[`type`,`button`,`title`,`Output port (drag to port/canvas or click to wire)`,1,`vr-port`,`out`,3,`wiring`],[`type`,`button`,`title`,`Click to toggle AND / OR`,1,`vr-node-inline-pill`,3,`click`],[`type`,`button`,`title`,`Click to toggle NOT negation`,1,`vr-node-inline-pill`,3,`click`],[`type`,`button`,1,`vr-node-prio-chip`,3,`click`,`title`],[1,`vr-node-inline-edit`,3,`pointerdown`,`click`],[1,`vr-node-inline-row`],[`ariaLabel`,`Condition driving field`,3,`valueChange`,`fields`,`value`,`compact`],[`aria-label`,`Quick edit condition operator`,1,`vr-ctrl`,`vr-node-inline-ctrl`,3,`change`,`value`],[`role`,`group`,`aria-label`,`Compare against value or other field`,1,`vr-node-cmp-toggle`],[`type`,`button`,`title`,`Compare against fixed constant value`,1,`vr-node-inline-pill`,3,`click`],[`type`,`button`,`title`,`Compare against another field`,1,`vr-node-inline-pill`,3,`click`],[`ariaLabel`,`Condition compare target field`,3,`fields`,`value`,`excludeFieldId`,`compact`],[`aria-label`,`Quick edit condition enum value`,1,`vr-ctrl`,`vr-node-inline-ctrl`,3,`value`],[`aria-label`,`Quick edit boolean value`,1,`vr-ctrl`,`vr-node-inline-ctrl`,3,`value`],[`placeholder`,`Value…`,`aria-label`,`Quick edit condition value`,1,`vr-ctrl`,`vr-node-inline-ctrl`,3,`type`,`value`],[`ariaLabel`,`Condition compare target field`,3,`valueChange`,`fields`,`value`,`excludeFieldId`,`compact`],[`aria-label`,`Quick edit condition enum value`,1,`vr-ctrl`,`vr-node-inline-ctrl`,3,`change`,`value`],[`aria-label`,`Quick edit boolean value`,1,`vr-ctrl`,`vr-node-inline-ctrl`,3,`change`,`value`],[`value`,`true`,3,`selected`],[`value`,`false`,3,`selected`],[`placeholder`,`Value…`,`aria-label`,`Quick edit condition value`,1,`vr-ctrl`,`vr-node-inline-ctrl`,3,`input`,`type`,`value`],[`type`,`button`,`title`,`Input port (drop wire or click after selecting upstream output)`,1,`vr-port`,`in`,3,`pointerup`,`click`],[1,`vr-port-dot`],[`type`,`button`,`title`,`Output port (drag to port/canvas or click to wire)`,1,`vr-port`,`out`,3,`pointerdown`,`click`],[1,`vr-diag-card`,`vr-canvas-empty`,3,`pointerdown`],[1,`vr-table-toolbar`],[`type`,`button`,1,`vr-add-chip`,`quick`,3,`click`],[`type`,`search`,`placeholder`,`Filter rules, fields, messages…`,`aria-label`,`Filter rules table`,1,`vr-inline-input`,3,`input`,`value`],[`role`,`tablist`,`aria-label`,`Filter rules by status`,1,`seg-group`],[`type`,`button`,`title`,`Append a new Condition → Effect → Target row`,1,`vr-add-chip`,3,`click`],[`type`,`button`,1,`vr-table-btn`,3,`click`],[1,`vr-table-wrap`],[1,`vr-table`],[3,`row-active`,`row-warn`],[`type`,`checkbox`,3,`change`,`checked`],[1,`vr-table-warn`],[1,`vr-ctrl`,`vr-inline-select`,3,`change`,`value`],[`type`,`text`,1,`vr-inline-input`,`vr-tbl-val`,3,`value`,`placeholder`],[`type`,`text`,`placeholder`,`Reason / message…`,1,`vr-inline-input`,`vr-tbl-msg`,3,`input`,`value`],[`title`,`Else effect when condition is false`,1,`vr-ctrl`,`vr-inline-select`,3,`change`,`value`],[3,`valueChange`,`fields`,`value`,`compact`,`ariaLabel`],[`type`,`number`,1,`vr-prio-input`,3,`input`,`value`],[1,`vr-live-pill`],[`type`,`button`,`title`,`Add another AND/OR condition to this rule`,1,`vr-table-btn`,3,`click`],[`type`,`button`,`title`,`Duplicate this rule chain`,1,`vr-table-btn`,3,`click`],[`type`,`button`,`title`,`Remove this rule effect`,1,`vr-table-btn`,3,`click`],[3,`fields`,`value`,`excludeFieldId`,`compact`,`ariaLabel`],[1,`vr-ctrl`,`vr-inline-select`,3,`value`],[`type`,`text`,1,`vr-ctrl`,`vr-inline-input`,3,`value`],[3,`valueChange`,`fields`,`value`,`excludeFieldId`,`compact`,`ariaLabel`],[`type`,`text`,1,`vr-ctrl`,`vr-inline-input`,3,`input`,`value`],[1,`vr-row`,`between`],[1,`vr-table-cond`],[1,`vr-table-compound-list`],[`type`,`button`,`title`,`Toggle AND / OR combinator`,1,`vr-node-inline-pill`,3,`click`],[`type`,`button`,`title`,`Toggle NOT negation`,1,`vr-node-inline-pill`,3,`click`],[`ariaLabel`,`Compound condition field`,3,`valueChange`,`fields`,`value`,`compact`],[`aria-label`,`Compound condition operator`,1,`vr-ctrl`,`vr-inline-select`,3,`change`,`value`],[`aria-label`,`Compound condition compare mode`,1,`vr-ctrl`,`vr-inline-select`,3,`change`,`value`],[`ariaLabel`,`Compound condition compare field`,3,`fields`,`value`,`excludeFieldId`,`compact`],[`type`,`text`,`aria-label`,`Compound condition value`,1,`vr-ctrl`,`vr-inline-input`,3,`value`],[`ariaLabel`,`Compound condition compare field`,3,`valueChange`,`fields`,`value`,`excludeFieldId`,`compact`],[`type`,`text`,`aria-label`,`Compound condition value`,1,`vr-ctrl`,`vr-inline-input`,3,`input`,`value`],[`type`,`text`,1,`vr-inline-input`,`vr-tbl-val`,3,`input`,`value`,`placeholder`],[`colspan`,`7`,1,`vr-empty-td`],[1,`vr-codegen-bar`],[`role`,`radiogroup`,`aria-label`,`SQL dialect`,1,`seg-group`],[`role`,`radiogroup`,`aria-label`,`SQL script scope`,1,`seg-group`],[`type`,`button`,`title`,`Stored procedure / function to fetch 1, multiple, or all rule sets in an API endpoint`,1,`seg-btn`,3,`click`],[1,`vr-codegen-editor`],[`language`,`sql`,`height`,`clamp(280px, calc(100dvh - 420px), 520px)`,`ariaLabel`,`Generated SQL schema and dynamic upsert queries`,3,`value`,`readOnly`],[`type`,`text`,`placeholder`,`DynamicValidationRuleService`,`aria-label`,`Angular service class name`,1,`vr-name-input`,3,`input`,`value`],[1,`vr-check-row`],[`language`,`typescript`,`height`,`clamp(280px, calc(100dvh - 420px), 520px)`,`ariaLabel`,`Generated generic Angular validation rule service`,3,`value`,`readOnly`],[`role`,`radiogroup`,`aria-label`,`Server validator or unit test export target`,1,`seg-group`],[`role`,`radiogroup`,`aria-label`,`C# validator style`,1,`seg-group`],[`height`,`clamp(280px, calc(100dvh - 420px), 520px)`,`ariaLabel`,`Generated backend validator or unit test suite`,3,`value`,`readOnly`,`language`],[1,`dt-panel-header`,`vr-right-head`],[`role`,`tablist`,`aria-label`,`Rule inspector tabs`,1,`seg-group`],[1,`vr-right-body`],[1,`vr-inspector-box`],[1,`vr-rules-english-list`],[`type`,`button`,1,`vr-english-item`,3,`active`,`conflict`],[1,`vr-muted-note`],[1,`vr-inspector-title`],[1,`vr-field-ctrl`],[1,`vr-english-box`],[`ariaLabel`,`Driving field`,3,`valueChange`,`fields`,`value`],[1,`vr-ctrl`,3,`change`,`value`],[`type`,`button`,1,`pill-btn`,3,`click`],[`role`,`radiogroup`,`aria-label`,`Condition comparison target mode`,1,`seg-group`],[`ariaLabel`,`Compare target field`,3,`valueChange`,`fields`,`value`,`excludeFieldId`],[`type`,`button`,1,`vr-choice-chip`,3,`active`],[`type`,`button`,1,`vr-choice-chip`,3,`click`],[1,`vr-ctrl`,3,`input`,`type`,`value`],[`role`,`radiogroup`,`aria-label`,`Group combinator`,1,`seg-group`],[`type`,`text`,`placeholder`,`Optional group description`,1,`vr-ctrl`,3,`input`,`value`],[`role`,`radiogroup`,`aria-label`,`Effect type`,1,`vr-effect-grid`],[`type`,`button`,`role`,`radio`,1,`vr-effect-chip`,3,`click`],[`type`,`number`,1,`vr-ctrl`,`vr-prio-input`,3,`input`,`value`],[`type`,`text`,`placeholder`,`Reason shown when rule fires…`,1,`vr-ctrl`,3,`input`,`value`],[1,`vr-row`,`vr-quick-target-row`],[`ariaLabel`,`Target field to connect`,3,`valueChange`,`fields`,`value`],[`type`,`button`,`title`,`Clone this entire rule chain`,1,`pill-btn`,3,`click`],[`placeholder`,`Constraint value…`,1,`vr-ctrl`,3,`input`,`type`,`value`],[`placeholder`,`Value assigned when rule fires…`,1,`vr-ctrl`,3,`input`,`type`,`value`],[`type`,`text`,`placeholder`,`Value when condition is false…`,1,`vr-ctrl`,3,`input`,`value`],[`ariaLabel`,`Target field`,3,`valueChange`,`fields`,`value`],[`type`,`button`,1,`vr-english-item`,3,`click`],[1,`vr-row`,`between`,`vr-muted-meta`],[`role`,`status`,1,`vr-test-summary-errs`],[`type`,`text`,`placeholder`,`Save test case name…`,`aria-label`,`Test scenario name`,1,`vr-ctrl`,`vr-inline-input`,3,`input`,`value`],[1,`vr-scenario-chip`],[1,`vr-test-fields`],[1,`vr-array-test-box`],[`type`,`button`,1,`vr-scenario-apply`,3,`click`],[`type`,`button`,1,`vr-scenario-del`,3,`click`],[1,`vr-test-card`,3,`is-req`,`is-dis`,`is-hid`,`is-conflict`],[1,`vr-test-card`],[1,`vr-row`,`between`,`vr-test-top`],[1,`vr-req-star`],[1,`vr-test-chips`],[`type`,`button`,`title`,`Jump to driving rule`,1,`vr-chip`,`req`,`vr-chip-btn`],[`type`,`button`,`title`,`Jump to driving rule`,1,`vr-chip`,`dis`,`vr-chip-btn`],[`type`,`button`,`title`,`Jump to driving rule`,1,`vr-chip`,`hid`,`vr-chip-btn`],[1,`vr-chip`,`conflict`],[`type`,`button`,`title`,`Create a new rule targeting this field`,1,`vr-chip`,`vr-chip-btn`,3,`click`],[1,`vr-hidden-notice`],[1,`vr-ctrl`,3,`id`,`disabled`,`value`],[1,`vr-ctrl`,3,`id`,`disabled`,`readOnly`,`type`,`value`,`placeholder`],[1,`vr-test-msg`],[1,`vr-test-warn`],[1,`vr-test-conflict`],[`type`,`button`,`title`,`Jump to driving rule`,1,`vr-chip`,`req`,`vr-chip-btn`,3,`click`],[`type`,`button`,`title`,`Jump to driving rule`,1,`vr-chip`,`dis`,`vr-chip-btn`,3,`click`],[`type`,`button`,`title`,`Jump to driving rule`,1,`vr-chip`,`hid`,`vr-chip-btn`,3,`click`],[`type`,`checkbox`,3,`change`,`id`,`disabled`,`checked`],[1,`vr-ctrl`,3,`change`,`id`,`disabled`,`value`],[1,`vr-ctrl`,3,`input`,`id`,`disabled`,`readOnly`,`type`,`value`,`placeholder`],[1,`vr-array-row-card`],[1,`vr-ctrl`,3,`disabled`,`value`],[1,`vr-ctrl`,3,`type`,`disabled`,`readOnly`,`value`],[`type`,`checkbox`,3,`change`,`disabled`,`checked`],[1,`vr-ctrl`,3,`change`,`disabled`,`value`],[1,`vr-ctrl`,3,`input`,`type`,`disabled`,`readOnly`,`value`],[1,`vr-version-diff-box`],[`type`,`button`,`title`,`Save current rules as the comparison baseline`,1,`pill-btn`,3,`click`],[`type`,`button`,`title`,`Paste older v1 rule JSON to compare`,1,`pill-btn`,3,`click`],[`type`,`button`,`title`,`Open baseline & current rule set side-by-side in Contract Diff`,1,`pill-btn`,3,`click`],[3,`class`],[1,`vr-diag-list`],[1,`vr-diag-badge`],[1,`vr-diff-copy`],[1,`vr-diag-head`],[`type`,`button`,1,`pill-btn`],[`ariaLabel`,`Select replacement field`,3,`valueChange`,`fields`,`value`,`compact`]],template:function(e,i){e&1&&(ni(0,`app-tool-shell`,2)(1,`div`,3)(2,`button`,4),Kf(`click`,function(){return i.undo()}),ni(3,`mat-icon`),uI(4,`undo`),fc(),ni(5,`span`),uI(6,`Undo`),fc()(),ni(7,`button`,5),Kf(`click`,function(){return i.redo()}),ni(8,`mat-icon`),uI(9,`redo`),fc(),ni(10,`span`),uI(11,`Redo`),fc()(),ni(12,`button`,6),Kf(`click`,function(){return i.autoLayout()}),ni(13,`mat-icon`),uI(14,`auto_awesome_mosaic`),fc(),ni(15,`span`),uI(16,`Auto Layout`),fc()(),ni(17,`button`,7),Kf(`click`,function(){return i.centerView.set(`sql`)}),ni(18,`mat-icon`),uI(19,`storage`),fc(),ni(20,`span`),uI(21,`SQL DB Query`),fc()(),ni(22,`button`,8),Kf(`click`,function(){return i.centerView.set(`angular`)}),ni(23,`mat-icon`),uI(24,`code`),fc(),ni(25,`span`),uI(26,`Angular Service`),fc()()(),ni(27,`div`,9)(28,`mat-card`,10)(29,`div`,11)(30,`div`,12)(31,`label`,13)(32,`span`),uI(33,`Rule Set`),fc(),ni(34,`input`,14),Kf(`input`,function(r){return i.updateRuleSetName(r.target.value)}),fc()(),ni(35,`label`,13)(36,`span`),uI(37,`Preset`),fc(),ni(38,`select`,15),Kf(`change`,function(r){return i.loadPreset(r.target.value)}),NE(39,Xr,2,3,`option`,16,fe),fc()()(),ni(41,`div`,12),wE(42,Jr,2,1,`span`,17),ni(43,`button`,18),Kf(`click`,function(){return i.openIoDrawer(`import-fields`)}),ni(44,`mat-icon`),uI(45,`schema`),fc(),ni(46,`span`),uI(47,`Import Fields`),fc()(),ni(48,`button`,19),Kf(`click`,function(){return i.openIoDrawer(`import-rules`)}),ni(49,`mat-icon`),uI(50,`upload_file`),fc(),ni(51,`span`),uI(52,`Import JSON`),fc()(),ni(53,`button`,20),Kf(`click`,function(){return i.openIoDrawer(`export-rules`)}),ni(54,`mat-icon`),uI(55,`download`),fc(),ni(56,`span`),uI(57,`Export JSON`),fc()(),ni(58,`button`,21),Kf(`click`,function(){return i.toggleFullscreen()}),ni(59,`mat-icon`),uI(60),fc(),ni(61,`span`),uI(62),fc()()()(),wE(63,da,17,3,`div`,22),fc(),ni(64,`div`,23),wE(65,ca,9,4,`mat-card`,24),ni(66,`mat-card`,25)(67,`div`,26)(68,`div`,12),wE(69,ua,3,0,`button`,27),ni(70,`div`,28)(71,`button`,29),Kf(`click`,function(){return i.centerView.set(`canvas`)}),uI(72,` Canvas `),fc(),ni(73,`button`,29),Kf(`click`,function(){return i.centerView.set(`table`)}),uI(74),fc(),ni(75,`button`,29),Kf(`click`,function(){return i.centerView.set(`sql`)}),uI(76,` SQL DB `),fc(),ni(77,`button`,29),Kf(`click`,function(){return i.centerView.set(`angular`)}),uI(78,` Angular `),fc(),ni(79,`button`,29),Kf(`click`,function(){return i.centerView.set(`server`)}),uI(80,` Server & Tests `),fc()()(),ni(81,`div`,30),wE(82,fa,16,3),ni(83,`button`,31),Kf(`click`,function(){return i.inspectorCollapsed.set(!1),i.rightTab.set(`diagnostics`)}),ni(84,`mat-icon`),uI(85),fc(),ni(86,`span`),uI(87),fc()(),ni(88,`button`,32),Kf(`click`,function(){return i.inspectorCollapsed.set(!i.inspectorCollapsed())}),ni(89,`mat-icon`),uI(90,`view_sidebar`),fc()()()(),wE(91,Va,1,1),wE(92,al,49,24)(93,Rl,45,14)(94,Vl,31,16,`div`,33)(95,Nl,23,4,`div`,33)(96,Fl,23,10,`div`,33),fc(),wE(97,Js,13,11,`mat-card`,34),fc()()()),e&2&&(Wf(`hasOptions`,!1),Ay(2),Wf(`disabled`,!i.canUndo()),Ay(5),Wf(`disabled`,!i.canRedo()),Ay(20),sp(`fullscreen`,i.isFullscreen()),Ay(7),Wf(`value`,i.doc().name),Ay(4),Wf(`value`,i.selectedPresetId()),Ay(),xE(i.presets),Ay(3),TE(i.copyNote()?42:-1),Ay(16),Wf(`title`,i.isFullscreen()?`Exit Full Screen (Esc or F)`:`Expand Designer Full Screen (F)`),Ay(2),pp(i.isFullscreen()?`fullscreen_exit`:`fullscreen`),Ay(2),pp(i.isFullscreen()?`Exit Full Screen`:`Full Screen`),Ay(),TE(i.ioDrawer()!==`none`?63:-1),Ay(),sp(`fields-collapsed`,i.fieldsCollapsed())(`inspector-collapsed`,i.inspectorCollapsed()),Ay(),TE(i.fieldsCollapsed()?-1:65),Ay(),sp(`codegen-active`,i.centerView()===`sql`||i.centerView()===`angular`||i.centerView()===`server`),Ay(3),TE(i.fieldsCollapsed()?69:-1),Ay(2),sp(`active`,i.centerView()===`canvas`),Gf(`aria-selected`,i.centerView()===`canvas`),Ay(2),sp(`active`,i.centerView()===`table`),Gf(`aria-selected`,i.centerView()===`table`),Ay(),yc(` Table (`,i.tableRows().length,`) `),Ay(),sp(`active`,i.centerView()===`sql`),Gf(`aria-selected`,i.centerView()===`sql`),Ay(2),sp(`active`,i.centerView()===`angular`),Gf(`aria-selected`,i.centerView()===`angular`),Ay(2),sp(`active`,i.centerView()===`server`),Gf(`aria-selected`,i.centerView()===`server`),Ay(3),TE(i.centerView()===`canvas`?82:-1),Ay(),sp(`has-warn`,i.errorOrWarningCount()>0),Ay(2),pp(i.errorOrWarningCount()>0?`warning_amber`:`check_circle`),Ay(2),yc(``,i.errorOrWarningCount(),` Audit`),Ay(),sp(`active`,!i.inspectorCollapsed()),Wf(`title`,i.inspectorCollapsed()?`Show Inspector & Live Test`:`Hide Inspector panel`),Gf(`aria-label`,i.inspectorCollapsed()?`Show Inspector panel`:`Hide Inspector panel`),Ay(3),TE(i.centerView()===`canvas`||i.centerView()===`table`?91:-1),Ay(),TE(i.centerView()===`canvas`?92:i.centerView()===`table`?93:i.centerView()===`sql`?94:i.centerView()===`angular`?95:96),Ay(5),TE(i.inspectorCollapsed()?-1:97))},dependencies:[_,I,Ke$1,Ye,B,Wt,fe$2,ei],styles:[`app-validation-rules{display:block}app-validation-rules .push-right{margin-left:auto}.vr-shell{display:flex;flex-direction:column;gap:10px;font-size:var(--%NS%dt-font-xs)}.vr-shell button,.vr-shell input,.vr-shell select{font-family:var(--%NS%dt-font);font-size:var(--%NS%dt-font-xs)}.vr-shell.fullscreen{position:fixed;inset:0;z-index:900;width:100vw;height:100dvh;padding:10px 14px;box-sizing:border-box;background:var(--%NS%dt-bg);overflow:hidden}.vr-top-card{padding:8px 12px}.vr-row{display:flex;align-items:center;flex-wrap:wrap;gap:6px;min-width:0}.vr-row.between{justify-content:space-between}.vr-row.vr-top-pad{gap:10px}.vr-ctrl,.vr-inline-field input,.vr-inline-field select{min-height:28px;padding:3px 8px;border-radius:var(--%NS%dt-radius-sm);border:1px solid var(--%NS%dt-border);background:var(--%NS%dt-surface);color:var(--%NS%dt-text)}.vr-inline-field{display:inline-flex;align-items:center;gap:6px;font-weight:700;color:var(--%NS%dt-text-muted)}.vr-inline-field input,.vr-inline-field select{min-height:30px;padding:4px 10px;border-radius:var(--%NS%dt-radius-pill);background:var(--%NS%dt-surface-2)}.vr-name-input{min-width:170px}.vr-codegen-bar .vr-name-input{width:clamp(200px,26ch,290px);min-width:0;max-width:100%}.vr-preset-select{min-width:190px}.vr-copy-badge{padding:3px 10px;border-radius:var(--%NS%dt-radius-pill);border:1px solid var(--%NS%dt-success-border);background:var(--%NS%dt-success-bg);color:var(--%NS%dt-success);font-weight:700}.vr-io-drawer{margin-top:8px;border-top:1px solid var(--%NS%dt-border);padding-top:8px}.vr-io-body,.vr-rules-english-list,.vr-test-fields,.vr-diag-list,.vr-field-ctrl,.vr-diff-copy,.vr-array-test-box{display:flex;flex-direction:column;gap:7px;min-width:0}.vr-inspector-box,.vr-version-diff-box,.vr-test-card,.vr-diag-card,.vr-array-row-card,.vr-english-item{display:flex;flex-direction:column;gap:7px;min-width:0;padding:9px 10px;border-radius:var(--%NS%dt-radius-md);border:1px solid var(--%NS%dt-border);background:var(--%NS%dt-surface-2)}.vr-canvas-empty{position:absolute;inset:0;margin:auto;width:fit-content;height:fit-content;max-width:340px;border-style:dashed;text-align:center;z-index:2}.vr-array-row-card{padding:8px;border-radius:var(--%NS%dt-radius-sm);background:var(--%NS%dt-surface);gap:6px}.vr-array-test-box{padding:9px 10px;border-radius:var(--%NS%dt-radius-md);border:1px dashed var(--%NS%dt-accent-border);background:var(--%NS%dt-surface-header);gap:8px}.vr-error-bar,.vr-test-summary-errs{display:flex;flex-direction:column;gap:3px;padding:7px 9px;border-radius:var(--%NS%dt-radius-sm);border:1px solid var(--%NS%dt-error-border);background:var(--%NS%dt-error-bg);color:var(--%NS%dt-error);font-weight:600}.vr-workspace{--%NS%vr-l: 236px;--%NS%vr-r: 316px;display:grid;grid-template-columns:var(--%NS%vr-l) minmax(0,1fr) var(--%NS%vr-r);gap:10px;align-items:stretch}.vr-workspace.fields-collapsed{grid-template-columns:minmax(0,1fr) var(--%NS%vr-r)}.vr-workspace.inspector-collapsed{grid-template-columns:var(--%NS%vr-l) minmax(0,1fr)}.vr-workspace.fields-collapsed.inspector-collapsed{grid-template-columns:minmax(0,1fr)}.fullscreen .vr-workspace{flex:1;min-height:0}@media(max-width:1420px){.vr-workspace{--%NS%vr-l: 212px;--%NS%vr-r: 288px}}@media(max-width:1120px){.vr-workspace{grid-template-columns:var(--%NS%vr-l) minmax(0,1fr)}.vr-workspace.fields-collapsed{grid-template-columns:minmax(0,1fr)}}@media(max-width:820px){.vr-workspace{grid-template-columns:minmax(0,1fr)!important}}.vr-fields-card,.vr-center-card,.vr-right-card{display:flex;flex-direction:column;min-width:0;height:clamp(560px,100dvh - 210px,840px)}.vr-fields-card.codegen-active,.vr-center-card.codegen-active,.vr-right-card.codegen-active{height:auto;min-height:clamp(560px,100dvh - 210px,840px)}.fullscreen .vr-fields-card,.fullscreen .vr-center-card,.fullscreen .vr-right-card{height:100%;min-height:0}@media(max-width:820px){.vr-fields-card,.vr-center-card,.vr-right-card{height:auto;max-height:none}}.vr-panel-head,.vr-center-head,.vr-right-head,.vr-io-head{flex:none;height:auto;min-height:44px;justify-content:space-between;gap:8px}.vr-center-head:before,.vr-right-head:before{display:none}.vr-mini-btn,.vr-edge-del,.vr-node-del{display:inline-flex;align-items:center;justify-content:center;padding:0;cursor:pointer}.vr-mini-btn{width:28px;height:28px;overflow:hidden;border-radius:var(--%NS%dt-radius-xs);border:1px solid var(--%NS%dt-border);background:var(--%NS%dt-surface-2);color:var(--%NS%dt-text);cursor:pointer}.vr-mini-btn.active{border-color:var(--%NS%dt-accent);background:var(--%NS%dt-accent-soft);color:var(--%NS%dt-accent-text)}.vr-mini-btn mat-icon{font-size:16px;width:16px;height:16px}.vr-zoom-pct{min-width:40px;text-align:center;font-weight:700;color:var(--%NS%dt-text-muted)}.vr-warn-pill.has-warn{border-color:var(--%NS%dt-warning-border);background:var(--%NS%dt-warning-bg);color:var(--%NS%dt-warning)}.vr-canvas-palette,.vr-table-toolbar,.vr-codegen-bar{flex:none;display:flex;align-items:center;flex-wrap:wrap;gap:6px;padding:7px 10px;border-bottom:1px solid var(--%NS%dt-border);background:var(--%NS%dt-surface)}.vr-add-chip,.vr-table-btn,.vr-port,.vr-choice-chip{display:inline-flex;align-items:center;gap:4px;min-height:26px;padding:2px 10px;border-radius:var(--%NS%dt-radius-pill);border:1px solid var(--%NS%dt-border);background:var(--%NS%dt-surface-2);color:var(--%NS%dt-text);font-weight:600;cursor:pointer}.vr-add-chip mat-icon,.vr-table-btn mat-icon{font-size:14px;width:14px;height:14px}.vr-add-chip.quick,.vr-table-btn.quick{border-color:var(--%NS%dt-accent);background:var(--%NS%dt-accent-soft);color:var(--%NS%dt-accent-text);font-weight:700}.vr-add-chip.quick.active,.vr-table-btn.quick.active{background:var(--%NS%dt-accent);color:var(--%NS%dt-surface)}.vr-add-chip.cond:hover,.vr-add-chip:hover,.vr-table-btn.cond:hover,.vr-table-btn:hover{border-color:var(--%NS%dt-accent);background:var(--%NS%dt-accent-soft);color:var(--%NS%dt-accent-text)}.vr-add-chip.grp:hover,.vr-table-btn.grp:hover{border-color:var(--%NS%dt-border-strong);background:var(--%NS%dt-surface-header)}.vr-add-chip.eff:hover,.vr-table-btn.eff:hover{border-color:var(--%NS%dt-warning-border);background:var(--%NS%dt-warning-bg);color:var(--%NS%dt-warning)}.vr-add-chip.tgt:hover,.vr-table-btn.tgt:hover{border-color:var(--%NS%dt-success-border);background:var(--%NS%dt-success-bg);color:var(--%NS%dt-success)}.vr-jump-select{max-width:175px;min-height:26px;border-radius:var(--%NS%dt-radius-pill);background:var(--%NS%dt-surface-2)}.vr-canvas-tip{margin-left:auto;color:var(--%NS%dt-text-muted)}.vr-io-body{padding-top:8px}.vr-field-ctrl{gap:4px;font-weight:600;color:var(--%NS%dt-text-muted)}.vr-wire-alert mat-icon,.vr-inspector-title mat-icon{font-size:16px;width:16px;height:16px}.vr-wire-alert{display:flex;align-items:center;gap:6px;padding:6px 12px;background:var(--%NS%dt-warning-bg);border-bottom:1px solid var(--%NS%dt-warning-border);color:var(--%NS%dt-warning);font-weight:600}.vr-canvas-viewport{position:relative;flex:1 1 0%;min-height:280px;overflow:hidden;cursor:grab;-webkit-user-select:none;user-select:none;touch-action:none;background-color:var(--%NS%dt-surface-2);background-image:radial-gradient(var(--%NS%dt-border-strong) 1px,transparent 1px);background-size:20px 20px}.vr-canvas-viewport:active{cursor:grabbing}.vr-canvas-stage{position:relative;transform-origin:0 0;will-change:transform}.vr-svg-layer{position:absolute;inset:0;pointer-events:none;overflow:visible}.vr-wire{fill:none;stroke:var(--%NS%dt-border-strong);stroke-width:2.5px;pointer-events:stroke;cursor:pointer}.vr-wire.active{stroke:var(--%NS%dt-success);stroke-width:3px}.vr-wire.error{stroke:var(--%NS%dt-error);stroke-dasharray:5 3}.vr-wire.muted{stroke:var(--%NS%dt-border-strong);stroke-dasharray:4 4;opacity:.45}.vr-wire.chain-hit{stroke:var(--%NS%dt-accent);stroke-width:3.5px;opacity:1}.vr-wire.preview{stroke:var(--%NS%dt-accent);stroke-dasharray:6 4;pointer-events:none}.vr-wire:hover{stroke:var(--%NS%dt-error);stroke-width:3.5px}.vr-edge-del,.vr-node-del{width:20px;height:20px;color:var(--%NS%dt-text-muted)}.vr-edge-del mat-icon,.vr-node-del mat-icon{font-size:13px;width:13px;height:13px}.vr-edge-del:hover,.vr-node-del:hover{border-color:var(--%NS%dt-error-border);background:var(--%NS%dt-error-bg);color:var(--%NS%dt-error)}.vr-edge-del{position:absolute;border-radius:var(--%NS%dt-radius-pill);border:1px solid var(--%NS%dt-border-strong);background:var(--%NS%dt-surface);opacity:.8}.vr-edge-del:hover{opacity:1}.vr-node-del{border:0;border-radius:var(--%NS%dt-radius-xs);background:transparent}.vr-node{position:absolute;border-radius:var(--%NS%dt-radius-md);border:1px solid var(--%NS%dt-border-strong);background:var(--%NS%dt-surface);color:var(--%NS%dt-text);box-shadow:var(--%NS%dt-shadow-card);cursor:grab}.vr-node.kind-condition{border-left:4px solid var(--%NS%dt-accent)}.vr-node.kind-group{border-left:4px solid var(--%NS%dt-diagram-uq-fg)}.vr-node.kind-effect{border-left:4px solid var(--%NS%dt-warning)}.vr-node.kind-target{border-left:4px solid var(--%NS%dt-success)}.vr-node:active{cursor:grabbing}.vr-node.selected{border-color:var(--%NS%dt-accent);box-shadow:0 0 0 2px var(--%NS%dt-focus-ring)}.vr-node.chain-hit{border-color:var(--%NS%dt-accent-border);box-shadow:0 0 0 1px var(--%NS%dt-accent)}.vr-node.state-true{border-top:3px solid var(--%NS%dt-success)}.vr-node.state-false{border-top:3px solid var(--%NS%dt-border-strong)}.vr-node.state-error{border-top:3px solid var(--%NS%dt-error)}.vr-node.state-muted{opacity:.58;border-style:dashed}.vr-node.wire-ready{border-color:var(--%NS%dt-accent)}.vr-node-head,.vr-node-sub-row,.vr-node-ports,.vr-inspector-title,.vr-diag-head{display:flex;align-items:center;gap:6px}.vr-node-head{gap:5px;padding:7px 8px;background:var(--%NS%dt-surface-header);border-bottom:1px solid var(--%NS%dt-border);border-radius:var(--%NS%dt-radius-md) var(--%NS%dt-radius-md) 0 0}.vr-node-ico{font-size:15px;width:15px;height:15px;color:var(--%NS%dt-accent-text);flex:none}.vr-node-title,.vr-node-sub{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.vr-node-title{font-weight:700}.vr-state-badge,.vr-live-pill,.vr-chip,.vr-diag-badge{display:inline-flex;align-items:center;padding:1px 7px;border-radius:var(--%NS%dt-radius-pill);font-weight:700;border:1px solid var(--%NS%dt-border);background:var(--%NS%dt-surface-2);color:var(--%NS%dt-text-muted);flex:none}.vr-state-badge.true,.vr-live-pill.on{border-color:var(--%NS%dt-success-border);background:var(--%NS%dt-success-bg);color:var(--%NS%dt-success)}.vr-live-pill.err{border-color:var(--%NS%dt-error-border);background:var(--%NS%dt-error-bg);color:var(--%NS%dt-error)}.vr-state-badge.muted{border-style:dashed;background:var(--%NS%dt-surface)}.vr-port{gap:5px;padding:2px 8px}.vr-port.ready,.vr-port.wiring{border-color:var(--%NS%dt-accent);background:var(--%NS%dt-accent-soft);color:var(--%NS%dt-accent-text)}.vr-port-dot{width:8px;height:8px;border-radius:var(--%NS%dt-radius-pill);background:var(--%NS%dt-accent)}.vr-codegen-pane{flex:1;min-height:0;display:flex;flex-direction:column}.vr-codegen-editor{flex:1;min-height:280px;overflow:hidden;padding:8px 10px;box-sizing:border-box}.vr-right-body{flex:1;min-height:0;overflow-y:auto;padding:var(--%NS%dt-space-3);display:flex;flex-direction:column;gap:12px}.vr-inspector-title{font-size:var(--%NS%dt-font-sm);font-weight:700}.vr-inspector-title mat-icon{color:var(--%NS%dt-accent-text)}.vr-quick-target-row select{flex:1;min-width:0}.vr-node-sub-row{justify-content:space-between;padding:6px 8px 2px 9px}.vr-node-sub{font-family:var(--%NS%dt-code-font);color:var(--%NS%dt-text-muted)}.vr-node-prio-chip{flex:none;padding:1px 6px;border-radius:var(--%NS%dt-radius-pill);border:1px solid var(--%NS%dt-border);background:var(--%NS%dt-surface-2);color:var(--%NS%dt-text-muted);font-family:var(--%NS%dt-code-font);font-weight:700;cursor:pointer}.vr-node-prio-chip.muted{text-decoration:line-through;border-style:dashed}.vr-node-prio-chip:hover{border-color:var(--%NS%dt-accent);color:var(--%NS%dt-accent-text)}.vr-node-ports{justify-content:space-between;padding:6px 8px 8px;gap:8px}.vr-kind-pill,.vr-muted-note,.vr-muted-meta,.vr-q-word{color:var(--%NS%dt-text-muted)}.vr-kind-pill,.vr-q-word{font-weight:600}.vr-choice-chip{background:var(--%NS%dt-surface)}.vr-choice-chip.active{border-color:var(--%NS%dt-accent);background:var(--%NS%dt-accent-soft);color:var(--%NS%dt-accent-text)}.vr-check-row{display:inline-flex;align-items:center;gap:8px;cursor:pointer}
`],encapsulation:2})};export{Lo as ValidationRulesTool};