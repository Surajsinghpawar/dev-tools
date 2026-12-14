import{a as y,i as x,n as N,r as h,t as D$1}from"./chunk-D9ZOjwJR.js";import{t as E}from"./chunk-BYWcM_xj.js";import{_ as re$1,d as fe,f as he$1,g as pe$1,l as de$1,o as P,r as H,s as Y}from"./chunk-D5DjIv6e.js";import{d as st$1}from"./chunk-DA8EDkNL.js";import"./chunk-CmkDl6K1.js";import{n as g,r as p,t as c}from"./chunk-BVbeRR-X.js";import"./chunk-C09FJn09.js";import{t as V}from"./chunk-D2fF0-XO.js";import{t as r}from"./chunk-BM-IeVB4.js";import{t as B}from"./chunk-nPAJwnSO.js";import{$t as nc,A as np,B as Bf,Cn as k,Ct as ZE,En as d,Et as ac,F as ts,Ft as iE,Gt as km,H as DI,Ht as jl,I as $n$1,J as GE,Kt as lE,L as Af,Mt as ep,Nt as gE,Ot as cE,P as tp,Q as IR,U as DR,V as DE,Vt as jf,Wt as kf,Xt as mE,Y as Gf,Yt as le,an as py,bn as wE,bt as Xf,c as f,d as r$1,et as KE,g as Gt,h as Ge$1,ln as rp,lt as Qo$1,mn as sp,on as rE,ot as Of,pt as Sl,rn as op,rt as Nl,tt as Lv,un as sE,ut as RE,v as Ue$1,vt as Wf,wn as l,wt as aE,xt as YE,yn as w}from"./main-A2FFKA4A.js";import{n as _,t as I}from"./chunk-Cs_u1pSi.js";function ue(o){return(o.includes(`.`)&&o.split(`.`).pop()||o).replace(/([a-z])([A-Z])/g,`$1 $2`).replace(/[_-]+/g,` `).replace(/^\w/,e=>e.toUpperCase())}function xt(o,t){if(!(o===void 0||o===``)){if(t===`boolean`)return o===`true`;if(t===`number`||t===`integer`||t===`decimal`){let e=Number(o);return Number.isFinite(e)?e:void 0}return o}}function di(o){return o?o.defaultValue!==void 0?o.defaultValue:o.type===`boolean`?!1:o.type===`number`||o.type===`integer`||o.type===`decimal`?0:o.type===`enum`?o.enumValues?.[0]??``:o.type===`date`?`2026-01-15`:o.type===`datetime`?`2026-01-15T10:30:00Z`:o.type===`time`?`10:30`:o.type===`guid`?``:o.type===`array`?[]:o.type===`object`?{}:``:``}function re(o){let t={};for(let e of o)t[e.id]=di(e);return t}function qi(o,t){let e=t.split(`.`),i=o;for(let n of e){if(!i||typeof i!=`object`||!(n in i))return;i=i[n]}return i}function ci(o){let t=[],e=(i,n)=>{let a=n?`${n}.${i.name}`:i.name;if(i.type===`object`&&i.children.length>0){for(let d of i.children)e(d,i.id===o.root.id?``:a);return}let r=`string`,u=(i.format||``).toLowerCase();i.enumValues&&i.enumValues.length>0?r=`enum`:i.type===`boolean`?r=`boolean`:i.type===`integer`?r=`integer`:i.type===`number`?r=u===`decimal`?`decimal`:`number`:i.type===`array`?r=`array`:i.type===`object`?r=`object`:u===`date-time`||u===`datetime`?r=`datetime`:u===`time`?r=`time`:u===`uuid`||u===`guid`?r=`guid`:u===`date`&&(r=`date`),t.push({id:a,name:a,label:ue(i.name),type:r,format:i.format||void 0,required:i.required,enumValues:i.enumValues?.length?[...i.enumValues]:void 0,defaultValue:xt(i.defaultValue,r),description:i.description})};return e(o.root,``),t}function Le(o){let e=ci(re$1(o).doc);if(e.length===0)throw new Error(`No leaf properties found to turn into form fields.`);let i=re(e);try{let n=JSON.parse(o);if(n&&typeof n==`object`&&!Array.isArray(n)&&!(`properties`in n)&&!(`$schema`in n))for(let a of e){let r=qi(n,a.id);r!==void 0&&(i[a.id]=r)}}catch{}return{fields:e,testValues:i}}function Bi(o){if(o.enumValues&&o.enumValues.length>0)return`enum`;if(o.isArray)return`array`;let t=(o.type||``).toUpperCase();return/BOOL|^BIT$/.test(t)?`boolean`:/\b(?:BIGINT|SMALLINT|TINYINT|INTEGER|INT|SERIAL|BIGSERIAL)\b/.test(t)?`integer`:/\b(?:DECIMAL|NUMERIC|MONEY|FLOAT|DOUBLE|REAL|NUMBER)\b/.test(t)?`number`:/\b(?:DATETIME|DATETIME2|DATETIMEOFFSET|TIMESTAMP|TIMESTAMPTZ)\b/.test(t)?`datetime`:/\bTIME\b/.test(t)?`time`:/\bDATE\b/.test(t)?`date`:/\b(?:UNIQUEIDENTIFIER|UUID|GUID)\b/.test(t)?`guid`:/\b(?:JSON|JSONB)\b/.test(t)?`object`:`string`}function Pi(o,t){if(o===void 0||o===``)return;let e=o.trim().replace(/^['"]|['"]$/g,``);if(!/^(NULL|NOW\(\)|CURRENT_TIMESTAMP|GETDATE\(\)|SYSUTCDATETIME\(\))$/i.test(e))return xt(e,t)}function de(o,t,e=`{`,i=`}`){if(t<0||o[t]!==e)return null;let n=0,a=null,r=!1,u=!1;for(let d=t;d<o.length;d++){let p=o[d],y=o[d+1]??``;if(r){p===`
`&&(r=!1);continue}if(u){p===`*`&&y===`/`&&(u=!1,d++);continue}if(a){if(p===`\\`){d++;continue}p===a&&(a=null);continue}if(p===`/`&&y===`/`){r=!0,d++;continue}if(p===`/`&&y===`*`){u=!0,d++;continue}if(p===`"`||p===`'`||p==="`"){a=p;continue}if(p===e)n++;else if(p===i&&(n--,n===0))return{body:o.slice(t+1,d),endIdx:d}}return null}function Ue(o,t,e=!1){let i=[],n=0,a=0,r=0,u=0,d=null,p=!1,y=!1,C=0;for(let g=0;g<o.length;g++){let w=o[g],k=o[g+1]??``;if(p){w===`
`&&(p=!1,t.includes(`
`)&&n===0&&a===0&&r===0&&u===0&&(i.push(o.slice(C,g)),C=g+1));continue}if(y){w===`*`&&k===`/`&&(y=!1,g++);continue}if(d){if(w===`\\`){g++;continue}w===d&&(d=null);continue}if(w===`/`&&k===`/`){p=!0,g++;continue}if(w===`/`&&k===`*`){y=!0,g++;continue}if(w===`"`||w===`'`||w==="`"){d=w;continue}if(w===`{`)n++;else if(w===`}`){if(e&&n===0)break;n=Math.max(0,n-1)}else w===`[`?a++:w===`]`?a=Math.max(0,a-1):w===`(`?r++:w===`)`?r=Math.max(0,r-1):w===`<`?u++:w===`>`&&o[g-1]!==`=`&&(u=Math.max(0,u-1));n===0&&a===0&&r===0&&u===0&&t.includes(w)&&(i.push(o.slice(C,g)),C=g+1)}let _=o.slice(C);return _.trim()&&i.push(_),i}function me(o){let t=[],e=``,i=null;for(let n=0;n<o.length;n++){let a=o[n],r=o[n+1]??``;if(i){if(a===`\\`){e+=a+r,n++;continue}a===i&&(i=null),e+=a;continue}if(a===`"`||a===`'`||a==="`"){i=a,e+=a;continue}if(a===`/`&&r===`/`){let u=o.indexOf(`
`,n+2),d=u===-1?o.length:u,p=o.slice(n+2,d).trim();p&&t.push(p),n=d-1;continue}if(a===`/`&&r===`*`){let u=o.indexOf(`*/`,n+2),d=u===-1?o.length:u,p=o.slice(n+2,d).replace(/^\s*\*\s?/gm,``).trim();p&&t.push(p),n=u===-1?o.length:u+1;continue}e+=a}return{clean:e.trim(),comment:t.length?t.join(` `).trim():void 0}}function vt(o){let t=Ue(o,[`|`]).map(n=>n.trim()).filter(Boolean),e=!1,i=[];for(let n of t)/^(null|undefined|None|nil|void)$/i.test(n)?e=!0:i.push(n);return{parts:i,nullable:e}}function ht(o){let t=o.trim().replace(/!+$/,``),e=!1,i=!1;t.endsWith(`?`)&&(i=!0,t=t.slice(0,-1).trim()),t.startsWith(`readonly `)&&(t=t.slice(9).trim());let n=/^(?:Nullable|Optional|std::optional)<\s*(.+)\s*>$/i.exec(t);if(n&&(i=!0,t=n[1].trim()),t.startsWith(`*`)&&(i=!0,t=t.slice(1).trim()),t.endsWith(`[]`))e=!0,t=t.slice(0,-2).trim();else if(t.startsWith(`[]`)&&t.length>2)e=!0,t=t.slice(2).trim();else if(t.startsWith(`[`)&&t.endsWith(`]`))e=!0,t=t.slice(1,-1).trim().replace(/!+$/,``);else{let a=/^(?:Array|ReadonlyArray|List|IList|IEnumerable|ICollection|IReadOnlyList|IReadOnlyCollection|HashSet|Set|Collection)\s*<\s*(.+)\s*>$/i.exec(t),r=/^(?:list|Sequence|Iterable|FrozenSet|set)\s*\[\s*(.+)\s*\]$/i.exec(t);a?(e=!0,t=a[1].trim()):r&&(e=!0,t=r[1].trim())}return t.startsWith(`(`)&&t.endsWith(`)`)&&(t=t.slice(1,-1).trim()),t=t.replace(/!+$/,``),t.endsWith(`?`)&&(i=!0,t=t.slice(0,-1).trim()),{elementType:t,isArray:e,isNullableWrapper:i}}function ui(o){let e=o.trim().replace(/^.*\./,``).toLowerCase();return/^(bool|boolean)$/.test(e)?`boolean`:/^(int|int16|int32|int64|integer|long|short|byte|sbyte|uint|uint32|uint64|ulong|ushort|bigint|biginteger|smallint)$/.test(e)?`integer`:/^(number|float|float32|float64|double|decimal|bigdecimal|numeric)$/.test(e)?`number`:/^(datetime|datetimeoffset|localdatetime|offsetdatetime|zoneddatetime|instant|timestamp|timestamptz)$/.test(e)?`datetime`:/^(time|timeonly|localtime)$/.test(e)?`time`:/^(date|dateonly|localdate)$/.test(e)?`date`:/^(uuid|guid)$/.test(e)?`guid`:/^(object|record|dict|map)$/.test(e)?`object`:`string`}function Ui(o,t){if(t)return t;let e=o.toLowerCase();if(e.includes(`email`))return`email`;if(/(website|avatar|homepage|callback|redirect).*url|\burl\b/.test(e))return`url`}function Ct(o){if(o.length<2)return;let t=[];for(let e of o){let i=/^(['"])(.*)\1$/.exec(e.trim());if(!i)return;t.push(i[2])}return t}function Pe(o,t,e,i,n,a){return{id:o,name:o,label:ue(t),type:i,format:Ui(t,i===`date`?`date`:e.formatHint),required:!e.optional&&!e.nullable,enumValues:n?.length?[...n]:void 0,defaultValue:xt(e.defaultValue,i),description:a??e.description}}function pe(o){let t=Array.from(o.values()).filter(d=>d.kind===`object`&&d.props.length>0);if(t.length===0)throw new Error(`No properties or fields found in the pasted class or interface.`);let e=/* @__PURE__ */ new Set;for(let d of t)for(let p of d.props){let{parts:y}=vt(p.rawType);for(let C of y){let{elementType:_}=ht(C);_&&_!==d.name&&o.has(_)&&e.add(_)}}let i=t.find(d=>d.name===`Root`)??t.find(d=>!e.has(d.name))??t[0],n=[],a=/* @__PURE__ */ new Set,r=d=>{a.has(d.id)||(a.add(d.id),n.push(d))},u=(d,p,y,C)=>{for(let _ of d.props){let g=p?`${p}.${_.name}`:_.name,{parts:w,nullable:k$1}=vt(_.rawType),v=_.enumValues??Ct(w),E=ht(w[0]??_.rawType),B=_.nullable||k$1||E.isNullableWrapper,S=l(k({},_),{nullable:B});if(v&&v.length>0){r(Pe(g,_.name,S,`enum`,v));continue}let F=!!(_.isArray||E.isArray),q=o.get(E.elementType);if(q?.kind===`enum`){r(Pe(g,_.name,S,F?`array`:`enum`,F?void 0:q.enumValues,F?`${E.elementType}[]`:_.description));continue}if(q?.kind===`object`&&q.props.length>0&&!y.has(q.name)&&C<3){let V=new Set(y);V.add(q.name),F?(r(Pe(g,_.name,S,`array`,void 0,_.description??`${E.elementType}[]`)),u(q,`${g}[*]`,V,C+1)):u(q,g,V,C+1);continue}if(F){r(Pe(g,_.name,S,`array`,void 0,_.description??_.rawType.trim()));continue}let Y=ui(E.elementType);r(Pe(g,_.name,S,Y))}};if(u(i,``,/* @__PURE__ */ new Set([i.name]),0),n.length===0)throw new Error(`Could not extract any fields from the pasted model.`);return n}function bt(o,t,e){let i=[],n=Ue(o,[`;`,`,`,`
`]);for(let a of n){let{clean:r,comment:u}=me(a);if(!r||/^(?:index\s*:|\[.*\]:)/.test(r)||/^[A-Za-z_$][\w$]*\s*(?:<[^>]+>)?\s*\([^)]*\)\s*(?::|\{)/.test(r))continue;let d=r.replace(/(?:@\w+(?:\([^)]*\))?\s*)+/g,``).replace(/^(?:public|private|protected|readonly|override|static|declare|abstract)\s+/g,``).trim(),p=/^([A-Za-z_$][\w$]*|['"][^'"]+['"])\s*(\?)?\s*(?:!)?\s*:\s*([\s\S]+)$/.exec(d);if(!p)continue;let y=p[1].replace(/^['"]|['"]$/g,``),C=!!p[2],_=p[3].trim(),g,w=ji(_);if(w!==-1&&_[w+1]!==`>`&&(g=_.slice(w+1).trim(),_=_.slice(0,w).trim()),_.startsWith(`{`)&&_.endsWith(`}`)){let v=`${e}_${y}`,T=bt(_.slice(1,-1),t,v);T.length>0&&(t.set(v,{kind:`object`,name:v,props:T}),_=v)}let k=/@IsEmail\b/i.test(r)?`email`:/@IsUrl\b/i.test(r)?`url`:void 0;i.push({name:y,rawType:_,optional:C,nullable:!1,defaultValue:g?.replace(/^['"]|['"]$/g,``),description:u,formatHint:k})}return i}function ji(o){let t=0,e=null;for(let i=0;i<o.length;i++){let n=o[i];if(e){if(n===`\\`){i++;continue}n===e&&(e=null);continue}if(n===`"`||n===`'`||n==="`"){e=n;continue}if(n===`{`||n===`(`||n===`[`||n===`<`)t++;else if(n===`}`||n===`)`||n===`]`||n===`>`&&o[i-1]!==`=`)t=Math.max(0,t-1);else if(n===`=`&&o[i+1]!==`>`&&t===0)return i}return-1}function Hi(o){let t=/* @__PURE__ */ new Map,e=/\b(?:export\s+)?(?:const\s+)?enum\s+([A-Za-z_$][\w$]*)\s*\{/g,i;for(;(i=e.exec(o))!==null;){let d=de(o,i.index+i[0].length-1);if(!d)continue;let p=d.body.split(`,`).map(y=>me(y).clean).filter(Boolean).map(y=>{let C=y.indexOf(`=`);return(C!==-1?y.slice(C+1):y).trim().replace(/^['"]|['"]$/g,``)}).filter(Boolean);p.length&&t.set(i[1],{kind:`enum`,name:i[1],props:[],enumValues:p})}let n=/\b(?:export\s+)?type\s+([A-Za-z_$][\w$]*)\s*(?:<[^>]+>)?\s*=\s*([^;{}\n]+)/g,a;for(;(a=n.exec(o))!==null;){let p=Ct(Ue(a[2],[`|`]).map(y=>y.trim()).filter(Boolean));p&&t.set(a[1],{kind:`enum`,name:a[1],props:[],enumValues:p})}let r=/\b(?:export\s+)?(?:abstract\s+)?(?:declare\s+)?(?:interface|class|type)\s+([A-Za-z_$][\w$]*)(?:\s*<[^>]+>)?(?:\s+extends\s+[^{=]+|\s+implements\s+[^{]+|\s*=\s*)?\s*\{/g,u;for(;(u=r.exec(o))!==null;){let d=u[1],y=de(o,u.index+u[0].length-1);if(!y)continue;let C=bt(y.body,t,d),_=/\bconstructor\s*\(/.exec(y.body);if(_){let g=_.index+_[0].length-1,w=de(y.body,g,`(`,`)`);if(w){let k=bt(w.body,t,d);for(let v of k)C.some(T=>T.name===v.name)||C.push(v)}}C.length>0&&t.set(d,{kind:`object`,name:d,props:C}),r.lastIndex=y.endIdx+1}return t}function ri(o){let t=/* @__PURE__ */ new Map,e=/\b(?:public|internal|private|protected)?\s*enum\s+([A-Za-z_]\w*)\s*(?::\s*\w+\s*)?\{/g,i;for(;(i=e.exec(o))!==null;){let d=de(o,i.index+i[0].length-1);if(!d)continue;let p=d.body.split(`,`).map(y=>me(y).clean.split(`=`)[0].trim()).filter(Boolean);p.length&&t.set(i[1],{kind:`enum`,name:i[1],props:[],enumValues:p})}let n=/\b(?:public|internal|private|protected)?\s*(?:sealed\s+|partial\s+|readonly\s+)?(?:record(?:\s+struct|\s+class)?|class)\s+([A-Za-z_]\w*)(?:<[^>]+>)?\s*\(/g,a;for(;(a=n.exec(o))!==null;){let p=de(o,a.index+a[0].length-1,`(`,`)`);if(!p)continue;let y=fi(p.body);y.length>0&&t.set(a[1],{kind:`object`,name:a[1],props:y})}let r=/\b(?:public|internal|private|protected|file)?\s*(?:sealed\s+|abstract\s+|partial\s+|static\s+|readonly\s+)*(?:class|record(?:\s+struct|\s+class)?|struct)\s+([A-Za-z_]\w*)(?:<[^>]+>)?(?:\s*:\s*[^{]+)?\s*\{/g,u;for(;(u=r.exec(o))!==null;){let d=u[1],p=de(o,u.index+u[0].length-1);if(!p)continue;let y=t.get(d)?.props??[],C=Wi(p.body),_=[...y];for(let g of C)_.some(w=>w.name===g.name)||_.push(g);_.length>0&&t.set(d,{kind:`object`,name:d,props:_}),r.lastIndex=p.endIdx+1}return t}function Wi(o){let t=[],e=o.replace(/\r\n?/g,`
`).split(`
`),i=[];for(let n of e){let{clean:a,comment:r}=me(n);if(!a)continue;let u=a;for(;u.startsWith(`[`);){let y=u.indexOf(`]`);if(y===-1)break;i.push(u.slice(1,y)),u=u.slice(y+1).trim()}if(!u)continue;if(u.split(`=`)[0].includes(`(`)||/^(?:return|if|for|while|switch|get|set)\b/.test(u)){i=[];continue}let p=/^(?:(?:public|internal|private|protected|required|virtual|override|readonly|new|static)\s+)*([A-Za-z_][A-Za-z0-9_<>\[\]?,.\s]*?)\s+([A-Za-z_]\w*)\s*(?:\{[^}]*\}(?:\s*=\s*([^;]+);)?|\s*(?:=\s*([^;]+))?;)/.exec(u);if(p){let y=p[1].trim(),C=p[2],_=i.join(` `),w=!(/\bRequired\b/.test(_)||/\brequired\b/.test(u.split(y)[0]??``))&&y.endsWith(`?`),k=/JsonPropertyName\s*\(\s*"([^"]+)"/.exec(_)?.[1],v=(p[3]??p[4])?.trim(),T=v&&!/^(string\.Empty|new\b|default\b|null\b)/i.test(v)?v.replace(/^['"]|['"]$/g,``).replace(/[mfdsul]+$/i,``):void 0;t.push({name:k??C,rawType:y,optional:!1,nullable:w,defaultValue:T,description:r,formatHint:/\bEmailAddress\b/.test(_)?`email`:/\bUrl\b/.test(_)?`url`:void 0})}i=[]}return t}function fi(o){let t=[],e=Ue(o,[`,`]);for(let i of e){let{clean:n,comment:a}=me(i);if(!n)continue;let u=n.replace(/\[[^\]]+\]\s*/g,``).replace(/(?:@\w+(?:\([^)]*\))?\s*)+/g,``).replace(/^(?:val|var|readonly)\s+/,``).trim().split(`=`),d=u[0].trim(),p=u[1]?.trim().replace(/^['"]|['"]$/g,``),y=/^([A-Za-z_][A-Za-z0-9_<>\[\]?,.\s]*?)\s+([A-Za-z_]\w*)$/.exec(d);if(!y)continue;let C=y[1].trim(),_=C.endsWith(`?`)||/@Nullable\b/.test(n),g=/@Email\b|EmailAddress/i.test(n)?`email`:void 0;t.push({name:y[2],rawType:C,optional:!1,nullable:_,defaultValue:p,description:a,formatHint:g})}return t}function li(o){let t=/* @__PURE__ */ new Map,e=/\b(?:public|protected|private)?\s*enum\s+([A-Za-z_]\w*)\s*\{/g,i;for(;(i=e.exec(o))!==null;){let d=de(o,i.index+i[0].length-1);if(!d)continue;let y=(d.body.split(`;`)[0]??``).split(`,`).map(C=>me(C).clean.split(`(`)[0].trim()).filter(Boolean);y.length&&t.set(i[1],{kind:`enum`,name:i[1],props:[],enumValues:y})}let n=/\b(?:public|protected|private)?\s*record\s+([A-Za-z_]\w*)(?:<[^>]+>)?\s*\(/g,a;for(;(a=n.exec(o))!==null;){let p=de(o,a.index+a[0].length-1,`(`,`)`);if(!p)continue;let y=fi(p.body);y.length>0&&t.set(a[1],{kind:`object`,name:a[1],props:y})}let r=/\b(?:public|protected|private)?\s*(?:static\s+|final\s+|abstract\s+)*(?:class|interface|record)\s+([A-Za-z_]\w*)(?:<[^>]+>)?(?:\s*\([^)]*\))?(?:\s+(?:extends|implements)\s+[^{]+)?\s*\{/g,u;for(;(u=r.exec(o))!==null;){let d=u[1],p=de(o,u.index+u[0].length-1);if(!p)continue;let y=t.get(d)?.props??[],C=Gi(p.body),_=[...y];for(let g of C)_.some(w=>w.name===g.name)||_.push(g);_.length>0&&t.set(d,{kind:`object`,name:d,props:_}),r.lastIndex=p.endIdx+1}return t}function Gi(o){let t=[],e=o.replace(/\r\n?/g,`
`).split(`
`),i=[];for(let n of e){let{clean:a,comment:r}=me(n);if(!a)continue;let u=a;for(;u.startsWith(`@`);){let y=/^@([A-Za-z_]\w*(?:\s*\([^)]*\))?)\s*/.exec(u);if(!y)break;i.push(y[1]),u=u.slice(y[0].length).trim()}if(!u)continue;if(/\b(?:class|interface|enum|record)\b/.test(u)){i=[];continue}if(u.split(`=`)[0].includes(`(`)||u.startsWith(`{`)||u.startsWith(`}`)){i=[];continue}let p=/^(?:(?:private|protected|public|static|final|transient|volatile)\s+)*([A-Za-z_][A-Za-z0-9_<>\[\],.\s?]*?)\s+([A-Za-z_]\w*)\s*(?:=\s*([^;]+))?;/.exec(u);if(p){let y=p[1].trim(),C=p[2],_=i.join(` `),w=!/\b(?:NotNull|NotBlank|NotEmpty|NonNull)\b/.test(_)&&/\bNullable\b/.test(_),k=/JsonProperty\s*\(\s*"([^"]+)"/.exec(_)?.[1],v=p[3]?.trim(),T=v&&!/^(null|List\.of|Set\.of|new\b|Collections\.)/i.test(v)?v.replace(/^['"]|['"]$/g,``).replace(/[fFdDlL]+$/,``):void 0;t.push({name:k??C,rawType:y,optional:!1,nullable:w,defaultValue:T,description:r,formatHint:/\bEmail\b/.test(_)?`email`:/\bURL\b/.test(_)?`url`:void 0})}i=[]}return t}function Ki(o){let t=/* @__PURE__ */ new Map,e=/\btype\s+([A-Za-z_]\w*)\s+struct\s*\{/g,i;for(;(i=e.exec(o))!==null;){let n=de(o,i.index+i[0].length-1);if(!n)continue;let a=[];for(let r of n.body.split(/\r?\n/)){let{clean:u,comment:d}=me(r);if(!u)continue;let p=/^([A-Za-z_]\w*)\s+(\*?\[\][A-Za-z0-9_.*\[\]]+|\*?[A-Za-z0-9_.*\[\]]+)(?:\s+`([^`]*)`)?/.exec(u);if(!p)continue;let y=p[3]??``,C=/json:"([^"]+)"/.exec(y)?.[1];if(C===`-`)continue;let _=C?C.split(`,`):[],g=(_[0]&&_[0]!==`omitempty`?_[0]:p[1]).trim(),w=p[2].trim();a.push({name:g,rawType:w,optional:_.includes(`omitempty`),nullable:w.startsWith(`*`),description:d})}a.length>0&&t.set(i[1],{kind:`object`,name:i[1],props:a}),e.lastIndex=n.endIdx+1}return t}function Ji(o){let t=/* @__PURE__ */ new Map,e=o.replace(/\r\n?/g,`
`).split(`
`),i=null,n=()=>{i&&(i.props.length>0||(i.enumValues?.length??0)>0)&&t.set(i.name,i),i=null};for(let a of e){let r=/^class\s+([A-Za-z_]\w*)\s*(?:\(([^)]*)\))?\s*:/.exec(a.trim());if(r&&!a.startsWith(` `)&&!a.startsWith(`	`)){n();let v=r[2]??``;i=/\bEnum\b/.test(v)?{kind:`enum`,name:r[1],props:[],enumValues:[]}:{kind:`object`,name:r[1],props:[]};continue}if(!i)continue;let u=a.trim();if(!u||u.startsWith(`#`)||u.startsWith(`def `)||u.startsWith(`@`))continue;if(i.kind===`enum`){let v=/^[A-Za-z_]\w*\s*=\s*(['"]?)([^'"#\n]+)\1/.exec(u);v&&i.enumValues?.push(v[2].trim());continue}let d=/^([a-zA-Z_]\w*)\s*:\s*([^=#]+?)(?:\s*=\s*([^#]+))?(?:\s*#\s*(.*))?$/.exec(u);if(!d)continue;let p=d[2].trim(),y=!1,C=/^Optional\s*\[\s*(.+)\s*\]$/.exec(p);C&&(y=!0,p=C[1].trim());let _,g=/^Literal\s*\[\s*(.+)\s*\]$/.exec(p);g&&(_=g[1].split(`,`).map(v=>v.trim().replace(/^['"]|['"]$/g,``)).filter(Boolean));let w=d[3]?.trim();w&&/\bNone\b/.test(w)&&(y=!0);let k=w&&!/^(None|Field\(|default_factory)/.test(w)?w.replace(/^['"]|['"]$/g,``):void 0;i.props.push({name:d[1],rawType:p,optional:y,nullable:!1,enumValues:_,defaultValue:k,description:d[4]?.trim()})}return n(),t}function zi(o){let t=/* @__PURE__ */ new Map,e=/\b(?:type|input|interface|enum)\s+([A-Za-z_]\w*)(?:\s+implements\s+[^{]+)?\s*\{/g,i;for(;(i=e.exec(o))!==null;){let n=i[0].trim().split(/\s+/)[0],a=i[1],r=de(o,i.index+i[0].length-1);if(r){if(n===`enum`){let u=r.body.split(/[\r\n,]+/).map(d=>d.replace(/#.*$/,``).trim()).filter(Boolean);u.length&&t.set(a,{kind:`enum`,name:a,props:[],enumValues:u})}else{let u=[];for(let d of r.body.split(/\r?\n/)){let p=d.replace(/#.*$/,``).trim();if(!p)continue;let y=/^([A-Za-z_]\w*)(?:\([^)]*\))?\s*:\s*([^\s=]+)(?:\s*=\s*(.+))?$/.exec(p);if(!y)continue;let C=y[2].trim(),_=C.endsWith(`!`);u.push({name:y[1],rawType:C===`ID!`||C===`ID`?`string`:C,optional:!_,nullable:!_,defaultValue:y[3]?.trim().replace(/^['"]|['"]$/g,``)})}u.length>0&&t.set(a,{kind:`object`,name:a,props:u})}e.lastIndex=r.endIdx+1}}return t}function Yi(o){let t=/* @__PURE__ */ new Map,e=/\b(?:model|enum)\s+([A-Za-z_]\w*)\s*\{/g,i;for(;(i=e.exec(o))!==null;){let n=i[0].trim().startsWith(`enum`),a=i[1],r=de(o,i.index+i[0].length-1);if(r){if(n){let u=r.body.split(/\r?\n/).map(d=>d.replace(/\/\/.*$/,``).trim()).filter(Boolean);u.length&&t.set(a,{kind:`enum`,name:a,props:[],enumValues:u})}else{let u=[];for(let d of r.body.split(/\r?\n/)){let p=me(d).clean;if(!p||p.startsWith(`@@`))continue;let y=/^([A-Za-z_]\w*)\s+([A-Za-z_]\w*(?:\[\]|\?)?)(?:\s+(.*))?$/.exec(p);if(!y)continue;let C=y[2].trim(),_=y[3]??``;_.includes(`@relation`);let g=/@default\(([^)]+)\)/.exec(_)?.[1],w=g&&!/^(autoincrement|uuid|cuid|now)\(/i.test(g)?g.replace(/^['"]|['"]$/g,``):void 0;u.push({name:y[1],rawType:C.replace(/\bDateTime\b/,`Date`).replace(/\bJson\b/,`string`),optional:C.endsWith(`?`),nullable:!1,defaultValue:w})}u.length>0&&t.set(a,{kind:`object`,name:a,props:u})}e.lastIndex=r.endIdx+1}}return t}function Qi(o){let t=/* @__PURE__ */ new Map,e=/(?:(?:export\s+)?(?:const|let)\s+([A-Za-z_$][\w$]*)\s*=\s*)?z\.object\s*\(\s*\{/g,i=0,n;for(;(n=e.exec(o))!==null;){i++;let a=n[1]||(i===1?`Root`:`Model${i}`),r=de(o,n.index+n[0].length-1);if(!r)continue;let u=[];for(let d of Ue(r.body,[`,`,`
`])){let{clean:p,comment:y}=me(d);if(!p)continue;let C=/^([A-Za-z_$][\w$]*|['"][^'"]+['"])\s*:\s*([\s\S]+)$/.exec(p);if(!C)continue;let _=C[1].replace(/^['"]|['"]$/g,``),g=C[2].trim(),w=/\.optional\(\)|\.nullish\(\)/.test(g),k=/\.nullable\(\)/.test(g),v=`string`,T;/z\.enum\s*\(\s*\[([^\]]+)\]/.test(g)?(T=/z\.enum\s*\(\s*\[([^\]]+)\]/.exec(g)[1].split(`,`).map(S=>S.trim().replace(/^['"]|['"]$/g,``)).filter(Boolean),v=`enum`):/z\.array\s*\(/.test(g)||/\.array\(\)/.test(g)?v=`unknown[]`:/z\.boolean\s*\(/.test(g)?v=`boolean`:/z\.number\s*\([^)]*\).*\.int\(\)/.test(g)?v=`integer`:/z\.number\s*\(/.test(g)?v=`number`:(/z\.date\s*\(/.test(g)||/\.datetime\(\)/.test(g))&&(v=`date`);let E=/\.default\s*\(([^)]+)\)/.exec(g);u.push({name:_,rawType:v,optional:w,nullable:k,enumValues:T,defaultValue:E?E[1].trim().replace(/^['"]|['"]$/g,``):void 0,description:y,formatHint:/\.email\(\)/.test(g)?`email`:/\.url\(\)/.test(g)?`url`:void 0})}u.length>0&&t.set(a,{kind:`object`,name:a,props:u}),e.lastIndex=r.endIdx+1}return t}function si(o){let t=o.components?.schemas??o.definitions;if(!t||typeof t!=`object`||Array.isArray(t))return null;let e=t,i=Object.keys(e).filter(u=>e[u]&&typeof e[u]==`object`);if(!i.length)return null;let a=e[i.find(u=>/^(Root|Order|Request|Create|Payload)/i.test(u))??i[0]];return JSON.stringify(l(k({$schema:`https://json-schema.org/draft/2020-12/schema`},a),{$defs:e})).replace(/#\/components\/schemas\//g,`#/$defs/`)}function Xi(o){let t=p(o),e=c(o,t);if(e.length===0||e[0].length<2)return null;let i=e[0].map(r=>r.trim()).filter(Boolean);if(i.length<2||i.some(r=>r.includes(`{`)||r.includes(`;`)))return null;let n=e[1]??[],a=i.map((r,u)=>{let d=r.replace(/\s+/g,`_`),p=n[u],y=p!==void 0?g(p):void 0,C=`string`;return typeof y==`boolean`?C=`boolean`:typeof y==`number`?C=Number.isInteger(y)?`integer`:`number`:typeof y==`string`&&/^\d{4}-\d{2}-\d{2}/.test(y)&&(C=`date`),{id:d,name:d,label:ue(r),type:C,required:!0,defaultValue:y??void 0}});return{fields:a,testValues:re(a)}}var Zi=/^(?:string|str|text|varchar|char|uuid|guid|email|url|number|num|float|float32|float64|double|decimal|bigdecimal|numeric|int|int16|int32|int64|integer|long|short|byte|bigint|biginteger|bool|boolean|date|datetime|datetimeoffset|dateonly|localdate|localdatetime|instant|timestamp|time|any|unknown|object|[\w$.]+\[\]|Array<.+>|List<.+>|list\[.+\]|Optional<.+>|Nullable<.+>|(?:string|number|boolean|Date)\s*\|\s*(?:null|undefined)|['"][^'"]+['"](?:\s*\|\s*['"][^'"]+['"])+)$/i;function en(o){let t=o.replace(/\r\n?/g,`
`).split(`
`).map(n=>n.trim().replace(/[;,]+$/,``).trim()).filter(n=>n&&!n.startsWith(`//`)&&!n.startsWith(`#`)&&!n.startsWith(`/*`));if(!t.length)return null;let e=[],i=/* @__PURE__ */ new Set;for(let n of t){let a=/^([A-Za-z_$][\w$.-]*)\s*(\?)?\s*:\s*(.+)$/.exec(n);if(a){let r=a[3].trim();if(!Zi.test(r))return null;let u=a[1];if(i.has(u))continue;i.add(u);let{parts:d,nullable:p}=vt(r),y=Ct(d),C=ht(d[0]??r),_=y?`enum`:C.isArray?`array`:ui(C.elementType);e.push({id:u,name:u,label:ue(u),type:_,enumValues:y,required:!a[2]&&!p&&!C.isNullableWrapper});continue}if(/^[A-Za-z_$][\w$.-]*$/.test(n)){if(i.has(n))continue;i.add(n),e.push({id:n,name:n,label:ue(n),type:`string`,required:!0});continue}return null}return e.length?e:null}function tn(o){return/\b(?:export\s+)?interface\s+[A-Za-z_$][\w$]*/.test(o)||/\b(?:export\s+)?type\s+[A-Za-z_$][\w$]*\s*(?:<[^>]+>)?\s*=/.test(o)||/\b(?:export\s+)?class\s+[A-Za-z_$][\w$]*[\s\S]*?:\s*(?:string|number|boolean|Date|Array<|Record<|[A-Za-z_$]\w*\[\])/.test(o)}function nn(o){return/\{\s*get\s*;/.test(o)||/\bnamespace\s+[A-Za-z_][\w.]*\s*[;{]/.test(o)||/\busing\s+System\b/.test(o)||/\[(?:Required|EmailAddress|StringLength|MaxLength|MinLength|Range|Phone|Url|JsonPropertyName)\b/.test(o)||/\b(?:public|internal)\s+(?:sealed\s+|partial\s+)?record\s+[A-Za-z_]\w*\s*\(/.test(o)||/\b(?:class|record|struct)\s+[A-Za-z_]\w*/.test(o)&&/\b(?:decimal|bool|DateTime|DateTimeOffset|Guid|IReadOnlyList<|IEnumerable<|ICollection<|Task<)\b/.test(o)}function on(o){return/^\s*package\s+[A-Za-z_][\w.]*\s*;/m.test(o)||/^\s*import\s+(?:java|jakarta|javax)\./m.test(o)||/@(?:NotNull|NotBlank|NotEmpty|Size|Email|Data|Getter|Setter|Entity|JsonProperty)\b/.test(o)||/\b(?:class|interface|record)\s+[A-Za-z_]\w*/.test(o)&&/\b(?:String|BigDecimal|BigInteger|LocalDate|LocalDateTime|Instant|OffsetDateTime|ArrayList<|List<|Set<|Map<|boolean|double)\b/.test(o)}function et(o){let t=o.trim();if(!t)throw new Error(`Paste TypeScript, C#, Java, SQL DDL, JSON, JSON Schema, YAML, GraphQL, Zod, or CSV first.`);if(/\bCREATE\s+TABLE\b|\bALTER\s+TABLE\b/i.test(t)&&!t.startsWith(`{`)&&!t.startsWith(`[`)){let r=st$1(t).tables.filter(y=>y.columns.length>0);if(r.length===0)throw new Error(`No table columns found in SQL DDL.`);let u=r.length>1,d=[],p=/* @__PURE__ */ new Set;for(let y of r)for(let C of y.columns){let _=u?`${y.name}.${C.name}`:C.name,g=p.has(_)?`${y.name}_${C.name}`:_;p.add(g);let w=Bi(C);d.push({id:g,name:g,label:u?`${ue(y.name)} ${ue(C.name)}`:ue(C.name),type:w,required:!C.nullable&&!C.autoIncrement,enumValues:C.enumValues?.length?[...C.enumValues]:void 0,defaultValue:Pi(C.defaultValue,w),description:C.comment})}return{fields:d,testValues:re(d),sourceKind:`sql-ddl`}}if(t.startsWith(`{`)||t.startsWith(`[`)){try{let r=JSON.parse(t);if(r&&typeof r==`object`&&!Array.isArray(r)){let u=si(r);if((typeof r.openapi==`string`||typeof r.swagger==`string`)&&u){let y=Le(u);return l(k({},y),{sourceKind:`openapi`})}let d=Le(t),p=`properties`in r||`$schema`in r;return l(k({},d),{sourceKind:p?`json-schema`:`json`})}}catch{}let a=Le(t);return l(k({},a),{sourceKind:`json`})}if(/\bz\.object\s*\(/.test(t)){let a=Qi(t);if(a.size>0){let r=pe(a);return{fields:r,testValues:re(r),sourceKind:`zod`}}}if(/^\s*model\s+[A-Za-z_]\w*\s*\{/m.test(t)){let a=Yi(t);if(a.size>0){let r=pe(a);return{fields:r,testValues:re(r),sourceKind:`prisma`}}}if(/\btype\s+[A-Za-z_]\w*\s+struct\s*\{/.test(t)){let a=Ki(t);if(a.size>0){let r=pe(a);return{fields:r,testValues:re(r),sourceKind:`go`}}}if(nn(t)){let a=ri(t);if(a.size>0){let r=pe(a);return{fields:r,testValues:re(r),sourceKind:`csharp`}}}if(on(t)){let a=li(t);if(a.size>0){let r=pe(a);return{fields:r,testValues:re(r),sourceKind:`java`}}}if(/^\s*(?:@dataclass\b|class\s+[A-Za-z_]\w*\s*(?:\([^)]*\))?\s*:)/m.test(t)){let a=Ji(t);if(a.size>0){let r=pe(a);return{fields:r,testValues:re(r),sourceKind:`python`}}}if(tn(t)){let a=Hi(t);if(a.size>0){let r=pe(a);return{fields:r,testValues:re(r),sourceKind:`typescript`}}}if(/^\s*(?:type|input|interface|enum)\s+[A-Za-z_]\w*(?:\s+implements\s+[^{]+)?\s*\{/m.test(t)){let a=zi(t);if(a.size>0){let r=pe(a);return{fields:r,testValues:re(r),sourceKind:`graphql`}}}if(/\b(?:class|record|struct)\s+[A-Za-z_]\w*/.test(t)){let a=ri(t);if(a.size>0){let u=pe(a);return{fields:u,testValues:re(u),sourceKind:`csharp`}}let r=li(t);if(r.size>0){let u=pe(r);return{fields:u,testValues:re(u),sourceKind:`java`}}}let i=en(t);if(i)return{fields:i,testValues:re(i),sourceKind:`field-list`};if(/^[\s-]*[A-Za-z_][\w-]*\s*:/m.test(t)&&!/[{};]/.test(t))try{let a=E(t,2,!1),r=JSON.parse(a);if(r&&typeof r==`object`&&!Array.isArray(r)){let u=si(r);if((typeof r.openapi==`string`||typeof r.swagger==`string`)&&u){let p=Le(u);return l(k({},p),{sourceKind:`openapi`})}let d=Le(a);return l(k({},d),{sourceKind:`yaml`})}}catch{}let n=Xi(t);if(n)return l(k({},n),{sourceKind:`csv`});throw new Error(`Could not parse input. Supported formats: TypeScript interface/class, C# class/record, Java class/record, SQL DDL, JSON/JSON Schema, OpenAPI/YAML, Go, Python, GraphQL, Prisma, Zod, or CSV.`)}var nt=[{value:`equals`,label:`equals (=)`,needsValue:!0},{value:`notEquals`,label:`does not equal (≠)`,needsValue:!0},{value:`in`,label:`is one of (in)`,needsValue:!0,types:[`string`,`enum`,`number`,`integer`,`decimal`,`date`,`datetime`,`time`,`guid`,`array`]},{value:`notIn`,label:`is not one of`,needsValue:!0,types:[`string`,`enum`,`number`,`integer`,`decimal`,`date`,`datetime`,`time`,`guid`,`array`]},{value:`contains`,label:`contains`,needsValue:!0,types:[`string`,`enum`,`guid`,`array`,`object`]},{value:`notContains`,label:`does not contain`,needsValue:!0,types:[`string`,`enum`,`guid`,`array`,`object`]},{value:`startsWith`,label:`starts with`,needsValue:!0,types:[`string`,`enum`,`guid`]},{value:`endsWith`,label:`ends with`,needsValue:!0,types:[`string`,`enum`,`guid`]},{value:`gt`,label:`greater than (>)`,needsValue:!0,types:[`number`,`integer`,`decimal`,`date`,`datetime`,`time`]},{value:`gte`,label:`greater or equal (≥)`,needsValue:!0,types:[`number`,`integer`,`decimal`,`date`,`datetime`,`time`]},{value:`lt`,label:`less than (<)`,needsValue:!0,types:[`number`,`integer`,`decimal`,`date`,`datetime`,`time`]},{value:`lte`,label:`less or equal (≤)`,needsValue:!0,types:[`number`,`integer`,`decimal`,`date`,`datetime`,`time`]},{value:`between`,label:`between (min, max)`,needsValue:!0,types:[`number`,`integer`,`decimal`,`date`,`datetime`,`time`]},{value:`lengthGt`,label:`length greater than`,needsValue:!0,types:[`string`,`guid`,`array`]},{value:`lengthLt`,label:`length less than`,needsValue:!0,types:[`string`,`guid`,`array`]},{value:`isEmpty`,label:`is empty / blank`,needsValue:!1},{value:`isNotEmpty`,label:`is provided / not empty`,needsValue:!1},{value:`isTrue`,label:`is true`,needsValue:!1,types:[`boolean`]},{value:`isFalse`,label:`is false`,needsValue:!1,types:[`boolean`]},{value:`matchesRegex`,label:`matches regex`,needsValue:!0,types:[`string`,`guid`]}];var Se=216;var lt=44;function je(o){let t=nt.find(e=>e.value===o);return t?t.needsValue:!0}function Ve(o){return o?nt.filter(t=>!t.types||t.types.includes(o.type)):nt}function vi(o,t){if(!t)return!0;let e=nt.find(i=>i.value===o);return!e?.types||e.types.includes(t)}function He(o,t,e,i,n=!1){if(e===i)return{ok:!1,reason:`Cannot connect a block to itself.`};let a=o.find(d=>d.id===e),r=o.find(d=>d.id===i);return!a||!r?{ok:!1,reason:`Block not found.`}:t.some(d=>d.fromNodeId===e&&d.toNodeId===i)?{ok:!1,reason:`Wire already exists.`}:a.kind===`condition`&&(r.kind===`group`||r.kind===`effect`)||a.kind===`group`&&(r.kind===`group`||r.kind===`effect`)||a.kind===`effect`&&r.kind===`target`?!n&&y(o,t,e,i,!1)?{ok:!1,reason:`Wiring this connection creates a circular dependency.`}:{ok:!0}:{ok:!1,reason:`Cannot wire ${a.kind} output into ${r.kind} input (expected Condition/Group \u2192 Group/Effect \u2192 Target).`}}var Et=6;var an=512;function ot(o){if(typeof o!=`string`||o.length===0||o.length>an)return!1;let t=!1,e=[];for(let i=0;i<o.length;i++){let n=o[i];if(n===`\\`){i++;continue}if(n===`[`&&!t){t=!0;continue}if(n===`]`&&t){t=!1;continue}if(!t){if(n===`(`){e.push(!1);continue}if(n===`)`){let a=e.pop()??!1,r=o[i+1]??``;if(r===`+`||r===`*`||r===`{`){if(a)return!1;e.length>0&&(e[e.length-1]=!0)}continue}(n===`+`||n===`*`||n===`{`)&&e.length>0&&(e[e.length-1]=!0)}}try{return new RegExp(o),!0}catch{return!1}}function ce(o){if(typeof o==`number`)return Number.isFinite(o)?o:null;if(typeof o!=`string`)return null;let t=o.trim().replace(/[\s\u00A0\u202F']/g,``);if(!t)return null;let e=/^[+-]/.exec(t),i=e?e[0]:``;if(i&&(t=t.slice(1)),!t)return null;let n=t.lastIndexOf(`.`),a=t.lastIndexOf(`,`);if(n!==-1&&a!==-1)a>n?t=t.replace(/\./g,``).replace(`,`,`.`):t=t.replace(/,/g,``);else if(a!==-1)if((t.match(/,/g)||[]).length>1){if(!/^\d{1,3}(,\d{3})+$/.test(t))return null;t=t.replace(/,/g,``)}else/^[1-9]\d{0,2},\d{3}$/.test(t)?t=t.replace(`,`,``):t=t.replace(`,`,`.`);else if(n!==-1&&(t.match(/\./g)||[]).length>1){if(!/^\d{1,3}(\.\d{3})+$/.test(t))return null;t=t.replace(/\./g,``)}if(!/^(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?$/.test(t))return null;let r=Number(i+t);return Number.isFinite(r)?r:null}function at(o){if(o instanceof Date)return Number.isNaN(o.getTime())?null:o.getUTCHours()===0&&o.getUTCMinutes()===0&&o.getUTCSeconds()===0&&o.getUTCMilliseconds()===0&&(o.getHours()!==0||o.getMinutes()!==0)?Date.UTC(o.getUTCFullYear(),o.getUTCMonth(),o.getUTCDate()):Date.UTC(o.getFullYear(),o.getMonth(),o.getDate());if(typeof o!=`string`)return null;let t=o.trim();if(!t)return null;let e=/^(\d{4})-(\d{2})-(\d{2})(?:$|[T\s])/.exec(t);if(!e)return null;let i=Number(e[1]),n=Number(e[2]),a=Number(e[3]);if(n<1||n>12||a<1||a>31)return null;let r=new Date(Date.UTC(i,n-1,a));return r.getUTCFullYear()!==i||r.getUTCMonth()!==n-1||r.getUTCDate()!==a?null:r.getTime()}function hi(o){if(o instanceof Date)return Number.isNaN(o.getTime())?null:o.getTime();if(typeof o!=`string`)return null;let t=o.trim();if(!t)return null;if(/^(\d{4})-(\d{2})-(\d{2})$/.exec(t))return at(t);let i=/^(\d{4})-(\d{2})-(\d{2})(?:T|\s)(\d{2}):(\d{2})(?::(\d{2})(?:\.(\d{1,9}))?)?(Z|[+-]\d{2}:?\d{2})?$/.exec(t);if(!i||at(`${i[1]}-${i[2]}-${i[3]}`)===null)return null;let n=Number(i[4]),a=Number(i[5]),r=Number(i[6]??`0`);if(n>23||a>59||r>59)return null;let u=t.includes(` `)?t.replace(` `,`T`):t,d=Date.parse(u);return Number.isFinite(d)?d:null}function bi(o){if(o instanceof Date)return Number.isNaN(o.getTime())?null:((o.getHours()*60+o.getMinutes())*60+o.getSeconds())*1e3+o.getMilliseconds();if(typeof o!=`string`)return null;let t=o.trim();if(!t)return null;let e=/^(\d{2}):(\d{2})(?::(\d{2})(?:\.(\d{1,3})\d*)?)?$/.exec(t),i=/^(?:\d{4}-\d{2}-\d{2}(?:T|\s))(\d{2}):(\d{2})(?::(\d{2})(?:\.(\d{1,3})\d*)?)?(?:Z|[+-]\d{2}:?\d{2})?$/.exec(t),n=e??i;if(!n)return null;let a=Number(n[1]),r=Number(n[2]),u=Number(n[3]??`0`),d=Number((n[4]??`0`).padEnd(3,`0`));return a>23||r>59||u>59?null:((a*60+r)*60+u)*1e3+d}function rt(o){if(typeof o==`boolean`)return o;if(typeof o==`number`)return o===1?!0:o===0?!1:null;if(typeof o!=`string`)return null;let t=o.trim().toLowerCase();return t===`true`||t===`1`||t===`yes`||t===`on`?!0:t===`false`||t===`0`||t===`no`||t===`off`?!1:null}function xi(o){if(typeof o!=`string`)return null;let t=o.trim().replace(/^[{(\s]+|[})\s]+$/g,``);if(!t)return null;if(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(t))return t.toLowerCase();if(/^[0-9a-f]{32}$/i.test(t)){let e=t.toLowerCase();return`${e.slice(0,8)}-${e.slice(8,12)}-${e.slice(12,16)}-${e.slice(16,20)}-${e.slice(20)}`}return null}function ve(o){if(o==null||o===-1||o===`-1`)return[];if(Array.isArray(o))return o.filter(t=>t!==-1&&t!==`-1`);if(typeof o==`string`){let t=o.trim();if(!t)return[];if(t.startsWith(`[`)&&t.endsWith(`]`))try{let e=JSON.parse(t);if(Array.isArray(e))return e.filter(i=>i!==-1&&i!==`-1`)}catch{}return Vt(t).filter(e=>e!==`-1`)}return[o]}function Vt(o){let t=(o??``).trim();if(!t)return[];if(t.startsWith(`[`)&&t.endsWith(`]`))try{let r=JSON.parse(t);if(Array.isArray(r))return r.map(u=>String(u).trim()).filter(Boolean)}catch{}let e=[],i=``,n=null;for(let r=0;r<t.length;r++){let u=t[r];if((u===`"`||u===`'`)&&t[r-1]!==`\\`){n===u?n=null:n?i+=u:n=u;continue}if(!n&&(u===`,`||u===`;`||u===`|`)){let d=i.trim();d&&e.push(d),i=``;continue}i+=u}let a=i.trim();return a&&e.push(a),e}function Ae(o,t){if(o==null)return!0;if(t===`boolean`)return typeof o==`boolean`?!1:typeof o==`string`?o.trim()===``:typeof o==`number`?!Number.isFinite(o):!1;if(t===`number`||t===`integer`||t===`decimal`)return typeof o==`number`?!Number.isFinite(o):typeof o==`string`?o.trim()===``:!1;if(t===`array`||Array.isArray(o))return ve(o).length===0;if(t===`object`){if(typeof o==`string`)return o.trim()===``||o.trim()===`{}`;if(typeof o==`object`&&!(o instanceof Date))return Object.keys(o).length===0}return o instanceof Date?Number.isNaN(o.getTime()):typeof o==`number`?!Number.isFinite(o):typeof o==`boolean`?!1:typeof o==`string`?o.trim()===``:typeof o==`object`?Object.keys(o).length===0:!1}function it(o,t){return o==null?``:o instanceof Date?Number.isNaN(o.getTime())?``:o.toISOString():t===`array`||Array.isArray(o)?ve(o).map(e=>String(e)).join(`,`):typeof o==`object`?JSON.stringify(o):String(o).trim()}function Te(o,t){return t===`date`?at(o):t===`datetime`?hi(o):t===`time`?bi(o):ce(o)}function tt(o,t,e=!1){let i=t?.type;if(Ae(o,i))return{ok:!1,empty:!0,kind:`string`,val:null};if(i===`date`){let a=at(o);return a!==null?{ok:!0,empty:!1,kind:`number`,val:a}:{ok:!1,empty:!1,kind:`number`,val:null}}if(i===`datetime`){let a=hi(o);return a!==null?{ok:!0,empty:!1,kind:`number`,val:a}:{ok:!1,empty:!1,kind:`number`,val:null}}if(i===`time`){let a=bi(o);return a!==null?{ok:!0,empty:!1,kind:`number`,val:a}:{ok:!1,empty:!1,kind:`number`,val:null}}if(i===`number`||i===`integer`||i===`decimal`){let a=ce(o);return a!==null?{ok:!0,empty:!1,kind:`number`,val:a}:{ok:!1,empty:!1,kind:`number`,val:null}}if(i===`boolean`){let a=rt(o);return a!==null?{ok:!0,empty:!1,kind:`boolean`,val:a}:{ok:!1,empty:!1,kind:`boolean`,val:null}}if(i===`guid`){let a=xi(String(o));return a!==null?{ok:!0,empty:!1,kind:`guid`,val:a}:{ok:!1,empty:!1,kind:`guid`,val:null}}if(i===`enum`){let a=String(o).trim();if(e&&t?.enumValues?.length){let r=t.enumValues.find(u=>u.toLowerCase()===a.toLowerCase());return r!==void 0?{ok:!0,empty:!1,kind:`enum`,val:r.toLowerCase()}:{ok:!1,empty:!1,kind:`enum`,val:null}}return{ok:!0,empty:!1,kind:`enum`,val:a.toLowerCase()}}if(i===`array`){let a=ve(o);return a.length>0?{ok:!0,empty:!1,kind:`array`,val:a.map(r=>String(r).trim().toLowerCase())}:{ok:!1,empty:!0,kind:`array`,val:[]}}if(i===`object`){if(typeof o==`object`&&!Array.isArray(o)&&!(o instanceof Date))return Object.keys(o).length>0?{ok:!0,empty:!1,kind:`object`,val:o}:{ok:!1,empty:!0,kind:`object`,val:null};if(typeof o==`string`)try{let a=JSON.parse(o);if(a&&typeof a==`object`&&!Array.isArray(a))return Object.keys(a).length>0?{ok:!0,empty:!1,kind:`object`,val:a}:{ok:!1,empty:!0,kind:`object`,val:null}}catch{return{ok:!1,empty:!1,kind:`object`,val:null}}return{ok:!1,empty:!1,kind:`object`,val:null}}return{ok:!0,empty:!1,kind:`string`,val:it(o).toLowerCase()}}function he(o){let t=o.match(/^([A-Za-z0-9_$.-]+?)\[(?:\*|\s*)\]\.(.+)$/);return t?{arrayKey:t[1],itemPath:t[2]}:null}function Ee(o,t){if(t in o)return o[t];if(!t.includes(`.`))return;let e=t.split(`.`).filter(Boolean),i=o;for(let n of e){if(!i||typeof i!=`object`||!(n in i))return;i=i[n]}return i}function rn(o){if(Array.isArray(o)&&o.length>=2)return[o[0],o[1]];let t=String(o??``).trim();if(!t)return null;if(t.includes(`..`)){let i=t.split(`..`).map(n=>n.trim()).filter(Boolean);if(i.length>=2)return[i[0],i[1]]}if(/\s+to\s+/i.test(t)){let i=t.split(/\s+to\s+/i).map(n=>n.trim()).filter(Boolean);if(i.length>=2)return[i[0],i[1]]}let e=Vt(t);return e.length>=2?[e[0],e[1]]:null}function ln(o,t,e,i){if(e&&!vi(o.operator,e.type))return{active:!1,reason:`Operator "${o.operator}" is incompatible with ${e.type}`};let n=Ee(t,o.fieldId),a=o.compareMode===`field`&&!!o.compareFieldId,r=a?i??e:e,u=a?Ee(t,o.compareFieldId):o.value??``,d=u instanceof Date?u.toISOString():u==null?``:typeof u==`object`?JSON.stringify(u):String(u),p=e?.label??o.fieldId,y=Ae(n,e?.type),C=y?`<empty>`:n instanceof Date?n.toISOString():Array.isArray(n)?JSON.stringify(n):String(n);switch(o.operator){case`isEmpty`:return{active:y,reason:`${p} = ${C} (${y?`empty`:`filled`})`};case`isNotEmpty`:return{active:!y,reason:`${p} = ${C} (${y?`empty`:`filled`})`};case`isTrue`:{let _=rt(n);return{active:_===!0,reason:`${p} is ${_===!0?`true`:String(n)}`}}case`isFalse`:{let _=rt(n);return{active:_===!1,reason:`${p} is ${_===!1?`false`:String(n)}`}}case`equals`:case`notEquals`:{let _=tt(n,e,!1),g=tt(u,r,!a),w=_.empty&&g.empty,k=!1;if(_.ok&&g.ok)if(_.kind===`array`&&Array.isArray(_.val)&&Array.isArray(g.val)){let T=_.val,E=g.val;k=T.length===E.length&&T.every((B,S)=>B===E[S])}else _.kind===`object`?k=JSON.stringify(_.val)===JSON.stringify(g.val):k=_.val===g.val;return{active:o.operator===`equals`?k:!w&&!k,reason:`${p} (${C}) ${o.operator===`equals`?`==`:`!=`} "${d}"`}}case`in`:case`notIn`:{let g=(Array.isArray(u)?u.map(String):Vt(d)).map(T=>tt(T,r,!a)).filter(T=>T.ok),w=tt(n,e,!1),k=!1;if(w.ok&&g.length>0)if(e?.type===`array`&&Array.isArray(w.val)){let T=w.val,E=g.flatMap(B=>Array.isArray(B.val)?B.val:[String(B.val)]);k=T.some(B=>E.includes(B))}else k=g.some(T=>T.val===w.val);return{active:o.operator===`in`?k:!k,reason:`${p} (${C}) ${o.operator} [${d}]`}}case`contains`:case`notContains`:{if(Ae(u))return{active:!1,reason:`${p} (${C}) ${o.operator} "${d}"`};if(y)return{active:o.operator===`notContains`,reason:`${p} (${C}) ${o.operator} "${d}"`};let _=d.trim().toLowerCase(),g=!1;return e?.type===`array`||Array.isArray(n)?g=ve(n).some(v=>String(v).trim().toLowerCase().includes(_)):e?.type===`object`&&typeof n==`object`&&n!==null?g=Object.keys(n).some(k=>k.toLowerCase()===_)||JSON.stringify(n).toLowerCase().includes(_):g=it(n,e?.type).toLowerCase().includes(_),{active:o.operator===`contains`?g:!g,reason:`${p} (${C}) ${o.operator} "${d}"`}}case`startsWith`:case`endsWith`:{if(y||Ae(u))return{active:!1,reason:`${p} (${C}) ${o.operator} "${d}"`};let _=it(n,e?.type).toLowerCase(),g=d.trim().toLowerCase();return{active:g.length>0&&(o.operator===`startsWith`?_.startsWith(g):_.endsWith(g)),reason:`${p} (${C}) ${o.operator} "${d}"`}}case`gt`:case`gte`:case`lt`:case`lte`:{let _=e?.type===`date`||e?.type===`datetime`||e?.type===`time`?e.type:`number`,g=r?.type===`date`||r?.type===`datetime`||r?.type===`time`?r.type:_,w=Te(n,_),k=Te(u,g);return w===null||k===null?{active:!1,reason:`${p} (${C}) not comparable to "${d}"`}:{active:o.operator===`gt`?w>k:o.operator===`gte`?w>=k:o.operator===`lt`?w<k:w<=k,reason:`${p} (${C}) ${o.operator} ${d}`}}case`between`:{let _=e?.type===`date`||e?.type===`datetime`||e?.type===`time`?e.type:`number`,g=rn(u),w=Te(n,_);if(!g||w===null)return{active:!1,reason:`${p} (${C}) between "${d}"`};let k=Te(g[0],_),v=Te(g[1],_);if(k===null||v===null)return{active:!1,reason:`${p} (${C}) between "${d}"`};return{active:w>=Math.min(k,v)&&w<=Math.max(k,v),reason:`${p} (${C}) between ${g[0]} and ${g[1]}`}}case`lengthGt`:case`lengthLt`:{if(y)return{active:!1,reason:`${p} (${C}) ${o.operator} ${d}`};let _=e?.type===`array`||Array.isArray(n)?ve(n).length:String(n).length,g=ce(u);return g===null?{active:!1,reason:`${p} length not comparable to "${d}"`}:{active:o.operator===`lengthGt`?_>g:_<g,reason:`${p} length (${_}) ${o.operator===`lengthGt`?`>`:`<`} ${g}`}}case`matchesRegex`:return y||!d||!ot(d)?{active:!1,reason:`Invalid or empty regex /${d}/`}:{active:new RegExp(d).test(it(n,e?.type)),reason:`${p} /${d}/`}}}function ye(o,t,e){return(o&&o.trim()?o.trim():t).replace(/\{label\}/g,e.label).replace(/\{value\}/g,e.value??``).replace(/\{otherLabel\}/g,e.otherLabel??``)}function Tt(o,t){return o==null?``:o instanceof Date?Number.isNaN(o.getTime())?``:o.toISOString():t?.type===`array`||Array.isArray(o)?ve(o).join(`, `):typeof o==`object`?JSON.stringify(o):String(o)}function sn(o,t){let e=o??``;if(!t)return e;if(t.type===`boolean`)return rt(e)??!1;if(t.type===`number`||t.type===`integer`||t.type===`decimal`){if(e.trim()===``)return``;let i=ce(e);return i===null?e:t.type===`integer`?Math.trunc(i):i}if(t.type===`guid`)return xi(e)??e.trim();if(t.type===`array`)return ve(e);if(t.type===`object`)try{let i=JSON.parse(e);if(i&&typeof i==`object`&&!Array.isArray(i))return i}catch{return e}return e}function dn(o,t,e,i,n){let a=st(o,e,n);for(let u of a)if(u.condition?.compareMode===`field`&&u.condition.compareFieldId)return i.get(u.condition.compareFieldId)?.label??u.condition.compareFieldId;for(let u of a){let d=u.condition?.fieldId;if(d&&d!==t)return i.get(d)?.label??d}let r=a[0]?.condition?.fieldId;return r?i.get(r)?.label??r:``}function Ce(o,t){let e=o?.type;return e===`date`||e===`datetime`||e===`time`?Te(t,e):ce(t)}function pi(o,t,e,i){let n=o?.type;if(n===`date`||n===`datetime`||n===`time`){let u=Te(t,n),d=Te(e,n);return u===null||d===null?null:i===`min`?u<d:u>d}let a=ce(e);if(a===null)return null;if(n===`string`||n===`guid`){let u=String(t).length;return i===`min`?u<a:u>a}if(n===`array`){let u=ve(t).length;return i===`min`?u<a:u>a}let r=ce(t);return r===null?null:i===`min`?r<a:r>a}function mi(o,t,e,i){let n=o?.type;return n===`string`||n===`guid`?i===`min`?`${t} must be at least ${e} characters.`:`${t} must be at most ${e} characters.`:n===`array`?i===`min`?`${t} must have at least ${e} items.`:`${t} must have at most ${e} items.`:n===`date`||n===`datetime`||n===`time`?i===`min`?`${t} must be on or after ${e}.`:`${t} must be on or before ${e}.`:i===`min`?`${t} must be \u2265 ${e}.`:`${t} must be \u2264 ${e}.`}function _i(o,t,e,i,n,a){let r=k({},t),u={},d={},p=0,y=!1;for(let C=0;C<Et;C++){u={};let _=(E,B)=>{if(u[E])return u[E];if(B.has(E))return{nodeId:E,evaluated:!1,active:!1,inCycle:!0,reason:`Circular dependency detected`};let S=e.get(E);if(!S)return{nodeId:E,evaluated:!1,active:!1,reason:`Missing block`};if(a.has(E)){let V={nodeId:E,evaluated:!1,active:!1,inCycle:!0,reason:`Involved in a cycle`};return u[E]=V,V}let F=new Set(B);F.add(E);let q=n.get(E)??[],Y;if(S.kind===`condition`&&S.condition){let V=i.get(S.condition.fieldId),G=S.condition.compareMode===`field`&&S.condition.compareFieldId?i.get(S.condition.compareFieldId):void 0,H=ln(S.condition,r,V,G);Y={nodeId:E,evaluated:!0,active:H.active,reason:H.reason}}else if(S.kind===`group`&&S.group)if(q.length===0)Y={nodeId:E,evaluated:!1,active:!1,reason:`Connect at least 1 Condition or Group`};else{let V=q.map(O=>_(O,F)),G=S.group.combinator,H=G===`AND`?V.every(O=>O.evaluated&&O.active):V.some(O=>O.evaluated&&O.active),X=S.group.negate?!H:H,Q=V.filter(O=>O.active).length;Y={nodeId:E,evaluated:!0,active:X,reason:`${S.group.negate?`NOT ${G}`:G}: ${Q}/${V.length} inputs true`}}else if(S.kind===`effect`&&S.effect)if(S.effect.enabled===!1)Y={nodeId:E,evaluated:!0,active:!1,reason:`Muted (disabled rule)`};else if(q.length===0)Y={nodeId:E,evaluated:!1,active:!1,reason:`Connect an upstream Condition or Group`};else{let G=q.map(H=>_(H,F)).some(H=>H.evaluated&&H.active);Y={nodeId:E,evaluated:!0,active:G,reason:G?`Fires "${S.effect.effectType}"`:`Condition not met`}}else if(S.kind===`target`&&S.target){let V=q.map(X=>_(X,F)),G=V.some(X=>X.evaluated),H=V.some(X=>X.evaluated&&X.active);Y={nodeId:E,evaluated:G,active:H,reason:q.length===0?`Connect an Effect block`:H?`Rule applied`:`Normal default state`}}else Y={nodeId:E,evaluated:!1,active:!1,reason:`Unconfigured block`};return u[E]=Y,Y};for(let E of o.nodes)_(E.id,/* @__PURE__ */ new Set);d={};for(let E of o.fields)d[E.id]={fieldId:E.id,baseRequired:!!E.required,required:!!E.required,disabled:!1,readonly:!1,hidden:!1,hasValueOverride:!1,customErrors:[],warnings:[],patterns:[],validationErrors:[],structuredErrors:[],activeEffects:[],messages:[],conflict:!1};p=0;let g=/* @__PURE__ */ new Map,w=/* @__PURE__ */ new Map,k$2=k({},t),v=[];for(let E of o.nodes){if(E.kind!==`effect`||!E.effect||E.effect.enabled===!1)continue;let B=u[E.id],S=E.effect.priority??100;B?.active?v.push({node:E,effectType:E.effect.effectType,setValue:E.effect.setValue,message:E.effect.message,onlyIfEmpty:E.effect.onlyIfEmpty,resetOnFalse:E.effect.resetOnFalse,priority:S}):B?.evaluated&&E.effect.elseEffectType&&v.push({node:E,effectType:E.effect.elseEffectType,setValue:E.effect.elseSetValue,message:E.effect.elseMessage,onlyIfEmpty:E.effect.onlyIfEmpty,resetOnFalse:E.effect.resetOnFalse,priority:S})}v.sort((E,B)=>E.priority-B.priority);for(let E of v){let B=E.node,S=o.edges.filter(F=>F.fromNodeId===B.id).map(F=>e.get(F.toNodeId)).filter(F=>!!(F&&F.kind===`target`&&F.target));for(let F of S){let q=F.target.fieldId,Y=i.get(q),V=d[q]??{fieldId:q,baseRequired:!1,required:!1,disabled:!1,readonly:!1,hidden:!1,hasValueOverride:!1,customErrors:[],warnings:[],patterns:[],validationErrors:[],structuredErrors:[],activeEffects:[],messages:[],conflict:!1};d[q]=V;let G=E.effectType,H=E.setValue,X=E.message,Q=dn(B.id,q,e,i,n);if(!V.otherLabel&&Q&&(V.otherLabel=Q),p++,V.activeEffects.includes(G)||V.activeEffects.push(G),G===`required`&&(V.required=!0,X?.trim()&&(V.requiredMessage=X.trim())),G===`optional`&&(V.required=!1,V.requiredMessage=void 0),G===`disabled`&&(V.disabled=!0),G===`readonly`&&(V.readonly=!0),G===`hidden`&&(V.hidden=!0),G===`min`&&H!==void 0&&H.trim()!==``){let I=H.trim(),O=Ce(Y,I),ne=V.minBound!==void 0?Ce(Y,V.minBound):null;if(V.minBound===void 0||O!==null&&(ne===null||O>ne)){V.minBound=I;let oe=ce(I);oe!==null&&(V.minValue=oe),X?.trim()&&(V.minMessage=X.trim())}}if(G===`max`&&H!==void 0&&H.trim()!==``){let I=H.trim(),O=Ce(Y,I),ne=V.maxBound!==void 0?Ce(Y,V.maxBound):null;if(V.maxBound===void 0||O!==null&&(ne===null||O<ne)){V.maxBound=I;let oe=ce(I);oe!==null&&(V.maxValue=oe),X?.trim()&&(V.maxMessage=X.trim())}}if(G===`minLength`&&H!==void 0&&H.trim()!==``){let I=ce(H.trim());if(I!==null){let O=Math.max(0,Math.trunc(I));(V.minLength===void 0||O>V.minLength)&&(V.minLength=O,X?.trim()&&(V.minLengthMessage=X.trim()))}}if(G===`maxLength`&&H!==void 0&&H.trim()!==``){let I=ce(H.trim());if(I!==null){let O=Math.max(0,Math.trunc(I));(V.maxLength===void 0||O<V.maxLength)&&(V.maxLength=O,X?.trim()&&(V.maxLengthMessage=X.trim()))}}if(G===`pattern`&&H){let I=X?.trim()||void 0;V.patterns||(V.patterns=[]),V.patterns.some(O=>O.regex===H)||V.patterns.push({regex:H,message:I}),V.pattern||(V.pattern=H,I&&(V.patternMessage=I))}if(G===`customError`){let I=X?.trim()||H?.trim()||``,O=w.get(q)??[];O.push({raw:I,otherLabel:Q}),w.set(q,O)}if(G===`warning`){let I=X?.trim()||H?.trim()||``;if(I){let oe=ye(I,I,{label:Y?.label??q,value:Tt(Ee(k$2,q),Y),otherLabel:Q});V.warnings.includes(oe)||V.warnings.push(oe),V.messages.includes(oe)||V.messages.push(oe)}}if(G===`setValue`){let I=Ae(Ee(t,q),Y?.type),O=!!E.onlyIfEmpty;if(!O||I){let ne=sn(H,Y);V.hasValueOverride=!0,V.onlyIfEmpty=O,V.resetOnFalse=!!E.resetOnFalse,V.assignedValue=ne,k$2[q]=ne;let oe=g.get(q)??[];oe.push(`set:${String(ne)}`),g.set(q,oe)}}if(G===`clearValue`){let I=Y?.type===`boolean`?!1:Y?.type===`array`?[]:Y?.type===`object`?{}:``;V.hasValueOverride=!0,V.resetOnFalse=!!E.resetOnFalse,V.assignedValue=I,k$2[q]=I;let O=g.get(q)??[];O.push(`clear`),g.set(q,O)}if(G!==`customError`&&G!==`warning`&&X?.trim()){let ne=ye(X,X,{label:Y?.label??q,value:H??Tt(Ee(k$2,q),Y),otherLabel:Q});V.messages.includes(ne)||V.messages.push(ne)}}}for(let E of Object.values(d)){let B=i.get(E.fieldId),S=B?.label??E.fieldId,F=Ee(k$2,E.fieldId),q=Tt(F,B),Y=Ae(F,B?.type),V=[];if(!E.disabled&&!E.hidden){let ne=B?.type===`boolean`&&B.format===`checkbox`&&F!==!0;if(E.required&&(Y||ne)){let ae=ye(E.requiredMessage,`${S} is required.`,{label:S,value:q,otherLabel:E.otherLabel});V.push({kind:`required`,message:ae})}if(E.minBound!==void 0&&!Y&&pi(B,F,E.minBound,`min`)===!0){let le=ye(E.minMessage,mi(B,S,E.minBound,`min`),{label:S,value:E.minBound,otherLabel:E.otherLabel});V.push({kind:`min`,message:le})}if(E.maxBound!==void 0&&!Y&&pi(B,F,E.maxBound,`max`)===!0){let le=ye(E.maxMessage,mi(B,S,E.maxBound,`max`),{label:S,value:E.maxBound,otherLabel:E.otherLabel});V.push({kind:`max`,message:le})}if((E.minLength!==void 0||E.maxLength!==void 0)&&!Y){let ae=B?.type===`array`||Array.isArray(F),le=ae?ve(F).length:String(F).length,De=ae?`items`:`characters`;if(E.minLength!==void 0&&le<E.minLength){let ut=ye(E.minLengthMessage,`${S} must have at least ${E.minLength} ${De}.`,{label:S,value:String(E.minLength),otherLabel:E.otherLabel});V.push({kind:`minLength`,message:ut})}if(E.maxLength!==void 0&&le>E.maxLength){let ut=ye(E.maxLengthMessage,`${S} must have at most ${E.maxLength} ${De}.`,{label:S,value:String(E.maxLength),otherLabel:E.otherLabel});V.push({kind:`maxLength`,message:ut})}}let oe=E.patterns?.length?E.patterns:E.pattern?[{regex:E.pattern,message:E.patternMessage}]:[];for(let ae of oe)if(!Y){if(!ot(ae.regex))V.some(le=>le.kind===`pattern`&&le.message===`Invalid or unsafe regex pattern configured.`)||V.push({kind:`pattern`,message:`Invalid or unsafe regex pattern configured.`});else if(!new RegExp(ae.regex).test(String(F))){let le=ye(ae.message??E.patternMessage,`${S} does not match pattern /${ae.regex}/.`,{label:S,value:q,otherLabel:E.otherLabel});V.some(De=>De.kind===`pattern`&&De.message===le)||V.push({kind:`pattern`,message:le})}}for(let ae of w.get(E.fieldId)??[]){let le=ye(ae.raw,`${S} failed custom validation.`,{label:S,value:q,otherLabel:ae.otherLabel});E.customErrors.includes(le)||E.customErrors.push(le),V.push({kind:`customError`,message:le})}}E.structuredErrors=V,E.validationErrors=V.map(ne=>ne.message);let G=E.activeEffects.includes(`required`),H=E.activeEffects.includes(`hidden`),X=E.activeEffects.includes(`disabled`),Q=Array.from(new Set(g.get(E.fieldId)??[])),I=E.minBound!==void 0?Ce(B,E.minBound):null,O=E.maxBound!==void 0?Ce(B,E.maxBound):null;E.required&&H||G&&H?(E.conflict=!0,E.conflictDetail=`Contradiction: field is both required and hidden at runtime.`):G&&X?(E.conflict=!0,E.conflictDetail=`Contradiction: field is dynamically required while disabled.`):I!==null&&O!==null&&I>O?(E.conflict=!0,E.conflictDetail=`Contradiction: minimum (${E.minBound}) exceeds maximum (${E.maxBound}).`):E.minLength!==void 0&&E.maxLength!==void 0&&E.minLength>E.maxLength?(E.conflict=!0,E.conflictDetail=`Contradiction: min length (${E.minLength}) exceeds max length (${E.maxLength}).`):Q.length>1&&(E.conflict=!0,E.conflictDetail=`Contradiction: multiple active rules assign conflicting values (${Q.join(` vs `)}).`)}let T=JSON.stringify(k$2)!==JSON.stringify(r);if(r=k$2,!T)break;C===Et-1&&(y=!0)}return k({nodeStates:u,fieldStates:d,effectiveValues:r,activeEffectCount:p},y?{passLimitReached:!0}:{})}function Ne(o){let t=new Map(o.fields.map(y=>[y.id,y])),e=new Map(o.nodes.map(y=>[y.id,y])),i=/* @__PURE__ */ new Map;for(let y of o.nodes)i.set(y.id,[]);for(let y of o.edges)e.has(y.fromNodeId)&&e.has(y.toNodeId)&&i.get(y.toNodeId).push(y.fromNodeId);let n=h(o.nodes,o.edges),a=new Set(n.cycleNodes),r=_i(o,o.testValues,e,t,i,a),u=o.fields.map(y=>({field:y,parsed:he(y.id)})).filter(y=>!!y.parsed);if(u.length===0)return r;let d=Array.from(new Set(u.map(y=>y.parsed.arrayKey))),p={};for(let y of d){let C=Ee(o.testValues,y);if(!Array.isArray(C))continue;let _=u.filter(w=>w.parsed.arrayKey===y),g=[];for(let w of C){let k$3=w&&typeof w==`object`?w:{},v=k({},o.testValues);for(let B of _)v[B.field.id]=Ee(k$3,B.parsed.itemPath);let T=_i(o,v,e,t,i,a),E={};for(let B of _)T.fieldStates[B.field.id]&&(E[B.field.id]=T.fieldStates[B.field.id]);g.push(E)}p[y]=g}return Object.keys(p).length>0?l(k({},r),{arrayRowStates:p}):r}function st(o,t,e,i=/* @__PURE__ */ new Set){if(i.has(o))return[];i.add(o);let n=t.get(o);if(!n)return[];if(n.kind===`condition`)return[n];let a=[];for(let r of e.get(o)??[])a.push(...st(r,t,e,i));return a}function we(o,t,e=/* @__PURE__ */ new Set){if(e.has(o))return`[Cycle]`;let i=new Set(e);i.add(o);let n=t.nodes.find(d=>d.id===o);if(!n)return`?`;let a=new Map(t.fields.map(d=>[d.id,d]));if(n.kind===`condition`&&n.condition){let p=a.get(n.condition.fieldId)?.label??n.condition.fieldId,y=n.condition.operator,C=n.condition.compareMode===`field`&&n.condition.compareFieldId?a.get(n.condition.compareFieldId):void 0,_=C?C.label:n.condition.value,g=C?C.label:`"${_}"`;switch(y){case`isEmpty`:return`${p} is empty`;case`isNotEmpty`:return`${p} is provided`;case`isTrue`:return`${p} is checked`;case`isFalse`:return`${p} is unchecked`;case`equals`:return`${p} is ${g}`;case`notEquals`:return`${p} is not ${g}`;case`in`:return`${p} is one of [${_}]`;case`notIn`:return`${p} is none of [${_}]`;case`contains`:return`${p} contains ${g}`;case`notContains`:return`${p} does not contain ${g}`;case`startsWith`:return`${p} starts with ${g}`;case`endsWith`:return`${p} ends with ${g}`;case`gt`:return`${p} > ${_}`;case`gte`:return`${p} \u2265 ${_}`;case`lt`:return`${p} < ${_}`;case`lte`:return`${p} \u2264 ${_}`;case`between`:return`${p} between ${_}`;case`lengthGt`:return`${p} length > ${_}`;case`lengthLt`:return`${p} length < ${_}`;case`matchesRegex`:return`${p} matches /${_}/`}}let r=t.edges.filter(d=>d.toNodeId===o).map(d=>d.fromNodeId);if(r.length===0)return n.kind===`group`?`(Empty Group)`:n.kind===`effect`?`(Unwired Effect)`:`(Unwired Target)`;let u=r.map(d=>we(d,t,i));if(n.kind===`group`&&n.group){let d=u.length===1?u[0]:`(${u.join(` ${n.group.combinator} `)})`;return n.group.negate?`NOT ${d}`:d}return u.length===1?u[0]:u.join(` OR `)}function gi(o){return o.effectType===`required`?`make required`:o.effectType===`optional`?`make optional`:o.effectType===`disabled`?`disable`:o.effectType===`readonly`?`make read-only`:o.effectType===`hidden`?`hide`:o.effectType===`clearValue`?`clear value of`:o.effectType===`min`?`enforce min ${o.setValue??`0`} on`:o.effectType===`max`?`enforce max ${o.setValue??`0`} on`:o.effectType===`minLength`?`enforce min length ${o.setValue??`0`} on`:o.effectType===`maxLength`?`enforce max length ${o.setValue??`0`} on`:o.effectType===`pattern`?`enforce regex /${o.setValue??``}/ on`:o.effectType===`warning`?`warn ("${o.message||o.setValue||`Check value`}") on`:o.effectType===`customError`?`fail validation ("${o.message||o.setValue||`Invalid`}") on`:`set value to "${o.setValue??``}" on`}function Ie(o,t){let e=t??Ne(o),i=new Map(o.fields.map(u=>[u.id,u])),n=new Map(o.nodes.map(u=>[u.id,u])),a=/* @__PURE__ */ new Map;for(let u of o.nodes)a.set(u.id,[]);for(let u of o.edges)n.has(u.fromNodeId)&&n.has(u.toNodeId)&&a.get(u.toNodeId).push(u.fromNodeId);let r=[];for(let u of o.edges){let d=n.get(u.fromNodeId),p=n.get(u.toNodeId);if(!d||d.kind!==`effect`||!d.effect||!p||p.kind!==`target`||!p.target)continue;let C=i.get(p.target.fieldId)?.label??p.target.fieldId,_=we(d.id,o),g=st(d.id,n,a),w=/* @__PURE__ */ new Set;for(let S of g)S.condition?.fieldId&&w.add(S.condition.fieldId),S.condition?.compareMode===`field`&&S.condition.compareFieldId&&w.add(S.condition.compareFieldId);let k=Array.from(w),v=!!e.nodeStates[d.id]?.active,T=e.fieldStates[p.target.fieldId],E=d.effect.message?.trim()?` \u2014 "${d.effect.message.trim()}"`:``,B=d.effect.elseEffectType?` (else ${gi({effectType:d.effect.elseEffectType,setValue:d.effect.elseSetValue,message:d.effect.elseMessage})} ${C})`:``;r.push({id:`${d.id}__${p.id}`,effectNodeId:d.id,targetNodeId:p.id,targetFieldId:p.target.fieldId,targetFieldLabel:C,effectType:d.effect.effectType,conditionText:_,sentence:`When ${_}, ${gi(d.effect)} ${C}${B}${E}.`,active:v,drivingFieldIds:k,hasConflict:!!T?.conflict})}return r}function Ci(o,t){let e=t??Ne(o),i=[],n=new Map(o.fields.map(v=>[v.id,v])),a=new Map(o.nodes.map(v=>[v.id,v])),r=/* @__PURE__ */ new Map,u=/* @__PURE__ */ new Map;for(let v of o.nodes)r.set(v.id,[]),u.set(v.id,[]);for(let v of o.edges)a.has(v.fromNodeId)&&a.has(v.toNodeId)&&(r.get(v.toNodeId).push(v.fromNodeId),u.get(v.fromNodeId).push(v.toNodeId));let d=h(o.nodes,o.edges);d.hasCycle&&i.push({id:`diag-graph-cycle`,severity:`error`,kind:`graph-cycle`,title:`Graph cycle detected (${d.cycleNodes.length} blocks)`,detail:`Blocks ${d.cycleNodes.join(`, `)} form a circular wire loop and cannot evaluate cleanly.`,nodeIds:d.cycleNodes,fieldIds:[]});let p=/* @__PURE__ */ new Map,y=/* @__PURE__ */ new Map;for(let v of o.edges){let T=a.get(v.fromNodeId),E=a.get(v.toNodeId);if(!T||T.kind!==`effect`||!T.effect||!E||E.kind!==`target`||!E.target)continue;let B=E.target.fieldId,S=y.get(B)??[];S.push({effectType:T.effect.effectType,setValue:T.effect.setValue,effectNodeId:T.id,targetNodeId:E.id,active:!!e.nodeStates[T.id]?.active}),y.set(B,S);let F=st(T.id,a,r);for(let q of F){let Y=[q.condition?.fieldId,q.condition?.compareMode===`field`?q.condition.compareFieldId:void 0].filter(V=>!!V);for(let V of Y)if(V===B){let G=n.get(V)?.label??V;i.push({id:`diag-self-${q.id}-${T.id}-${E.id}-${V}`,severity:`warning`,kind:`self-dependency`,title:`Self-referential rule on ${G}`,detail:`A condition reading "${G}" drives an "${T.effect.effectType}" effect on "${G}" itself.`,nodeIds:[q.id,T.id,E.id],fieldIds:[V]})}else p.has(V)||p.set(V,/* @__PURE__ */ new Set),p.get(V).add(B)}}let C=/* @__PURE__ */ new Set,_=/* @__PURE__ */ new Set,g=[],w=/* @__PURE__ */ new Set,k=v=>{C.add(v),_.add(v),g.push(v);for(let T of p.get(v)??[])if(_.has(T)){let E=g.indexOf(T),B=[...g.slice(E),T],S=[...B].slice(0,-1).sort().join(`|`);if(!w.has(S)){w.add(S);let F=B.map(q=>n.get(q)?.label??q);i.push({id:`diag-fcycle-${S}`,severity:`error`,kind:`field-cycle`,title:`Circular field dependency: ${F.join(` → `)}`,detail:`Fields form a mutually dependent loop (${F.join(` → `)}), causing ambiguous UI state.`,nodeIds:[],fieldIds:B.slice(0,-1)})}}else C.has(T)||k(T);g.pop(),_.delete(v)};for(let v of p.keys())C.has(v)||k(v);for(let[v,T]of y.entries()){let E=n.get(v)?.label??v,B=T.filter(I=>I.effectType===`required`),S=T.filter(I=>I.effectType===`hidden`),F=T.filter(I=>I.effectType===`disabled`);if(B.length>0&&S.length>0){let I=B.some(O=>O.active)&&S.some(O=>O.active);i.push({id:`diag-conflict-req-hidden-${v}`,severity:I?`error`:`warning`,kind:`contradiction`,title:I?`Active conflict on ${E}: Required + Hidden`:`Potential conflict on ${E}: Required vs Hidden`,detail:I?`"${E}" is simultaneously marked Required and Hidden under the current test values.`:`"${E}" has rules that can make it both Required and Hidden; verify conditions stay mutually exclusive.`,nodeIds:[...B,...S].flatMap(O=>[O.effectNodeId,O.targetNodeId]),fieldIds:[v]})}if(B.length>0&&F.length>0){let I=B.some(O=>O.active)&&F.some(O=>O.active);i.push({id:`diag-conflict-req-disabled-${v}`,severity:I?`error`:`warning`,kind:`contradiction`,title:I?`Active conflict on ${E}: Required + Disabled`:`Potential conflict on ${E}: Required vs Disabled`,detail:I?`"${E}" is simultaneously Required and Disabled under the current test values, blocking form submission.`:`"${E}" has both Required and Disabled effects targeting it.`,nodeIds:[...B,...F].flatMap(O=>[O.effectNodeId,O.targetNodeId]),fieldIds:[v]})}let q=T.filter(I=>I.active&&(I.effectType===`setValue`||I.effectType===`clearValue`));new Set(q.map(I=>I.effectType===`clearValue`?`__clear__`:String(I.setValue??``))).size>1&&i.push({id:`diag-conflict-value-${v}`,severity:`error`,kind:`contradiction`,title:`Conflicting value assignment on ${E}`,detail:`Multiple active rules assign incompatible values to "${E}" under the current test values.`,nodeIds:q.flatMap(I=>[I.effectNodeId,I.targetNodeId]),fieldIds:[v]});let V=n.get(v),G=T.filter(I=>I.effectType===`min`&&I.setValue!==void 0&&I.setValue.trim()!==``),H=T.filter(I=>I.effectType===`max`&&I.setValue!==void 0&&I.setValue.trim()!==``);if(G.length>0&&H.length>0)for(let I of G)for(let O of H){let ne=Ce(V,I.setValue.trim()),oe=Ce(V,O.setValue.trim());if(ne!==null&&oe!==null&&ne>oe){let ae=I.active&&O.active;i.push({id:`diag-conflict-minmax-${v}-${I.effectNodeId}-${O.effectNodeId}`,severity:ae?`error`:`warning`,kind:`contradiction`,title:ae?`Impossible min/max range on ${E}`:`Potential min > max conflict on ${E}`,detail:`"${E}" has min (${I.setValue}) greater than max (${O.setValue}).`,nodeIds:[I.effectNodeId,O.effectNodeId,I.targetNodeId],fieldIds:[v]})}}let X=T.filter(I=>I.effectType===`minLength`&&I.setValue!==void 0&&I.setValue.trim()!==``),Q=T.filter(I=>I.effectType===`maxLength`&&I.setValue!==void 0&&I.setValue.trim()!==``);if(X.length>0&&Q.length>0)for(let I of X)for(let O of Q){let ne=ce(I.setValue.trim()),oe=ce(O.setValue.trim());if(ne!==null&&oe!==null&&ne>oe){let ae=I.active&&O.active;i.push({id:`diag-conflict-len-${v}-${I.effectNodeId}-${O.effectNodeId}`,severity:ae?`error`:`warning`,kind:`contradiction`,title:ae?`Impossible length range on ${E}`:`Potential minLength > maxLength conflict on ${E}`,detail:`"${E}" has minLength (${I.setValue}) greater than maxLength (${O.setValue}).`,nodeIds:[I.effectNodeId,O.effectNodeId,I.targetNodeId],fieldIds:[v]})}}}for(let v of o.nodes){let T=r.get(v.id)?.length??0,E=u.get(v.id)?.length??0;v.kind===`condition`&&E===0?i.push({id:`diag-orphan-${v.id}`,severity:`info`,kind:`unconnected`,title:`Unwired Condition block`,detail:`Condition "${we(v.id,o)}" is not wired to any Group or Effect.`,nodeIds:[v.id],fieldIds:v.condition?.fieldId?[v.condition.fieldId]:[]}):v.kind===`group`&&(T===0||E===0)?i.push({id:`diag-orphan-${v.id}`,severity:`info`,kind:`unconnected`,title:`Incomplete Logic Group`,detail:`Logic Group (${v.group?.combinator??`AND`}) needs both incoming Conditions and an outgoing Effect/Group wire.`,nodeIds:[v.id],fieldIds:[]}):v.kind===`effect`&&(T===0||E===0)?i.push({id:`diag-orphan-${v.id}`,severity:`info`,kind:`unconnected`,title:`Incomplete Effect block`,detail:`Effect (${v.effect?.effectType??`required`}) needs an incoming Condition/Group and an outgoing Target field wire.`,nodeIds:[v.id],fieldIds:[]}):v.kind===`target`&&T===0&&i.push({id:`diag-orphan-${v.id}`,severity:`info`,kind:`unconnected`,title:`Unwired Target Field block`,detail:`Target "${n.get(v.target?.fieldId??``)?.label??v.target?.fieldId??``}" has no incoming Effect wire.`,nodeIds:[v.id],fieldIds:v.target?.fieldId?[v.target.fieldId]:[]})}for(let v of o.nodes)if(v.kind===`condition`&&v.condition){let T=n.get(v.condition.fieldId);v.condition.fieldId&&!T&&i.push({id:`diag-unmapped-cond-${v.id}`,severity:`warning`,kind:`unmapped-field`,title:`Missing schema field "${v.condition.fieldId}"`,detail:`Condition block references "${v.condition.fieldId}", which is not in the current schema fields.`,nodeIds:[v.id],fieldIds:[v.condition.fieldId]}),v.condition.compareMode===`field`&&v.condition.compareFieldId&&!n.has(v.condition.compareFieldId)&&i.push({id:`diag-unmapped-cmp-${v.id}`,severity:`warning`,kind:`unmapped-field`,title:`Missing comparison field "${v.condition.compareFieldId}"`,detail:`Condition compares against "${v.condition.compareFieldId}", which is not in the current schema fields.`,nodeIds:[v.id],fieldIds:[v.condition.compareFieldId]}),T&&!vi(v.condition.operator,T.type)&&i.push({id:`diag-op-${v.id}`,severity:`warning`,kind:`invalid-operator`,title:`Incompatible operator "${v.condition.operator}" on ${T.label}`,detail:`Operator "${v.condition.operator}" is not valid for field type "${T.type}".`,nodeIds:[v.id],fieldIds:[T.id]}),v.condition.operator===`matchesRegex`&&v.condition.value&&!ot(v.condition.value)&&i.push({id:`diag-regex-${v.id}`,severity:`error`,kind:`invalid-regex`,title:`Invalid or unsafe regex pattern`,detail:`Regex /${v.condition.value}/ failed syntax or nested-quantifier safety validation.`,nodeIds:[v.id],fieldIds:v.condition.fieldId?[v.condition.fieldId]:[]})}else v.kind===`effect`&&v.effect?.effectType===`pattern`&&v.effect.setValue&&!ot(v.effect.setValue)?i.push({id:`diag-regex-${v.id}`,severity:`error`,kind:`invalid-regex`,title:`Invalid or unsafe pattern effect`,detail:`Regex /${v.effect.setValue}/ failed syntax or nested-quantifier safety validation.`,nodeIds:[v.id],fieldIds:[]}):v.kind===`target`&&v.target?.fieldId&&!n.has(v.target.fieldId)&&i.push({id:`diag-unmapped-tgt-${v.id}`,severity:`warning`,kind:`unmapped-field`,title:`Missing target field "${v.target.fieldId}"`,detail:`Target block references "${v.target.fieldId}", which is not in the current schema fields.`,nodeIds:[v.id],fieldIds:[v.target.fieldId]});return e.passLimitReached&&i.push({id:`diag-pass-limit`,severity:`warning`,kind:`pass-limit`,title:`Evaluation pass limit reached (oscillating setValue/clearValue rules)`,detail:`Rule propagation did not stabilize within ${Et} passes. Check mutually triggering setValue/clearValue rules.`,nodeIds:[],fieldIds:[]}),i}function Ti(o,t,e){let i=Ie(o,t),n=new Map(o.nodes.map(r=>[r.id,r])),a=new Map(o.fields.map(r=>[r.id,r]));return i.map(r=>{let u=n.get(r.effectNodeId),d=e.filter(C=>C.severity!==`info`&&(C.nodeIds.includes(r.effectNodeId)||C.nodeIds.includes(r.targetNodeId)||C.fieldIds.includes(r.targetFieldId))),p=o.edges.filter(C=>C.toNodeId===r.effectNodeId).map(C=>n.get(C.fromNodeId)).filter(C=>!!C),y=p.length===1&&p[0].kind===`condition`?p[0]:void 0;return k({id:r.id,effectNodeId:r.effectNodeId,targetNodeId:r.targetNodeId,conditionText:r.conditionText,drivingFields:r.drivingFieldIds.map(C=>a.get(C)?.label??C),effectType:r.effectType,effectValue:u?.effect?.setValue??``,targetFieldId:r.targetFieldId,targetFieldLabel:r.targetFieldLabel,message:u?.effect?.message??``,active:r.active,warningCount:d.length,warningText:d.map(C=>C.title).join(`; `),isSingleCondition:!!y,primaryConditionNodeId:y?.id,primaryFieldId:y?.condition?.fieldId,primaryOperator:y?.condition?.operator,primaryValue:y?.condition?.value??``,primaryCompareMode:y?.condition?.compareMode??`constant`,primaryCompareFieldId:y?.condition?.compareFieldId??``,enabled:u?.effect?.enabled!==!1,priority:u?.effect?.priority??100},u?.effect?.elseEffectType?{elseEffectType:u.effect.elseEffectType,elseEffectValue:u.effect.elseSetValue??``,elseMessage:u.effect.elseMessage??``}:{})})}function cn(o){if(o.kind===`condition`)return 0}function Ei(o){let t=D$1(o.nodes,o.edges,{colGap:248,rowGap:138,startX:20,startY:20,fixedLayerFn:cn}),e=1;for(let p of t)if(p.kind===`group`){let y=Math.round((p.x-20)/248);y>e&&(e=y)}let n=20+(t.some(p=>p.kind===`group`)?e+1:1)*248,a=n+248,r=t.map(p=>p.kind===`effect`&&p.x<n?l(k({},p),{x:n}):p.kind===`target`&&p.x<a?l(k({},p),{x:a}):p),u=/* @__PURE__ */ new Map;for(let p of r){let y=Math.round(p.x/20)*20,C=u.get(y)??[];C.push(p),u.set(y,C)}let d=/* @__PURE__ */ new Map;for(let p of u.values())p.sort((y,C)=>y.y-C.y),p.forEach((y,C)=>{d.set(y.id,l(k({},y),{y:Math.max(y.y,20+C*138)}))});return l(k({},o),{nodes:r.map(p=>d.get(p.id)??p)})}function _e(o){return JSON.stringify(o,null,2)}function ke(o){let t=JSON.parse(o);if(!t||typeof t!=`object`)throw new Error(`Rules JSON must be an object.`);if(!Array.isArray(t.fields)||t.fields.length===0)throw new Error(`Rules JSON must include a non-empty "fields" array.`);if(!Array.isArray(t.nodes)||!Array.isArray(t.edges))throw new Error(`Rules JSON must include "nodes" and "edges" arrays.`);let e=t.fields.map((d,p)=>({id:String(d.id||d.name||`field_${p}`),name:String(d.name||d.id||`field_${p}`),label:String(d.label||ue(String(d.name||d.id||`field_${p}`))),type:d.type||`string`,format:d.format,required:!!d.required,enumValues:Array.isArray(d.enumValues)?d.enumValues.map(String):void 0,defaultValue:d.defaultValue,description:d.description})),i=e[0].id,n=t.nodes.map((d,p)=>({id:String(d.id||`node_${p}`),kind:d.kind||`condition`,x:typeof d.x==`number`&&Number.isFinite(d.x)?d.x:40+p%4*260,y:typeof d.y==`number`&&Number.isFinite(d.y)?d.y:40+Math.floor(p/4)*140,condition:d.kind===`condition`?k(k({fieldId:d.condition?.fieldId||i,operator:d.condition?.operator||`equals`,value:String(d.condition?.value??``)},d.condition?.compareMode?{compareMode:d.condition.compareMode}:{}),d.condition?.compareFieldId?{compareFieldId:d.condition.compareFieldId}:{}):d.condition,group:d.kind===`group`?{combinator:d.group?.combinator===`OR`?`OR`:`AND`,negate:!!d.group?.negate,label:d.group?.label}:d.group,effect:d.kind===`effect`?k(k(k(k(k(k(k({effectType:d.effect?.effectType||`required`,setValue:d.effect?.setValue!==void 0?String(d.effect.setValue):void 0,message:d.effect?.message},d.effect?.enabled!==void 0?{enabled:d.effect.enabled!==!1}:{}),typeof d.effect?.priority==`number`?{priority:d.effect.priority}:{}),d.effect?.onlyIfEmpty!==void 0?{onlyIfEmpty:!!d.effect.onlyIfEmpty}:{}),d.effect?.resetOnFalse!==void 0?{resetOnFalse:!!d.effect.resetOnFalse}:{}),d.effect?.elseEffectType?{elseEffectType:d.effect.elseEffectType}:{}),d.effect?.elseSetValue!==void 0?{elseSetValue:String(d.effect.elseSetValue)}:{}),d.effect?.elseMessage!==void 0?{elseMessage:String(d.effect.elseMessage)}:{}):d.effect,target:d.kind===`target`?{fieldId:d.target?.fieldId||i}:d.target})),a=t.edges.filter(d=>d&&typeof d.fromNodeId==`string`&&typeof d.toNodeId==`string`).map((d,p)=>({id:String(d.id||`edge_${p}`),fromNodeId:d.fromNodeId,toNodeId:d.toNodeId})),r=k(k({},re(e)),t.testValues&&typeof t.testValues==`object`?t.testValues:{}),u=Array.isArray(t.scenarios)?t.scenarios.filter(d=>d&&typeof d==`object`).map((d,p)=>({id:String(d.id||`sc_${p+1}`),name:String(d.name||`Scenario ${p+1}`),values:d.values&&typeof d.values==`object`?k({},d.values):{}})):void 0;return k({version:1,name:String(t.name||`Imported Validation Rules`),fields:e,nodes:n,edges:a,testValues:r},u?.length?{scenarios:u}:{})}var We=[{id:`enterprise-checkout`,name:`Enterprise Checkout & Tax`,description:`Nested (OR + AND) rules across accountType, country & orderTotal driving required, hidden & disabled fields`,doc:{version:1,name:`Enterprise Checkout Rules`,fields:[{id:`accountType`,name:`accountType`,label:`Account Type`,type:`enum`,enumValues:[`personal`,`business`,`enterprise`],defaultValue:`enterprise`,required:!0},{id:`billingCountry`,name:`billingCountry`,label:`Billing Country`,type:`enum`,enumValues:[`US`,`DE`,`FR`,`UK`,`IN`],defaultValue:`DE`,required:!0},{id:`orderTotal`,name:`orderTotal`,label:`Order Total`,type:`number`,defaultValue:2500},{id:`taxExempt`,name:`taxExempt`,label:`Tax Exempt`,type:`boolean`,defaultValue:!1},{id:`vatNumber`,name:`vatNumber`,label:`VAT / Tax ID`,type:`string`,defaultValue:``},{id:`poNumber`,name:`poNumber`,label:`Purchase Order #`,type:`string`,defaultValue:``},{id:`promoCode`,name:`promoCode`,label:`Promo Code`,type:`string`,defaultValue:``}],nodes:[{id:`c1`,kind:`condition`,x:20,y:20,condition:{fieldId:`accountType`,operator:`in`,value:`business, enterprise`}},{id:`c2`,kind:`condition`,x:20,y:158,condition:{fieldId:`billingCountry`,operator:`in`,value:`DE, FR, UK`}},{id:`c3`,kind:`condition`,x:20,y:296,condition:{fieldId:`orderTotal`,operator:`gte`,value:`1000`}},{id:`c4`,kind:`condition`,x:20,y:434,condition:{fieldId:`taxExempt`,operator:`isTrue`,value:``}},{id:`c5`,kind:`condition`,x:20,y:572,condition:{fieldId:`accountType`,operator:`equals`,value:`enterprise`}},{id:`g_or`,kind:`group`,x:268,y:220,group:{combinator:`OR`,label:`EU or High Value`}},{id:`g_and`,kind:`group`,x:516,y:110,group:{combinator:`AND`,label:`VAT Mandate`}},{id:`e_req_vat`,kind:`effect`,x:764,y:110,effect:{effectType:`required`,message:`VAT ID required for EU or ≥ $1,000 B2B orders`}},{id:`e_dis_po`,kind:`effect`,x:516,y:434,effect:{effectType:`disabled`,message:`Purchase Order # locked when Tax Exempt is checked`}},{id:`e_hide_promo`,kind:`effect`,x:516,y:572,effect:{effectType:`hidden`,message:`Enterprise contracts use negotiated pricing instead of promos`}},{id:`t_vat`,kind:`target`,x:1012,y:110,target:{fieldId:`vatNumber`}},{id:`t_po`,kind:`target`,x:764,y:434,target:{fieldId:`poNumber`}},{id:`t_promo`,kind:`target`,x:764,y:572,target:{fieldId:`promoCode`}}],edges:[{id:`e1`,fromNodeId:`c2`,toNodeId:`g_or`},{id:`e2`,fromNodeId:`c3`,toNodeId:`g_or`},{id:`e3`,fromNodeId:`c1`,toNodeId:`g_and`},{id:`e4`,fromNodeId:`g_or`,toNodeId:`g_and`},{id:`e5`,fromNodeId:`g_and`,toNodeId:`e_req_vat`},{id:`e6`,fromNodeId:`e_req_vat`,toNodeId:`t_vat`},{id:`e7`,fromNodeId:`c4`,toNodeId:`e_dis_po`},{id:`e8`,fromNodeId:`e_dis_po`,toNodeId:`t_po`},{id:`e9`,fromNodeId:`c5`,toNodeId:`e_hide_promo`},{id:`e10`,fromNodeId:`e_hide_promo`,toNodeId:`t_promo`}],testValues:{accountType:`enterprise`,billingCountry:`DE`,orderTotal:2500,taxExempt:!1,vatNumber:``,poNumber:``,promoCode:``}}},{id:`account-tax-exempt`,name:`Account Current / Saving & Tax Exempt`,description:`billingCountry required when accountType = current; auto-set taxExempt = true when accountType = saving and orderTotal has value`,doc:{version:1,name:`Account Type Tax Rules`,fields:[{id:`accountType`,name:`accountType`,label:`Account Type`,type:`enum`,enumValues:[`current`,`saving`,`business`],defaultValue:`saving`,required:!0},{id:`billingCountry`,name:`billingCountry`,label:`Billing Country`,type:`string`,defaultValue:``},{id:`orderTotal`,name:`orderTotal`,label:`Order Total`,type:`number`,defaultValue:500},{id:`taxExempt`,name:`taxExempt`,label:`Tax Exempt`,type:`boolean`,defaultValue:!1}],nodes:[{id:`ac_c1`,kind:`condition`,x:20,y:20,condition:{fieldId:`accountType`,operator:`equals`,value:`current`}},{id:`ac_e1`,kind:`effect`,x:516,y:20,effect:{effectType:`required`,message:`Billing country is required for Current accounts`}},{id:`ac_t1`,kind:`target`,x:764,y:20,target:{fieldId:`billingCountry`}},{id:`ac_c2`,kind:`condition`,x:20,y:170,condition:{fieldId:`orderTotal`,operator:`isNotEmpty`,value:``}},{id:`ac_c3`,kind:`condition`,x:20,y:310,condition:{fieldId:`accountType`,operator:`equals`,value:`saving`}},{id:`ac_g1`,kind:`group`,x:268,y:235,group:{combinator:`AND`,label:`Saving + Order Total`}},{id:`ac_e2`,kind:`effect`,x:516,y:235,effect:{effectType:`setValue`,setValue:`true`,message:`Saving accounts with an order total are automatically marked tax exempt`}},{id:`ac_t2`,kind:`target`,x:764,y:235,target:{fieldId:`taxExempt`}}],edges:[{id:`ae1`,fromNodeId:`ac_c1`,toNodeId:`ac_e1`},{id:`ae2`,fromNodeId:`ac_e1`,toNodeId:`ac_t1`},{id:`ae3`,fromNodeId:`ac_c2`,toNodeId:`ac_g1`},{id:`ae4`,fromNodeId:`ac_c3`,toNodeId:`ac_g1`},{id:`ae5`,fromNodeId:`ac_g1`,toNodeId:`ac_e2`},{id:`ae6`,fromNodeId:`ac_e2`,toNodeId:`ac_t2`}],testValues:{accountType:`saving`,billingCountry:``,orderTotal:500,taxExempt:!1}}},{id:`conflict-cycle-demo`,name:`Conflict & Cycle Audit Demo`,description:`Pre-wired contradiction (Required + Hidden) and A → B → A field cycle to preview diagnostics`,doc:{version:1,name:`Conflict & Cycle Demo`,fields:[{id:`employmentType`,name:`employmentType`,label:`Employment Type`,type:`enum`,enumValues:[`full_time`,`contractor`,`intern`],defaultValue:`contractor`},{id:`requiresSecurityReview`,name:`requiresSecurityReview`,label:`Security Review`,type:`boolean`,defaultValue:!0},{id:`agencyName`,name:`agencyName`,label:`Agency Name`,type:`string`,defaultValue:``}],nodes:[{id:`c1`,kind:`condition`,x:28,y:28,condition:{fieldId:`employmentType`,operator:`equals`,value:`contractor`}},{id:`c2`,kind:`condition`,x:28,y:174,condition:{fieldId:`requiresSecurityReview`,operator:`isTrue`,value:``}},{id:`c3`,kind:`condition`,x:28,y:320,condition:{fieldId:`agencyName`,operator:`isEmpty`,value:``}},{id:`g1`,kind:`group`,x:304,y:96,group:{combinator:`AND`,label:`Contractor + Review`}},{id:`e1`,kind:`effect`,x:580,y:28,effect:{effectType:`required`,message:`Contractors must supply Agency Name`}},{id:`e2`,kind:`effect`,x:580,y:174,effect:{effectType:`hidden`,message:`Hide Agency Name during security review (contradicts Required!)`}},{id:`e3`,kind:`effect`,x:580,y:320,effect:{effectType:`disabled`,message:`Creates cycle Agency Name → Security Review → Agency Name`}},{id:`t1`,kind:`target`,x:856,y:96,target:{fieldId:`agencyName`}},{id:`t2`,kind:`target`,x:856,y:320,target:{fieldId:`requiresSecurityReview`}}],edges:[{id:`ed1`,fromNodeId:`c1`,toNodeId:`g1`},{id:`ed2`,fromNodeId:`c2`,toNodeId:`g1`},{id:`ed3`,fromNodeId:`c1`,toNodeId:`e1`},{id:`ed4`,fromNodeId:`g1`,toNodeId:`e2`},{id:`ed5`,fromNodeId:`e1`,toNodeId:`t1`},{id:`ed6`,fromNodeId:`e2`,toNodeId:`t1`},{id:`ed7`,fromNodeId:`c3`,toNodeId:`e3`},{id:`ed8`,fromNodeId:`e3`,toNodeId:`t2`}],testValues:{employmentType:`contractor`,requiresSecurityReview:!0,agencyName:``}}},{id:`order-line-items`,name:`Line Items, Cross-Field & Constraints`,description:`Showcases FormArray rows (items[*].qty → discountCode required), cross-field < check, min constraint, and saved test scenarios`,doc:{version:1,name:`Order Line-Item Rules`,fields:[{id:`startTotal`,name:`startTotal`,label:`Min Order Total`,type:`number`,defaultValue:100},{id:`endTotal`,name:`endTotal`,label:`Submitted Total`,type:`number`,defaultValue:80},{id:`promoCode`,name:`promoCode`,label:`Promo Code`,type:`string`,defaultValue:`SAVE10`},{id:`items[*].qty`,name:`items[*].qty`,label:`Line Qty`,type:`integer`,defaultValue:12},{id:`items[*].discountCode`,name:`items[*].discountCode`,label:`Row Discount Code`,type:`string`,defaultValue:``}],nodes:[{id:`li_c1`,kind:`condition`,x:20,y:20,condition:{fieldId:`endTotal`,operator:`lt`,value:``,compareMode:`field`,compareFieldId:`startTotal`}},{id:`li_e1`,kind:`effect`,x:516,y:20,effect:{effectType:`customError`,setValue:`Below min`,message:`Submitted Total cannot be less than Min Order Total`,enabled:!0,priority:50}},{id:`li_t1`,kind:`target`,x:764,y:20,target:{fieldId:`endTotal`}},{id:`li_c2`,kind:`condition`,x:20,y:170,condition:{fieldId:`promoCode`,operator:`isNotEmpty`,value:``}},{id:`li_e2`,kind:`effect`,x:516,y:170,effect:{effectType:`pattern`,setValue:`^[A-Z0-9-]{4,}$`,message:`Promo code must be 4+ uppercase characters`,enabled:!0,priority:100}},{id:`li_t2`,kind:`target`,x:764,y:170,target:{fieldId:`promoCode`}},{id:`li_c3`,kind:`condition`,x:20,y:320,condition:{fieldId:`items[*].qty`,operator:`gte`,value:`10`}},{id:`li_e3`,kind:`effect`,x:516,y:320,effect:{effectType:`required`,message:`Bulk orders (qty ≥ 10) require a row discount code`,enabled:!0,priority:100}},{id:`li_t3`,kind:`target`,x:764,y:320,target:{fieldId:`items[*].discountCode`}}],edges:[{id:`le1`,fromNodeId:`li_c1`,toNodeId:`li_e1`},{id:`le2`,fromNodeId:`li_e1`,toNodeId:`li_t1`},{id:`le3`,fromNodeId:`li_c2`,toNodeId:`li_e2`},{id:`le4`,fromNodeId:`li_e2`,toNodeId:`li_t2`},{id:`le5`,fromNodeId:`li_c3`,toNodeId:`li_e3`},{id:`le6`,fromNodeId:`li_e3`,toNodeId:`li_t3`}],testValues:{startTotal:100,endTotal:80,promoCode:`SAVE10`,"items[*].qty":12,"items[*].discountCode":``,items:[{qty:12,discountCode:``},{qty:2,discountCode:``}]},scenarios:[{id:`sc_failing`,name:`Under Minimum Total`,values:{startTotal:100,endTotal:80,promoCode:`bad`,"items[*].qty":12,"items[*].discountCode":``}},{id:`sc_valid`,name:`Valid Order`,values:{startTotal:100,endTotal:150,promoCode:`SAVE10`,"items[*].qty":4,"items[*].discountCode":``}}]}}];var Si=[{id:`conditional-required`,label:`Conditional Required`,description:`When field A matches, make field B required`},{id:`show-hide-else`,label:`Show / Hide Toggle (Else)`,description:`When flag is true make field optional, else hide it`},{id:`cross-field-range`,label:`Cross-Field Comparison`,description:`Flag error when end/total field is less than start/min field`},{id:`regex-format`,label:`Format / Regex Check`,description:`Enforce a regex pattern when field is provided`},{id:`auto-default`,label:`Auto-Set Default Value`,description:`Automatically populate target field when trigger is met`}];function Vi(o,t,e){if(t.length===0)return null;let i=(e?t.find(a=>a.id===e):void 0)??t[0],n=t.find(a=>a.id!==i.id)??i;switch(o){case`conditional-required`:{let a=t.find(u=>u.type===`boolean`||(u.enumValues?.length??0)>0)??i,r=t.find(u=>u.id!==a.id)??n;return{sourceFieldId:a.id,operator:a.type===`boolean`?`isTrue`:`equals`,value:a.enumValues?.[0]??``,effectType:`required`,targetFieldId:r.id,message:`${r.label} is required when ${a.label} is set.`}}case`show-hide-else`:{let a=t.find(u=>u.type===`boolean`)??i,r=t.find(u=>u.id!==a.id)??n;return{sourceFieldId:a.id,operator:a.type===`boolean`?`isTrue`:`isNotEmpty`,value:``,effectType:`optional`,elseEffectType:`hidden`,targetFieldId:r.id}}case`cross-field-range`:{let a=t.filter(y=>y.type===`date`||y.type===`datetime`||y.type===`time`),r=t.filter(y=>y.type===`number`||y.type===`integer`||y.type===`decimal`),u=a.length>=2?a:r.length>=2?r:[i,n],d=u[0],p=u[1]??u[0];return{sourceFieldId:p.id,operator:`lt`,value:``,compareMode:`field`,compareFieldId:d.id,effectType:`customError`,setValue:`${p.label} cannot be less than ${d.label}`,message:`{label} cannot be less than {otherLabel}.`,targetFieldId:p.id}}case`regex-format`:{let a=t.find(r=>r.type===`string`&&r.id!==i.id)??t.find(r=>r.type===`string`)??i;return{sourceFieldId:a.id,operator:`isNotEmpty`,value:``,effectType:`pattern`,setValue:`^[A-Z0-9-]{3,}$`,message:`${a.label} must contain 3+ uppercase letters/digits.`,targetFieldId:a.id}}case`auto-default`:{let a=t.find(d=>d.type===`boolean`)??i,r=t.find(d=>d.id!==a.id)??n,u=r.enumValues?.[0]??(r.type===`boolean`?`true`:r.type===`number`||r.type===`integer`?`1`:`AUTO`);return{sourceFieldId:a.id,operator:a.type===`boolean`?`isTrue`:`isNotEmpty`,value:``,effectType:`setValue`,setValue:u,targetFieldId:r.id}}}}function St(o,t){let e=o.toLowerCase().replace(/[^a-z0-9]+/g,` `).trim(),i=null;for(let n of t){let a=[n.id,n.name,n.label].map(u=>u.toLowerCase().replace(/[^a-z0-9]+/g,` `).trim()).filter(Boolean),r=n.id.replace(/([a-z])([A-Z])/g,`$1 $2`).toLowerCase().trim();r&&a.push(r);for(let u of a)if(e.includes(u)){let d=u.length;(!i||d>i.score)&&(i={field:n,score:d})}}return i?.field}function un(o,t){let e=St(o,t);if(!e)return{ok:!1,error:`Could not match a driving field in "${o}".`};let i=e.type===`boolean`?`isTrue`:`equals`,n=``;if(/\bis\s+(?:not\s+empty|provided|present|filled)\b|\bhas\s+(?:a\s+)?value\b/i.test(o))i=`isNotEmpty`;else if(/\bis\s+(?:empty|blank|missing)\b/i.test(o))i=`isEmpty`;else if(/\bis\s+false\b/i.test(o))i=`isFalse`;else if(/\bis\s+true\b/i.test(o))i=`isTrue`;else{let d=o.match(/\bbetween\s+['"]?([^\s'"]+)['"]?\s+(?:and|to|\.\.)\s+['"]?([^\s'"]+)['"]?$/i)||o.match(/\bbetween\s+['"]?(.+?\.\..+?)['"]?$/i),p=o.match(/\blength\s*(>|>=|<|<=|is\s+(?:greater|more)\s+than|is\s+less\s+than)\s*(-?\d+)\s*$/i),y=o.match(/\bmatches(?:\s+regex)?\s+\/?(.+?)\/?$/i),C=o.match(/(?:\bis\s+not\s+one\s+of\b|\bnot\s+in\b|\bis\s+one\s+of\b|\bin\b)\s*\[?(.+?)\]?$/i),_=o.match(/(?:\bstarts\s+with\b|\bends\s+with\b|\bdoes\s+not\s+contain\b|\bdoesn't\s+contain\b|\bnot\s+contains?\b)\s*['"]?(.+?)['"]?$/i);if(d)i=`between`,n=d.length>=3&&d[2]?`${d[1].trim()}..${d[2].trim()}`:d[1].trim();else if(p){let g=p[1].toLowerCase();i=g.includes(`<`)||g.includes(`less`)?`lengthLt`:`lengthGt`,n=p[2].trim()}else if(y)i=`matchesRegex`,n=y[1].trim();else if(C)i=C[0].toLowerCase().includes(`not`)?`notIn`:`in`,n=C[1].replace(/\]$/,``).trim();else if(_){let g=_[0].toLowerCase();i=g.startsWith(`starts`)?`startsWith`:g.startsWith(`ends`)?`endsWith`:`notContains`,n=_[1].trim()}else{let g=o.match(/(?:\bdoes\s+not\s+equal\b|\bis\s+not\b|!=|<>|\bequals?\b|\bis\b|>=|<=|>|<|\bcontains?\b|=)\s*['"]?(.+?)['"]?$/i);if(g){let w=g[0].toLowerCase();n=g[1].trim(),w.startsWith(`does not`)||w.startsWith(`is not`)||w.startsWith(`!=`)||w.startsWith(`<>`)?i=`notEquals`:w.startsWith(`>=`)?i=`gte`:w.startsWith(`<=`)?i=`lte`:w.startsWith(`>`)?i=`gt`:w.startsWith(`<`)?i=`lt`:w.startsWith(`contain`)?i=`contains`:i=`equals`}}}let a=n?St(n,t):void 0,r=a&&a.id!==e.id?`field`:`constant`,u=r===`field`?a.id:void 0;return{ok:!0,cond:{sourceFieldId:e.id,operator:i,value:r===`field`?``:n,compareMode:r,compareFieldId:u}}}function wi(o,t){let e=o.trim();if(!e)return{ok:!1,error:`Type a rule sentence first.`};if(t.length===0)return{ok:!1,error:`Add at least one schema field first.`};let i=e,n=e,a=e.match(/^(?:when|if)\s+(.+?)(?:\s+then\s+|,\s*)(.+)$/i),r=e.match(/^(.+?)\s+(?:when|if)\s+(.+)$/i);if(a)i=a[1],n=a[2];else if(r)n=r[1],i=r[2];else return{ok:!1,error:`Include "when" or "if" — e.g. "billingCountry is required when accountType is current".`};let u=i.replace(/(\bbetween\s+\S+)\s+and\s+(\S+)/gi,`$1..$2`),d=/\s+or\s+/i.test(u),p=d?`OR`:`AND`,y=u.split(d?/\s+or\s+/i:/\s+and\s+/i).map(v=>v.trim()).filter(Boolean),C=[];for(let v of y){let T=un(v,t);if(!T.ok)return{ok:!1,error:T.error};C.push(T.cond)}if(C.length===0)return{ok:!1,error:`Could not parse condition in "${i}".`};let _=C[0],g=St(n,t)??t.find(v=>v.id===_.sourceFieldId);if(!g)return{ok:!1,error:`Could not match a target field in "${n}".`};let w=`required`,k$4;if(/\b(?:read\s*-?\s*only|readonly)\b/i.test(n))w=`readonly`;else if(/\b(?:disabled?|locked)\b/i.test(n))w=`disabled`;else if(/\b(?:hidden|hide)\b/i.test(n))w=`hidden`;else if(/\boptional\b/i.test(n))w=`optional`;else if(/\b(?:clear|reset|empty)\b/i.test(n))w=`clearValue`;else if(/\b(?:warn(?:ing)?)\b/i.test(n))w=`warning`,k$4=n.replace(/^.*?\bwarn(?:ing)?\s*(?::|with)?\s*/i,``).trim()||`Check this field`;else if(/\b(?:error|fail|reject|invalid)\b/i.test(n))w=`customError`,k$4=n.replace(/^.*?(?:error|fail|reject|invalid)\s*(?::|with)?\s*/i,``).trim()||`Rule validation failed`;else if(/\bmin(?:imum)?\s*length\s*(?:=|is|of)?\s*(\d+)/i.test(n))w=`minLength`,k$4=n.match(/\bmin(?:imum)?\s*length\s*(?:=|is|of)?\s*(\d+)/i)?.[1]??`1`;else if(/\bmax(?:imum)?\s*length\s*(?:=|is|of)?\s*(\d+)/i.test(n))w=`maxLength`,k$4=n.match(/\bmax(?:imum)?\s*length\s*(?:=|is|of)?\s*(\d+)/i)?.[1]??`50`;else if(/\bmin(?:imum)?\s*(?:=|is|of)?\s*(-?\d+(?:\.\d+)?)/i.test(n))w=`min`,k$4=n.match(/\bmin(?:imum)?\s*(?:=|is|of)?\s*(-?\d+(?:\.\d+)?)/i)?.[1]??`0`;else if(/\bmax(?:imum)?\s*(?:=|is|of)?\s*(-?\d+(?:\.\d+)?)/i.test(n))w=`max`,k$4=n.match(/\bmax(?:imum)?\s*(?:=|is|of)?\s*(-?\d+(?:\.\d+)?)/i)?.[1]??`0`;else if(/\brequired?\b/i.test(n))w=`required`;else{let v=n.match(/(?:\bhas\s+value(?:\s+as|\s+of)?|\bset\s+(?:value\s+)?(?:to|=)|\bdefaults?\s+to|=|\bis)\s*['"]?(.+?)['"]?$/i);v&&(w=`setValue`,k$4=v[1].trim())}return{ok:!0,spec:l(k({sourceFieldId:_.sourceFieldId,operator:_.operator,value:_.value,compareMode:_.compareMode,compareFieldId:_.compareFieldId},C.length>1?{additionalConditions:C.slice(1),combinator:p}:{}),{effectType:w,setValue:k$4,targetFieldId:g.id})}}function Ge(o,t,e){let i=o.nodes.reduce((k,v)=>Math.max(k,v.y),-110),n=o.nodes.length===0?28:i+138,a=[{sourceFieldId:t.sourceFieldId,operator:t.operator,value:t.value,compareMode:t.compareMode,compareFieldId:t.compareFieldId},...t.additionalConditions??[]],r=[],u=[],d=[];a.forEach((k$5,v)=>{let T=e();d.push(T),r.push({id:T,kind:`condition`,x:20,y:n+v*138,condition:k({fieldId:k$5.sourceFieldId,operator:k$5.operator,value:k$5.value},k$5.compareMode===`field`&&k$5.compareFieldId?{compareMode:`field`,compareFieldId:k$5.compareFieldId}:{})})});let p=e(),y=e(),C=n+Math.round((a.length-1)*138/2),_;if(a.length>1){_=e();let k=t.combinator??`AND`;r.push({id:_,kind:`group`,x:268,y:C,group:{combinator:k,label:`${k} (${a.length} rules)`}});for(let v of d)u.push({id:e(),fromNodeId:v,toNodeId:_});u.push({id:e(),fromNodeId:_,toNodeId:p})}else u.push({id:e(),fromNodeId:d[0],toNodeId:p});let g=[`setValue`,`min`,`max`,`minLength`,`maxLength`,`pattern`,`customError`,`warning`].includes(t.effectType),w=t.elseEffectType?[`setValue`,`min`,`max`,`minLength`,`maxLength`,`pattern`,`customError`,`warning`].includes(t.elseEffectType):!1;return r.push({id:p,kind:`effect`,x:516,y:C,effect:k(k(k(l(k({effectType:t.effectType},g?{setValue:t.setValue??``}:{}),{message:t.effectType===`customError`?t.message||t.setValue||`Rule failed`:t.effectType===`warning`?t.message||t.setValue||`Check value`:t.message??``,enabled:!0,priority:100}),t.elseEffectType?{elseEffectType:t.elseEffectType}:{}),t.elseEffectType&&w?{elseSetValue:t.elseSetValue??``}:{}),t.elseMessage?{elseMessage:t.elseMessage}:{})}),r.push({id:y,kind:`target`,x:764,y:C,target:{fieldId:t.targetFieldId}}),u.push({id:e(),fromNodeId:p,toNodeId:y}),{doc:l(k({},o),{nodes:[...o.nodes,...r],edges:[...o.edges,...u]}),ids:k({conditionId:d[0],effectId:p,targetId:y},_?{groupId:_}:{})}}function ki(o,t,e){let i=new Map(o.nodes.map(p=>[p.id,p]));if(!i.has(t))return{doc:o};let n=/* @__PURE__ */ new Set([t]),a=[t];for(;a.length>0;){let p=a.shift();for(let y of o.edges)y.toNodeId===p&&!n.has(y.fromNodeId)&&(n.add(y.fromNodeId),a.push(y.fromNodeId))}for(let p of o.edges)p.fromNodeId===t&&n.add(p.toNodeId);let r=/* @__PURE__ */ new Map,u=[];for(let p of n){let y=i.get(p);if(!y)continue;let C=e();r.set(p,C),u.push(l(k({},JSON.parse(JSON.stringify(y))),{id:C,y:y.y+138}))}let d=[];for(let p of o.edges)if(n.has(p.fromNodeId)&&n.has(p.toNodeId)){let y=r.get(p.fromNodeId),C=r.get(p.toNodeId);y&&C&&d.push({id:e(),fromNodeId:y,toNodeId:C})}return{doc:l(k({},o),{nodes:[...o.nodes,...u],edges:[...o.edges,...d]}),clonedEffectId:r.get(t)}}function yi(o){let t=Ie(o),e=new Map(o.nodes.map(n=>[n.id,n])),i=/* @__PURE__ */ new Map;for(let n of t){let a=e.get(n.effectNodeId),r=`${n.effectNodeId}__${n.targetNodeId}`;i.set(r,{key:r,targetFieldId:n.targetFieldId,targetLabel:n.targetFieldLabel,effectType:n.effectType,setValue:a?.effect?.setValue??``,conditionText:n.conditionText,enabled:a?.effect?.enabled!==!1,priority:a?.effect?.priority??100,message:a?.effect?.message??``,sentence:n.sentence})}return i}function Ri(o,t){let e=[],i=new Map(o.fields.map(d=>[d.id,d])),n=new Map(t.fields.map(d=>[d.id,d]));for(let[d,p]of n){let y=i.get(d);if(!y){e.push({id:`fld-add-${d}`,scope:`field`,changeType:`added`,severity:p.required?`breaking`:`non-breaking`,target:d,title:`Added field "${p.label}"${p.required?` (required)`:``}`,detail:p.required?`New required field "${d}" (${p.type}) will reject older payloads that omit it.`:`New optional field "${d}" (${p.type}) added to schema.`});continue}y.type!==p.type&&e.push({id:`fld-type-${d}`,scope:`field`,changeType:`modified`,severity:`breaking`,target:d,title:`Changed type of "${p.label}": ${y.type} -> ${p.type}`,detail:`Field "${d}" type changed from ${y.type} to ${p.type}.`}),!y.required&&p.required?e.push({id:`fld-req-on-${d}`,scope:`field`,changeType:`modified`,severity:`breaking`,target:d,title:`"${p.label}" became baseline required`,detail:`Baseline required toggled from false to true on "${d}".`}):y.required&&!p.required&&e.push({id:`fld-req-off-${d}`,scope:`field`,changeType:`modified`,severity:`non-breaking`,target:d,title:`"${p.label}" became optional`,detail:`Baseline required relaxed from true to false on "${d}".`})}for(let[d,p]of i)n.has(d)||e.push({id:`fld-rem-${d}`,scope:`field`,changeType:`removed`,severity:`breaking`,target:d,title:`Removed field "${p.label}"`,detail:`Field "${d}" existed in baseline schema and was removed.`});let a=yi(o),r=yi(t),u=/* @__PURE__ */ new Set([`required`,`min`,`max`,`minLength`,`maxLength`,`pattern`,`customError`]);for(let[d,p]of r){let y=a.get(d);if(!y){let g=p.enabled&&u.has(p.effectType);e.push({id:`rule-add-${d}`,scope:`rule`,changeType:`added`,severity:g?`breaking`:`non-breaking`,target:p.targetFieldId,title:`Added ${p.effectType} rule on "${p.targetLabel}"`,detail:p.sentence});continue}let C=[],_=!1;y.conditionText!==p.conditionText&&(C.push(`Condition: "${y.conditionText}" -> "${p.conditionText}"`),_=!0),y.targetFieldId!==p.targetFieldId&&(C.push(`Target: ${y.targetFieldId} -> ${p.targetFieldId}`),_=!0),y.effectType!==p.effectType&&(C.push(`Effect: ${y.effectType} -> ${p.effectType}`),_=!0),y.setValue!==p.setValue&&(C.push(`Value/Constraint: "${y.setValue}" -> "${p.setValue}"`),(p.effectType===`min`&&Number(p.setValue)>Number(y.setValue)||p.effectType===`max`&&Number(p.setValue)<Number(y.setValue)||p.effectType===`pattern`||p.effectType===`customError`)&&(_=!0)),y.enabled!==p.enabled&&(C.push(`Enabled: ${y.enabled} -> ${p.enabled}`),p.enabled&&u.has(p.effectType)&&(_=!0)),y.priority!==p.priority&&C.push(`Priority: ${y.priority} -> ${p.priority}`),y.message!==p.message&&p.effectType===`customError`&&C.push(`Message: "${y.message}" -> "${p.message}"`),C.length>0&&e.push({id:`rule-mod-${d}`,scope:`rule`,changeType:`modified`,severity:_?`breaking`:`info`,target:p.targetFieldId,title:`Modified ${p.effectType} rule on "${p.targetLabel}"`,detail:C.join(` | `)})}for(let[d,p]of a)r.has(d)||e.push({id:`rule-rem-${d}`,scope:`rule`,changeType:`removed`,severity:p.enabled&&u.has(p.effectType)?`non-breaking`:`info`,target:p.targetFieldId,title:`Removed ${p.effectType} rule from "${p.targetLabel}"`,detail:p.sentence});return{baseName:o.name,targetName:t.name,breakingCount:e.filter(d=>d.severity===`breaking`).length,nonBreakingCount:e.filter(d=>d.severity===`non-breaking`).length,infoCount:e.filter(d=>d.severity===`info`).length,items:e}}var _n=(o,t)=>t.id;function gn(o,t){if(o&1){let e=gE();Qo$1(0,`input`,28),jf(`input`,function(n){Sl(e);let a=mE(2);return Nl(a.newFieldEnumCsv.set(n.target.value))}),nc()}if(o&2){let e=mE(2);Af(`value`,e.newFieldEnumCsv())}}function yn(o,t){if(o&1){let e=gE();Qo$1(0,`div`,4)(1,`div`,8)(2,`input`,9),jf(`input`,function(n){Sl(e);let a=mE();return Nl(a.newFieldName.set(n.target.value))}),nc(),Qo$1(3,`select`,10),jf(`change`,function(n){Sl(e);let a=mE();return Nl(a.newFieldType.set(n.target.value))}),Qo$1(4,`option`,11),GE(5,`string`),nc(),Qo$1(6,`option`,12),GE(7,`number`),nc(),Qo$1(8,`option`,13),GE(9,`integer`),nc(),Qo$1(10,`option`,14),GE(11,`decimal`),nc(),Qo$1(12,`option`,15),GE(13,`boolean`),nc(),Qo$1(14,`option`,16),GE(15,`enum`),nc(),Qo$1(16,`option`,17),GE(17,`date`),nc(),Qo$1(18,`option`,18),GE(19,`datetime`),nc(),Qo$1(20,`option`,19),GE(21,`time`),nc(),Qo$1(22,`option`,20),GE(23,`guid`),nc(),Qo$1(24,`option`,21),GE(25,`array`),nc(),Qo$1(26,`option`,22),GE(27,`object`),nc()()(),rE(28,gn,1,1,`input`,23),Qo$1(29,`label`,24)(30,`input`,25),jf(`change`,function(n){Sl(e);let a=mE();return Nl(a.newFieldRequired.set(n.target.checked))}),nc(),Qo$1(31,`span`),GE(32,`Always required`),nc()(),Qo$1(33,`div`,26)(34,`button`,27),jf(`click`,function(){Sl(e);let n=mE();return Nl(n.submitNewField())}),GE(35,`Add to Schema`),nc(),Qo$1(36,`button`,27),jf(`click`,function(){Sl(e);let n=mE();return Nl(n.addOpen.set(!1))}),GE(37,`Cancel`),nc()()()}if(o&2){let e=mE();py(2),Af(`value`,e.newFieldName()),py(),Af(`value`,e.newFieldType()),py(25),iE(e.newFieldType()===`enum`?28:-1),py(2),Af(`checked`,e.newFieldRequired())}}function vn(o,t){o&1&&(Qo$1(0,`em`,34),GE(1,`*`),nc())}function hn(o,t){if(o&1){let e=gE();Qo$1(0,`button`,42),jf(`click`,function(){Sl(e);let n=mE().$implicit,a=mE();return Nl(a.removeField.emit(n.id))}),Qo$1(1,`mat-icon`),GE(2,`close`),nc()()}}function bn(o,t){if(o&1&&(Qo$1(0,`span`,43),GE(1),nc()),o&2){let e=mE(2).$implicit;py(),ac(`enum(`,e.enumValues.length,`)`)}}function xn(o,t){o&1&&(Qo$1(0,`span`,44),GE(1,`Required`),nc())}function Cn(o,t){o&1&&(Qo$1(0,`span`,45),GE(1,`Disabled`),nc())}function Tn(o,t){o&1&&(Qo$1(0,`span`,45),GE(1,`Read-Only`),nc())}function En(o,t){o&1&&(Qo$1(0,`span`,46),GE(1,`Hidden`),nc())}function Sn(o,t){o&1&&(Qo$1(0,`span`,44),GE(1,`Auto-Set`),nc())}function Vn(o,t){o&1&&(Qo$1(0,`span`,45),GE(1,`Warn`),nc())}function wn(o,t){o&1&&(Qo$1(0,`span`,47),GE(1,`Conflict`),nc())}function kn(o,t){if(o&1&&(Qo$1(0,`div`,37),rE(1,bn,2,1,`span`,43),rE(2,xn,2,0,`span`,44),rE(3,Cn,2,0,`span`,45),rE(4,Tn,2,0,`span`,45),rE(5,En,2,0,`span`,46),rE(6,Sn,2,0,`span`,44),rE(7,Vn,2,0,`span`,45),rE(8,wn,2,0,`span`,47),nc()),o&2){let e=mE().$implicit,i=KE(0);py(),iE(e.enumValues?.length?1:-1),py(),iE(i?.required?2:-1),py(),iE(i?.disabled?3:-1),py(),iE(i?.readonly?4:-1),py(),iE(i?.hidden?5:-1),py(),iE(i?.hasValueOverride?6:-1),py(),iE(i?.warnings?.length?7:-1),py(),iE(i?.conflict?8:-1)}}function Rn(o,t){if(o&1){let e=gE();Qo$1(0,`input`,51),jf(`input`,function(n){Sl(e);let a=mE(3);return Nl(a.editEnumCsv.set(n.target.value))}),nc()}if(o&2){let e=mE(3);Af(`value`,e.editEnumCsv())}}function Nn(o,t){if(o&1){let e=gE();Qo$1(0,`div`,38)(1,`div`,8)(2,`input`,48),jf(`input`,function(n){Sl(e);let a=mE(2);return Nl(a.editLabel.set(n.target.value))}),nc(),Qo$1(3,`select`,49),jf(`change`,function(n){Sl(e);let a=mE(2);return Nl(a.editType.set(n.target.value))}),Qo$1(4,`option`,11),GE(5,`string`),nc(),Qo$1(6,`option`,12),GE(7,`number`),nc(),Qo$1(8,`option`,13),GE(9,`integer`),nc(),Qo$1(10,`option`,14),GE(11,`decimal`),nc(),Qo$1(12,`option`,15),GE(13,`boolean`),nc(),Qo$1(14,`option`,16),GE(15,`enum`),nc(),Qo$1(16,`option`,17),GE(17,`date`),nc(),Qo$1(18,`option`,18),GE(19,`datetime`),nc(),Qo$1(20,`option`,19),GE(21,`time`),nc(),Qo$1(22,`option`,20),GE(23,`guid`),nc(),Qo$1(24,`option`,21),GE(25,`array`),nc(),Qo$1(26,`option`,22),GE(27,`object`),nc()()(),rE(28,Rn,1,1,`input`,50),Qo$1(29,`label`,24)(30,`input`,25),jf(`change`,function(n){Sl(e);let a=mE(2);return Nl(a.editRequired.set(n.target.checked))}),nc(),Qo$1(31,`span`),GE(32,`Always required`),nc()(),Qo$1(33,`div`,26)(34,`button`,27),jf(`click`,function(){Sl(e);let n=mE().$implicit,a=mE();return Nl(a.saveFieldEdit(n))}),GE(35,`Save`),nc(),Qo$1(36,`button`,27),jf(`click`,function(){Sl(e);let n=mE(2);return Nl(n.editingFieldId.set(null))}),GE(37,`Cancel`),nc()()()}if(o&2){let e=mE(2);py(2),Af(`value`,e.editLabel()),py(),Af(`value`,e.editType()),py(25),iE(e.editType()===`enum`?28:-1),py(2),Af(`checked`,e.editRequired())}}function In(o,t){if(o&1){let e=gE();sp(0),Qo$1(1,`div`,29),jf(`dragstart`,function(n){let a=Sl(e).$implicit,r=mE();return Nl(r.onFieldDragStart(n,a))})(`contextmenu`,function(n){let a=Sl(e).$implicit,r=mE();return Nl(r.fieldContextMenu.emit({event:n,field:a}))}),Qo$1(2,`div`,30)(3,`button`,31),jf(`click`,function(){let n=Sl(e).$implicit,a=mE();return Nl(a.fieldSelected.emit(n.id))}),Qo$1(4,`span`,32),GE(5),nc(),Qo$1(6,`span`,33),GE(7),rE(8,vn,2,0,`em`,34),nc()(),Qo$1(9,`button`,35),jf(`click`,function(){let n=Sl(e).$implicit,a=mE();return Nl(a.startEditField(n))}),Qo$1(10,`mat-icon`),GE(11,`edit`),nc()(),rE(12,hn,3,0,`button`,36),nc(),rE(13,kn,9,8,`div`,37),rE(14,Nn,38,4,`div`,38),Qo$1(15,`div`,39)(16,`button`,40),jf(`click`,function(){let n=Sl(e).$implicit,a=mE();return Nl(a.addConditionForField.emit(n.id))}),GE(17,` + Condition `),nc(),Qo$1(18,`button`,41),jf(`click`,function(){let n=Sl(e).$implicit,a=mE();return Nl(a.addTargetForField.emit(n.id))}),GE(19,` + Target `),nc()()()}if(o&2){let e=t.$implicit,i=mE(),n=YE(i.fieldStates()[e.id]);py(),Wf(`selected`,i.selectedFieldId()===e.id)(`is-hidden`,n?.hidden)(`is-conflict`,n?.conflict),py(2),kf(`title`,e.label+` (`+e.name+`)`),py(2),Xf(e.type),py(),kf(`title`,e.name),py(),ac(` `,e.name),py(),iE(n?.required??e.required?8:-1),py(4),iE(i.fields().length>1?12:-1),py(),iE(e.enumValues?.length||n?.required||n?.disabled||n?.readonly||n?.hidden||n?.hasValueOverride||n?.warnings?.length||n?.conflict?13:-1),py(),iE(i.editingFieldId()===e.id?14:-1)}}function Fn(o,t){o&1&&(Qo$1(0,`div`,7),GE(1,`No matching fields. Add a field or import JSON / Schema.`),nc())}var dt=class o{fields=DR.required();fieldStates=DR({});selectedFieldId=DR(null);fieldSelected=IR();addConditionForField=IR();addTargetForField=IR();createField=IR();updateField=IR();removeField=IR();fieldContextMenu=IR();fieldDragStart=IR();filterQuery=$n$1(``);addOpen=$n$1(!1);newFieldName=$n$1(``);newFieldType=$n$1(`string`);newFieldEnumCsv=$n$1(``);newFieldRequired=$n$1(!1);editingFieldId=$n$1(null);editLabel=$n$1(``);editType=$n$1(`string`);editEnumCsv=$n$1(``);editRequired=$n$1(!1);filteredFields=DI(()=>{let t=this.filterQuery().trim().toLowerCase(),e=this.fields();return t?e.filter(i=>i.name.toLowerCase().includes(t)||i.label.toLowerCase().includes(t)||i.type.toLowerCase().includes(t)):e});onFieldDragStart(t,e){this.fieldDragStart.emit(e),t.dataTransfer&&(t.dataTransfer.setData(`application/x-vr-field`,e.id),t.dataTransfer.setData(`text/plain`,e.id),t.dataTransfer.effectAllowed=`copy`)}submitNewField(){let t=this.newFieldName().trim();if(!t)return;let e=t.replace(/\s+/g,`_`),i=this.newFieldType(),n=i===`enum`?this.newFieldEnumCsv().split(`,`).map(a=>a.trim()).filter(Boolean):void 0;this.createField.emit({id:e,name:e,label:ue(e),type:i,required:this.newFieldRequired(),enumValues:n&&n.length>0?n:i===`enum`?[`optionA`,`optionB`]:void 0,defaultValue:i===`boolean`?!1:i===`number`||i===`integer`||i===`decimal`?0:i===`array`?[]:i===`object`?{}:n?.[0]??``}),this.newFieldName.set(``),this.newFieldEnumCsv.set(``),this.newFieldRequired.set(!1),this.addOpen.set(!1)}startEditField(t){if(this.editingFieldId()===t.id){this.editingFieldId.set(null);return}this.editingFieldId.set(t.id),this.editLabel.set(t.label),this.editType.set(t.type),this.editEnumCsv.set(t.enumValues?.join(`, `)??``),this.editRequired.set(!!t.required)}saveFieldEdit(t){let e=this.editType(),i=e===`enum`?this.editEnumCsv().split(`,`).map(n=>n.trim()).filter(Boolean):void 0;this.updateField.emit(l(k({},t),{label:this.editLabel().trim()||t.label,type:e,required:this.editRequired(),enumValues:i&&i.length>0?i:e===`enum`?[`optionA`,`optionB`]:void 0,defaultValue:e===`boolean`?!!t.defaultValue:e===`number`||e===`integer`||e===`decimal`?typeof t.defaultValue==`number`?t.defaultValue:0:i?.[0]??(typeof t.defaultValue==`string`?t.defaultValue:``)})),this.editingFieldId.set(null)}static ɵfac=function(e){return new(e||o)};static ɵcmp=Lv({type:o,selectors:[[`app-schema-field-panel`]],inputs:{fields:[1,`fields`],fieldStates:[1,`fieldStates`],selectedFieldId:[1,`selectedFieldId`]},outputs:{fieldSelected:`fieldSelected`,addConditionForField:`addConditionForField`,addTargetForField:`addTargetForField`,createField:`createField`,updateField:`updateField`,removeField:`removeField`,fieldContextMenu:`fieldContextMenu`,fieldDragStart:`fieldDragStart`},decls:13,vars:3,consts:[[1,`sfp-panel`],[1,`sfp-search-row`],[`type`,`search`,`placeholder`,`Filter fields…`,`aria-label`,`Filter schema fields`,1,`sfp-search-input`,3,`input`,`value`],[`type`,`button`,`aria-label`,`Add custom field`,`title`,`Add a new schema field`,1,`sfp-action-btn`,3,`click`],[1,`sfp-add-drawer`],[1,`sfp-list`],[`draggable`,`true`,`title`,`Drag onto canvas to create a Condition or Target, or right-click for actions`,1,`sfp-row`,3,`selected`,`is-hidden`,`is-conflict`],[1,`sfp-empty`],[1,`sfp-add-grid`],[`type`,`text`,`placeholder`,`fieldName or items[*].qty`,`aria-label`,`New field name`,3,`input`,`value`],[`aria-label`,`New field type`,3,`change`,`value`],[`value`,`string`],[`value`,`number`],[`value`,`integer`],[`value`,`decimal`],[`value`,`boolean`],[`value`,`enum`],[`value`,`date`],[`value`,`datetime`],[`value`,`time`],[`value`,`guid`],[`value`,`array`],[`value`,`object`],[`type`,`text`,`placeholder`,`Enum choices: basic, pro, enterprise`,`aria-label`,`Enum values comma separated`,1,`sfp-search-input`,3,`value`],[1,`sfp-check-line`],[`type`,`checkbox`,3,`change`,`checked`],[1,`sfp-add-actions`],[`type`,`button`,1,`sfp-action-btn`,3,`click`],[`type`,`text`,`placeholder`,`Enum choices: basic, pro, enterprise`,`aria-label`,`Enum values comma separated`,1,`sfp-search-input`,3,`input`,`value`],[`draggable`,`true`,`title`,`Drag onto canvas to create a Condition or Target, or right-click for actions`,1,`sfp-row`,3,`dragstart`,`contextmenu`],[1,`sfp-row-head`],[`type`,`button`,1,`sfp-select-btn`,3,`click`],[1,`sfp-type-badge`],[1,`sfp-name`],[1,`sfp-req-star`],[`type`,`button`,`aria-label`,`Edit field`,`title`,`Edit field label, type & enum choices`,1,`sfp-action-btn`,3,`click`],[`type`,`button`,`aria-label`,`Remove field`,`title`,`Remove field from schema`,1,`sfp-action-btn`,`danger`],[1,`sfp-badges`],[1,`sfp-edit-box`],[1,`sfp-row-actions`],[`type`,`button`,`title`,`Add Condition block driven by this field`,1,`sfp-action-btn`,3,`click`],[`type`,`button`,`title`,`Add Target block affected by rules`,1,`sfp-action-btn`,3,`click`],[`type`,`button`,`aria-label`,`Remove field`,`title`,`Remove field from schema`,1,`sfp-action-btn`,`danger`,3,`click`],[1,`sfp-chip`],[1,`sfp-chip`,`req`],[1,`sfp-chip`,`dis`],[1,`sfp-chip`,`hid`],[1,`sfp-chip`,`conflict`],[`type`,`text`,`placeholder`,`Display label`,`aria-label`,`Edit field label`,3,`input`,`value`],[`aria-label`,`Edit field type`,3,`change`,`value`],[`type`,`text`,`placeholder`,`current, saving, business`,`aria-label`,`Edit enum values comma separated`,1,`sfp-search-input`,3,`value`],[`type`,`text`,`placeholder`,`current, saving, business`,`aria-label`,`Edit enum values comma separated`,1,`sfp-search-input`,3,`input`,`value`]],template:function(e,i){e&1&&(Qo$1(0,`div`,0)(1,`div`,1)(2,`input`,2),jf(`input`,function(a){return i.filterQuery.set(a.target.value)}),nc(),Qo$1(3,`button`,3),jf(`click`,function(){return i.addOpen.set(!i.addOpen())}),Qo$1(4,`mat-icon`),GE(5,`add`),nc(),Qo$1(6,`span`),GE(7,`Field`),nc()()(),rE(8,yn,38,4,`div`,4),Qo$1(9,`div`,5),cE(10,In,20,15,`div`,6,_n,!1,Fn,2,0,`div`,7),nc()()),e&2&&(py(2),Af(`value`,i.filterQuery()),py(6),iE(i.addOpen()?8:-1),py(2),lE(i.filteredFields()))},dependencies:[Ue$1,Ge$1],styles:[`[_nghost-%COMP%]{display:flex;flex-direction:column;min-height:0;height:100%}.sfp-panel[_ngcontent-%COMP%]{display:flex;flex-direction:column;height:100%;min-height:0;background:var(--%NS%dt-surface)}.sfp-search-row[_ngcontent-%COMP%]{display:flex;align-items:center;gap:6px;padding:8px 10px;border-bottom:1px solid var(--%NS%dt-border);background:var(--%NS%dt-surface-header)}.sfp-search-input[_ngcontent-%COMP%]{flex:1 1 auto;min-width:0;min-height:30px;padding:4px 10px;border-radius:var(--%NS%dt-radius-pill);border:1px solid var(--%NS%dt-border);background:var(--%NS%dt-surface-2);color:var(--%NS%dt-text);font-family:var(--%NS%dt-font);font-size:var(--%NS%dt-font-xs)}.sfp-search-input[_ngcontent-%COMP%]:focus{outline:none;border-color:var(--%NS%dt-accent)}.sfp-add-drawer[_ngcontent-%COMP%]{display:flex;flex-direction:column;gap:6px;padding:8px 10px;border-bottom:1px solid var(--%NS%dt-border);background:var(--%NS%dt-surface-2)}.sfp-add-grid[_ngcontent-%COMP%]{display:grid;grid-template-columns:1fr 100px;gap:6px}.sfp-add-grid[_ngcontent-%COMP%]   input[_ngcontent-%COMP%], .sfp-add-grid[_ngcontent-%COMP%]   select[_ngcontent-%COMP%]{min-width:0;min-height:30px;padding:4px 8px;border-radius:var(--%NS%dt-radius-sm);border:1px solid var(--%NS%dt-border);background:var(--%NS%dt-surface);color:var(--%NS%dt-text);font-family:var(--%NS%dt-font);font-size:var(--%NS%dt-font-xs)}.sfp-add-actions[_ngcontent-%COMP%]{display:flex;align-items:center;gap:6px;flex-wrap:wrap}.sfp-edit-box[_ngcontent-%COMP%]{display:flex;flex-direction:column;gap:6px;padding:8px;border-radius:var(--%NS%dt-radius-sm);border:1px solid var(--%NS%dt-border);background:var(--%NS%dt-surface-2)}.sfp-check-line[_ngcontent-%COMP%]{display:inline-flex;align-items:center;gap:6px;font-size:var(--%NS%dt-font-xs);color:var(--%NS%dt-text);cursor:pointer}.sfp-list[_ngcontent-%COMP%]{flex:1 1 auto;min-height:0;overflow-y:auto;padding:6px;display:flex;flex-direction:column;gap:6px;background:var(--%NS%dt-surface-2)}.sfp-row[_ngcontent-%COMP%]{display:flex;flex-direction:column;gap:6px;padding:8px 10px;border-radius:var(--%NS%dt-radius-md);border:1px solid var(--%NS%dt-border);background:var(--%NS%dt-surface);color:var(--%NS%dt-text)}.sfp-row.selected[_ngcontent-%COMP%]{border-color:var(--%NS%dt-accent);box-shadow:0 0 0 1px var(--%NS%dt-focus-ring)}.sfp-row.is-hidden[_ngcontent-%COMP%]{border-style:dashed;background:var(--%NS%dt-surface-header)}.sfp-row.is-conflict[_ngcontent-%COMP%]{border-color:var(--%NS%dt-error)}.sfp-row-head[_ngcontent-%COMP%]{display:flex;align-items:center;gap:6px;min-width:0}.sfp-select-btn[_ngcontent-%COMP%]{flex:1 1 auto;min-width:0;display:flex;align-items:center;gap:6px;padding:0;border:0;background:transparent;color:inherit;font:inherit;text-align:left;cursor:pointer}@media(max-width:760px){.sfp-select-btn[_ngcontent-%COMP%]{min-height:var(--%NS%dt-touch-min)}}.sfp-type-badge[_ngcontent-%COMP%]{font-size:var(--%NS%dt-font-xs);font-weight:700;padding:1px 6px;border-radius:var(--%NS%dt-radius-xs);font-family:var(--%NS%dt-code-font);background:var(--%NS%dt-surface-2);border:1px solid var(--%NS%dt-border);color:var(--%NS%dt-text);flex-shrink:0}.sfp-name[_ngcontent-%COMP%]{flex:1 1 auto;min-width:0;font-size:var(--%NS%dt-font-xs);font-weight:600;font-family:var(--%NS%dt-code-font);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.sfp-req-star[_ngcontent-%COMP%]{color:var(--%NS%dt-diagram-req-star);font-style:normal;font-weight:700;margin-left:2px}.sfp-badges[_ngcontent-%COMP%]{display:flex;align-items:center;flex-wrap:wrap;gap:4px}.sfp-chip[_ngcontent-%COMP%]{font-size:var(--%NS%dt-font-xs);font-weight:700;padding:1px 6px;border-radius:var(--%NS%dt-radius-pill);border:1px solid var(--%NS%dt-border);background:var(--%NS%dt-surface-2);color:var(--%NS%dt-text-muted)}.sfp-chip.req[_ngcontent-%COMP%]{border-color:var(--%NS%dt-accent-border);background:var(--%NS%dt-accent-soft);color:var(--%NS%dt-accent-text)}.sfp-chip.dis[_ngcontent-%COMP%]{border-color:var(--%NS%dt-warning-border);background:var(--%NS%dt-warning-bg);color:var(--%NS%dt-warning)}.sfp-chip.hid[_ngcontent-%COMP%]{border-color:var(--%NS%dt-border-strong);background:var(--%NS%dt-surface-header);color:var(--%NS%dt-text-muted)}.sfp-chip.conflict[_ngcontent-%COMP%]{border-color:var(--%NS%dt-error-border);background:var(--%NS%dt-error-bg);color:var(--%NS%dt-error)}.sfp-row-actions[_ngcontent-%COMP%]{display:flex;align-items:center;flex-wrap:wrap;gap:4px}.sfp-action-btn[_ngcontent-%COMP%]{display:inline-flex;align-items:center;gap:3px;min-height:24px;padding:2px 8px;border-radius:var(--%NS%dt-radius-pill);border:1px solid var(--%NS%dt-border);background:var(--%NS%dt-surface-2);color:var(--%NS%dt-text);font-family:var(--%NS%dt-font);font-size:var(--%NS%dt-font-xs);font-weight:600;cursor:pointer}.sfp-action-btn[_ngcontent-%COMP%]   mat-icon[_ngcontent-%COMP%]{font-size:14px;width:14px;height:14px}.sfp-action-btn[_ngcontent-%COMP%]:hover{border-color:var(--%NS%dt-accent-border);background:var(--%NS%dt-accent-soft);color:var(--%NS%dt-accent-text)}.sfp-action-btn.danger[_ngcontent-%COMP%]:hover{border-color:var(--%NS%dt-error-border);background:var(--%NS%dt-error-bg);color:var(--%NS%dt-error)}@media(max-width:760px){.sfp-action-btn[_ngcontent-%COMP%]{min-height:var(--%NS%dt-touch-min)}}.sfp-empty[_ngcontent-%COMP%]{padding:20px 12px;text-align:center;font-size:var(--%NS%dt-font-xs);color:var(--%NS%dt-text-muted)}`]})};function D(o){return`'${(o??``).replace(/'/g,`''`)}'`}function Fe(o){return o.toLowerCase().replace(/[^a-z0-9]+/g,`-`).replace(/^-+|-+$/g,``)||`validation-rule-set`}function wt(o,t,e=/* @__PURE__ */ new Set){if(e.has(o))return{kind:`unwired`};let i=new Set(e);i.add(o);let n=t.nodes.find(u=>u.id===o);if(!n)return{kind:`unwired`};if(n.kind===`condition`&&n.condition)return k({kind:`condition`,fieldId:n.condition.fieldId,operator:n.condition.operator,value:n.condition.value},n.condition.compareMode===`field`&&n.condition.compareFieldId?{compareMode:`field`,compareFieldId:n.condition.compareFieldId}:{});let r=t.edges.filter(u=>u.toNodeId===o).map(u=>u.fromNodeId).map(u=>wt(u,t,i));return n.kind===`group`&&n.group?{kind:`group`,combinator:n.group.combinator,negate:!!n.group.negate,children:r}:r.length===1?r[0]:{kind:`group`,combinator:`OR`,negate:!1,children:r}}var ct=/* @__PURE__ */ new Set([`setValue`,`min`,`max`,`minLength`,`maxLength`,`pattern`,`customError`,`warning`]);function Ln(o){let t=new Map(o.nodes.map(n=>[n.id,n])),e=new Map(o.fields.map(n=>[n.id,n])),i=[];for(let n of o.edges){let a=t.get(n.fromNodeId),r=t.get(n.toNodeId);if(!a||a.kind!==`effect`||!a.effect||!r||r.kind!==`target`||!r.target)continue;let u=wt(a.id,o),d=we(a.id,o),p=e.get(r.target.fieldId)?.label??r.target.fieldId,y=a.effect.effectType,C=ct.has(y)?a.effect.setValue??``:y===`clearValue`?``:null,_=a.effect.elseEffectType??null,g=_&&ct.has(_)?a.effect.elseSetValue??``:_===`clearValue`?``:null,w=a.effect.elseMessage??null,k=typeof a.effect.priority==`number`&&Number.isFinite(a.effect.priority)?Math.round(a.effect.priority):100,v=a.effect.enabled!==!1;i.push({compiledId:`${a.id}__${r.id}`,targetFieldId:r.target.fieldId,effectType:y,effectValue:C,elseEffectType:_,elseEffectValue:g,elseEffectMessage:w,conditionExprJson:JSON.stringify(u),englishSummary:`When ${d} -> ${y}${C!==null?` (${C})`:``} ${p}`,effectMessage:a.effect.message??``,priority:k,isActive:v})}return i.sort((n,a)=>n.priority-a.priority||n.compiledId.localeCompare(a.compiledId)),i}function Ni(o){return o===`sqlserver`?`-- ============================================================================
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
);`}function Ii(o,t,e){let i=D(e),n=D(JSON.stringify(o.fields)),a=o.scenarios?.length?D(JSON.stringify(o.scenarios)):`NULL`,r=Ln(o),u=o.nodes.map(_=>{let g=_.condition?.fieldId??_.target?.fieldId??null,w=_.condition?.operator??null,k=_.condition?_.condition.value:null,v=_.condition?.compareMode??(_.kind===`condition`?`constant`:null),T=_.condition?.compareMode===`field`?_.condition.compareFieldId??null:null,E=_.group?.combinator??null,B=_.group?.negate?1:0,S=_.effect?.effectType??null,F=S&&ct.has(S)?_.effect.setValue??``:S===`clearValue`?``:null,q=_.effect?.message??null,Y=_.effect?.elseEffectType??null,V=Y&&ct.has(Y)?_.effect.elseSetValue??``:Y===`clearValue`?``:null,G=_.effect?.elseMessage??null,H=_.effect?.enabled===!1?0:1,X=typeof _.effect?.priority==`number`?Math.round(_.effect.priority):100,Q=_.effect?.onlyIfEmpty?1:0,I=_.effect?.resetOnFalse?1:0,O=_.group?.label??null;return{id:_.id,kind:_.kind,fieldId:g,op:w,val:k,compareMode:v,compareFieldId:T,comb:E,neg:B,effType:S,effVal:F,effMsg:q,elseEffType:Y,elseEffVal:V,elseEffMsg:G,isEnabled:H,priority:X,onlyIfEmpty:Q,resetOnFalse:I,label:O,x:Math.round(_.x),y:Math.round(_.y)}});if(t===`sqlserver`){let _=u.map(v=>D(v.id)).join(`, `),g=o.edges.map(v=>D(v.id)).join(`, `),w=r.map(v=>D(v.compiledId)).join(`, `),k=[`-- ============================================================================`,`-- Dynamic Save / Update Query (INSERT + UPDATE via MERGE) for: ${o.name}`,`-- Nodes: ${o.nodes.length} | Wires: ${o.edges.length} | Compiled Rules: ${r.length}`,`-- ============================================================================`,`BEGIN TRANSACTION;`,``,`-- 1. Insert or update rule set metadata`,`MERGE INTO dbo.vr_rule_sets AS target`,`USING (VALUES (${i}, ${D(o.name)}, ${o.version}, ${n}, ${a})) AS src (rule_set_key, name, version, schema_fields_json, scenarios_json)`,`ON target.rule_set_key = src.rule_set_key`,`WHEN MATCHED THEN`,`  UPDATE SET name = src.name, version = target.version + 1, schema_fields_json = src.schema_fields_json, scenarios_json = src.scenarios_json, updated_at = SYSUTCDATETIME()`,`WHEN NOT MATCHED THEN`,`  INSERT (rule_set_key, name, version, schema_fields_json, scenarios_json) VALUES (src.rule_set_key, src.name, src.version, src.schema_fields_json, src.scenarios_json);`,``,`-- 2. Remove deleted edges / blocks / compiled rules for this rule set`,o.edges.length?`DELETE FROM dbo.vr_rule_edges WHERE rule_set_key = ${i} AND edge_id NOT IN (${g});`:`DELETE FROM dbo.vr_rule_edges WHERE rule_set_key = ${i};`,u.length?`DELETE FROM dbo.vr_rule_blocks WHERE rule_set_key = ${i} AND block_id NOT IN (${_});`:`DELETE FROM dbo.vr_rule_blocks WHERE rule_set_key = ${i};`,r.length?`DELETE FROM dbo.vr_compiled_rules WHERE rule_set_key = ${i} AND compiled_rule_id NOT IN (${w});`:`DELETE FROM dbo.vr_compiled_rules WHERE rule_set_key = ${i};`];if(u.length>0){k.push(``,`-- 3. Upsert visual blocks (Condition / Group / Effect / Target)`);let v=u.map(T=>`  (${i}, ${D(T.id)}, ${D(T.kind)}, ${T.fieldId?D(T.fieldId):`NULL`}, ${T.op?D(T.op):`NULL`}, ${T.val!==null?D(T.val):`NULL`}, ${T.compareMode?D(T.compareMode):`NULL`}, ${T.compareFieldId?D(T.compareFieldId):`NULL`}, ${T.comb?D(T.comb):`NULL`}, ${T.neg}, ${T.effType?D(T.effType):`NULL`}, ${T.effVal!==null?D(T.effVal):`NULL`}, ${T.effMsg?D(T.effMsg):`NULL`}, ${T.elseEffType?D(T.elseEffType):`NULL`}, ${T.elseEffVal!==null?D(T.elseEffVal):`NULL`}, ${T.elseEffMsg?D(T.elseEffMsg):`NULL`}, ${T.isEnabled}, ${T.priority}, ${T.onlyIfEmpty}, ${T.resetOnFalse}, ${T.label?D(T.label):`NULL`}, ${T.x}, ${T.y})`).join(`,
`);k.push(`MERGE INTO dbo.vr_rule_blocks AS target`,`USING (VALUES
${v}
) AS src (rule_set_key, block_id, block_kind, field_id, operator, compare_value, compare_mode, compare_field_id, combinator, negate_flag, effect_type, effect_value, effect_message, else_effect_type, else_effect_value, else_effect_message, is_enabled, priority, only_if_empty, reset_on_false, label, pos_x, pos_y)`,`ON target.rule_set_key = src.rule_set_key AND target.block_id = src.block_id`,`WHEN MATCHED THEN`,`  UPDATE SET block_kind = src.block_kind, field_id = src.field_id, operator = src.operator, compare_value = src.compare_value, compare_mode = src.compare_mode, compare_field_id = src.compare_field_id, combinator = src.combinator, negate_flag = src.negate_flag, effect_type = src.effect_type, effect_value = src.effect_value, effect_message = src.effect_message, else_effect_type = src.else_effect_type, else_effect_value = src.else_effect_value, else_effect_message = src.else_effect_message, is_enabled = src.is_enabled, priority = src.priority, only_if_empty = src.only_if_empty, reset_on_false = src.reset_on_false, label = src.label, pos_x = src.pos_x, pos_y = src.pos_y`,`WHEN NOT MATCHED THEN`,`  INSERT (rule_set_key, block_id, block_kind, field_id, operator, compare_value, compare_mode, compare_field_id, combinator, negate_flag, effect_type, effect_value, effect_message, else_effect_type, else_effect_value, else_effect_message, is_enabled, priority, only_if_empty, reset_on_false, label, pos_x, pos_y)`,`  VALUES (src.rule_set_key, src.block_id, src.block_kind, src.field_id, src.operator, src.compare_value, src.compare_mode, src.compare_field_id, src.combinator, src.negate_flag, src.effect_type, src.effect_value, src.effect_message, src.else_effect_type, src.else_effect_value, src.else_effect_message, src.is_enabled, src.priority, src.only_if_empty, src.reset_on_false, src.label, src.pos_x, src.pos_y);`)}if(o.edges.length>0){k.push(``,`-- 4. Upsert block connection wires`);let v=o.edges.map(T=>`  (${i}, ${D(T.id)}, ${D(T.fromNodeId)}, ${D(T.toNodeId)})`).join(`,
`);k.push(`MERGE INTO dbo.vr_rule_edges AS target`,`USING (VALUES
${v}
) AS src (rule_set_key, edge_id, from_block_id, to_block_id)`,`ON target.rule_set_key = src.rule_set_key AND target.edge_id = src.edge_id`,`WHEN MATCHED THEN`,`  UPDATE SET from_block_id = src.from_block_id, to_block_id = src.to_block_id`,`WHEN NOT MATCHED THEN`,`  INSERT (rule_set_key, edge_id, from_block_id, to_block_id) VALUES (src.rule_set_key, src.edge_id, src.from_block_id, src.to_block_id);`)}if(r.length>0){k.push(``,`-- 5. Upsert compiled runtime rules (for fast API/backend lookup)`);let v=r.map(T=>`  (${i}, ${D(T.compiledId)}, ${D(T.targetFieldId)}, ${D(T.effectType)}, ${T.effectValue!==null?D(T.effectValue):`NULL`}, ${D(T.conditionExprJson)}, ${D(T.englishSummary)}, ${T.effectMessage?D(T.effectMessage):`NULL`}, ${T.priority}, ${T.isActive?1:0})`).join(`,
`);k.push(`MERGE INTO dbo.vr_compiled_rules AS target`,`USING (VALUES
${v}
) AS src (rule_set_key, compiled_rule_id, target_field_id, effect_type, effect_value, condition_expr_json, english_summary, effect_message, priority, is_active)`,`ON target.rule_set_key = src.rule_set_key AND target.compiled_rule_id = src.compiled_rule_id`,`WHEN MATCHED THEN`,`  UPDATE SET target_field_id = src.target_field_id, effect_type = src.effect_type, effect_value = src.effect_value, condition_expr_json = src.condition_expr_json, english_summary = src.english_summary, effect_message = src.effect_message, priority = src.priority, is_active = src.is_active`,`WHEN NOT MATCHED THEN`,`  INSERT (rule_set_key, compiled_rule_id, target_field_id, effect_type, effect_value, condition_expr_json, english_summary, effect_message, priority, is_active)`,`  VALUES (src.rule_set_key, src.compiled_rule_id, src.target_field_id, src.effect_type, src.effect_value, src.condition_expr_json, src.english_summary, src.effect_message, src.priority, src.is_active);`)}return k.push(``,`COMMIT TRANSACTION;`,``,`-- Verify saved rules:`,`SELECT target_field_id, effect_type, effect_value, priority, is_active, english_summary, condition_expr_json FROM dbo.vr_compiled_rules WHERE rule_set_key = ${i} ORDER BY priority;`),k.join(`
`)}if(t===`postgresql`){let _=u.map(v=>D(v.id)).join(`, `),g=o.edges.map(v=>D(v.id)).join(`, `),w=r.map(v=>D(v.compiledId)).join(`, `),k=[`-- ============================================================================`,`-- Dynamic Save / Update Query (INSERT ... ON CONFLICT DO UPDATE) for: ${o.name}`,`-- Nodes: ${o.nodes.length} | Wires: ${o.edges.length} | Compiled Rules: ${r.length}`,`-- ============================================================================`,`BEGIN;`,``,`INSERT INTO vr_rule_sets (rule_set_key, name, version, schema_fields_json, scenarios_json)`,`VALUES (${i}, ${D(o.name)}, ${o.version}, ${n}::jsonb, ${a===`NULL`?`NULL`:`${a}::jsonb`})`,`ON CONFLICT (rule_set_key) DO UPDATE SET`,`  name = EXCLUDED.name,`,`  version = vr_rule_sets.version + 1,`,`  schema_fields_json = EXCLUDED.schema_fields_json,`,`  scenarios_json = EXCLUDED.scenarios_json,`,`  updated_at = NOW();`,``,o.edges.length?`DELETE FROM vr_rule_edges WHERE rule_set_key = ${i} AND edge_id NOT IN (${g});`:`DELETE FROM vr_rule_edges WHERE rule_set_key = ${i};`,u.length?`DELETE FROM vr_rule_blocks WHERE rule_set_key = ${i} AND block_id NOT IN (${_});`:`DELETE FROM vr_rule_blocks WHERE rule_set_key = ${i};`,r.length?`DELETE FROM vr_compiled_rules WHERE rule_set_key = ${i} AND compiled_rule_id NOT IN (${w});`:`DELETE FROM vr_compiled_rules WHERE rule_set_key = ${i};`];if(u.length>0){let v=u.map(T=>`  (${i}, ${D(T.id)}, ${D(T.kind)}, ${T.fieldId?D(T.fieldId):`NULL`}, ${T.op?D(T.op):`NULL`}, ${T.val!==null?D(T.val):`NULL`}, ${T.compareMode?D(T.compareMode):`NULL`}, ${T.compareFieldId?D(T.compareFieldId):`NULL`}, ${T.comb?D(T.comb):`NULL`}, ${T.neg?`TRUE`:`FALSE`}, ${T.effType?D(T.effType):`NULL`}, ${T.effVal!==null?D(T.effVal):`NULL`}, ${T.effMsg?D(T.effMsg):`NULL`}, ${T.elseEffType?D(T.elseEffType):`NULL`}, ${T.elseEffVal!==null?D(T.elseEffVal):`NULL`}, ${T.elseEffMsg?D(T.elseEffMsg):`NULL`}, ${T.isEnabled?`TRUE`:`FALSE`}, ${T.priority}, ${T.onlyIfEmpty?`TRUE`:`FALSE`}, ${T.resetOnFalse?`TRUE`:`FALSE`}, ${T.label?D(T.label):`NULL`}, ${T.x}, ${T.y})`).join(`,
`);k.push(``,`INSERT INTO vr_rule_blocks (rule_set_key, block_id, block_kind, field_id, operator, compare_value, compare_mode, compare_field_id, combinator, negate_flag, effect_type, effect_value, effect_message, else_effect_type, else_effect_value, else_effect_message, is_enabled, priority, only_if_empty, reset_on_false, label, pos_x, pos_y)`,`VALUES
${v}`,`ON CONFLICT (rule_set_key, block_id) DO UPDATE SET`,`  block_kind = EXCLUDED.block_kind, field_id = EXCLUDED.field_id, operator = EXCLUDED.operator,`,`  compare_value = EXCLUDED.compare_value, compare_mode = EXCLUDED.compare_mode, compare_field_id = EXCLUDED.compare_field_id,`,`  combinator = EXCLUDED.combinator, negate_flag = EXCLUDED.negate_flag, effect_type = EXCLUDED.effect_type,`,`  effect_value = EXCLUDED.effect_value, effect_message = EXCLUDED.effect_message,`,`  else_effect_type = EXCLUDED.else_effect_type, else_effect_value = EXCLUDED.else_effect_value, else_effect_message = EXCLUDED.else_effect_message,`,`  is_enabled = EXCLUDED.is_enabled,`,`  priority = EXCLUDED.priority, only_if_empty = EXCLUDED.only_if_empty, reset_on_false = EXCLUDED.reset_on_false,`,`  label = EXCLUDED.label, pos_x = EXCLUDED.pos_x, pos_y = EXCLUDED.pos_y;`)}if(o.edges.length>0){let v=o.edges.map(T=>`  (${i}, ${D(T.id)}, ${D(T.fromNodeId)}, ${D(T.toNodeId)})`).join(`,
`);k.push(``,`INSERT INTO vr_rule_edges (rule_set_key, edge_id, from_block_id, to_block_id)`,`VALUES
${v}`,`ON CONFLICT (rule_set_key, edge_id) DO UPDATE SET`,`  from_block_id = EXCLUDED.from_block_id, to_block_id = EXCLUDED.to_block_id;`)}if(r.length>0){let v=r.map(T=>`  (${i}, ${D(T.compiledId)}, ${D(T.targetFieldId)}, ${D(T.effectType)}, ${T.effectValue!==null?D(T.effectValue):`NULL`}, ${D(T.conditionExprJson)}::jsonb, ${D(T.englishSummary)}, ${T.effectMessage?D(T.effectMessage):`NULL`}, ${T.priority}, ${T.isActive?`TRUE`:`FALSE`})`).join(`,
`);k.push(``,`INSERT INTO vr_compiled_rules (rule_set_key, compiled_rule_id, target_field_id, effect_type, effect_value, condition_expr_json, english_summary, effect_message, priority, is_active)`,`VALUES
${v}`,`ON CONFLICT (rule_set_key, compiled_rule_id) DO UPDATE SET`,`  target_field_id = EXCLUDED.target_field_id, effect_type = EXCLUDED.effect_type, effect_value = EXCLUDED.effect_value,`,`  condition_expr_json = EXCLUDED.condition_expr_json, english_summary = EXCLUDED.english_summary,`,`  effect_message = EXCLUDED.effect_message, priority = EXCLUDED.priority, is_active = EXCLUDED.is_active;`)}return k.push(``,`COMMIT;`,``,`SELECT target_field_id, effect_type, effect_value, priority, is_active, english_summary, condition_expr_json FROM vr_compiled_rules WHERE rule_set_key = ${i} ORDER BY priority;`),k.join(`
`)}let d=u.map(_=>D(_.id)).join(`, `),p=o.edges.map(_=>D(_.id)).join(`, `),y=r.map(_=>D(_.compiledId)).join(`, `),C=[`-- ============================================================================`,`-- Dynamic Save / Update Query (INSERT ... ON DUPLICATE KEY UPDATE) for: ${o.name}`,`-- Nodes: ${o.nodes.length} | Wires: ${o.edges.length} | Compiled Rules: ${r.length}`,`-- ============================================================================`,`START TRANSACTION;`,``,`INSERT INTO vr_rule_sets (rule_set_key, name, version, schema_fields_json, scenarios_json)`,`VALUES (${i}, ${D(o.name)}, ${o.version}, ${n}, ${a})`,`ON DUPLICATE KEY UPDATE`,`  name = VALUES(name),`,`  version = version + 1,`,`  schema_fields_json = VALUES(schema_fields_json),`,`  scenarios_json = VALUES(scenarios_json);`,``,o.edges.length?`DELETE FROM vr_rule_edges WHERE rule_set_key = ${i} AND edge_id NOT IN (${p});`:`DELETE FROM vr_rule_edges WHERE rule_set_key = ${i};`,u.length?`DELETE FROM vr_rule_blocks WHERE rule_set_key = ${i} AND block_id NOT IN (${d});`:`DELETE FROM vr_rule_blocks WHERE rule_set_key = ${i};`,r.length?`DELETE FROM vr_compiled_rules WHERE rule_set_key = ${i} AND compiled_rule_id NOT IN (${y});`:`DELETE FROM vr_compiled_rules WHERE rule_set_key = ${i};`];if(u.length>0){let _=u.map(g=>`  (${i}, ${D(g.id)}, ${D(g.kind)}, ${g.fieldId?D(g.fieldId):`NULL`}, ${g.op?D(g.op):`NULL`}, ${g.val!==null?D(g.val):`NULL`}, ${g.compareMode?D(g.compareMode):`NULL`}, ${g.compareFieldId?D(g.compareFieldId):`NULL`}, ${g.comb?D(g.comb):`NULL`}, ${g.neg}, ${g.effType?D(g.effType):`NULL`}, ${g.effVal!==null?D(g.effVal):`NULL`}, ${g.effMsg?D(g.effMsg):`NULL`}, ${g.elseEffType?D(g.elseEffType):`NULL`}, ${g.elseEffVal!==null?D(g.elseEffVal):`NULL`}, ${g.elseEffMsg?D(g.elseEffMsg):`NULL`}, ${g.isEnabled}, ${g.priority}, ${g.onlyIfEmpty}, ${g.resetOnFalse}, ${g.label?D(g.label):`NULL`}, ${g.x}, ${g.y})`).join(`,
`);C.push(``,`INSERT INTO vr_rule_blocks (rule_set_key, block_id, block_kind, field_id, operator, compare_value, compare_mode, compare_field_id, combinator, negate_flag, effect_type, effect_value, effect_message, else_effect_type, else_effect_value, else_effect_message, is_enabled, priority, only_if_empty, reset_on_false, label, pos_x, pos_y)`,`VALUES
${_}`,`ON DUPLICATE KEY UPDATE`,`  block_kind = VALUES(block_kind), field_id = VALUES(field_id), operator = VALUES(operator),`,`  compare_value = VALUES(compare_value), compare_mode = VALUES(compare_mode), compare_field_id = VALUES(compare_field_id),`,`  combinator = VALUES(combinator), negate_flag = VALUES(negate_flag), effect_type = VALUES(effect_type),`,`  effect_value = VALUES(effect_value), effect_message = VALUES(effect_message),`,`  else_effect_type = VALUES(else_effect_type), else_effect_value = VALUES(else_effect_value), else_effect_message = VALUES(else_effect_message),`,`  is_enabled = VALUES(is_enabled),`,`  priority = VALUES(priority), only_if_empty = VALUES(only_if_empty), reset_on_false = VALUES(reset_on_false),`,`  label = VALUES(label), pos_x = VALUES(pos_x), pos_y = VALUES(pos_y);`)}if(o.edges.length>0){let _=o.edges.map(g=>`  (${i}, ${D(g.id)}, ${D(g.fromNodeId)}, ${D(g.toNodeId)})`).join(`,
`);C.push(``,`INSERT INTO vr_rule_edges (rule_set_key, edge_id, from_block_id, to_block_id)`,`VALUES
${_}`,`ON DUPLICATE KEY UPDATE`,`  from_block_id = VALUES(from_block_id), to_block_id = VALUES(to_block_id);`)}if(r.length>0){let _=r.map(g=>`  (${i}, ${D(g.compiledId)}, ${D(g.targetFieldId)}, ${D(g.effectType)}, ${g.effectValue!==null?D(g.effectValue):`NULL`}, ${D(g.conditionExprJson)}, ${D(g.englishSummary)}, ${g.effectMessage?D(g.effectMessage):`NULL`}, ${g.priority}, ${g.isActive?1:0})`).join(`,
`);C.push(``,`INSERT INTO vr_compiled_rules (rule_set_key, compiled_rule_id, target_field_id, effect_type, effect_value, condition_expr_json, english_summary, effect_message, priority, is_active)`,`VALUES
${_}`,`ON DUPLICATE KEY UPDATE`,`  target_field_id = VALUES(target_field_id), effect_type = VALUES(effect_type), effect_value = VALUES(effect_value),`,`  condition_expr_json = VALUES(condition_expr_json), english_summary = VALUES(english_summary),`,`  effect_message = VALUES(effect_message), priority = VALUES(priority), is_active = VALUES(is_active);`)}return C.push(``,`COMMIT;`,``,`SELECT target_field_id, effect_type, effect_value, priority, is_active, english_summary, condition_expr_json FROM vr_compiled_rules WHERE rule_set_key = ${i} ORDER BY priority;`),C.join(`
`)}function An(o,t){let e=D(t),i=D(`${t},secondary-rules`);return o===`sqlserver`?`-- ============================================================================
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
CALL sp_get_validation_rules(NULL, 1, 1);`}function Li(o,t){let e=(t.ruleSetKey||Fe(o.name)).trim();Ne(o);return t.mode===`ddl`?Ni(t.dialect):t.mode===`upsert`?Ii(o,t.dialect,e):t.mode===`sp`?An(t.dialect,e):`${Ni(t.dialect)}

${Ii(o,t.dialect,e)}`}function Ai(o,t){let e=(t?.serviceName||`DynamicValidationRuleService`).replace(/[^a-zA-Z0-9_]/g,``)||`DynamicValidationRuleService`,i=t?.includePresetRules!==!1,n=`DEFAULT_VALIDATION_RULE_SET`;return`import {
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
export const ${n}: ValidationRuleDocument = ${_e(o)};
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
`}function Ke(o){let e=o.replace(/\[\*\]/g,`Item`).replace(/[^a-zA-Z0-9]+(.)/g,(n,a)=>a.toUpperCase()).replace(/[^a-zA-Z0-9]/g,``)||`Field`,i=/^[0-9]/.test(e)?`Field${e}`:e;return i.charAt(0).toUpperCase()+i.slice(1)}function K(o){return JSON.stringify(o??``)}function $i(o,t,e){if(o.kind===`unwired`)return`false`;if(o.kind===`group`){let y=(o.children??[]).map(g=>$i(g,t,e));if(y.length===0)return`false`;let C=o.combinator===`AND`?` && `:` || `,_=y.length===1?y[0]:`(${y.join(C)})`;return o.negate?`!(${_})`:_}let i=o.fieldId??``,a=`dto.${t.get(i)??Ke(i)}`,r=o.compareMode===`field`&&!!o.compareFieldId,u=r?t.get(o.compareFieldId)??Ke(o.compareFieldId):``,d=r?`dto.${u}`:K(o.value),p=e.get(i)?.type;switch(o.operator){case`isEmpty`:return`IsBlank(${a})`;case`isNotEmpty`:return`!IsBlank(${a})`;case`isTrue`:return`EqualsTrue(${a})`;case`isFalse`:return`!EqualsTrue(${a})`;case`equals`:return p===`number`||p===`integer`||p===`decimal`?`CompareDec(${a}, ${d}) == 0`:p===`date`||p===`datetime`?`CompareDate(${a}, ${d}) == 0`:`TextEq(${a}, ${d})`;case`notEquals`:return p===`number`||p===`integer`||p===`decimal`?`CompareDec(${a}, ${d}) != 0`:p===`date`||p===`datetime`?`CompareDate(${a}, ${d}) != 0`:`!TextEq(${a}, ${d})`;case`in`:return`MatchesList(${a}, ${d})`;case`notIn`:return`!MatchesList(${a}, ${d})`;case`contains`:return`ContainsText(${a}, ${d})`;case`notContains`:return`!ContainsText(${a}, ${d})`;case`startsWith`:return`StartsText(${a}, ${d})`;case`endsWith`:return`EndsText(${a}, ${d})`;case`gt`:return p===`date`||p===`datetime`?`CompareDate(${a}, ${d}) > 0`:`CompareDec(${a}, ${d}) > 0`;case`gte`:return p===`date`||p===`datetime`?`CompareDate(${a}, ${d}) >= 0`:`CompareDec(${a}, ${d}) >= 0`;case`lt`:return p===`date`||p===`datetime`?`CompareDate(${a}, ${d}) < 0`:`CompareDec(${a}, ${d}) < 0`;case`lte`:return p===`date`||p===`datetime`?`CompareDate(${a}, ${d}) <= 0`:`CompareDec(${a}, ${d}) <= 0`;case`between`:return p===`date`||p===`datetime`?`IsBetweenDate(${a}, ${d})`:`IsBetweenDec(${a}, ${d})`;case`lengthGt`:return`(!IsBlank(${a}) && GetLen(${a}) > ParseIntSafe(${d}))`;case`lengthLt`:return`(!IsBlank(${a}) && GetLen(${a}) < ParseIntSafe(${d}))`;case`matchesRegex`:return`(!IsBlank(${a}) && Regex.IsMatch(${a}?.ToString() ?? "", ${d}))`;default:return`false`}}function Di(o,t){let e=Ie(o),i=t.className||Fe(o.name).replace(/[^A-Za-z0-9]/g,``)||`OrderPayload`,n=i.charAt(0).toUpperCase()+i.slice(1);if(t.target===`csharp`){let r=new Map(o.fields.map(S=>[S.id,S])),u=/* @__PURE__ */ new Map,d=/* @__PURE__ */ new Set;for(let S of o.fields){let F=Ke(S.id);d.has(F)&&(F=`${F}${d.size+1}`),d.add(F),u.set(S.id,F)}let p=o.fields.map(S=>`    public ${S.type===`boolean`?`bool?`:S.type===`integer`?`long?`:S.type===`number`||S.type===`decimal`?`decimal?`:S.type===`date`||S.type===`datetime`?`DateTime?`:S.type===`guid`?`Guid?`:S.type===`array`?`List<string>?`:`string?`} ${u.get(S.id)} { get; set; }`).join(`
`),y=e.map((S,F)=>`        // Rule ${F+1}: ${S.sentence}`).join(`
`),C=new Map(o.nodes.map(S=>[S.id,S])),_=[],g=0;for(let S of o.edges){let F=C.get(S.fromNodeId),q=C.get(S.toNodeId);if(!F||F.kind!==`effect`||!F.effect||!q||q.kind!==`target`||!q.target)continue;let V=$i(wt(F.id,o),u,r),G=q.target.fieldId,H=r.get(G)?.label??G,X=u.get(G)??Ke(G),Q=we(F.id,o);_.push({index:g++,priority:F.effect.priority??100,enabled:F.effect.enabled!==!1,effectType:F.effect.effectType,setValue:F.effect.setValue??``,message:F.effect.message?.trim()??``,onlyIfEmpty:!!F.effect.onlyIfEmpty,elseEffectType:F.effect.elseEffectType,elseSetValue:F.effect.elseSetValue??``,elseMessage:F.effect.elseMessage?.trim()??``,targetFieldId:G,targetLabel:H,targetProp:X,condExpr:V,sentence:`When ${Q} -> ${F.effect.effectType} ${H}`})}_.sort((S,F)=>S.priority-F.priority||S.index-F.index);let w=[],k=[],v=[],T=(S,F,q,Y,V,G,H)=>{let X=r.get(V.targetFieldId);if(S===`hidden`)w.push(`        if (${H}) hiddenFields.Add(${K(V.targetFieldId)}); // ${V.sentence}`);else if(S===`disabled`)w.push(`        if (${H}) disabledFields.Add(${K(V.targetFieldId)}); // ${V.sentence}`);else if(S===`readonly`)w.push(`        if (${H}) readonlyFields.Add(${K(V.targetFieldId)}); // ${V.sentence}`);else if(S===`optional`)w.push(`        if (${H}) optionalFields.Add(${K(V.targetFieldId)}); // ${V.sentence}`);else if(S===`setValue`){let Q=X?.type===`boolean`?F.trim().toLowerCase()===`true`?`true`:`false`:X?.type===`integer`?`${Math.trunc(Number(F)||0)}L`:X?.type===`number`||X?.type===`decimal`?`${Number(F)||0}m`:K(F),I=Y?`(${H}) && IsBlank(dto.${V.targetProp})`:H;k.push(`        // [Prio ${V.priority}] ${V.sentence}
        if (${I}) dto.${V.targetProp} = ${Q};`)}else if(S===`clearValue`)k.push(`        // [Prio ${V.priority}] ${V.sentence}
        if (${H}) dto.${V.targetProp} = null;`);else if(S===`required`){let Q=q||`${V.targetLabel} is required.`;v.push(`        // [Prio ${V.priority}] ${V.sentence}
        if ((${H}) && !hiddenFields.Contains(${K(V.targetFieldId)}) && !disabledFields.Contains(${K(V.targetFieldId)}) && !optionalFields.Contains(${K(V.targetFieldId)}) && IsBlank(dto.${V.targetProp}))
        {
            errors.Add(new ValidationResult(${K(Q)}, new[] { ${K(V.targetFieldId)} }));
        }`)}else if(S===`min`){let Q=Number(F),I=Number.isFinite(Q)?`${Q}m`:`0m`,O=q||`${V.targetLabel} must be >= ${Number.isFinite(Q)?Q:0}.`;v.push(`        // [Prio ${V.priority}] ${V.sentence}
        if ((${H}) && !hiddenFields.Contains(${K(V.targetFieldId)}) && !disabledFields.Contains(${K(V.targetFieldId)}) && !IsBlank(dto.${V.targetProp}) && CompareDec(dto.${V.targetProp}, ${I}) < 0)
        {
            errors.Add(new ValidationResult(${K(O)}, new[] { ${K(V.targetFieldId)} }));
        }`)}else if(S===`max`){let Q=Number(F),I=Number.isFinite(Q)?`${Q}m`:`0m`,O=q||`${V.targetLabel} must be <= ${Number.isFinite(Q)?Q:0}.`;v.push(`        // [Prio ${V.priority}] ${V.sentence}
        if ((${H}) && !hiddenFields.Contains(${K(V.targetFieldId)}) && !disabledFields.Contains(${K(V.targetFieldId)}) && !IsBlank(dto.${V.targetProp}) && CompareDec(dto.${V.targetProp}, ${I}) > 0)
        {
            errors.Add(new ValidationResult(${K(O)}, new[] { ${K(V.targetFieldId)} }));
        }`)}else if(S===`minLength`){let Q=Math.max(0,Math.trunc(Number(F)||0)),I=q||`${V.targetLabel} must have at least ${Q} characters/items.`;v.push(`        // [Prio ${V.priority}] ${V.sentence}
        if ((${H}) && !hiddenFields.Contains(${K(V.targetFieldId)}) && !disabledFields.Contains(${K(V.targetFieldId)}) && !IsBlank(dto.${V.targetProp}) && GetLen(dto.${V.targetProp}) < ${Q})
        {
            errors.Add(new ValidationResult(${K(I)}, new[] { ${K(V.targetFieldId)} }));
        }`)}else if(S===`maxLength`){let Q=Math.max(0,Math.trunc(Number(F)||0)),I=q||`${V.targetLabel} must have at most ${Q} characters/items.`;v.push(`        // [Prio ${V.priority}] ${V.sentence}
        if ((${H}) && !hiddenFields.Contains(${K(V.targetFieldId)}) && !disabledFields.Contains(${K(V.targetFieldId)}) && !IsBlank(dto.${V.targetProp}) && GetLen(dto.${V.targetProp}) > ${Q})
        {
            errors.Add(new ValidationResult(${K(I)}, new[] { ${K(V.targetFieldId)} }));
        }`)}else if(S===`pattern`){let Q=q||`${V.targetLabel} does not match pattern /${F}/.`;v.push(`        // [Prio ${V.priority}] ${V.sentence}
        if ((${H}) && !hiddenFields.Contains(${K(V.targetFieldId)}) && !disabledFields.Contains(${K(V.targetFieldId)}) && !IsBlank(dto.${V.targetProp}) && !Regex.IsMatch(dto.${V.targetProp}?.ToString() ?? "", ${K(F)}))
        {
            errors.Add(new ValidationResult(${K(Q)}, new[] { ${K(V.targetFieldId)} }));
        }`)}else if(S===`customError`){let Q=q||F||`Validation failed for ${V.targetLabel}.`;v.push(`        // [Prio ${V.priority}] ${V.sentence}
        if ((${H}) && !hiddenFields.Contains(${K(V.targetFieldId)}) && !disabledFields.Contains(${K(V.targetFieldId)}))
        {
            errors.Add(new ValidationResult(${K(Q)}, new[] { ${K(V.targetFieldId)} }));
        }`)}else if(S===`warning`){let Q=q||F||`Check ${V.targetLabel}.`;v.push(`        // [Prio ${V.priority} WARNING] ${V.sentence}: if (${H}) -> ${K(Q)}`)}};for(let S of _){let F=`cond_${S.index}`;if(!S.enabled){v.push(`        // [MUTED Prio ${S.priority}] ${S.sentence}`);continue}T(S.effectType,S.setValue,S.message,S.onlyIfEmpty,S,F,S.condExpr),S.elseEffectType&&T(S.elseEffectType,S.elseSetValue,S.elseMessage,S.onlyIfEmpty,S,`${F}_else`,`!(${S.condExpr})`)}let E=_.filter(S=>S.enabled&&[`required`,`min`,`max`,`pattern`,`customError`].includes(S.effectType)).map(S=>{if(S.effectType===`required`)return`        RuleFor(x => x.${S.targetProp}).NotEmpty().WithMessage(${K(S.message||`${S.targetLabel} is required.`)}).When(dto => ${S.condExpr});`;if(S.effectType===`min`){let F=Number(S.setValue),q=Number.isFinite(F)?`${F}m`:`0m`;return`        RuleFor(x => x.${S.targetProp}).Must(v => v == null || CompareDec(v, ${q}) >= 0).WithMessage(${K(S.message||`${S.targetLabel} must be >= ${Number.isFinite(F)?F:0}.`)}).When(dto => ${S.condExpr});`}if(S.effectType===`max`){let F=Number(S.setValue),q=Number.isFinite(F)?`${F}m`:`0m`;return`        RuleFor(x => x.${S.targetProp}).Must(v => v == null || CompareDec(v, ${q}) <= 0).WithMessage(${K(S.message||`${S.targetLabel} must be <= ${Number.isFinite(F)?F:0}.`)}).When(dto => ${S.condExpr});`}return S.effectType===`pattern`?`        RuleFor(x => x.${S.targetProp} == null ? "" : x.${S.targetProp}.ToString()).Matches(${K(S.setValue)}).WithMessage(${K(S.message||`${S.targetLabel} format is invalid.`)}).When(dto => (${S.condExpr}) && dto.${S.targetProp} != null);`:S.effectType===`customError`?`        RuleFor(x => x.${S.targetProp}).Must(_ => false).WithMessage(${K(S.message||S.setValue||`Validation failed`)}).When(dto => ${S.condExpr});`:`        // ${S.effectType} (${S.setValue}) on ${S.targetProp}`}).join(`
`),B=t.csharpStyle===`fluent`?`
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
${p}

    public IEnumerable<ValidationResult> Validate(ValidationContext validationContext)
    {
${y||`        // No wired rules yet.`}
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
${k.join(`
`)||`            // No setValue / clearValue rules`}
        }

        // 2. Dynamic visibility / lock tracking
${w.join(`
`)||`        // No hidden / disabled / readonly / optional rules`}

        // 3. Baseline required checks
${o.fields.filter(S=>S.required).map(S=>{let F=u.get(S.id)??Ke(S.id);return`        if (!hiddenFields.Contains(${K(S.id)}) && !disabledFields.Contains(${K(S.id)}) && !optionalFields.Contains(${K(S.id)}) && IsBlank(dto.${F})) errors.Add(new ValidationResult(${K(`${S.label} is required.`)}, new[] { ${K(S.id)} }));`}).join(`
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
${B}`}let a=i.replace(/[^A-Za-z0-9_]/g,``).toUpperCase()||`RULE_SET`;return`/* Self-contained backend validator generated for: ${o.name} (zero external imports) */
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

export const ${a}_RULE_DOC: ServerValidationRuleDocument = ${_e(o)};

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
  doc: ServerValidationRuleDocument = ${a}_RULE_DOC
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
`}function Mi(o,t=[]){let e=Ie(o),i=o.fields.filter(p=>!he(p.id)),n=/* @__PURE__ */ new Map;for(let p of o.fields){let y=he(p.id);if(!y)continue;let C=n.get(y.arrayKey)??[];C.push({itemPath:y.itemPath,field:p}),n.set(y.arrayKey,C)}let a=i.map(p=>`      ${JSON.stringify(p.id)}: new FormControl(${JSON.stringify(o.testValues[p.id]??p.defaultValue??``)}),`);for(let[p,y]of n){let C=y.map(_=>`${JSON.stringify(_.itemPath)}: new FormControl(${JSON.stringify(_.field.defaultValue??``)})`).join(`, `);a.push(`      ${JSON.stringify(p)}: new FormArray([new FormGroup({ ${C} })]),`)}let r=a.join(`
`),u=t.map(p=>{let y=Ne(l(k({},o),{testValues:p.values})),C=[];for(let g of Object.values(y.fieldStates)){let w=!!he(g.fieldId);g.required&&C.push(`    expect(res.requiredFields[${JSON.stringify(g.fieldId)}]).toBe(true);`),g.hidden&&C.push(`    expect(res.hiddenFields[${JSON.stringify(g.fieldId)}]).toBe(true);`),g.disabled&&(C.push(`    expect(res.disabledFields[${JSON.stringify(g.fieldId)}]).toBe(true);`),w||C.push(`    expect(form.get(${JSON.stringify(g.fieldId)})!.disabled).toBe(true);`)),g.readonly&&C.push(`    expect(res.readonlyFields[${JSON.stringify(g.fieldId)}]).toBe(true);`),g.warnings?.length&&C.push(`    expect(res.warnings[${JSON.stringify(g.fieldId)}]?.length).toBeGreaterThan(0);`),g.hasValueOverride&&(C.push(`    expect(res.assignedValues[${JSON.stringify(g.fieldId)}]).toEqual(${JSON.stringify(g.assignedValue)});`),w||C.push(`    expect(form.get(${JSON.stringify(g.fieldId)})!.value).toEqual(${JSON.stringify(g.assignedValue)});`)),!w&&!g.disabled&&!g.hidden&&g.validationErrors.length>0&&(C.push(`    expect(res.fieldStates[${JSON.stringify(g.fieldId)}].validationErrors.length).toBeGreaterThan(0);`),C.push(`    expect(form.get(${JSON.stringify(g.fieldId)})!.invalid).toBe(true);`),g.customErrors.length>0&&C.push(`    expect(form.get(${JSON.stringify(g.fieldId)})!.errors?.['validationRuleError']).toBeTruthy();`))}let _={};for(let g of i)g.id in p.values&&(_[g.id]=p.values[g.id]);return`  it('evaluates saved scenario "${p.name.replace(/'/g,`\\'`)}"', () => {
    const form = buildForm();
    form.patchValue(${JSON.stringify(_)});
    const res = engine.applyToFormGroup(form, ruleDoc);
${C.length>0?C.join(`
`):`    expect(res).toBeTruthy();`}
  });`}).join(`

`);return`import { ${n.size>0?`FormArray, `:``}FormControl, FormGroup } from '@angular/forms';
import { describe, expect, it } from 'vitest';
import { ValidationRuleEngineService } from './validation-rule-engine.service';
import { ValidationRuleDocument } from './validation-rules.util';

const ruleDoc: ValidationRuleDocument = ${_e(o)};

describe('${o.name.replace(/'/g,`\\'`)}', () => {
  const engine = new ValidationRuleEngineService();

  function buildForm() {
    return new FormGroup({
${r}
    });
  }

  it('applies baseline rules cleanly (${e.length} rule(s))', () => {
    const form = buildForm();
    const res = engine.applyToFormGroup(form, ruleDoc);
    expect(Object.keys(res.fieldStates).length).toBe(${o.fields.length});
  });

${u||`  // Save scenarios in the Live Test tab to emit assertion blocks for each case.`}
});
`}function kt(o){try{let t=JSON.parse(o.trim()),e=i=>{let n=Array.isArray(i.blocks)?i.blocks:null,a=Array.isArray(i.edges)?i.edges:null;if(!n||!a)return null;let r=[],u=i.schema_fields_json;if(typeof u==`string`)try{r=JSON.parse(u)}catch{}else Array.isArray(u)&&(r=u);if(r.length===0){let _=/* @__PURE__ */ new Set;for(let g of n)for(let w of[`fieldId`,`field_id`,`compareFieldId`,`compare_field_id`]){let k=g[w];typeof k==`string`&&k.trim()&&_.add(k.trim())}r=Array.from(_).map(g=>({id:g,name:g,label:g.replace(/([a-z])([A-Z])/g,`$1 $2`).replace(/^./,w=>w.toUpperCase()),type:`string`,defaultValue:``}))}let d,p=i.scenarios_json;if(typeof p==`string`)try{d=JSON.parse(p)}catch{}else Array.isArray(p)&&(d=p);let y=n.map((_,g)=>{let w=String(_.kind??_.block_kind??`condition`),k$6={id:String(_.id??_.block_id??`b_${g+1}`),kind:w,x:Number(_.x??_.pos_x??20+g%4*248),y:Number(_.y??_.pos_y??20+Math.floor(g/4)*138)};if(w===`condition`){let v=_.compareFieldId??_.compare_field_id,T=_.compareMode??_.compare_mode;k$6.condition=k({fieldId:String(_.fieldId??_.field_id??r[0]?.id??``),operator:String(_.operator??`equals`),value:String(_.value??_.compare_value??``)},T===`field`&&v?{compareMode:`field`,compareFieldId:String(v)}:{})}else if(w===`group`)k$6.group=k({combinator:_.combinator===`OR`?`OR`:`AND`,negate:!!(_.negate??_.negate_flag)},_.label?{label:String(_.label)}:{});else if(w===`effect`){let v=_.setValue??_.effect_value,T=_.elseEffectType??_.else_effect_type,E=_.elseSetValue??_.else_effect_value,B=_.elseMessage??_.else_effect_message;k$6.effect=k(k(k(k(k(l(k(k({effectType:String(_.effectType??_.effect_type??`required`)},v!=null?{setValue:String(v)}:{}),_.message??_.effect_message?{message:String(_.message??_.effect_message)}:{}),{enabled:_.enabled!==!1&&_.is_enabled!==!1,priority:Number(_.priority??100)}),_.onlyIfEmpty??_.only_if_empty?{onlyIfEmpty:!!(_.onlyIfEmpty??_.only_if_empty)}:{}),_.resetOnFalse??_.reset_on_false?{resetOnFalse:!!(_.resetOnFalse??_.reset_on_false)}:{}),T?{elseEffectType:String(T)}:{}),E!=null?{elseSetValue:String(E)}:{}),B?{elseMessage:String(B)}:{})}else k$6.target={fieldId:String(_.fieldId??_.field_id??r[0]?.id??``)};return k$6}),C=a.map((_,g)=>({id:String(_.id??_.edge_id??`e_${g+1}`),fromNodeId:String(_.fromNodeId??_.from_block_id??``),toNodeId:String(_.toNodeId??_.to_block_id??``)}));return ke(JSON.stringify(k({version:1,name:String(i.name??i.ruleSetName??`Imported DB Rules`),fields:r,nodes:y,edges:C,testValues:{}},Array.isArray(d)?{scenarios:d}:{})))};if(t&&typeof t==`object`&&!Array.isArray(t)){if(typeof t.schema_json==`string`)try{let n=ke(t.schema_json);if(n)return{ok:!0,doc:n}}catch{}if(Array.isArray(t.blocks)&&Array.isArray(t.edges)){let n=e(t);if(n)return{ok:!0,doc:n}}if(Array.isArray(t.fields)&&Array.isArray(t.nodes)){let n=ke(JSON.stringify(t));if(n)return{ok:!0,doc:n}}let i=Array.isArray(t.rules)?t.rules:Array.isArray(t.data)?t.data:null;if(i&&i.length>0)return Fi(i,String(t.ruleSetName||t.name||`Imported DB Rules`))}if(Array.isArray(t)&&t.length>0){let i=t[0];if(i&&typeof i==`object`&&Array.isArray(i.blocks)&&Array.isArray(i.edges)){let n=e(i);if(n)return{ok:!0,doc:n}}return Fi(t,`Imported DB Rules`)}return{ok:!1,error:`JSON is neither a valid ValidationRuleDocument nor DB rule rows.`}}catch(t){return{ok:!1,error:t instanceof Error?t.message:`Invalid JSON.`}}}function Fi(o,t){let e=/* @__PURE__ */ new Set,i=[],n=[],a=1;for(let d of o){let p=String(d.condition_field??d.sourceFieldId??d.driving_field??``),y=String(d.target_field??d.targetFieldId??``);if(!p||!y)continue;e.add(p),e.add(y);let C=d.compare_field_id?String(d.compare_field_id):void 0,_=d.compare_mode===`field`||C?`field`:void 0;C&&e.add(C);let g=20+(a-1)*138,w=`db_c_${a}`,k$7=`db_e_${a}`,v=`db_t_${a}`;i.push({id:w,kind:`condition`,x:20,y:g,condition:k({fieldId:p,operator:String(d.operator??`equals`),value:String(d.compare_value??d.value??``)},_&&C?{compareMode:`field`,compareFieldId:C}:{})}),i.push({id:k$7,kind:`effect`,x:516,y:g,effect:k(k(k(k(k(l(k({effectType:String(d.effect_type??d.effectType??`required`)},d.effect_value!==void 0&&d.effect_value!==null?{setValue:String(d.effect_value)}:{}),{message:String(d.message??d.effect_message??``),enabled:d.enabled!==!1&&d.is_enabled!==!1&&d.is_active!==!1,priority:Number(d.priority??100)}),d.only_if_empty!==void 0?{onlyIfEmpty:!!d.only_if_empty}:{}),d.reset_on_false!==void 0?{resetOnFalse:!!d.reset_on_false}:{}),d.else_effect_type?{elseEffectType:String(d.else_effect_type)}:{}),d.else_effect_value!==void 0&&d.else_effect_value!==null?{elseSetValue:String(d.else_effect_value)}:{}),d.else_effect_message?{elseMessage:String(d.else_effect_message)}:{})}),i.push({id:v,kind:`target`,x:764,y:g,target:{fieldId:y}}),n.push({id:`db_ed1_${a}`,fromNodeId:w,toNodeId:k$7}),n.push({id:`db_ed2_${a}`,fromNodeId:k$7,toNodeId:v}),a++}if(i.length===0)return{ok:!1,error:`DB rows did not contain condition_field / target_field pairs.`};let r=Array.from(e).map(d=>({id:d,name:d,label:d.replace(/([a-z])([A-Z])/g,`$1 $2`).replace(/^./,p=>p.toUpperCase()),type:`string`,defaultValue:``})),u={};for(let d of r)u[d.id]=``;return{ok:!0,doc:{version:1,name:t,fields:r,nodes:i,edges:n,testValues:u}}}var $n=[`fieldPanel`];var Dn=[`canvasViewport`];var ie=(o,t)=>t.id;var $e=(o,t)=>t.value;var Mn=(o,t)=>t.arrayKey;var On=(o,t)=>t.fieldId;var qn=(o,t)=>t.field.id;function Bn(o,t){if(o&1&&(Qo$1(0,`option`,16),GE(1),nc()),o&2){let e=t.$implicit;Af(`value`,e.id),py(),Xf(e.name)}}function Pn(o,t){if(o&1&&(Qo$1(0,`span`,17),GE(1),nc()),o&2){let e=mE();py(),Xf(e.copyNote())}}function Un(o,t){o&1&&GE(0,` Import Validation Rules JSON `)}function jn(o,t){o&1&&GE(0,` Import Fields (TypeScript, C#, Java, SQL DDL, JSON, YAML, GraphQL, Zod, CSV) `)}function Hn(o,t){o&1&&GE(0,` Load Baseline v1 Rules JSON (for Version Diff) `)}function Wn(o,t){o&1&&GE(0,` Export Validation Rules JSON `)}function Gn(o,t){if(o&1){let e=gE();Qo$1(0,`button`,41),jf(`click`,function(){Sl(e);let n=mE(2);return Nl(n.applyRulesJsonImport())}),GE(1,`Apply Rules JSON`),nc()}}function Kn(o,t){if(o&1){let e=gE();Qo$1(0,`button`,41),jf(`click`,function(){Sl(e);let n=mE(2);return Nl(n.applyFieldsJsonImport())}),GE(1,`Load Fields`),nc()}}function Jn(o,t){if(o&1){let e=gE();Qo$1(0,`button`,41),jf(`click`,function(){Sl(e);let n=mE(2);return Nl(n.applyBaselineImport())}),GE(1,`Load Baseline v1`),nc()}}function zn(o,t){if(o&1){let e=gE();Qo$1(0,`button`,38),jf(`click`,function(){Sl(e);let n=mE(2);return Nl(n.copyRulesJson())}),GE(1,`Copy JSON`),nc(),Qo$1(2,`button`,41),jf(`click`,function(){Sl(e);let n=mE(2);return Nl(n.downloadRulesJson())}),GE(3,`Download .json`),nc()}}function Yn(o,t){if(o&1&&Of(0,`app-code-editor`,40),o&2){let e=mE(2);Af(`value`,e.exportedJson())(`readOnly`,!0)}}function Qn(o,t){if(o&1&&(Qo$1(0,`div`,43),GE(1),nc()),o&2){let e=mE(3);py(),Xf(e.importError())}}function Xn(o,t){if(o&1){let e=gE();Qo$1(0,`app-code-editor`,42),op(`valueChange`,function(n){Sl(e);let a=mE(2);return ZE(a.importText,n)||(a.importText=n),Nl(n)}),nc(),rE(1,Qn,2,1,`div`,43)}if(o&2){let e=mE(2);rp(`value`,e.importText),Af(`language`,e.ioDrawer()===`import-fields`?`plaintext`:`json`),py(),iE(e.importError()?1:-1)}}function Zn(o,t){if(o&1){let e=gE();Qo$1(0,`div`,22)(1,`div`,35)(2,`span`,36),rE(3,Un,1,0)(4,jn,1,0)(5,Hn,1,0)(6,Wn,1,0),nc(),Qo$1(7,`div`,12),rE(8,Gn,2,0,`button`,37)(9,Kn,2,0,`button`,37)(10,Jn,2,0,`button`,37)(11,zn,4,0),Qo$1(12,`button`,38),jf(`click`,function(){Sl(e);let n=mE();return Nl(n.ioDrawer.set(`none`))}),GE(13,`Close`),nc()()(),Qo$1(14,`div`,39),rE(15,Yn,1,2,`app-code-editor`,40)(16,Xn,2,3),nc()()}if(o&2){let e=mE();py(3),iE(e.ioDrawer()===`import-rules`?3:e.ioDrawer()===`import-fields`?4:e.ioDrawer()===`import-baseline`?5:6),py(5),iE(e.ioDrawer()===`import-rules`?8:e.ioDrawer()===`import-fields`?9:e.ioDrawer()===`import-baseline`?10:11),py(7),iE(e.ioDrawer()===`export-rules`?15:16)}}function eo(o,t){if(o&1){let e=gE();Qo$1(0,`mat-card`,24)(1,`div`,44)(2,`span`,36),GE(3),nc(),Qo$1(4,`button`,45),jf(`click`,function(){Sl(e);let n=mE();return Nl(n.fieldsCollapsed.set(!0))}),Qo$1(5,`mat-icon`),GE(6,`chevron_left`),nc()()(),Qo$1(7,`app-schema-field-panel`,46,0),jf(`fieldSelected`,function(n){Sl(e);let a=mE();return Nl(a.selectedFieldId.set(n))})(`addConditionForField`,function(n){Sl(e);let a=mE();return Nl(a.addBlock(`condition`,{fieldId:n}))})(`addTargetForField`,function(n){Sl(e);let a=mE();return Nl(a.addBlock(`target`,{fieldId:n}))})(`createField`,function(n){Sl(e);let a=mE();return Nl(a.addField(n))})(`updateField`,function(n){Sl(e);let a=mE();return Nl(a.updateField(n))})(`removeField`,function(n){Sl(e);let a=mE();return Nl(a.removeField(n))})(`fieldDragStart`,function(n){Sl(e);let a=mE();return Nl(a.draggedFieldId.set(n.id))})(`fieldContextMenu`,function(n){Sl(e);let a=mE();return Nl(a.openFieldContextMenu(n))}),nc()()}if(o&2){let e=mE();py(3),ac(`Schema Fields (`,e.doc().fields.length,`)`),py(4),Af(`fields`,e.doc().fields)(`fieldStates`,e.evalResult().fieldStates)(`selectedFieldId`,e.selectedFieldId())}}function to(o,t){if(o&1){let e=gE();Qo$1(0,`button`,47),jf(`click`,function(){Sl(e);let n=mE();return Nl(n.fieldsCollapsed.set(!1))}),Qo$1(1,`mat-icon`),GE(2,`view_list`),nc()()}}function io(o,t){if(o&1){let e=gE();Qo$1(0,`button`,48),jf(`click`,function(){Sl(e);let n=mE();return Nl(n.cycleWheelMode())}),GE(1),nc(),Qo$1(2,`button`,49),jf(`click`,function(){Sl(e);let n=mE();return Nl(n.adjustZoom(-.1))}),Qo$1(3,`mat-icon`),GE(4,`remove`),nc()(),Qo$1(5,`span`,50),GE(6),nc(),Qo$1(7,`button`,51),jf(`click`,function(){Sl(e);let n=mE();return Nl(n.adjustZoom(.1))}),Qo$1(8,`mat-icon`),GE(9,`add`),nc()(),Qo$1(10,`button`,52),jf(`click`,function(){Sl(e);let n=mE();return Nl(n.fitToView())}),Qo$1(11,`mat-icon`),GE(12,`fit_screen`),nc()(),Qo$1(13,`button`,53),jf(`click`,function(){Sl(e);let n=mE();return Nl(n.resetView())}),Qo$1(14,`mat-icon`),GE(15,`center_focus_strong`),nc()()}if(o&2){let e=mE();Af(`title`,e.wheelTooltip()),py(),ac(` `,e.wheelLabel(),` `),py(5),ac(``,(e.zoom()*100).toFixed(0),`%`)}}function no(o,t){if(o&1&&(Qo$1(0,`option`,16),GE(1),nc()),o&2){let e=t.$implicit;Af(`value`,e.id),py(),Xf(e.label)}}function oo(o,t){if(o&1&&(Qo$1(0,`option`,16),GE(1),nc()),o&2){let e=t.$implicit;Af(`value`,e.value),py(),Xf(e.label)}}function ao(o,t){if(o&1&&(Qo$1(0,`option`,16),GE(1),nc()),o&2){let e=t.$implicit;Af(`value`,e.id),py(),Xf(e.label)}}function ro(o,t){if(o&1){let e=gE();Qo$1(0,`select`,87),jf(`change`,function(n){Sl(e);let a=mE(4);return Nl(a.quickCompareFieldId.set(n.target.value))}),cE(1,ao,2,2,`option`,16,ie),nc()}if(o&2){let e=mE(4);Af(`value`,e.quickCompareFieldId()),py(),lE(e.doc().fields)}}function lo(o,t){if(o&1&&(Qo$1(0,`option`,16),GE(1),nc()),o&2){let e=t.$implicit;Af(`value`,e),py(),Xf(e)}}function so(o,t){if(o&1){let e=gE();Qo$1(0,`select`,88),jf(`change`,function(n){Sl(e);let a=mE(4);return Nl(a.quickValue.set(n.target.value))}),cE(1,lo,2,2,`option`,16,aE),nc()}if(o&2){let e=mE(4);Af(`value`,e.quickValue()),py(),lE(e.quickSourceField().enumValues)}}function co(o,t){if(o&1){let e=gE();Qo$1(0,`input`,89),jf(`input`,function(n){Sl(e);let a=mE(4);return Nl(a.quickValue.set(n.target.value))}),nc()}if(o&2){let e=mE(4);Af(`value`,e.quickValue())}}function uo(o,t){if(o&1){let e=gE();Qo$1(0,`select`,81),jf(`change`,function(n){Sl(e);let a=mE(3);return Nl(a.quickCompareMode.set(n.target.value))}),Qo$1(1,`option`,82),GE(2,`Value`),nc(),Qo$1(3,`option`,83),GE(4,`Field`),nc()(),rE(5,ro,3,1,`select`,84)(6,so,3,1,`select`,85)(7,co,1,1,`input`,86)}if(o&2){let e=mE(3);Af(`value`,e.quickCompareMode()),py(5),iE(e.quickCompareMode()===`field`?5:e.quickSourceField()?.enumValues?.length?6:7)}}function fo(o,t){if(o&1&&(Qo$1(0,`option`,16),GE(1),nc()),o&2){let e=t.$implicit;Af(`value`,e.id),py(),Xf(e.label)}}function po(o,t){if(o&1){let e=gE();Qo$1(0,`input`,90),jf(`input`,function(n){Sl(e);let a=mE(3);return Nl(a.quickSetValue.set(n.target.value))}),nc()}if(o&2){let e=mE(3);Af(`value`,e.quickSetValue())(`placeholder`,e.quickEffectType()===`customError`?`Error message`:e.quickEffectType()===`warning`?`Warning message`:e.quickEffectType()===`pattern`?`Regex pattern`:`Value`)}}function mo(o,t){if(o&1&&(Qo$1(0,`option`,16),GE(1),nc()),o&2){let e=t.$implicit;Af(`value`,e.id),py(),Xf(e.label)}}function _o(o,t){if(o&1&&(Qo$1(0,`option`,16),GE(1),nc()),o&2){let e=t.$implicit;Af(`value`,e.value),py(),Xf(e.label)}}function go(o,t){if(o&1){let e=gE();Qo$1(0,`input`,97),jf(`input`,function(n){Sl(e),mE();let a=KE(0),r=mE(4);return Nl(r.updateQuickExtraCondition(a,{value:n.target.value}))}),nc()}if(o&2){let e=mE().$implicit;Af(`value`,e.value)}}function yo(o,t){if(o&1){let e=gE();sp(0),Qo$1(1,`div`,12)(2,`span`,56),GE(3),nc(),Qo$1(4,`select`,93),jf(`change`,function(n){Sl(e);let a=KE(0),r=mE(4);return Nl(r.updateQuickExtraCondition(a,{sourceFieldId:n.target.value}))}),cE(5,mo,2,2,`option`,16,ie),nc(),Qo$1(7,`select`,94),jf(`change`,function(n){Sl(e);let a=KE(0),r=mE(4);return Nl(r.updateQuickExtraCondition(a,{operator:n.target.value}))}),cE(8,_o,2,2,`option`,16,$e),nc(),rE(10,go,1,1,`input`,95),Qo$1(11,`button`,96),jf(`click`,function(){Sl(e);let n=KE(0),a=mE(4);return Nl(a.removeQuickExtraCondition(n))}),GE(12,`×`),nc()()}if(o&2){let e=t.$implicit,i=t.$index,n=mE(4);YE(i),py(3),Xf(n.quickCombinator()),py(),Af(`value`,e.sourceFieldId),py(),lE(n.doc().fields),py(2),Af(`value`,e.operator),py(),lE(n.getOperatorsForFieldId(e.sourceFieldId)),py(2),iE(n.operatorNeedsValueFor(e.operator)?10:-1)}}function vo(o,t){if(o&1){let e=gE();Qo$1(0,`div`,77)(1,`div`,12)(2,`span`,56),GE(3,`Combine with`),nc(),Qo$1(4,`div`,91)(5,`button`,92),jf(`click`,function(){Sl(e);let n=mE(3);return Nl(n.quickCombinator.set(`AND`))}),GE(6,`AND (All)`),nc(),Qo$1(7,`button`,92),jf(`click`,function(){Sl(e);let n=mE(3);return Nl(n.quickCombinator.set(`OR`))}),GE(8,`OR (Any)`),nc()()(),cE(9,yo,13,5,`div`,12,sE),nc()}if(o&2){let e=mE(3);py(5),Wf(`active`,e.quickCombinator()===`AND`),py(2),Wf(`active`,e.quickCombinator()===`OR`),py(2),lE(e.quickExtraConditions())}}function ho(o,t){if(o&1){let e=gE();Qo$1(0,`input`,98),jf(`input`,function(n){Sl(e);let a=mE(3);return Nl(a.quickElseSetValue.set(n.target.value))}),nc()}if(o&2){let e=mE(3);Af(`value`,e.quickElseSetValue())(`placeholder`,e.quickElseEffectType()===`warning`?`Else warning text`:`Else value`)}}function bo(o,t){if(o&1&&(Qo$1(0,`div`,43),GE(1),nc()),o&2){let e=mE(3);py(),Xf(e.quickRuleError())}}function xo(o,t){if(o&1){let e=gE();Qo$1(0,`div`,54)(1,`div`,12)(2,`input`,55),jf(`input`,function(n){Sl(e);let a=mE(2);return Nl(a.quickEnglishText.set(n.target.value))})(`keydown.enter`,function(){Sl(e);let n=mE(2);return Nl(n.buildFromEnglishSentence())}),nc(),Qo$1(3,`button`,41),jf(`click`,function(){Sl(e);let n=mE(2);return Nl(n.buildFromEnglishSentence())}),Qo$1(4,`mat-icon`),GE(5,`auto_fix_high`),nc(),Qo$1(6,`span`),GE(7,`Build from Text`),nc()()(),Qo$1(8,`div`,12)(9,`span`,56),GE(10,`When`),nc(),Qo$1(11,`select`,57),jf(`change`,function(n){Sl(e);let a=mE(2);return Nl(a.onQuickSourceFieldChange(n.target.value))}),cE(12,no,2,2,`option`,16,ie),nc(),Qo$1(14,`select`,58),jf(`change`,function(n){Sl(e);let a=mE(2);return Nl(a.quickOperator.set(n.target.value))}),cE(15,oo,2,2,`option`,16,$e),nc(),rE(17,uo,8,2),Qo$1(18,`span`,56),GE(19,`make`),nc(),Qo$1(20,`select`,59),jf(`change`,function(n){Sl(e);let a=mE(2);return Nl(a.quickTargetFieldId.set(n.target.value))}),cE(21,fo,2,2,`option`,16,ie),nc(),Qo$1(23,`select`,60),jf(`change`,function(n){Sl(e);let a=mE(2);return Nl(a.quickEffectType.set(n.target.value))}),Qo$1(24,`option`,61),GE(25,`Required`),nc(),Qo$1(26,`option`,62),GE(27,`Optional`),nc(),Qo$1(28,`option`,63),GE(29,`Disabled`),nc(),Qo$1(30,`option`,64),GE(31,`Read-Only`),nc(),Qo$1(32,`option`,65),GE(33,`Hidden`),nc(),Qo$1(34,`option`,66),GE(35,`Set Value`),nc(),Qo$1(36,`option`,67),GE(37,`Clear Value`),nc(),Qo$1(38,`option`,68),GE(39,`Min Value`),nc(),Qo$1(40,`option`,69),GE(41,`Max Value`),nc(),Qo$1(42,`option`,70),GE(43,`Min Length`),nc(),Qo$1(44,`option`,71),GE(45,`Max Length`),nc(),Qo$1(46,`option`,72),GE(47,`Regex Pattern`),nc(),Qo$1(48,`option`,73),GE(49,`Warning`),nc(),Qo$1(50,`option`,74),GE(51,`Custom Error`),nc()(),rE(52,po,1,2,`input`,75),Qo$1(53,`button`,76),jf(`click`,function(){Sl(e);let n=mE(2);return Nl(n.addQuickExtraCondition())}),GE(54,` + Condition `),nc(),Qo$1(55,`button`,41),jf(`click`,function(){Sl(e);let n=mE(2);return Nl(n.addQuickRule())}),Qo$1(56,`mat-icon`),GE(57,`add_task`),nc(),Qo$1(58,`span`),GE(59,`Add & Wire`),nc()()(),rE(60,vo,11,4,`div`,77),Qo$1(61,`div`,12)(62,`span`,56),GE(63,`Else`),nc(),Qo$1(64,`select`,78),jf(`change`,function(n){Sl(e);let a=mE(2);return Nl(a.quickElseEffectType.set(n.target.value))}),Qo$1(65,`option`,79),GE(66,`None (No inverse action)`),nc(),Qo$1(67,`option`,61),GE(68,`Required`),nc(),Qo$1(69,`option`,62),GE(70,`Optional`),nc(),Qo$1(71,`option`,63),GE(72,`Disabled`),nc(),Qo$1(73,`option`,64),GE(74,`Read-Only`),nc(),Qo$1(75,`option`,65),GE(76,`Hidden`),nc(),Qo$1(77,`option`,66),GE(78,`Set Value`),nc(),Qo$1(79,`option`,67),GE(80,`Clear Value`),nc(),Qo$1(81,`option`,73),GE(82,`Warning`),nc()(),rE(83,ho,1,2,`input`,80),nc(),rE(84,bo,2,1,`div`,43),nc()}if(o&2){let e=mE(2);py(2),Af(`value`,e.quickEnglishText()),py(9),Af(`value`,e.quickSourceFieldId()),py(),lE(e.doc().fields),py(2),Af(`value`,e.quickOperator()),py(),lE(e.quickSourceOperators()),py(2),iE(e.quickNeedsValue()?17:-1),py(3),Af(`value`,e.quickTargetFieldId()),py(),lE(e.doc().fields),py(2),Af(`value`,e.quickEffectType()),py(29),iE(e.quickEffectType()===`setValue`||e.quickEffectType()===`min`||e.quickEffectType()===`max`||e.quickEffectType()===`minLength`||e.quickEffectType()===`maxLength`||e.quickEffectType()===`pattern`||e.quickEffectType()===`warning`||e.quickEffectType()===`customError`?52:-1),py(8),iE(e.quickExtraConditions().length>0?60:-1),py(4),Af(`value`,e.quickElseEffectType()),py(19),iE(e.quickElseEffectType()===`setValue`||e.quickElseEffectType()===`warning`?83:-1),py(),iE(e.quickRuleError()?84:-1)}}function Co(o,t){if(o&1&&rE(0,xo,85,11,`div`,54),o&2){let e=mE();iE(e.quickRuleOpen()?0:-1)}}function To(o,t){if(o&1&&(Qo$1(0,`option`,16),GE(1),nc()),o&2){let e=t.$implicit;Af(`value`,e.id),py(),Xf(e.label)}}function Eo(o,t){if(o&1&&(Qo$1(0,`option`,16),GE(1),nc()),o&2){let e=t.$implicit,i=mE(3);Af(`value`,e.id),py(),ep(``,e.kind.toUpperCase(),`: `,i.nodeSummaryTitle(e))}}function So(o,t){if(o&1){let e=gE();Qo$1(0,`select`,124),jf(`change`,function(n){Sl(e);let a=mE(2);return Nl(a.jumpToBlock(n.target.value))}),cE(1,Eo,2,3,`option`,16,ie),nc()}if(o&2){let e=mE(2);Af(`value`,e.selectedNodeId()),py(),lE(e.doc().nodes)}}function Vo(o,t){o&1&&(Qo$1(0,`strong`),GE(1,`Wiring active:`),nc(),GE(2,` Click a highlighted ○ in port (or Esc) `))}function wo(o,t){if(o&1&&GE(0),o&2){let e=mE(2);ep(` Drag blocks · Click out → in to wire · `,e.activeConditionCount(),`/`,e.totalConditionCount(),` conditions active `)}}function ko(o,t){if(o&1&&(Qo$1(0,`div`,115)(1,`mat-icon`),GE(2,`info`),nc(),Qo$1(3,`span`),GE(4),nc()()),o&2){let e=mE(2);py(4),Xf(e.wireFeedback())}}function Ro(o,t){if(o&1){let e=gE();jl(),Qo$1(0,`path`,125),jf(`contextmenu`,function(n){let a=Sl(e).$implicit,r=mE(2);return Nl(r.openEdgeContextMenu(n,a.id))})(`click`,function(n){let a=Sl(e).$implicit,r=mE(2);return Nl(r.removeEdge(a.id,n))}),nc()}if(o&2){let e=t.$implicit;Wf(`active`,e.active)(`error`,e.error)(`muted`,e.muted)(`chain-hit`,e.chainHit)(`dimmed`,e.dimmed),kf(`d`,e.path)}}function No(o,t){o&1&&(jl(),Of(0,`path`,120)),o&2&&kf(`d`,t)}function Io(o,t){if(o&1){let e=gE();Qo$1(0,`button`,126),jf(`contextmenu`,function(n){let a=Sl(e).$implicit,r=mE(2);return Nl(r.openEdgeContextMenu(n,a.id))})(`click`,function(n){let a=Sl(e).$implicit,r=mE(2);return Nl(r.removeEdge(a.id,n))}),Qo$1(1,`mat-icon`),GE(2,`close`),nc()()}if(o&2){let e=t.$implicit;Gf(`left`,e.midX-10,`px`)(`top`,e.midY-10,`px`)}}function Fo(o,t){o&1&&GE(0,` CYCLE `)}function Lo(o,t){o&1&&GE(0,` MUTED `)}function Ao(o,t){if(o&1&&GE(0),o&2){mE();let e=KE(0);ac(` `,e?.active?`APPLIED`:`IDLE`,` `)}}function $o(o,t){if(o&1&&GE(0),o&2){mE();let e=KE(0);ac(` `,e?.active?`TRUE`:`FALSE`,` `)}}function Do(o,t){o&1&&GE(0,` UNWIRED `)}function Mo(o,t){if(o&1){let e=gE();Qo$1(0,`button`,141),jf(`click`,function(n){Sl(e);let a=mE().$implicit,r=mE(2);return Nl(r.toggleGroupCombinatorInline(a.id,n))}),GE(1),nc(),Qo$1(2,`button`,142),jf(`click`,function(n){Sl(e);let a=mE().$implicit,r=mE(2);return Nl(r.toggleGroupNegateInline(a.id,n))}),GE(3),nc()}if(o&2){let e=mE().$implicit;py(),ac(` `,e.group.combinator,` `),py(),Wf(`active`,!!e.group.negate),py(),ac(` `,e.group.negate?`NOT`:`+`,` `)}}function Oo(o,t){if(o&1){let e=gE();Qo$1(0,`button`,143),jf(`click`,function(n){Sl(e);let a=mE().$implicit,r=mE(2);return Nl(r.toggleEffectMuted(a.id,n))}),GE(1),nc()}if(o&2){let e=mE().$implicit;Wf(`muted`,e.effect.enabled===!1),Af(`title`,(e.effect.enabled===!1?`Unmute`:`Mute`)+` rule · Priority `+(e.effect.priority??100)),py(),ac(` P`,e.effect.priority??100,` `)}}function qo(o,t){if(o&1&&(Qo$1(0,`option`,16),GE(1),nc()),o&2){let e=t.$implicit;Af(`value`,e.value),py(),Xf(e.label)}}function Bo(o,t){if(o&1){let e=gE();Qo$1(0,`input`,147),jf(`input`,function(n){Sl(e);let a=mE(2).$implicit,r=mE(2);return Nl(r.updateConditionNodeById(a.id,{value:n.target.value}))}),nc()}if(o&2){let e=mE(2).$implicit;Af(`value`,e.condition.value)}}function Po(o,t){if(o&1){let e=gE();Qo$1(0,`div`,144),jf(`pointerdown`,function(n){return n.stopPropagation()})(`click`,function(n){return n.stopPropagation()}),Qo$1(1,`select`,145),jf(`change`,function(n){Sl(e);let a=mE().$implicit,r=mE(2);return Nl(r.updateConditionNodeById(a.id,{operator:n.target.value}))}),cE(2,qo,2,2,`option`,16,$e),nc(),rE(4,Bo,1,1,`input`,146),nc()}if(o&2){let e=mE().$implicit,i=mE(2);py(),Af(`value`,e.condition.operator),py(),lE(i.getOperatorsForFieldId(e.condition.fieldId)),py(2),iE(i.operatorNeedsValueFor(e.condition.operator)&&e.condition.compareMode!==`field`?4:-1)}}function Uo(o,t){if(o&1){let e=gE();Qo$1(0,`button`,148),jf(`pointerup`,function(n){Sl(e);let a=mE().$implicit,r=mE(2);return Nl(r.onInputPortPointerUp(a.id,n))})(`click`,function(n){Sl(e);let a=mE().$implicit,r=mE(2);return Nl(r.completeWiring(a.id,n))}),Of(1,`span`,149),Qo$1(2,`span`),GE(3,`in`),nc()()}if(o&2){let e=mE().$implicit,i=mE(2);Wf(`ready`,i.canAcceptWire(e)),kf(`aria-label`,`Connect input to `+i.nodeSummaryTitle(e))}}function jo(o,t){o&1&&(Qo$1(0,`span`,139),GE(1,`Condition`),nc())}function Ho(o,t){if(o&1){let e=gE();Qo$1(0,`button`,150),jf(`pointerdown`,function(n){Sl(e);let a=mE().$implicit,r=mE(2);return Nl(r.onOutputPortPointerDown(a.id,n))})(`click`,function(n){Sl(e);let a=mE().$implicit,r=mE(2);return Nl(r.onOutputPortClick(a.id,n))}),Qo$1(1,`span`),GE(2,`out`),nc(),Of(3,`span`,149),nc()}if(o&2){let e=mE().$implicit,i=mE(2);Wf(`wiring`,i.wiringFromNodeId()===e.id),kf(`aria-label`,`Start wire from `+i.nodeSummaryTitle(e))}}function Wo(o,t){o&1&&(Qo$1(0,`span`,139),GE(1,`Target`),nc())}function Go(o,t){if(o&1){let e=gE();sp(0),Qo$1(1,`div`,127),jf(`pointerdown`,function(n){let a=Sl(e).$implicit,r=mE(2);return Nl(r.onNodePointerDown(a,n))})(`contextmenu`,function(n){let a=Sl(e).$implicit,r=mE(2);return Nl(r.openNodeContextMenu(n,a))})(`click`,function(n){let a=Sl(e).$implicit,r=mE(2);return Nl(r.selectNode(a.id,n))}),Qo$1(2,`div`,128)(3,`mat-icon`,129),GE(4),nc(),Qo$1(5,`span`,130),GE(6),nc(),Qo$1(7,`span`,131),rE(8,Fo,1,0)(9,Lo,1,0)(10,Ao,1,1)(11,$o,1,1)(12,Do,1,0),nc(),Qo$1(13,`button`,132),jf(`click`,function(n){let a=Sl(e).$implicit,r=mE(2);return Nl(r.removeNode(a.id,n))}),Qo$1(14,`mat-icon`),GE(15,`close`),nc()()(),Qo$1(16,`div`,133)(17,`div`,134),GE(18),nc(),rE(19,Mo,4,4),rE(20,Oo,2,4,`button`,135),nc(),rE(21,Po,5,2,`div`,136),Qo$1(22,`div`,137),rE(23,Uo,4,3,`button`,138)(24,jo,2,0,`span`,139),rE(25,Ho,4,3,`button`,140)(26,Wo,2,0,`span`,139),nc()()}if(o&2){let e=t.$implicit,i=mE(2),n=YE(i.evalResult().nodeStates[e.id]),a=i.diagnosticNodeIds().has(e.id),r=i.selectedChainIds().nodes.has(e.id),u=i.searchMatchNodeIds(),d=i.focusChainOnly()&&i.selectedChainIds().nodes.size>0&&!r||u!==null&&!u.has(e.id);py(),RE(`vr-node kind-`+e.kind),Gf(`left`,e.x,`px`)(`top`,e.y,`px`)(`width`,i.nodeWidth,`px`),Wf(`selected`,i.selectedNodeId()===e.id||i.selectedNodeIds().has(e.id))(`chain-hit`,r&&i.selectedNodeId()!==e.id)(`search-hit`,u!==null&&u.has(e.id))(`dimmed`,d)(`state-true`,n?.evaluated&&n?.active)(`state-false`,n?.evaluated&&!n?.active)(`state-error`,a||n?.inCycle)(`state-muted`,e.kind===`effect`&&e.effect?.enabled===!1)(`wire-ready`,i.canAcceptWire(e)),py(3),Xf(i.nodeIcon(e)),py(),kf(`title`,i.nodeSummaryTitle(e)),py(),Xf(i.nodeSummaryTitle(e)),py(),Wf(`true`,n?.active)(`muted`,e.kind===`effect`&&e.effect?.enabled===!1),py(),iE(n?.inCycle?8:e.kind===`effect`&&e.effect?.enabled===!1?9:e.kind===`target`?10:n?.evaluated?11:12),py(9),kf(`title`,i.nodeSubtitle(e)),py(),Xf(i.nodeSubtitle(e)),py(),iE(e.kind===`group`&&e.group?19:-1),py(),iE(e.kind===`effect`&&e.effect?20:-1),py(),iE(i.selectedNodeId()===e.id&&e.kind===`condition`&&e.condition?21:-1),py(2),iE(e.kind!==`condition`?23:24),py(2),iE(e.kind!==`target`?25:26)}}function Ko(o,t){if(o&1&&(Qo$1(0,`div`,151),jf(`pointerdown`,function(i){return i.stopPropagation()}),Qo$1(1,`strong`),GE(2),nc(),Qo$1(3,`span`),GE(4,`Use `),Qo$1(5,`b`),GE(6,`+ Condition`),nc(),GE(7,`, `),Qo$1(8,`b`),GE(9,`+ Quick Rule`),nc(),GE(10,`, or the left Schema Fields panel to wire rules for the imported fields.`),nc()()),o&2){let e=mE(2);py(2),ac(`Schema loaded (`,e.doc().fields.length,` fields)`)}}function Jo(o,t){if(o&1){let e=gE();Qo$1(0,`div`,99)(1,`button`,100),jf(`click`,function(){Sl(e);let n=mE();return Nl(n.toggleQuickRuleBar())}),Qo$1(2,`mat-icon`),GE(3,`bolt`),nc(),Qo$1(4,`span`),GE(5),nc()(),Qo$1(6,`select`,101),jf(`change`,function(n){return Sl(e),mE().insertRulePattern(n.target.value),Nl(n.target.value=``)}),Qo$1(7,`option`,79),GE(8,`+ Insert Pattern…`),nc(),cE(9,To,2,2,`option`,16,ie),nc(),Qo$1(11,`button`,102),jf(`click`,function(){Sl(e);let n=mE();return Nl(n.addBlock(`condition`))}),GE(12,` + Condition `),nc(),Qo$1(13,`button`,103),jf(`click`,function(){Sl(e);let n=mE();return Nl(n.addBlock(`group`,{combinator:`AND`}))}),GE(14,` + AND Group `),nc(),Qo$1(15,`button`,104),jf(`click`,function(){Sl(e);let n=mE();return Nl(n.addBlock(`group`,{combinator:`OR`}))}),GE(16,` + OR Group `),nc(),Qo$1(17,`button`,105),jf(`click`,function(){Sl(e);let n=mE();return Nl(n.addBlock(`effect`,{effectType:`required`}))}),GE(18,` + Required `),nc(),Qo$1(19,`button`,106),jf(`click`,function(){Sl(e);let n=mE();return Nl(n.addBlock(`effect`,{effectType:`disabled`}))}),GE(20,` + Disabled `),nc(),Qo$1(21,`button`,107),jf(`click`,function(){Sl(e);let n=mE();return Nl(n.addBlock(`effect`,{effectType:`hidden`}))}),GE(22,` + Hidden `),nc(),Qo$1(23,`button`,108),jf(`click`,function(){Sl(e);let n=mE();return Nl(n.addBlock(`effect`,{effectType:`setValue`}))}),GE(24,` + Set Value `),nc(),Qo$1(25,`button`,109),jf(`click`,function(){Sl(e);let n=mE();return Nl(n.addBlock(`effect`,{effectType:`clearValue`}))}),GE(26,` + Clear `),nc(),Qo$1(27,`button`,110),jf(`click`,function(){Sl(e);let n=mE();return Nl(n.addBlock(`target`))}),GE(28,` + Target `),nc(),Qo$1(29,`button`,111),jf(`click`,function(){Sl(e);let n=mE();return Nl(n.focusChainOnly.set(!n.focusChainOnly()))}),GE(30,` Focus Chain `),nc(),Qo$1(31,`input`,112),jf(`input`,function(n){Sl(e);let a=mE();return Nl(a.canvasSearch.set(n.target.value))}),nc(),rE(32,So,3,1,`select`,113),Qo$1(33,`span`,114),rE(34,Vo,3,0)(35,wo,1,2),nc()(),rE(36,ko,5,1,`div`,115),Qo$1(37,`div`,116,1),jf(`pointerdown`,function(n){Sl(e);let a=mE();return Nl(a.startCanvasPan(n))})(`dragover`,function(n){Sl(e);let a=mE();return Nl(a.onCanvasDragOver(n))})(`drop`,function(n){Sl(e);let a=mE();return Nl(a.onCanvasDrop(n))})(`contextmenu`,function(n){Sl(e);let a=mE();return Nl(a.openCanvasContextMenu(n))})(`click`,function(){Sl(e);let n=mE();return Nl(n.onCanvasClick())}),Qo$1(39,`div`,117),jl(),Qo$1(40,`svg`,118),cE(41,Ro,1,11,`path`,119,ie),rE(43,No,1,1,`path`,120),nc(),cE(44,Io,3,4,`button`,121,ie),cE(46,Go,27,42,`div`,122,ie),nc(),rE(48,Ko,11,1,`div`,123),nc()}if(o&2){let e,i=mE();py(),Wf(`active`,i.quickRuleOpen()),py(4),Xf(i.quickRuleOpen()?`Close Quick Rule`:`+ Quick Rule`),py(),Af(`value`,``),py(3),lE(i.patternTemplates),py(20),Wf(`active`,i.focusChainOnly()),py(2),Af(`value`,i.canvasSearch()),py(),iE(i.doc().nodes.length>0?32:-1),py(2),iE(i.wiringFromNodeId()?34:35),py(2),iE(i.wireFeedback()?36:-1),py(),Gf(`background-position`,i.panX()+`px `+i.panY()+`px`)(`background-size`,20*i.zoom()+`px `+20*i.zoom()+`px`),py(2),Gf(`width`,i.stageBounds().width,`px`)(`height`,i.stageBounds().height,`px`)(`transform`,`translate(`+i.panX()+`px, `+i.panY()+`px) scale(`+i.zoom()+`)`),py(),kf(`width`,i.stageBounds().width)(`height`,i.stageBounds().height),py(),lE(i.renderedWires()),py(2),iE((e=i.previewWirePath())?43:-1,e),py(),lE(i.renderedWires()),py(2),lE(i.doc().nodes),py(2),iE(i.doc().nodes.length===0?48:-1)}}function zo(o,t){if(o&1&&(Qo$1(0,`option`,16),GE(1),nc()),o&2){let e=t.$implicit;Af(`value`,e.id),py(),Xf(e.label)}}function Yo(o,t){if(o&1&&(Qo$1(0,`option`,16),GE(1),nc()),o&2){let e=t.$implicit;Af(`value`,e.value),py(),Xf(e.label)}}function Qo(o,t){if(o&1&&(Qo$1(0,`option`,16),GE(1),nc()),o&2){let e=t.$implicit;Af(`value`,e.id),py(),Xf(e.label)}}function Xo(o,t){if(o&1){let e=gE();Qo$1(0,`select`,163),jf(`change`,function(n){Sl(e);let a=mE(3).$implicit,r=mE(2);return Nl(r.updateConditionNodeById(a.primaryConditionNodeId,{compareFieldId:n.target.value}))}),cE(1,Qo,2,2,`option`,16,ie),nc()}if(o&2){let e=mE(3).$implicit,i=mE(2);Af(`value`,e.primaryCompareFieldId),kf(`aria-label`,`Compare field for `+e.targetFieldLabel),py(),lE(i.doc().fields)}}function Zo(o,t){if(o&1&&(Qo$1(0,`option`,16),GE(1),nc()),o&2){let e=t.$implicit;Af(`value`,e),py(),Xf(e)}}function ea(o,t){if(o&1){let e=gE();Qo$1(0,`select`,163),jf(`change`,function(n){Sl(e);let a=mE(3).$implicit,r=mE(2);return Nl(r.updateConditionNodeById(a.primaryConditionNodeId,{value:n.target.value}))}),cE(1,Zo,2,2,`option`,16,aE),nc()}if(o&2){mE();let e=KE(0),i=mE(2).$implicit;Af(`value`,i.primaryValue),kf(`aria-label`,`Condition value for `+i.targetFieldLabel),py(),lE(e.enumValues)}}function ta(o,t){if(o&1){let e=gE();Qo$1(0,`input`,174),jf(`input`,function(n){Sl(e);let a=mE(3).$implicit,r=mE(2);return Nl(r.updateConditionNodeById(a.primaryConditionNodeId,{value:n.target.value}))}),nc()}if(o&2){let e=mE(3).$implicit;Af(`value`,e.primaryValue),kf(`aria-label`,`Condition value for `+e.targetFieldLabel)}}function ia(o,t){if(o&1){let e=gE();sp(0),Qo$1(1,`select`,163),jf(`change`,function(n){Sl(e);let a=mE(2).$implicit,r=mE(2);return Nl(r.updateConditionNodeById(a.primaryConditionNodeId,{compareMode:n.target.value,compareFieldId:a.primaryCompareFieldId||r.doc().fields[0]?.id}))}),Qo$1(2,`option`,82),GE(3,`Val`),nc(),Qo$1(4,`option`,83),GE(5,`Fld`),nc()(),rE(6,Xo,3,2,`select`,172)(7,ea,3,2,`select`,172)(8,ta,1,2,`input`,173)}if(o&2){let e=mE(2).$implicit,i=YE(mE(2).getFieldById(e.primaryFieldId));py(),Af(`value`,e.primaryCompareMode??`constant`),kf(`aria-label`,`Compare mode for `+e.targetFieldLabel),py(5),iE(e.primaryCompareMode===`field`?6:i?.enumValues?.length&&e.primaryOperator!==`in`&&e.primaryOperator!==`notIn`?7:8)}}function na(o,t){if(o&1){let e=gE();Qo$1(0,`div`,12)(1,`select`,163),jf(`change`,function(n){Sl(e);let a=mE().$implicit,r=mE(2);return Nl(r.updateConditionNodeById(a.primaryConditionNodeId,{fieldId:n.target.value}))}),cE(2,zo,2,2,`option`,16,ie),nc(),Qo$1(4,`select`,163),jf(`change`,function(n){Sl(e);let a=mE().$implicit,r=mE(2);return Nl(r.updateConditionNodeById(a.primaryConditionNodeId,{operator:n.target.value}))}),cE(5,Yo,2,2,`option`,16,$e),nc(),rE(7,ia,9,4),nc()}if(o&2){let e=mE().$implicit,i=mE(2);py(),Af(`value`,e.primaryFieldId),kf(`aria-label`,`Condition field for `+e.targetFieldLabel),py(),lE(i.doc().fields),py(2),Af(`value`,e.primaryOperator),kf(`aria-label`,`Condition operator for `+e.targetFieldLabel),py(),lE(i.getOperatorsForFieldId(e.primaryFieldId)),py(2),iE(i.operatorNeedsValueFor(e.primaryOperator)?7:-1)}}function oa(o,t){if(o&1&&(Qo$1(0,`option`,16),GE(1),nc()),o&2){let e=t.$implicit;Af(`value`,e.id),py(),Xf(e.label)}}function aa(o,t){if(o&1&&(Qo$1(0,`option`,16),GE(1),nc()),o&2){let e=t.$implicit;Af(`value`,e.value),py(),Xf(e.label)}}function ra(o,t){if(o&1){let e=gE();Qo$1(0,`input`,181),jf(`input`,function(n){Sl(e);let a=mE(2).$implicit,r=mE(5);return Nl(r.updateConditionNodeById(a.id,{value:n.target.value}))}),nc()}if(o&2){let e=mE(2).$implicit;Af(`value`,e.condition.value)}}function la(o,t){if(o&1){let e=gE();Qo$1(0,`div`,12)(1,`select`,178),jf(`change`,function(n){Sl(e);let a=mE().$implicit,r=mE(5);return Nl(r.updateConditionNodeById(a.id,{fieldId:n.target.value}))}),cE(2,oa,2,2,`option`,16,ie),nc(),Qo$1(4,`select`,179),jf(`change`,function(n){Sl(e);let a=mE().$implicit,r=mE(5);return Nl(r.updateConditionNodeById(a.id,{operator:n.target.value}))}),cE(5,aa,2,2,`option`,16,$e),nc(),rE(7,ra,1,1,`input`,180),nc()}if(o&2){let e=mE().$implicit,i=mE(5);py(),Af(`value`,e.condition.fieldId),py(),lE(i.doc().fields),py(2),Af(`value`,e.condition.operator),py(),lE(i.getOperatorsForFieldId(e.condition.fieldId)),py(2),iE(i.operatorNeedsValueFor(e.condition.operator)?7:-1)}}function sa(o,t){if(o&1&&rE(0,la,8,3,`div`,12),o&2){let e=t.$implicit;iE(e.condition?0:-1)}}function da(o,t){if(o&1&&(Qo$1(0,`div`,177),cE(1,sa,1,1,null,null,ie),nc()),o&2){let e=mE(2).$implicit,i=mE(2);py(),lE(i.getUpstreamConditionNodesForEffect(e.effectNodeId))}}function ca(o,t){if(o&1){let e=gE();Qo$1(0,`div`,175)(1,`span`,176),GE(2),nc(),Qo$1(3,`button`,157),jf(`click`,function(){Sl(e);let n=mE().$implicit,a=mE(2);return Nl(a.toggleTableRowExpand(n.id))}),GE(4),nc()(),rE(5,da,3,0,`div`,177)}if(o&2){let e=mE().$implicit,i=mE(2);py(),kf(`title`,e.conditionText),py(),Xf(e.conditionText),py(2),ac(` `,i.isTableRowExpanded(e.id)?`Hide`:`Edit`,` `),py(),iE(i.isTableRowExpanded(e.id)?5:-1)}}function ua(o,t){if(o&1&&(Qo$1(0,`div`,162),GE(1),nc()),o&2){let e=mE().$implicit;kf(`title`,e.warningText),py(),Xf(e.warningText)}}function fa(o,t){if(o&1){let e=gE();Qo$1(0,`input`,182),jf(`input`,function(n){Sl(e);let a=mE().$implicit,r=mE(2);return Nl(r.updateEffectNode(a.effectNodeId,{setValue:n.target.value}))}),nc()}if(o&2){let e=mE().$implicit;Af(`value`,e.effectValue)(`placeholder`,e.effectType===`pattern`?`regex`:e.effectType===`customError`?`error`:e.effectType===`warning`?`warning`:`value`),kf(`aria-label`,`Effect argument for `+e.targetFieldLabel)}}function pa(o,t){if(o&1&&(Qo$1(0,`option`,16),GE(1),nc()),o&2){let e=t.$implicit;Af(`value`,e.id),py(),Xf(e.label)}}function ma(o,t){if(o&1){let e=gE();Qo$1(0,`tr`)(1,`td`)(2,`input`,161),jf(`change`,function(n){let a=Sl(e).$implicit,r=mE(2);return Nl(r.updateEffectNode(a.effectNodeId,{enabled:n.target.checked}))}),nc()(),Qo$1(3,`td`),rE(4,na,8,5,`div`,12)(5,ca,6,4),rE(6,ua,2,2,`div`,162),nc(),Qo$1(7,`td`)(8,`div`,12)(9,`select`,163),jf(`change`,function(n){let a=Sl(e).$implicit,r=mE(2);return Nl(r.updateEffectNode(a.effectNodeId,{effectType:n.target.value}))}),Qo$1(10,`option`,61),GE(11,`required`),nc(),Qo$1(12,`option`,62),GE(13,`optional`),nc(),Qo$1(14,`option`,63),GE(15,`disabled`),nc(),Qo$1(16,`option`,64),GE(17,`readonly`),nc(),Qo$1(18,`option`,65),GE(19,`hidden`),nc(),Qo$1(20,`option`,66),GE(21,`setValue`),nc(),Qo$1(22,`option`,67),GE(23,`clearValue`),nc(),Qo$1(24,`option`,68),GE(25,`min`),nc(),Qo$1(26,`option`,69),GE(27,`max`),nc(),Qo$1(28,`option`,70),GE(29,`minLength`),nc(),Qo$1(30,`option`,71),GE(31,`maxLength`),nc(),Qo$1(32,`option`,72),GE(33,`pattern`),nc(),Qo$1(34,`option`,73),GE(35,`warning`),nc(),Qo$1(36,`option`,74),GE(37,`customError`),nc()(),rE(38,fa,1,3,`input`,164),Qo$1(39,`input`,165),jf(`input`,function(n){let a=Sl(e).$implicit,r=mE(2);return Nl(r.updateEffectNode(a.effectNodeId,{message:n.target.value}))}),nc(),Qo$1(40,`select`,166),jf(`change`,function(n){let a=Sl(e).$implicit,r=mE(2);return Nl(r.updateEffectNode(a.effectNodeId,{elseEffectType:n.target.value}))}),Qo$1(41,`option`,79),GE(42,`Else: none`),nc(),Qo$1(43,`option`,61),GE(44,`Else: required`),nc(),Qo$1(45,`option`,62),GE(46,`Else: optional`),nc(),Qo$1(47,`option`,63),GE(48,`Else: disabled`),nc(),Qo$1(49,`option`,64),GE(50,`Else: readonly`),nc(),Qo$1(51,`option`,65),GE(52,`Else: hidden`),nc(),Qo$1(53,`option`,66),GE(54,`Else: setValue`),nc(),Qo$1(55,`option`,67),GE(56,`Else: clear`),nc()()()(),Qo$1(57,`td`)(58,`select`,163),jf(`change`,function(n){let a=Sl(e).$implicit,r=mE(2);return Nl(r.updateTargetNodeById(a.targetNodeId,n.target.value))}),cE(59,pa,2,2,`option`,16,ie),nc()(),Qo$1(61,`td`)(62,`input`,167),jf(`input`,function(n){let a=Sl(e).$implicit,r=mE(2);return Nl(r.updateEffectNode(a.effectNodeId,{priority:+n.target.value||100}))}),nc()(),Qo$1(63,`td`)(64,`span`,168),GE(65),nc()(),Qo$1(66,`td`)(67,`div`,12)(68,`button`,169),jf(`click`,function(){let n=Sl(e).$implicit,a=mE(2);return Nl(a.addConditionToRule(n.effectNodeId))}),GE(69,` + Cond `),nc(),Qo$1(70,`button`,157),jf(`click`,function(){let n=Sl(e).$implicit,a=mE(2);return Nl(a.focusNodeFromOutside(n.effectNodeId))}),GE(71,` Inspect `),nc(),Qo$1(72,`button`,170),jf(`click`,function(){let n=Sl(e).$implicit,a=mE(2);return Nl(a.cloneRule(n.effectNodeId))}),GE(73,` Clone `),nc(),Qo$1(74,`button`,171),jf(`click`,function(){let n=Sl(e).$implicit,a=mE(2);return Nl(a.removeNode(n.effectNodeId))}),GE(75,` Delete `),nc()()()()}if(o&2){let e=t.$implicit,i=mE(2);Wf(`row-active`,e.active)(`row-warn`,e.warningCount>0),py(2),Af(`checked`,e.enabled),kf(`aria-label`,`Enable rule for `+e.targetFieldLabel),py(2),iE(e.isSingleCondition&&e.primaryConditionNodeId?4:5),py(2),iE(e.warningCount>0?6:-1),py(3),Af(`value`,e.effectType),kf(`aria-label`,`Effect for `+e.targetFieldLabel),py(29),iE(e.effectType===`setValue`||e.effectType===`min`||e.effectType===`max`||e.effectType===`minLength`||e.effectType===`maxLength`||e.effectType===`pattern`||e.effectType===`warning`||e.effectType===`customError`?38:-1),py(),Af(`value`,e.message),kf(`aria-label`,`Rule message for `+e.targetFieldLabel),py(),Af(`value`,e.elseEffectType||``),kf(`aria-label`,`Else effect for `+e.targetFieldLabel),py(18),Af(`value`,e.targetFieldId),kf(`aria-label`,`Target field for rule `+e.id),py(),lE(i.doc().fields),py(3),Af(`value`,e.priority),kf(`aria-label`,`Priority for rule `+e.id),py(2),Wf(`on`,e.active),py(),ac(` `,e.enabled?e.active?`TRUE`:`FALSE`:`MUTED`,` `)}}function _a(o,t){o&1&&(Qo$1(0,`tr`)(1,`td`,183),GE(2,` No complete rules yet. Click `),Qo$1(3,`strong`),GE(4,`+ Add Quick Rule`),nc(),GE(5,` above or wire blocks on the Canvas. `),nc()())}function ga(o,t){if(o&1){let e=gE();Qo$1(0,`div`,152)(1,`button`,153),jf(`click`,function(){Sl(e);let n=mE();return Nl(n.toggleQuickRuleBar())}),Qo$1(2,`mat-icon`),GE(3,`bolt`),nc(),Qo$1(4,`span`),GE(5),nc()(),Qo$1(6,`input`,154),jf(`input`,function(n){Sl(e);let a=mE();return Nl(a.tableSearch.set(n.target.value))}),nc(),Qo$1(7,`div`,155)(8,`button`,92),jf(`click`,function(){Sl(e);let n=mE();return Nl(n.tableFilter.set(`all`))}),GE(9),nc(),Qo$1(10,`button`,92),jf(`click`,function(){Sl(e);let n=mE();return Nl(n.tableFilter.set(`active`))}),GE(11,`True`),nc(),Qo$1(12,`button`,92),jf(`click`,function(){Sl(e);let n=mE();return Nl(n.tableFilter.set(`muted`))}),GE(13,`Muted`),nc(),Qo$1(14,`button`,92),jf(`click`,function(){Sl(e);let n=mE();return Nl(n.tableFilter.set(`warnings`))}),GE(15,`Audit`),nc()(),Qo$1(16,`div`,30)(17,`button`,156),jf(`click`,function(){Sl(e);let n=mE();return Nl(n.addDefaultTableRule())}),GE(18,` + New Rule Row `),nc(),Qo$1(19,`button`,157),jf(`click`,function(){Sl(e);let n=mE();return Nl(n.setAllEffectsEnabled(!0))}),GE(20,`Enable All`),nc(),Qo$1(21,`button`,157),jf(`click`,function(){Sl(e);let n=mE();return Nl(n.setAllEffectsEnabled(!1))}),GE(22,`Mute All`),nc()()(),Qo$1(23,`div`,158)(24,`table`,159)(25,`thead`)(26,`tr`)(27,`th`),GE(28,`On`),nc(),Qo$1(29,`th`),GE(30,`Condition (When)`),nc(),Qo$1(31,`th`),GE(32,`Effect & Value`),nc(),Qo$1(33,`th`),GE(34,`Target Field`),nc(),Qo$1(35,`th`),GE(36,`Prio`),nc(),Qo$1(37,`th`),GE(38,`Live State`),nc(),Qo$1(39,`th`),GE(40,`Actions`),nc()()(),Qo$1(41,`tbody`),cE(42,ma,76,22,`tr`,160,ie,!1,_a,6,0,`tr`),nc()()()}if(o&2){let e=mE();py(),Wf(`active`,e.quickRuleOpen()),py(4),Xf(e.quickRuleOpen()?`Hide Quick Rule`:`+ Add Quick Rule`),py(),Af(`value`,e.tableSearch()),py(2),Wf(`active`,e.tableFilter()===`all`),py(),ac(`All (`,e.tableRows().length,`)`),py(),Wf(`active`,e.tableFilter()===`active`),py(2),Wf(`active`,e.tableFilter()===`muted`),py(2),Wf(`active`,e.tableFilter()===`warnings`),py(28),lE(e.filteredTableRows())}}function ya(o,t){if(o&1){let e=gE();Qo$1(0,`div`,33)(1,`div`,184)(2,`div`,185)(3,`button`,92),jf(`click`,function(){Sl(e);let n=mE();return Nl(n.sqlDialect.set(`sqlserver`))}),GE(4,`SQL Server`),nc(),Qo$1(5,`button`,92),jf(`click`,function(){Sl(e);let n=mE();return Nl(n.sqlDialect.set(`postgresql`))}),GE(6,`PostgreSQL`),nc(),Qo$1(7,`button`,92),jf(`click`,function(){Sl(e);let n=mE();return Nl(n.sqlDialect.set(`mysql`))}),GE(8,`MySQL`),nc()(),Qo$1(9,`div`,186)(10,`button`,92),jf(`click`,function(){Sl(e);let n=mE();return Nl(n.sqlMode.set(`full`))}),GE(11,`DDL + Upsert`),nc(),Qo$1(12,`button`,92),jf(`click`,function(){Sl(e);let n=mE();return Nl(n.sqlMode.set(`ddl`))}),GE(13,`CREATE Tables`),nc(),Qo$1(14,`button`,92),jf(`click`,function(){Sl(e);let n=mE();return Nl(n.sqlMode.set(`upsert`))}),GE(15,`INSERT / UPDATE`),nc(),Qo$1(16,`button`,187),jf(`click`,function(){Sl(e);let n=mE();return Nl(n.sqlMode.set(`sp`))}),GE(17,`Get Rule SP (API)`),nc()(),Qo$1(18,`div`,30)(19,`button`,38),jf(`click`,function(){Sl(e);let n=mE();return Nl(n.copySqlScript())}),Qo$1(20,`mat-icon`),GE(21,`content_copy`),nc(),Qo$1(22,`span`),GE(23,`Copy SQL`),nc()(),Qo$1(24,`button`,41),jf(`click`,function(){Sl(e);let n=mE();return Nl(n.downloadSqlScript())}),Qo$1(25,`mat-icon`),GE(26,`download`),nc(),Qo$1(27,`span`),GE(28,`Download .sql`),nc()()()(),Qo$1(29,`div`,188),Of(30,`app-code-editor`,189),nc()()}if(o&2){let e=mE();py(3),Wf(`active`,e.sqlDialect()===`sqlserver`),py(2),Wf(`active`,e.sqlDialect()===`postgresql`),py(2),Wf(`active`,e.sqlDialect()===`mysql`),py(3),Wf(`active`,e.sqlMode()===`full`),py(2),Wf(`active`,e.sqlMode()===`ddl`),py(2),Wf(`active`,e.sqlMode()===`upsert`),py(2),Wf(`active`,e.sqlMode()===`sp`),py(14),Af(`value`,e.generatedSqlScript())(`readOnly`,!0)}}function va(o,t){if(o&1){let e=gE();Qo$1(0,`div`,33)(1,`div`,184)(2,`label`,13)(3,`span`),GE(4,`Service Class`),nc(),Qo$1(5,`input`,190),jf(`input`,function(n){Sl(e);let a=mE();return Nl(a.serviceClassName.set(n.target.value))}),nc()(),Qo$1(6,`label`,191)(7,`input`,161),jf(`change`,function(n){Sl(e);let a=mE();return Nl(a.includePresetInService.set(n.target.checked))}),nc(),Qo$1(8,`span`),GE(9,`Embed current rule set constant`),nc()(),Qo$1(10,`div`,30)(11,`button`,38),jf(`click`,function(){Sl(e);let n=mE();return Nl(n.copyAngularService())}),Qo$1(12,`mat-icon`),GE(13,`content_copy`),nc(),Qo$1(14,`span`),GE(15,`Copy Service (.ts)`),nc()(),Qo$1(16,`button`,41),jf(`click`,function(){Sl(e);let n=mE();return Nl(n.downloadAngularService())}),Qo$1(17,`mat-icon`),GE(18,`download`),nc(),Qo$1(19,`span`),GE(20,`Download .ts`),nc()()()(),Qo$1(21,`div`,188),Of(22,`app-code-editor`,192),nc()()}if(o&2){let e=mE();py(5),Af(`value`,e.serviceClassName()),py(2),Af(`checked`,e.includePresetInService()),py(15),Af(`value`,e.generatedAngularService())(`readOnly`,!0)}}function ha(o,t){if(o&1){let e=gE();Qo$1(0,`div`,194)(1,`button`,92),jf(`click`,function(){Sl(e);let n=mE(2);return Nl(n.csharpStyle.set(`validatable`))}),GE(2,`IValidatableObject`),nc(),Qo$1(3,`button`,92),jf(`click`,function(){Sl(e);let n=mE(2);return Nl(n.csharpStyle.set(`fluent`))}),GE(4,`+ FluentValidation`),nc()()}if(o&2){let e=mE(2);py(),Wf(`active`,e.csharpStyle()===`validatable`),py(2),Wf(`active`,e.csharpStyle()===`fluent`)}}function ba(o,t){if(o&1){let e=gE();Qo$1(0,`div`,33)(1,`div`,184)(2,`div`,193)(3,`button`,92),jf(`click`,function(){Sl(e);let n=mE();return Nl(n.serverTarget.set(`typescript`))}),GE(4,`TypeScript Server`),nc(),Qo$1(5,`button`,92),jf(`click`,function(){Sl(e);let n=mE();return Nl(n.serverTarget.set(`csharp`))}),GE(6,`C# Validator`),nc(),Qo$1(7,`button`,92),jf(`click`,function(){Sl(e);let n=mE();return Nl(n.serverTarget.set(`spec`))}),GE(8,`Form Tests (.spec.ts)`),nc()(),rE(9,ha,5,4,`div`,194),Qo$1(10,`div`,30)(11,`button`,38),jf(`click`,function(){Sl(e);let n=mE();return Nl(n.copyServerOrSpecCode())}),Qo$1(12,`mat-icon`),GE(13,`content_copy`),nc(),Qo$1(14,`span`),GE(15,`Copy Code`),nc()(),Qo$1(16,`button`,41),jf(`click`,function(){Sl(e);let n=mE();return Nl(n.downloadServerOrSpecCode())}),Qo$1(17,`mat-icon`),GE(18,`download`),nc(),Qo$1(19,`span`),GE(20,`Download`),nc()()()(),Qo$1(21,`div`,188),Of(22,`app-code-editor`,195),nc()()}if(o&2){let e=mE();py(3),Wf(`active`,e.serverTarget()===`typescript`),py(2),Wf(`active`,e.serverTarget()===`csharp`),py(2),Wf(`active`,e.serverTarget()===`spec`),py(2),iE(e.serverTarget()===`csharp`?9:-1),py(13),Af(`value`,e.generatedServerOrSpecCode())(`readOnly`,!0)(`language`,e.serverTarget()===`csharp`?`csharp`:`typescript`)}}function xa(o,t){if(o&1&&(Qo$1(0,`option`,16),GE(1),nc()),o&2){let e=t.$implicit;Af(`value`,e.id),py(),ep(``,e.label,` (`,e.type,`)`)}}function Ca(o,t){if(o&1&&(Qo$1(0,`option`,16),GE(1),nc()),o&2){let e=t.$implicit;Af(`value`,e.value),py(),Xf(e.label)}}function Ta(o,t){if(o&1&&(Qo$1(0,`option`,16),GE(1),nc()),o&2){let e=t.$implicit;Af(`value`,e.id),py(),ep(``,e.label,` (`,e.type,`)`)}}function Ea(o,t){if(o&1){let e=gE();Qo$1(0,`label`,204)(1,`span`),GE(2,`Compare Target Field`),nc(),Qo$1(3,`select`,206),jf(`change`,function(n){Sl(e);let a=mE(6);return Nl(a.updateSelectedCondition({compareFieldId:n.target.value}))}),cE(4,Ta,2,3,`option`,16,ie),nc()()}if(o&2){let e=mE(3),i=mE(3);py(3),Af(`value`,e.condition.compareFieldId||i.doc().fields[0]?.id),py(),lE(i.doc().fields)}}function Sa(o,t){if(o&1){let e=gE();Qo$1(0,`button`,210),jf(`click`,function(){let n=Sl(e).$implicit,a=mE(8);return Nl(a.toggleEnumChoiceInCondition(n))}),GE(1),nc()}if(o&2){let e=t.$implicit,i=mE(8);Wf(`active`,i.isEnumChoiceSelected(e)),kf(`aria-pressed`,i.isEnumChoiceSelected(e)),py(),ac(` `,e,` `)}}function Va(o,t){if(o&1&&(Qo$1(0,`div`,204)(1,`span`),GE(2,`Pick Enum Values`),nc(),Qo$1(3,`div`,12),cE(4,Sa,2,4,`button`,209,aE),nc()()),o&2){mE();let e=KE(0);py(4),lE(e.enumValues)}}function wa(o,t){if(o&1&&(Qo$1(0,`option`,16),GE(1),nc()),o&2){let e=t.$implicit;Af(`value`,e),py(),Xf(e)}}function ka(o,t){if(o&1){let e=gE();Qo$1(0,`label`,204)(1,`span`),GE(2,`Comparison Value`),nc(),Qo$1(3,`select`,206),jf(`change`,function(n){Sl(e);let a=mE(7);return Nl(a.updateSelectedCondition({value:n.target.value}))}),cE(4,wa,2,2,`option`,16,aE),nc()()}if(o&2){mE();let e=KE(0),i=mE(3);py(3),Af(`value`,i.condition.value),py(),lE(e.enumValues)}}function Ra(o,t){if(o&1){let e=gE();Qo$1(0,`label`,204)(1,`span`),GE(2,`Comparison Value`),nc(),Qo$1(3,`select`,206),jf(`change`,function(n){Sl(e);let a=mE(7);return Nl(a.updateSelectedCondition({value:n.target.value}))}),Qo$1(4,`option`,211),GE(5,`true`),nc(),Qo$1(6,`option`,212),GE(7,`false`),nc()()()}if(o&2){let e=mE(4);py(3),Af(`value`,e.condition.value||`true`)}}function Na(o,t){if(o&1){let e=gE();Qo$1(0,`label`,204)(1,`span`),GE(2,`Comparison Value`),nc(),Qo$1(3,`input`,213),jf(`input`,function(n){Sl(e);let a=mE(7);return Nl(a.updateSelectedCondition({value:n.target.value}))}),nc()()}if(o&2){mE();let e=KE(0),i=mE(3),n=mE(3);py(3),Af(`type`,n.fieldInputType(e?.type))(`value`,i.condition.value)}}function Ia(o,t){if(o&1&&(sp(0),rE(1,Va,6,0,`div`,204)(2,ka,6,1,`label`,204)(3,Ra,8,1,`label`,204)(4,Na,4,2,`label`,204)),o&2){let e=mE(3),i=YE(mE(3).selectedConditionField());py(),iE(i?.type===`enum`&&i?.enumValues?.length&&(e.condition.operator===`in`||e.condition.operator===`notIn`)?1:i?.type===`enum`&&i?.enumValues?.length?2:i?.type===`boolean`?3:4)}}function Fa(o,t){if(o&1){let e=gE();Qo$1(0,`div`,204)(1,`span`),GE(2,`Compare Against`),nc(),Qo$1(3,`div`,208)(4,`button`,92),jf(`click`,function(){Sl(e);let n=mE(5);return Nl(n.updateSelectedCondition({compareMode:`constant`}))}),GE(5,` Constant `),nc(),Qo$1(6,`button`,92),jf(`click`,function(){Sl(e);let n=mE(2),a=mE(3);return Nl(a.updateSelectedCondition({compareMode:`field`,compareFieldId:n.condition.compareFieldId||a.doc().fields[0]?.id}))}),GE(7,` Other Field `),nc()()(),rE(8,Ea,6,1,`label`,204)(9,Ia,5,2)}if(o&2){let e=mE(2);py(4),Wf(`active`,(e.condition.compareMode??`constant`)===`constant`),py(2),Wf(`active`,e.condition.compareMode===`field`),py(2),iE(e.condition.compareMode===`field`?8:9)}}function La(o,t){if(o&1){let e=gE();Qo$1(0,`label`,204)(1,`span`),GE(2,`Driving Field`),nc(),Qo$1(3,`select`,206),jf(`change`,function(n){Sl(e);let a=mE(4);return Nl(a.updateSelectedCondition({fieldId:n.target.value}))}),cE(4,xa,2,3,`option`,16,ie),nc()(),Qo$1(6,`label`,204)(7,`span`),GE(8,`Operator`),nc(),Qo$1(9,`select`,206),jf(`change`,function(n){Sl(e);let a=mE(4);return Nl(a.updateSelectedCondition({operator:n.target.value}))}),cE(10,Ca,2,2,`option`,16,$e),nc()(),rE(12,Fa,10,5),Qo$1(13,`div`,12)(14,`button`,207),jf(`click`,function(){Sl(e);let n=mE(),a=mE(3);return Nl(a.addBlock(`group`,{combinator:`AND`,connectFromId:n.id}))}),GE(15,` → + AND Group `),nc(),Qo$1(16,`button`,207),jf(`click`,function(){Sl(e);let n=mE(),a=mE(3);return Nl(a.addBlock(`group`,{combinator:`OR`,connectFromId:n.id}))}),GE(17,` → + OR Group `),nc(),Qo$1(18,`button`,207),jf(`click`,function(){Sl(e);let n=mE(),a=mE(3);return Nl(a.addBlock(`effect`,{effectType:`required`,connectFromId:n.id}))}),GE(19,` → + Effect `),nc()()}if(o&2){let e=mE(),i=mE(3);py(3),Af(`value`,e.condition.fieldId),py(),lE(i.doc().fields),py(5),Af(`value`,e.condition.operator),py(),lE(i.selectedConditionOperators()),py(2),iE(i.selectedConditionNeedsValue()?12:-1)}}function Aa(o,t){if(o&1){let e=gE();Qo$1(0,`div`,204)(1,`span`),GE(2,`Logic Combinator`),nc(),Qo$1(3,`div`,214)(4,`button`,92),jf(`click`,function(){Sl(e);let n=mE(4);return Nl(n.updateSelectedGroup({combinator:`AND`}))}),GE(5,` AND (All) `),nc(),Qo$1(6,`button`,92),jf(`click`,function(){Sl(e);let n=mE(4);return Nl(n.updateSelectedGroup({combinator:`OR`}))}),GE(7,` OR (Any) `),nc()()(),Qo$1(8,`label`,191)(9,`input`,161),jf(`change`,function(n){Sl(e);let a=mE(4);return Nl(a.updateSelectedGroup({negate:n.target.checked}))}),nc(),Qo$1(10,`span`),GE(11,`Negate result (NOT group)`),nc()(),Qo$1(12,`label`,204)(13,`span`),GE(14,`Group Label`),nc(),Qo$1(15,`input`,215),jf(`input`,function(n){Sl(e);let a=mE(4);return Nl(a.updateSelectedGroup({label:n.target.value}))}),nc()(),Qo$1(16,`div`,12)(17,`button`,207),jf(`click`,function(){Sl(e);let n=mE(),a=mE(3);return Nl(a.addBlock(`condition`,{connectToId:n.id}))}),GE(18,` + Nest Condition `),nc(),Qo$1(19,`button`,207),jf(`click`,function(){Sl(e);let n=mE(),a=mE(3);return Nl(a.addBlock(`group`,{combinator:`OR`,connectToId:n.id}))}),GE(20,` + Nest Sub-Group `),nc(),Qo$1(21,`button`,207),jf(`click`,function(){Sl(e);let n=mE(),a=mE(3);return Nl(a.addBlock(`effect`,{effectType:`required`,connectFromId:n.id}))}),GE(22,` → + Effect `),nc()()}if(o&2){let e=mE();py(4),Wf(`active`,e.group.combinator===`AND`),py(2),Wf(`active`,e.group.combinator===`OR`),py(3),Af(`checked`,!!e.group.negate),py(6),Af(`value`,e.group.label||``)}}function $a(o,t){if(o&1){let e=gE();Qo$1(0,`label`,191)(1,`input`,161),jf(`change`,function(n){Sl(e);let a=mE(3),r=mE(3);return Nl(r.updateEffectNode(a.id,{onlyIfEmpty:n.target.checked}))}),nc(),Qo$1(2,`span`),GE(3,`Only if empty`),nc()()}if(o&2){let e=mE(3);py(),Af(`checked`,!!e.effect.onlyIfEmpty)}}function Da(o,t){if(o&1){let e=gE();Qo$1(0,`div`,175),rE(1,$a,4,1,`label`,191),Qo$1(2,`label`,191)(3,`input`,161),jf(`change`,function(n){Sl(e);let a=mE(2),r=mE(3);return Nl(r.updateEffectNode(a.id,{resetOnFalse:n.target.checked}))}),nc(),Qo$1(4,`span`),GE(5,`Reset when rule turns false`),nc()()()}if(o&2){let e=mE(2);py(),iE(e.effect.effectType===`setValue`?1:-1),py(2),Af(`checked`,!!e.effect.resetOnFalse)}}function Ma(o,t){if(o&1){let e=gE();Qo$1(0,`label`,204)(1,`span`),GE(2),nc(),Qo$1(3,`input`,223),jf(`input`,function(n){Sl(e);let a=mE(2),r=mE(3);return Nl(r.updateEffectNode(a.id,{setValue:n.target.value}))}),nc()()}if(o&2){let e=mE(2),i=mE(3).selectedEffectTargetField();py(2),ac(` `,e.effect.effectType===`pattern`?`Regex Pattern`:e.effect.effectType===`customError`?`Error Text`:e.effect.effectType===`warning`?`Warning Text`:e.effect.effectType===`minLength`||e.effect.effectType===`maxLength`?`Length Limit`:i?.type===`date`||i?.type===`datetime`||i?.type===`time`?`Bound Value`:`Constraint Number`,` `),py(),Af(`type`,e.effect.effectType===`min`||e.effect.effectType===`max`?i?.type===`date`?`date`:i?.type===`datetime`?`datetime-local`:i?.type===`time`?`time`:`number`:e.effect.effectType===`minLength`||e.effect.effectType===`maxLength`?`number`:`text`)(`value`,e.effect.setValue??``)}}function Oa(o,t){if(o&1){let e=gE();Qo$1(0,`label`,204)(1,`span`),GE(2),nc(),Qo$1(3,`select`,206),jf(`change`,function(n){Sl(e);let a=mE(3),r=mE(3);return Nl(r.updateEffectNode(a.id,{setValue:n.target.value}))}),Qo$1(4,`option`,211),GE(5,`true`),nc(),Qo$1(6,`option`,212),GE(7,`false`),nc()()()}if(o&2){mE();let e=KE(0),i=mE(2);py(2),ac(`Value to Assign (`,e.label,`)`),py(),Af(`value`,i.effect.setValue||`true`)}}function qa(o,t){if(o&1&&(Qo$1(0,`option`,16),GE(1),nc()),o&2){let e=t.$implicit;Af(`value`,e),py(),Xf(e)}}function Ba(o,t){if(o&1){let e=gE();Qo$1(0,`label`,204)(1,`span`),GE(2),nc(),Qo$1(3,`select`,206),jf(`change`,function(n){Sl(e);let a=mE(3),r=mE(3);return Nl(r.updateEffectNode(a.id,{setValue:n.target.value}))}),cE(4,qa,2,2,`option`,16,aE),nc()()}if(o&2){mE();let e=KE(0),i=mE(2);py(2),ac(`Value to Assign (`,e.label,`)`),py(),Af(`value`,i.effect.setValue||e.enumValues[0]),py(),lE(e.enumValues)}}function Pa(o,t){if(o&1){let e=gE();Qo$1(0,`label`,204)(1,`span`),GE(2,`Value to Assign`),nc(),Qo$1(3,`input`,224),jf(`input`,function(n){Sl(e);let a=mE(3),r=mE(3);return Nl(r.updateEffectNode(a.id,{setValue:n.target.value}))}),nc()()}if(o&2){mE();let e=KE(0),i=mE(2),n=mE(3);py(3),Af(`type`,n.fieldInputType(e?.type))(`value`,i.effect.setValue??``)}}function Ua(o,t){if(o&1&&(sp(0),rE(1,Oa,8,2,`label`,204)(2,Ba,6,2,`label`,204)(3,Pa,4,2,`label`,204)),o&2){let e=YE(mE(5).selectedEffectTargetField());py(),iE(e?.type===`boolean`?1:e?.type===`enum`&&e?.enumValues?.length?2:3)}}function ja(o,t){if(o&1){let e=gE();Qo$1(0,`label`,204)(1,`span`),GE(2),nc(),Qo$1(3,`input`,225),jf(`input`,function(n){Sl(e);let a=mE(2),r=mE(3);return Nl(r.updateEffectNode(a.id,{elseSetValue:n.target.value}))}),nc()()}if(o&2){let e=mE(2);py(2),Xf(e.effect.elseEffectType===`warning`?`Else Warning Text`:`Else Value`),py(),Af(`value`,e.effect.elseSetValue??``)}}function Ha(o,t){if(o&1&&(Qo$1(0,`option`,16),GE(1),nc()),o&2){let e=t.$implicit;Af(`value`,e.id),py(),Xf(e.label)}}function Wa(o,t){if(o&1){let e=gE();Qo$1(0,`div`,204)(1,`span`),GE(2,`Effect Applied to Target`),nc(),Qo$1(3,`div`,216)(4,`button`,217),jf(`click`,function(){Sl(e);let n=mE(),a=mE(3);return Nl(a.updateEffectNode(n.id,{effectType:`required`}))}),GE(5,`Required`),nc(),Qo$1(6,`button`,217),jf(`click`,function(){Sl(e);let n=mE(),a=mE(3);return Nl(a.updateEffectNode(n.id,{effectType:`optional`}))}),GE(7,`Optional`),nc(),Qo$1(8,`button`,217),jf(`click`,function(){Sl(e);let n=mE(),a=mE(3);return Nl(a.updateEffectNode(n.id,{effectType:`disabled`}))}),GE(9,`Disabled`),nc(),Qo$1(10,`button`,217),jf(`click`,function(){Sl(e);let n=mE(),a=mE(3);return Nl(a.updateEffectNode(n.id,{effectType:`readonly`}))}),GE(11,`Read-Only`),nc(),Qo$1(12,`button`,217),jf(`click`,function(){Sl(e);let n=mE(),a=mE(3);return Nl(a.updateEffectNode(n.id,{effectType:`hidden`}))}),GE(13,`Hidden`),nc(),Qo$1(14,`button`,217),jf(`click`,function(){Sl(e);let n=mE(),a=mE(3);return Nl(a.updateEffectNode(n.id,{effectType:`setValue`}))}),GE(15,`Set Value`),nc(),Qo$1(16,`button`,217),jf(`click`,function(){Sl(e);let n=mE(),a=mE(3);return Nl(a.updateEffectNode(n.id,{effectType:`clearValue`}))}),GE(17,`Clear`),nc(),Qo$1(18,`button`,217),jf(`click`,function(){Sl(e);let n=mE(),a=mE(3);return Nl(a.updateEffectNode(n.id,{effectType:`min`}))}),GE(19,`Min`),nc(),Qo$1(20,`button`,217),jf(`click`,function(){Sl(e);let n=mE(),a=mE(3);return Nl(a.updateEffectNode(n.id,{effectType:`max`}))}),GE(21,`Max`),nc(),Qo$1(22,`button`,217),jf(`click`,function(){Sl(e);let n=mE(),a=mE(3);return Nl(a.updateEffectNode(n.id,{effectType:`minLength`}))}),GE(23,`Min Len`),nc(),Qo$1(24,`button`,217),jf(`click`,function(){Sl(e);let n=mE(),a=mE(3);return Nl(a.updateEffectNode(n.id,{effectType:`maxLength`}))}),GE(25,`Max Len`),nc(),Qo$1(26,`button`,217),jf(`click`,function(){Sl(e);let n=mE(),a=mE(3);return Nl(a.updateEffectNode(n.id,{effectType:`pattern`}))}),GE(27,`Regex`),nc(),Qo$1(28,`button`,217),jf(`click`,function(){Sl(e);let n=mE(),a=mE(3);return Nl(a.updateEffectNode(n.id,{effectType:`warning`}))}),GE(29,`Warning`),nc(),Qo$1(30,`button`,217),jf(`click`,function(){Sl(e);let n=mE(),a=mE(3);return Nl(a.updateEffectNode(n.id,{effectType:`customError`}))}),GE(31,`Error`),nc()()(),Qo$1(32,`div`,175)(33,`label`,191)(34,`input`,161),jf(`change`,function(n){Sl(e);let a=mE(),r=mE(3);return Nl(r.updateEffectNode(a.id,{enabled:n.target.checked}))}),nc(),Qo$1(35,`span`),GE(36,`Rule Enabled`),nc()(),Qo$1(37,`label`,13)(38,`span`),GE(39,`Priority`),nc(),Qo$1(40,`input`,218),jf(`input`,function(n){Sl(e);let a=mE(),r=mE(3);return Nl(r.updateEffectNode(a.id,{priority:+n.target.value||100}))}),nc()()(),rE(41,Da,6,2,`div`,175),rE(42,Ma,4,3,`label`,204),rE(43,Ua,4,2),Qo$1(44,`label`,204)(45,`span`),GE(46,`Validation / Helper Message`),nc(),Qo$1(47,`input`,219),jf(`input`,function(n){Sl(e);let a=mE(),r=mE(3);return Nl(r.updateEffectNode(a.id,{message:n.target.value}))}),nc()(),Qo$1(48,`label`,204)(49,`span`),GE(50,`Else Effect (When Condition is False)`),nc(),Qo$1(51,`select`,206),jf(`change`,function(n){Sl(e);let a=mE(),r=mE(3);return Nl(r.updateEffectNode(a.id,{elseEffectType:n.target.value}))}),Qo$1(52,`option`,79),GE(53,`None (No inverse action)`),nc(),Qo$1(54,`option`,61),GE(55,`Required`),nc(),Qo$1(56,`option`,62),GE(57,`Optional`),nc(),Qo$1(58,`option`,63),GE(59,`Disabled`),nc(),Qo$1(60,`option`,64),GE(61,`Read-Only`),nc(),Qo$1(62,`option`,65),GE(63,`Hidden`),nc(),Qo$1(64,`option`,66),GE(65,`Set Value`),nc(),Qo$1(66,`option`,67),GE(67,`Clear Value`),nc(),Qo$1(68,`option`,73),GE(69,`Warning`),nc()()(),rE(70,ja,4,2,`label`,204),Qo$1(71,`div`,220)(72,`select`,221),jf(`change`,function(n){Sl(e);let a=mE(4);return Nl(a.quickTargetFieldId.set(n.target.value))}),cE(73,Ha,2,2,`option`,16,ie),nc(),Qo$1(75,`button`,207),jf(`click`,function(){Sl(e);let n=mE(),a=mE(3);return Nl(a.addBlock(`target`,{fieldId:a.quickTargetFieldId(),connectFromId:n.id}))}),GE(76,` → + Target `),nc(),Qo$1(77,`button`,222),jf(`click`,function(){Sl(e);let n=mE(),a=mE(3);return Nl(a.cloneRule(n.id))}),GE(78,` Clone Rule `),nc()()}if(o&2){let e=mE(),i=mE(3);py(4),Wf(`active`,e.effect.effectType===`required`),kf(`aria-checked`,e.effect.effectType===`required`),py(2),Wf(`active`,e.effect.effectType===`optional`),kf(`aria-checked`,e.effect.effectType===`optional`),py(2),Wf(`active`,e.effect.effectType===`disabled`),kf(`aria-checked`,e.effect.effectType===`disabled`),py(2),Wf(`active`,e.effect.effectType===`readonly`),kf(`aria-checked`,e.effect.effectType===`readonly`),py(2),Wf(`active`,e.effect.effectType===`hidden`),kf(`aria-checked`,e.effect.effectType===`hidden`),py(2),Wf(`active`,e.effect.effectType===`setValue`),kf(`aria-checked`,e.effect.effectType===`setValue`),py(2),Wf(`active`,e.effect.effectType===`clearValue`),kf(`aria-checked`,e.effect.effectType===`clearValue`),py(2),Wf(`active`,e.effect.effectType===`min`),kf(`aria-checked`,e.effect.effectType===`min`),py(2),Wf(`active`,e.effect.effectType===`max`),kf(`aria-checked`,e.effect.effectType===`max`),py(2),Wf(`active`,e.effect.effectType===`minLength`),kf(`aria-checked`,e.effect.effectType===`minLength`),py(2),Wf(`active`,e.effect.effectType===`maxLength`),kf(`aria-checked`,e.effect.effectType===`maxLength`),py(2),Wf(`active`,e.effect.effectType===`pattern`),kf(`aria-checked`,e.effect.effectType===`pattern`),py(2),Wf(`active`,e.effect.effectType===`warning`),kf(`aria-checked`,e.effect.effectType===`warning`),py(2),Wf(`active`,e.effect.effectType===`customError`),kf(`aria-checked`,e.effect.effectType===`customError`),py(4),Af(`checked`,e.effect.enabled!==!1),py(6),Af(`value`,e.effect.priority??100),py(),iE(e.effect.effectType===`setValue`||e.effect.effectType===`clearValue`?41:-1),py(),iE(e.effect.effectType===`min`||e.effect.effectType===`max`||e.effect.effectType===`minLength`||e.effect.effectType===`maxLength`||e.effect.effectType===`pattern`||e.effect.effectType===`warning`||e.effect.effectType===`customError`?42:-1),py(),iE(e.effect.effectType===`setValue`?43:-1),py(4),Af(`value`,e.effect.message||``),py(4),Af(`value`,e.effect.elseEffectType||``),py(19),iE(e.effect.elseEffectType===`setValue`||e.effect.elseEffectType===`warning`?70:-1),py(2),Af(`value`,i.quickTargetFieldId()),py(),lE(i.doc().fields)}}function Ga(o,t){if(o&1&&(Qo$1(0,`option`,16),GE(1),nc()),o&2){let e=t.$implicit;Af(`value`,e.id),py(),Xf(e.label)}}function Ka(o,t){if(o&1){let e=gE();Qo$1(0,`label`,204)(1,`span`),GE(2,`Target Field`),nc(),Qo$1(3,`select`,206),jf(`change`,function(n){Sl(e);let a=mE(4);return Nl(a.updateSelectedTargetField(n.target.value))}),cE(4,Ga,2,2,`option`,16,ie),nc()()}if(o&2){let e=mE(),i=mE(3);py(3),Af(`value`,e.target.fieldId),py(),lE(i.doc().fields)}}function Ja(o,t){if(o&1&&(Qo$1(0,`div`,199)(1,`div`,203)(2,`mat-icon`),GE(3),nc(),Qo$1(4,`span`),GE(5),nc()(),rE(6,La,20,3)(7,Aa,23,6)(8,Wa,79,51)(9,Ka,6,1,`label`,204),Qo$1(10,`div`,205)(11,`strong`),GE(12,`Plain-English Preview`),nc(),Qo$1(13,`p`),GE(14),nc()()()),o&2){let e=t,i=mE(3);py(3),Xf(i.nodeIcon(e)),py(2),Xf(i.nodeSummaryTitle(e)),py(),iE(e.kind===`condition`&&e.condition?6:e.kind===`group`&&e.group?7:e.kind===`effect`&&e.effect?8:e.kind===`target`&&e.target?9:-1),py(8),Xf(i.selectedNodePlainEnglish())}}function za(o,t){if(o&1){let e=gE();Qo$1(0,`button`,226),jf(`click`,function(){let n=Sl(e).$implicit,a=mE(3);return Nl(a.focusNodeFromOutside(n.effectNodeId))}),Qo$1(1,`span`,168),GE(2),nc(),Qo$1(3,`span`),GE(4),nc()()}if(o&2){let e=t.$implicit;Wf(`active`,e.active)(`conflict`,e.hasConflict),py(),Wf(`on`,e.active),py(),Xf(e.active?`TRUE`:`FALSE`),py(2),Xf(e.sentence)}}function Ya(o,t){o&1&&(Qo$1(0,`div`,202),GE(1,`Connect Condition/Group → Effect → Target blocks to generate plain-English rules.`),nc())}function Qa(o,t){if(o&1&&(rE(0,Ja,15,4,`div`,199),Qo$1(1,`div`,200)(2,`strong`),GE(3),nc(),cE(4,za,5,8,`button`,201,ie,!1,Ya,2,0,`div`,202),nc()),o&2){let e,i=mE(2);iE((e=i.selectedNode())?0:-1,e),py(3),ac(`All Rules in Plain English (`,i.ruleSummaries().length,`)`),py(),lE(i.ruleSummaries())}}function Xa(o,t){if(o&1&&(Qo$1(0,`div`)(1,`strong`),GE(2),nc(),GE(3),nc()),o&2){let e=t.$implicit;py(2),ac(``,e.label,`:`),py(),ac(` `,e.errors.join(` · `))}}function Za(o,t){if(o&1&&(Qo$1(0,`div`,228),cE(1,Xa,4,2,`div`,null,On),nc()),o&2){let e=mE(3);py(),lE(e.liveValidationSummary().failingFields)}}function er(o,t){if(o&1){let e=gE();Qo$1(0,`span`,230)(1,`button`,233),jf(`click`,function(){let n=Sl(e).$implicit,a=mE(3);return Nl(a.applyScenario(n.values))}),GE(2),nc(),Qo$1(3,`button`,234),jf(`click`,function(){let n=Sl(e).$implicit,a=mE(3);return Nl(a.removeScenario(n.id))}),GE(4,`×`),nc()()}if(o&2){let e=t.$implicit;py(2),Xf(e.name),py(),kf(`aria-label`,`Delete `+e.name)}}function tr(o,t){o&1&&(Qo$1(0,`em`,238),GE(1,`*`),nc())}function ir(o,t){if(o&1){let e=gE();Qo$1(0,`button`,251),jf(`click`,function(){Sl(e);let n=mE(2).$implicit,a=mE(3);return Nl(a.focusRuleForTargetField(n.id,`required`))}),GE(1,`Required`),nc()}}function nr(o,t){if(o&1){let e=gE();Qo$1(0,`button`,252),jf(`click`,function(){Sl(e);let n=mE(2).$implicit,a=mE(3);return Nl(a.focusRuleForTargetField(n.id,`disabled`))}),GE(1,`Disabled`),nc()}}function or(o,t){if(o&1){let e=gE();Qo$1(0,`button`,252),jf(`click`,function(){Sl(e);let n=mE(2).$implicit,a=mE(3);return Nl(a.focusRuleForTargetField(n.id,`readonly`))}),GE(1,`Read-Only`),nc()}}function ar(o,t){if(o&1){let e=gE();Qo$1(0,`button`,253),jf(`click`,function(){Sl(e);let n=mE(2).$implicit,a=mE(3);return Nl(a.focusRuleForTargetField(n.id,`hidden`))}),GE(1,`Hidden`),nc()}}function rr(o,t){if(o&1){let e=gE();Qo$1(0,`button`,251),jf(`click`,function(){Sl(e);let n=mE(2).$implicit,a=mE(3);return Nl(a.focusRuleForTargetField(n.id,`setValue`))}),GE(1,`Auto-Set`),nc()}}function lr(o,t){if(o&1){let e=gE();Qo$1(0,`button`,252),jf(`click`,function(){Sl(e);let n=mE(2).$implicit,a=mE(3);return Nl(a.focusRuleForTargetField(n.id,`warning`))}),GE(1,`Warning`),nc()}}function sr(o,t){o&1&&(Qo$1(0,`span`,243),GE(1,`Conflict`),nc())}function dr(o,t){o&1&&(Qo$1(0,`div`,245),GE(1,`Hidden by active rule (uncheck "Lock/Hide" above to inspect value)`),nc())}function cr(o,t){if(o&1){let e=gE();Qo$1(0,`label`,191)(1,`input`,254),jf(`change`,function(n){Sl(e);let a=mE(2).$implicit,r=mE(3);return Nl(r.setTestValue(a,n.target.checked))}),nc(),Qo$1(2,`span`),GE(3),nc()()}if(o&2){mE();let e=KE(0),i=KE(1),n=mE().$implicit,a=mE(3);py(),Af(`id`,`vr-test-`+n.id)(`disabled`,i||a.realFormMode()&&!!e?.readonly)(`checked`,!!(e?.hasValueOverride?e.assignedValue:a.doc().testValues[n.id])),py(2),Xf((e?.hasValueOverride?e.assignedValue:a.doc().testValues[n.id])?`Checked (true)`:`Unchecked (false)`)}}function ur(o,t){if(o&1&&(Qo$1(0,`option`,16),GE(1),nc()),o&2){let e=t.$implicit;Af(`value`,e),py(),Xf(e)}}function fr(o,t){if(o&1){let e=gE();Qo$1(0,`select`,255),jf(`change`,function(n){Sl(e);let a=mE(2).$implicit,r=mE(3);return Nl(r.setTestValue(a,n.target.value))}),Qo$1(1,`option`,79),GE(2,`-- Blank / Unset --`),nc(),cE(3,ur,2,2,`option`,16,aE),nc()}if(o&2){mE();let e=KE(0),i=KE(1),n=mE().$implicit,a=mE(3);Af(`id`,`vr-test-`+n.id)(`disabled`,i||a.realFormMode()&&!!e?.readonly)(`value`,e?.hasValueOverride?e.assignedValue:a.doc().testValues[n.id]??``),py(3),lE(n.enumValues)}}function pr(o,t){if(o&1){let e=gE();Qo$1(0,`input`,256),jf(`input`,function(n){Sl(e);let a=mE(2).$implicit,r=mE(3);return Nl(r.setTestValue(a,n.target.value))}),nc()}if(o&2){mE();let e=KE(0),i=KE(1),n=mE().$implicit,a=mE(3);Af(`id`,`vr-test-`+n.id)(`disabled`,i)(`readOnly`,a.realFormMode()&&!!e?.readonly)(`type`,a.fieldInputType(n.type))(`value`,e?.hasValueOverride?e.assignedValue:a.doc().testValues[n.id]??``)(`placeholder`,e?.disabled?`Disabled by active rule`:e?.readonly?`Read-only by active rule`:e?.hidden?`Hidden by active rule`:`Enter test value…`)}}function mr(o,t){if(o&1&&(Qo$1(0,`div`,248),GE(1),nc()),o&2){mE();let e=KE(0);py(),Xf(e.messages.join(` • `))}}function _r(o,t){if(o&1&&(Qo$1(0,`div`,249),GE(1),nc()),o&2){mE();let e=KE(0);py(),Xf(e.warnings.join(` • `))}}function gr(o,t){if(o&1&&(Qo$1(0,`div`,250),GE(1),nc()),o&2){mE();let e=KE(0);py(),Xf(e.validationErrors.join(` • `))}}function yr(o,t){if(o&1&&(Qo$1(0,`div`,250),GE(1),nc()),o&2){mE();let e=KE(0);py(),Xf(e.conflictDetail)}}function vr(o,t){if(o&1){let e=gE();sp(0)(1),Qo$1(2,`div`,236)(3,`div`,237)(4,`label`),GE(5),rE(6,tr,2,0,`em`,238),nc(),Qo$1(7,`div`,239),rE(8,ir,2,0,`button`,240),rE(9,nr,2,0,`button`,241),rE(10,or,2,0,`button`,241),rE(11,ar,2,0,`button`,242),rE(12,rr,2,0,`button`,240),rE(13,lr,2,0,`button`,241),rE(14,sr,2,0,`span`,243),Qo$1(15,`button`,244),jf(`click`,function(){Sl(e);let n=mE().$implicit,a=mE(3);return Nl(a.openQuickRuleForField(n.id))}),GE(16,`+ Rule`),nc()()(),rE(17,dr,2,0,`div`,245)(18,cr,4,4,`label`,191)(19,fr,5,3,`select`,246)(20,pr,1,6,`input`,247),rE(21,mr,2,1,`div`,248),rE(22,_r,2,1,`div`,249),rE(23,gr,2,1,`div`,250),rE(24,yr,2,1,`div`,250),nc()}if(o&2){let e=mE().$implicit,i=mE(3),n=YE(i.evalResult().fieldStates[e.id]);py(),YE(i.realFormMode()&&!!n?.disabled);let a=i.realFormMode()&&!!n?.hidden;py(),Wf(`is-req`,n?.required)(`is-dis`,n?.disabled)(`is-hid`,n?.hidden)(`is-conflict`,n?.conflict),py(2),kf(`for`,`vr-test-`+e.id),py(),ac(` `,e.label),py(),iE(n?.required?6:-1),py(2),iE(n?.required?8:-1),py(),iE(n?.disabled?9:-1),py(),iE(n?.readonly?10:-1),py(),iE(n?.hidden?11:-1),py(),iE(n?.hasValueOverride?12:-1),py(),iE(n?.warnings?.length?13:-1),py(),iE(n?.conflict?14:-1),py(3),iE(a?17:e.type===`boolean`?18:e.type===`enum`&&e.enumValues?.length?19:20),py(4),iE(n?.messages?.length?21:-1),py(),iE(n?.warnings?.length?22:-1),py(),iE(n?.validationErrors?.length?23:-1),py(),iE(n?.conflictDetail?24:-1)}}function hr(o,t){if(o&1&&rE(0,vr,25,25,`div`,235),o&2){let e=t.$implicit,i=mE(3);iE(i.isArrayWildcardField(e.id)?-1:0)}}function br(o,t){o&1&&(Qo$1(0,`em`,238),GE(1,`*`),nc())}function xr(o,t){o&1&&GE(0,` (disabled) `)}function Cr(o,t){o&1&&GE(0,` (read-only) `)}function Tr(o,t){if(o&1){let e=gE();Qo$1(0,`label`,191)(1,`input`,260),jf(`change`,function(n){Sl(e);let a=mE().$implicit;mE();let r=KE(0),u=mE().$implicit,d=mE(3);return Nl(d.updateArrayTestCell(u.arrayKey,r,a,n.target.checked))}),nc(),Qo$1(2,`span`),GE(3),nc()()}if(o&2){let e=mE().$implicit,i=KE(0),n=mE().$implicit,a=mE(4);py(),Af(`disabled`,a.realFormMode()&&(!!i?.disabled||!!i?.readonly))(`checked`,!!n[e.itemPath]),py(2),Xf(n[e.itemPath]?`Checked (true)`:`Unchecked (false)`)}}function Er(o,t){if(o&1&&(Qo$1(0,`option`,16),GE(1),nc()),o&2){let e=t.$implicit;Af(`value`,e),py(),Xf(e)}}function Sr(o,t){if(o&1){let e=gE();Qo$1(0,`select`,261),jf(`change`,function(n){Sl(e);let a=mE().$implicit;mE();let r=KE(0),u=mE().$implicit,d=mE(3);return Nl(d.updateArrayTestCell(u.arrayKey,r,a,n.target.value))}),Qo$1(1,`option`,79),GE(2,`-- Blank --`),nc(),cE(3,Er,2,2,`option`,16,aE),nc()}if(o&2){let e=mE().$implicit,i=KE(0),n=mE().$implicit,a=mE(4);Af(`disabled`,a.realFormMode()&&(!!i?.disabled||!!i?.readonly))(`value`,n[e.itemPath]??``),py(3),lE(e.field.enumValues)}}function Vr(o,t){if(o&1){let e=gE();Qo$1(0,`input`,262),jf(`input`,function(n){Sl(e);let a=mE().$implicit;mE();let r=KE(0),u=mE().$implicit,d=mE(3);return Nl(d.updateArrayTestCell(u.arrayKey,r,a,n.target.value))}),nc()}if(o&2){let e=mE().$implicit,i=KE(0),n=mE().$implicit,a=mE(4);Af(`type`,a.fieldInputType(e.field.type))(`disabled`,a.realFormMode()&&!!i?.disabled)(`readOnly`,a.realFormMode()&&!!i?.readonly)(`value`,n[e.itemPath]??``)}}function wr(o,t){if(o&1&&(Qo$1(0,`span`,249),GE(1),nc()),o&2){mE();let e=KE(0);py(),Xf(e.warnings.join(` • `))}}function kr(o,t){if(o&1&&(Qo$1(0,`span`,250),GE(1),nc()),o&2){mE();let e=KE(0);py(),Xf(e.validationErrors.join(` • `))}}function Rr(o,t){if(o&1&&(sp(0),Qo$1(1,`div`,204)(2,`span`),GE(3),rE(4,br,2,0,`em`,238),rE(5,xr,1,0),rE(6,Cr,1,0),nc(),rE(7,Tr,4,3,`label`,191)(8,Sr,5,2,`select`,258)(9,Vr,1,4,`input`,259),rE(10,wr,2,1,`span`,249),rE(11,kr,2,1,`span`,250),nc()),o&2){let e=t.$implicit;mE();let i=KE(1),n=YE(i?.[e.field.id]);py(3),ac(` `,e.field.label),py(),iE(n?.required?4:-1),py(),iE(n?.disabled?5:-1),py(),iE(n?.readonly?6:-1),py(),iE(e.field.type===`boolean`?7:e.field.type===`enum`&&e.field.enumValues?.length?8:9),py(3),iE(n?.warnings?.length?10:-1),py(),iE(n?.validationErrors?.length?11:-1)}}function Nr(o,t){if(o&1){let e=gE();sp(0)(1),Qo$1(2,`div`,257)(3,`div`,175)(4,`span`),GE(5),nc(),Qo$1(6,`button`,157),jf(`click`,function(){Sl(e);let n=KE(0),a=mE().$implicit,r=mE(3);return Nl(r.removeArrayTestRow(a.arrayKey,n))}),GE(7,`Remove`),nc()(),cE(8,Rr,12,8,`div`,204,qn),nc()}if(o&2){let e=t.$index,i=mE().$implicit,n=mE(3),a=YE(e);py(),YE(n.evalResult().arrayRowStates?.[i.arrayKey]?.[a]),py(4),ac(`Row #`,a+1),py(3),lE(i.cols)}}function Ir(o,t){o&1&&(Qo$1(0,`div`,202),GE(1,`Click "+ Add Row" to simulate FormArray items interactively.`),nc())}function Fr(o,t){if(o&1){let e=gE();Qo$1(0,`div`,232)(1,`div`,227)(2,`strong`),GE(3),nc(),Qo$1(4,`button`,207),jf(`click`,function(){let n=Sl(e).$implicit,a=mE(3);return Nl(a.addArrayTestRow(n.arrayKey))}),GE(5,`+ Add Row`),nc()(),cE(6,Nr,10,3,`div`,257,sE,!1,Ir,2,0,`div`,202),nc()}if(o&2){let e=t.$implicit,i=mE(3).getArrayTestRows(e.arrayKey);py(3),ep(`FormArray: `,e.arrayKey,` (`,i.length,` rows)`),py(3),lE(i)}}function Lr(o,t){if(o&1){let e=gE();Qo$1(0,`div`,227)(1,`span`,168),GE(2),nc(),Qo$1(3,`span`),GE(4),nc(),Qo$1(5,`label`,191)(6,`input`,161),jf(`change`,function(n){Sl(e);let a=mE(2);return Nl(a.realFormMode.set(n.target.checked))}),nc(),Qo$1(7,`span`),GE(8,`Lock/Hide`),nc()(),Qo$1(9,`button`,207),jf(`click`,function(){Sl(e);let n=mE(2);return Nl(n.resetTestValues())}),GE(10,`Reset`),nc()(),rE(11,Za,3,0,`div`,228),Qo$1(12,`div`,12)(13,`input`,229),jf(`input`,function(n){Sl(e);let a=mE(2);return Nl(a.newScenarioName.set(n.target.value))}),nc(),Qo$1(14,`button`,207),jf(`click`,function(){Sl(e);let n=mE(2);return Nl(n.saveCurrentScenario())}),GE(15,`+ Save Case`),nc(),cE(16,er,5,2,`span`,230,ie),nc(),Qo$1(18,`div`,231),cE(19,hr,1,1,null,null,ie),cE(21,Fr,9,3,`div`,232,Mn),nc()}if(o&2){let e=mE(2);py(),Wf(`on`,e.liveValidationSummary().valid)(`err`,!e.liveValidationSummary().valid),py(),ac(` `,e.liveValidationSummary().valid?`FORM VALID`:e.liveValidationSummary().totalErrors+` ERROR(S)`,` `),py(2),ac(`Active: `,e.evalResult().activeEffectCount),py(2),Af(`checked`,e.realFormMode()),py(5),iE(e.liveValidationSummary().valid?-1:11),py(2),Af(`value`,e.newScenarioName()),py(3),lE(e.savedScenarios()),py(3),lE(e.doc().fields),py(2),lE(e.arrayFieldGroups())}}function Ar(o,t){if(o&1&&(Qo$1(0,`div`)(1,`span`,269),GE(2),nc(),Qo$1(3,`div`,270)(4,`strong`),GE(5),nc(),Qo$1(6,`span`),GE(7),nc()()()),o&2){let e=t.$implicit;RE(`vr-diff-item sev-`+e.severity),py(2),Xf(e.severity.toUpperCase()),py(3),Xf(e.title),py(2),Xf(e.detail)}}function $r(o,t){if(o&1&&(Qo$1(0,`div`,202),GE(1),nc()),o&2){let e=mE(3);py(),ac(`Matches baseline "`,e.versionDiff().baseName,`" with 0 breaking changes.`)}}function Dr(o,t){if(o&1){let e=gE();Qo$1(0,`button`,207),jf(`click`,function(){Sl(e);let n=mE().$implicit,a=mE(3);return Nl(a.focusNodeFromOutside(n.nodeIds[0]))}),GE(1,` Jump to Block `),nc()}}function Mr(o,t){if(o&1){let e=gE();Qo$1(0,`button`,207),jf(`click`,function(){Sl(e);let n=mE().$implicit,a=mE(3);return Nl(a.removeNode(n.nodeIds[0]))}),GE(1,` Remove Orphan `),nc()}}function Or(o,t){if(o&1){let e=gE();Qo$1(0,`button`,207),jf(`click`,function(){Sl(e);let n=mE().$implicit,a=mE(3);return Nl(a.muteConflictingEffect(n))}),GE(1,` Mute Conflicting `),nc()}}function qr(o,t){if(o&1&&(Qo$1(0,`option`,16),GE(1),nc()),o&2){let e=t.$implicit;Af(`value`,e.id),py(),Xf(e.label)}}function Br(o,t){if(o&1){let e=gE();Qo$1(0,`select`,273),jf(`change`,function(n){Sl(e);let a=mE().$implicit,r=mE(3);return Nl(r.setRemapTargetForDiag(a.id,n.target.value))}),cE(1,qr,2,2,`option`,16,ie),nc(),Qo$1(3,`button`,207),jf(`click`,function(){Sl(e);let n=mE().$implicit,a=mE(3);return Nl(a.remapMissingField(n.fieldIds[0],a.getRemapTargetForDiag(n)))}),GE(4,` Remap Field `),nc()}if(o&2){let e=mE().$implicit,i=mE(3);Af(`value`,i.getRemapTargetForDiag(e)),py(),lE(i.doc().fields)}}function Pr(o,t){if(o&1&&(Qo$1(0,`div`)(1,`div`,271)(2,`span`,269),GE(3),nc(),Qo$1(4,`strong`),GE(5),nc()(),Qo$1(6,`p`),GE(7),nc(),Qo$1(8,`div`,12),rE(9,Dr,2,0,`button`,272),rE(10,Mr,2,0,`button`,272),rE(11,Or,2,0,`button`,272),rE(12,Br,5,1),nc()()),o&2){let e=t.$implicit,i=mE(3);RE(`vr-diag-card sev-`+e.severity),py(3),Xf(e.severity.toUpperCase()),py(2),Xf(e.title),py(2),Xf(e.detail),py(2),iE(e.nodeIds.length>0?9:-1),py(),iE(e.kind===`unconnected`&&e.nodeIds.length>0?10:-1),py(),iE(e.kind===`contradiction`&&e.nodeIds.length>0?11:-1),py(),iE(e.kind===`unmapped-field`&&e.fieldIds.length>0&&i.doc().fields.length>0?12:-1)}}function Ur(o,t){o&1&&(Qo$1(0,`div`,202),GE(1,`No conflicts, circular dependencies, or unwired blocks found.`),nc())}function jr(o,t){if(o&1){let e=gE();Qo$1(0,`div`,263)(1,`div`,175)(2,`strong`),GE(3,`Version Diff vs Baseline`),nc(),Qo$1(4,`span`,202),GE(5),nc()(),Qo$1(6,`div`,12)(7,`button`,264),jf(`click`,function(){Sl(e);let n=mE(2);return Nl(n.captureBaseline())}),GE(8,` Set Baseline `),nc(),Qo$1(9,`button`,265),jf(`click`,function(){Sl(e);let n=mE(2);return Nl(n.openIoDrawer(`import-baseline`))}),GE(10,` Load v1 JSON `),nc(),Qo$1(11,`button`,266),jf(`click`,function(){Sl(e);let n=mE(2);return Nl(n.openVersionDiffInContractDiff())}),GE(12,` Contract Diff `),nc()(),cE(13,Ar,8,5,`div`,267,ie,!1,$r,2,1,`div`,202),nc(),Qo$1(16,`div`,268),cE(17,Pr,13,9,`div`,267,ie,!1,Ur,2,0,`div`,202),nc()}if(o&2){let e=mE(2);py(5),ep(` `,e.versionDiff().breakingCount,` breaking · `,e.versionDiff().items.length,` total `),py(8),lE(e.versionDiff().items),py(4),lE(e.diagnostics())}}function Hr(o,t){if(o&1){let e=gE();Qo$1(0,`mat-card`,34)(1,`div`,196)(2,`div`,197)(3,`button`,29),jf(`click`,function(){Sl(e);let n=mE();return Nl(n.rightTab.set(`inspector`))}),GE(4,` Inspector `),nc(),Qo$1(5,`button`,29),jf(`click`,function(){Sl(e);let n=mE();return Nl(n.rightTab.set(`test`))}),GE(6,` Live Test `),nc(),Qo$1(7,`button`,29),jf(`click`,function(){Sl(e);let n=mE();return Nl(n.rightTab.set(`diagnostics`))}),GE(8),nc()()(),Qo$1(9,`div`,198),rE(10,Qa,7,3)(11,Lr,23,9)(12,jr,20,4),nc()()}if(o&2){let e=mE();py(3),Wf(`active`,e.rightTab()===`inspector`),kf(`aria-selected`,e.rightTab()===`inspector`),py(2),Wf(`active`,e.rightTab()===`test`),kf(`aria-selected`,e.rightTab()===`test`),py(2),Wf(`active`,e.rightTab()===`diagnostics`),kf(`aria-selected`,e.rightTab()===`diagnostics`),py(),ac(` Audit (`,e.errorOrWarningCount(),`) `),py(2),iE(e.rightTab()===`inspector`?10:e.rightTab()===`test`?11:12)}}var Oi=class o{toolActions=w(Gt);handoff=w(ts);ctxMenu=w(f);destroyRef=w(le);fieldPanel;_canvasViewport;set canvasViewport(t){this.wheelCleanup?.(),this.wheelCleanup=null,this._canvasViewport=t;let e=t?.nativeElement;if(e){let i=n=>this.wheelCtrl.handleWheel(n,e,this.vpState);e.addEventListener(`wheel`,i,{passive:!1}),this.wheelCleanup=()=>e.removeEventListener(`wheel`,i)}}presets=We;patternTemplates=Si;nodeWidth=Se;doc=$n$1(this.cloneDoc(We[0].doc));selectedPresetId=$n$1(We[0].id);selectedNodeId=$n$1(`g_and`);selectedNodeIds=$n$1(/* @__PURE__ */ new Set([`g_and`]));selectedFieldId=$n$1(`accountType`);wiringFromNodeId=$n$1(null);pointerPos=$n$1(null);focusChainOnly=$n$1(!1);canvasSearch=$n$1(``);draggedFieldId=$n$1(null);remapTargetByDiag=$n$1({});centerView=$n$1(`canvas`);serverTarget=$n$1(`typescript`);csharpStyle=$n$1(`validatable`);rightTab=$n$1(`inspector`);fieldsCollapsed=$n$1(!1);inspectorCollapsed=$n$1(!1);isFullscreen=$n$1(!1);allowCycleEdges=$n$1(!1);sqlDialect=$n$1(`sqlserver`);sqlMode=$n$1(`full`);serviceClassName=$n$1(`DynamicValidationRuleService`);includePresetInService=$n$1(!0);copyNote=$n$1(``);quickTargetFieldId=$n$1(``);quickRuleOpen=$n$1(!1);quickEnglishText=$n$1(``);quickSourceFieldId=$n$1(``);quickOperator=$n$1(`equals`);quickValue=$n$1(``);quickCompareMode=$n$1(`constant`);quickCompareFieldId=$n$1(``);quickEffectType=$n$1(`required`);quickSetValue=$n$1(``);quickCombinator=$n$1(`AND`);quickExtraConditions=$n$1([]);quickElseEffectType=$n$1(``);quickElseSetValue=$n$1(``);quickRuleError=$n$1(``);realFormMode=$n$1(!0);savedScenarios=DI(()=>this.doc().scenarios??[]);newScenarioName=$n$1(``);baselineDoc=$n$1(this.cloneDoc(We[0].doc));tableSearch=$n$1(``);tableFilter=$n$1(`all`);ioDrawer=$n$1(`none`);importText=$n$1(``);importError=$n$1(``);wireFeedback=$n$1(``);history=new r(50);canUndo=$n$1(!1);canRedo=$n$1(!1);vpState=de$1();zoom=this.vpState.zoom;panX=this.vpState.panX;panY=this.vpState.panY;wheelMode=this.vpState.wheelMode;wheelLabel=DI(()=>pe$1(this.wheelMode()));wheelTooltip=DI(()=>he$1(this.wheelMode()));wheelCtrl=new P;wheelCleanup=null;dragNodeState=null;panCanvasState=null;wireDragState=null;suppressNextPortClick=!1;seq=200;expandedTableRowIds=$n$1(/* @__PURE__ */ new Set);searchMatchNodeIds=DI(()=>{let t=this.canvasSearch().trim().toLowerCase();if(!t)return null;let e=/* @__PURE__ */ new Set;for(let i of this.doc().nodes)[this.nodeSummaryTitle(i),this.nodeSubtitle(i),i.condition?.fieldId,i.condition?.compareFieldId,i.target?.fieldId,i.effect?.message,i.group?.label].filter(Boolean).join(` `).toLowerCase().includes(t)&&e.add(i.id);return e});evalResult=DI(()=>Ne(this.doc()));diagnostics=DI(()=>Ci(this.doc(),this.evalResult()));versionDiff=DI(()=>Ri(this.baselineDoc(),this.doc()));ruleSummaries=DI(()=>Ie(this.doc(),this.evalResult()));tableRows=DI(()=>Ti(this.doc(),this.evalResult(),this.diagnostics()));filteredTableRows=DI(()=>{let t=this.tableSearch().trim().toLowerCase(),e=this.tableFilter();return this.tableRows().filter(i=>e===`active`&&(!i.enabled||!i.active)||e===`muted`&&i.enabled||e===`warnings`&&i.warningCount===0?!1:t?i.conditionText.toLowerCase().includes(t)||i.targetFieldLabel.toLowerCase().includes(t)||i.targetFieldId.toLowerCase().includes(t)||i.effectType.toLowerCase().includes(t)||i.effectValue.toLowerCase().includes(t)||i.message.toLowerCase().includes(t):!0)});liveValidationSummary=DI(()=>{let t=this.evalResult(),e=[],i=new Map(this.doc().fields.map(a=>[a.id,a])),n=0;for(let[a,r]of Object.entries(t.fieldStates))r.validationErrors.length>0&&!he(a)&&(n+=r.validationErrors.length,e.push({fieldId:a,label:i.get(a)?.label??a,errors:r.validationErrors}));if(t.arrayRowStates)for(let[a,r]of Object.entries(t.arrayRowStates))r.forEach((u,d)=>{for(let[p,y]of Object.entries(u))y.validationErrors.length>0&&(n+=y.validationErrors.length,e.push({fieldId:`${a}[${d}]`,label:`${i.get(p)?.label??p} #${d+1}`,errors:y.validationErrors}))});return{valid:n===0,totalErrors:n,failingFields:e}});arrayFieldGroups=DI(()=>{let t=/* @__PURE__ */ new Map;for(let e of this.doc().fields){let i=he(e.id);if(!i)continue;let n=t.get(i.arrayKey)??[];n.push({field:e,itemPath:i.itemPath}),t.set(i.arrayKey,n)}return Array.from(t.entries()).map(([e,i])=>({arrayKey:e,cols:i}))});selectedChainIds=DI(()=>{let t=this.selectedNodeId(),e=this.doc(),i=/* @__PURE__ */ new Set,n=/* @__PURE__ */ new Set;if(!t||!e.nodes.some(u=>u.id===t))return{nodes:i,edges:n};i.add(t);let a=[t];for(;a.length>0;){let u=a.shift();for(let d of e.edges)d.toNodeId===u&&(n.add(d.id),i.has(d.fromNodeId)||(i.add(d.fromNodeId),a.push(d.fromNodeId)))}let r=[t];for(;r.length>0;){let u=r.shift();for(let d of e.edges)d.fromNodeId===u&&(n.add(d.id),i.has(d.toNodeId)||(i.add(d.toNodeId),r.push(d.toNodeId)))}return{nodes:i,edges:n}});activeConditionCount=DI(()=>{let t=this.evalResult().nodeStates;return this.doc().nodes.filter(e=>e.kind===`condition`&&t[e.id]?.active).length});totalConditionCount=DI(()=>this.doc().nodes.filter(t=>t.kind===`condition`).length);errorOrWarningCount=DI(()=>this.diagnostics().filter(t=>t.severity===`error`||t.severity===`warning`).length);diagnosticNodeIds=DI(()=>{let t=/* @__PURE__ */ new Set;for(let e of this.diagnostics())if(e.severity===`error`||e.severity===`warning`)for(let i of e.nodeIds)t.add(i);return t});selectedNode=DI(()=>{let t=this.selectedNodeId();return this.doc().nodes.find(e=>e.id===t)??this.doc().nodes[0]??null});selectedNodePlainEnglish=DI(()=>{let t=this.selectedNode();return t?we(t.id,this.doc()):``});selectedConditionField=DI(()=>{let t=this.selectedNode();if(!(!t||t.kind!==`condition`||!t.condition))return this.doc().fields.find(e=>e.id===t.condition.fieldId)});selectedConditionOperators=DI(()=>Ve(this.selectedConditionField()));selectedConditionNeedsValue=DI(()=>{let t=this.selectedNode();return!t||t.kind!==`condition`||!t.condition?!0:je(t.condition.operator)});quickSourceField=DI(()=>{let t=this.quickSourceFieldId()||this.doc().fields[0]?.id;return this.doc().fields.find(e=>e.id===t)});quickSourceOperators=DI(()=>Ve(this.quickSourceField()));quickNeedsValue=DI(()=>je(this.quickOperator()));selectedEffectTargetField=DI(()=>{let t=this.selectedNode();if(!t||t.kind!==`effect`)return;let e=this.doc(),i=e.edges.find(r=>r.fromNodeId===t.id),a=(i?e.nodes.find(r=>r.id===i.toNodeId&&r.kind===`target`):void 0)?.target?.fieldId;return a?e.fields.find(r=>r.id===a):void 0});exportedJson=DI(()=>_e(this.doc()));generatedSqlScript=DI(()=>Li(this.doc(),{dialect:this.sqlDialect(),mode:this.sqlMode(),ruleSetKey:Fe(this.doc().name)}));generatedAngularService=DI(()=>Ai(this.doc(),{serviceName:this.serviceClassName(),includePresetRules:this.includePresetInService()}));generatedServerOrSpecCode=DI(()=>{let t=this.serverTarget();return t===`spec`?Mi(this.doc(),this.savedScenarios()):Di(this.doc(),{target:t,csharpStyle:this.csharpStyle()})});stageBounds=DI(()=>x(this.doc().nodes,Se,{minWidth:1180,minHeight:540,padX:80,padY:180}));renderedWires=DI(()=>{let t=this.doc(),e=this.evalResult().nodeStates,i=this.diagnosticNodeIds(),n=new Map(t.nodes.map(r=>[r.id,r])),a=[];for(let r of t.edges){let u=n.get(r.fromNodeId),d=n.get(r.toNodeId);if(!u||!d)continue;let p=u.x+Se,y=u.y+lt,C=d.x,_=d.y+lt,g=N(p,y,C,_),w=!!e[u.id]?.active,v=!!(e[u.id]?.inCycle||e[d.id]?.inCycle)||i.has(u.id)&&i.has(d.id),T=u.kind===`effect`&&u.effect?.enabled===!1||d.kind===`effect`&&d.effect?.enabled===!1,E=this.selectedChainIds().edges,B=this.focusChainOnly()&&E.size>0&&!E.has(r.id),S=this.searchMatchNodeIds(),F=S!==null&&!S.has(u.id)&&!S.has(d.id);a.push({id:r.id,path:g.path,midX:g.midX,midY:g.midY,active:w&&!v&&!T,error:v,muted:T,chainHit:E.has(r.id),dimmed:B||F})}return a});previewWirePath=DI(()=>{let t=this.wiringFromNodeId(),e=this.pointerPos();if(!t||!e)return``;let i=this.doc().nodes.find(n=>n.id===t);return i?N(i.x+Se,i.y+lt,e.x,e.y).path:``});ngOnInit(){this.toolActions.register(this.destroyRef,()=>[{id:`vr-auto-layout`,label:`Auto-Layout Validation Graph`,icon:`auto_awesome_mosaic`,category:`Validation Rule Designer`,run:()=>this.autoLayout()},{id:`vr-fit-view`,label:`Fit Graph to Viewport`,icon:`fit_screen`,category:`Validation Rule Designer`,run:()=>this.fitToView()},{id:`vr-sql-view`,label:`Open DB Schema & Dynamic SQL`,icon:`storage`,category:`Validation Rule Designer`,run:()=>this.centerView.set(`sql`)},{id:`vr-angular-service`,label:`Open Generic Angular Service (.ts)`,icon:`code`,category:`Validation Rule Designer`,run:()=>this.centerView.set(`angular`)}]);let t=this.handoff.consume(`validation-rules`);if(t!==null&&t.trim()){let e=!1;try{let i=ke(t);this.doc.set(i),this.baselineDoc.set(this.cloneDoc(i)),this.selectedNodeId.set(i.nodes[0]?.id??``),e=!0}catch{try{let i=et(t);i.fields.length>0&&(this.doc.update(n=>l(k({},n),{fields:i.fields})),this.selectedFieldId.set(i.fields[0].id),e=!0)}catch{}}if(!e){let i=np(`validation-rules`);if(i)try{let n=ke(i);this.doc.set(n),this.baselineDoc.set(this.cloneDoc(n)),this.selectedNodeId.set(n.nodes[0]?.id??``)}catch{}}}else{let e=np(`validation-rules`);if(e)try{let i=ke(e);this.doc.set(i),this.baselineDoc.set(this.cloneDoc(i)),this.selectedNodeId.set(i.nodes[0]?.id??``)}catch{}}if(this.syncSeqFromDoc(this.doc()),this.quickTargetFieldId()||this.quickTargetFieldId.set(this.doc().fields[0]?.id??``),typeof window<`u`){let e=n=>this.handleWindowPointerMove(n),i=n=>this.handleWindowPointerUp(n);window.addEventListener(`pointermove`,e),window.addEventListener(`pointerup`,i),this.destroyRef.onDestroy(()=>{window.removeEventListener(`pointermove`,e),window.removeEventListener(`pointerup`,i),this.wheelCleanup?.(),this.ctxMenu.close()})}}ngAfterViewInit(){typeof requestAnimationFrame<`u`&&requestAnimationFrame(()=>this.fitToView())}onKeyDown(t){let e=t.target;if(!(e&&(e.tagName===`INPUT`||e.tagName===`TEXTAREA`||e.tagName===`SELECT`||e.isContentEditable))){if((t.ctrlKey||t.metaKey)&&t.key.toLowerCase()===`z`&&!t.shiftKey)t.preventDefault(),this.undo();else if((t.ctrlKey||t.metaKey)&&(t.key.toLowerCase()===`y`||t.key.toLowerCase()===`z`&&t.shiftKey))t.preventDefault(),this.redo();else if(t.key.toLowerCase()===`f`)t.preventDefault(),this.toggleFullscreen();else if(t.key===`Escape`)this.ctxMenu.close(),this.wiringFromNodeId()?this.wiringFromNodeId.set(null):this.isFullscreen()&&this.isFullscreen.set(!1);else if((t.key===`Delete`||t.key===`Backspace`)&&this.centerView()===`canvas`){let i=this.selectedNode();i&&(t.preventDefault(),this.removeNode(i.id))}else if(t.shiftKey&&t.key===`F10`){let i=this.selectedNode();if(i){t.preventDefault();let n=new MouseEvent(`contextmenu`,{clientX:420,clientY:280,bubbles:!0});this.openNodeContextMenu(n,i)}}}}loadPreset(t){let e=this.presets.find(n=>n.id===t)??this.presets[0];this.selectedPresetId.set(e.id);let i=this.cloneDoc(e.doc);this.syncSeqFromDoc(i),this.baselineDoc.set(this.cloneDoc(e.doc)),this.commitDoc(i),this.selectedNodeId.set(e.doc.nodes[0]?.id??``),this.wiringFromNodeId.set(null),this.centerView.set(`canvas`),setTimeout(()=>this.fitToView(),0)}updateRuleSetName(t){let e=this.doc();this.doc.set(l(k({},e),{name:t})),this.persistDoc(l(k({},e),{name:t}))}toggleFullscreen(){this.isFullscreen.set(!this.isFullscreen()),setTimeout(()=>this.fitToView(),30)}fitToView(){let t=this._canvasViewport?.nativeElement,e=this.doc().nodes;if(!t||e.length===0){this.resetView();return}let i=t.clientWidth,n=t.clientHeight;if(i<=40||n<=40)return;let a=1/0,r=1/0,u=-1/0,d=-1/0;for(let _ of e)_.x<a&&(a=_.x),_.y<r&&(r=_.y),_.x+Se>u&&(u=_.x+Se),_.y+118>d&&(d=_.y+118);let p=Math.max(200,u-a+40),y=Math.max(180,d-r+40),C=Y(Math.min(1,Math.min(i/p,n/y)),.25,1.25);this.zoom.set(C),this.panX.set(Math.round((i-p*C)/2-(a-20)*C)),this.panY.set(Math.round(Math.max(12,(n-y*C)/2-(r-20)*C)))}undo(){let t=this.history.undo(this.doc());t&&(this.doc.set(t),this.syncHistoryFlags(),this.persistDoc(t))}redo(){let t=this.history.redo(this.doc());t&&(this.doc.set(t),this.syncHistoryFlags(),this.persistDoc(t))}autoLayout(){let t=Ei(this.doc());this.commitDoc(t),setTimeout(()=>this.fitToView(),0)}addField(t){let e=this.doc();if(e.fields.some(n=>n.id===t.id))return;let i=l(k({},e),{fields:[...e.fields,t],testValues:l(k({},e.testValues),{[t.id]:t.defaultValue??``})});this.commitDoc(i),this.selectedFieldId.set(t.id),this.quickTargetFieldId.set(t.id)}updateField(t){let e=this.doc(),i=e.fields.map(r=>r.id===t.id?t:r),n=e.testValues[t.id],a=n;t.type===`enum`&&t.enumValues?.length&&!t.enumValues.includes(String(n??``))?a=t.enumValues[0]:t.type===`boolean`&&typeof n!=`boolean`&&(a=!!t.defaultValue),this.commitDoc(l(k({},e),{fields:i,testValues:l(k({},e.testValues),{[t.id]:a})}))}removeField(t){let e=this.doc();if(e.fields.length<=1)return;let i=e.fields.filter(u=>u.id!==t),n=new Set(e.nodes.filter(u=>u.kind===`condition`&&u.condition?.fieldId===t||u.kind===`target`&&u.target?.fieldId===t).map(u=>u.id)),a=k({},e.testValues);delete a[t];let r=l(k({},e),{fields:i,nodes:e.nodes.filter(u=>!n.has(u.id)),edges:e.edges.filter(u=>!n.has(u.fromNodeId)&&!n.has(u.toNodeId)),testValues:a});this.commitDoc(r)}addBlock(t,e){let i=this.doc(),n=this.selectedNode(),a=this.nextUniqueId(`vr`),r=e?.fieldId??this.selectedFieldId()??i.fields[0]?.id??`field`,u=i.fields.find(T=>T.id===r),d=e?.connectFromId?i.nodes.find(T=>T.id===e.connectFromId):e?.connectToId?i.nodes.find(T=>T.id===e.connectToId):n,p=t===`condition`?20:t===`group`?268:t===`effect`?516:764,y=typeof e?.x==`number`?Math.max(10,Math.round(e.x/10)*10):e?.connectFromId&&d?d.x+248:e?.connectToId&&d?Math.max(20,d.x-248):p+i.nodes.filter(T=>T.kind===t).length%2*24,C=i.nodes.filter(T=>T.kind===t).length,_=typeof e?.y==`number`?Math.max(10,Math.round(e.y/10)*10):(e?.connectFromId||e?.connectToId)&&d?Math.max(20,d.y+C%3*56):20+C*138,g=k(k(k(k({id:a,kind:t,x:y,y:_},t===`condition`?{condition:{fieldId:r,operator:u?.type===`boolean`?`isTrue`:u?.type===`number`||u?.type===`integer`?`gte`:`equals`,value:u?.enumValues?.[0]??(u?.type===`number`||u?.type===`integer`?`100`:``)}}:{}),t===`group`?{group:{combinator:e?.combinator??`AND`,negate:!!e?.negate,label:`${e?.negate?`NOT `:``}${e?.combinator??`AND`} Group`}}:{}),t===`effect`?{effect:l(k({effectType:e?.effectType??`required`},e?.effectType===`setValue`?{setValue:`true`}:{}),{message:``})}:{}),t===`target`?{target:{fieldId:r}}:{}),w=[...i.edges],k$8=[...i.nodes,g],v=e?.connectFromId??n?.id;v&&He(k$8,w,v,a,this.allowCycleEdges()).ok?w.push({id:this.nextUniqueId(`ve`),fromNodeId:v,toNodeId:a}):e?.connectToId&&He(k$8,w,a,e.connectToId,this.allowCycleEdges()).ok&&w.push({id:this.nextUniqueId(`ve`),fromNodeId:a,toNodeId:e.connectToId}),this.commitDoc(l(k({},i),{nodes:k$8,edges:w})),this.selectedNodeId.set(a),this.rightTab.set(`inspector`),this.centerView.set(`canvas`)}removeNode(t,e){e?.stopPropagation();let i=this.doc(),n=l(k({},i),{nodes:i.nodes.filter(a=>a.id!==t),edges:i.edges.filter(a=>a.fromNodeId!==t&&a.toNodeId!==t)});this.commitDoc(n),this.selectedNodeId()===t&&this.selectedNodeId.set(n.nodes[0]?.id??``),this.wiringFromNodeId()===t&&this.wiringFromNodeId.set(null)}removeEdge(t,e){e?.stopPropagation();let i=this.doc();this.commitDoc(l(k({},i),{edges:i.edges.filter(n=>n.id!==t)}))}startWiring(t,e){if(e.stopPropagation(),this.wireFeedback.set(``),this.wiringFromNodeId()===t){this.wiringFromNodeId.set(null);return}this.wiringFromNodeId.set(t)}completeWiring(t,e){e.stopPropagation();let i=this.wiringFromNodeId();if(this.wiringFromNodeId.set(null),!i)return;let n=this.doc(),a=n.nodes.find(p=>p.id===i),r=n.nodes.find(p=>p.id===t);if(a&&r&&(a.kind===`condition`||a.kind===`group`)&&r.kind===`target`){let p=this.nextUniqueId(`vr`),y=Math.round((a.x+r.x)/2),C=Math.round((a.y+r.y)/2),_={id:p,kind:`effect`,x:Math.max(20,y),y:Math.max(20,C),effect:{effectType:`required`,message:``}},g=l(k({},n),{nodes:[...n.nodes,_],edges:[...n.edges,{id:this.nextUniqueId(`ve`),fromNodeId:i,toNodeId:p},{id:this.nextUniqueId(`ve`),fromNodeId:p,toNodeId:t}]});this.commitDoc(g),this.selectedNodeId.set(p),this.rightTab.set(`inspector`),this.wireFeedback.set(`Auto-inserted a Required effect block between Condition and Target.`);return}let u=He(n.nodes,n.edges,i,t,this.allowCycleEdges());if(!u.ok){this.wireFeedback.set(u.reason??`Incompatible block ports.`);return}this.wireFeedback.set(``);let d=l(k({},n),{edges:[...n.edges,{id:this.nextUniqueId(`ve`),fromNodeId:i,toNodeId:t}]});this.commitDoc(d),this.selectedNodeId.set(t)}canAcceptWire(t){let e=this.wiringFromNodeId();return e?He(this.doc().nodes,this.doc().edges,e,t.id,this.allowCycleEdges()).ok:!1}onOutputPortPointerDown(t,e){e.stopPropagation(),this.wireDragState={fromNodeId:t,startX:e.clientX,startY:e.clientY,dragged:!1}}onOutputPortClick(t,e){if(this.suppressNextPortClick){this.suppressNextPortClick=!1,e.stopPropagation();return}this.startWiring(t,e)}onInputPortPointerUp(t,e){if(!this.wireDragState||!this.wireDragState.dragged)return;e.stopPropagation();let i=this.wireDragState.fromNodeId;this.wireDragState=null,this.suppressNextPortClick=!0,setTimeout(()=>this.suppressNextPortClick=!1,0),this.wiringFromNodeId.set(i),this.completeWiring(t,e)}onCanvasDragOver(t){t.preventDefault(),t.dataTransfer&&(t.dataTransfer.dropEffect=`copy`)}onCanvasDrop(t){t.preventDefault();let e=t.dataTransfer?.getData(`application/x-vr-field`)||this.draggedFieldId();if(this.draggedFieldId.set(null),!e)return;let i=this.doc().fields.find(a=>a.id===e);if(!i)return;let n=this.clientToStagePoint(t);this.ctxMenu.open(t,{title:`Drop Field: ${i.label}`,items:[{label:`+ Add Condition (${i.label})`,icon:`filter_alt`,action:()=>this.addBlock(`condition`,{fieldId:i.id,x:n.x,y:n.y})},{label:`+ Add Target (${i.label})`,icon:`gps_fixed`,action:()=>this.addBlock(`target`,{fieldId:i.id,x:n.x,y:n.y})},{kind:`separator`},{label:`Open Quick Rule for ${i.label}`,icon:`bolt`,action:()=>this.openQuickRuleForField(i.id)}]})}openDropWireMenu(t,e,i){let n=this.doc().nodes.find(r=>r.id===t);if(!n)return;let a=[];if(n.kind===`condition`||n.kind===`group`)a.push({label:`→ + AND Group`,icon:`join_inner`,action:()=>this.addBlock(`group`,{combinator:`AND`,connectFromId:t,x:i.x,y:i.y})},{label:`→ + OR Group`,icon:`alt_route`,action:()=>this.addBlock(`group`,{combinator:`OR`,connectFromId:t,x:i.x,y:i.y})},{kind:`separator`},{label:`→ + Required Effect`,icon:`star`,action:()=>this.addBlock(`effect`,{effectType:`required`,connectFromId:t,x:i.x,y:i.y})},{label:`→ + Disabled Effect`,icon:`block`,action:()=>this.addBlock(`effect`,{effectType:`disabled`,connectFromId:t,x:i.x,y:i.y})},{label:`→ + Read-Only Effect`,icon:`lock`,action:()=>this.addBlock(`effect`,{effectType:`readonly`,connectFromId:t,x:i.x,y:i.y})},{label:`→ + Hidden Effect`,icon:`visibility_off`,action:()=>this.addBlock(`effect`,{effectType:`hidden`,connectFromId:t,x:i.x,y:i.y})},{label:`→ + Set Value Effect`,icon:`edit_note`,action:()=>this.addBlock(`effect`,{effectType:`setValue`,connectFromId:t,x:i.x,y:i.y})});else if(n.kind===`effect`)for(let r of this.doc().fields)a.push({label:`\u2192 Target: ${r.label}`,icon:`gps_fixed`,action:()=>this.addBlock(`target`,{fieldId:r.id,connectFromId:t,x:i.x,y:i.y})});a.length>0&&this.ctxMenu.open(e,{title:`Wire from ${this.nodeSummaryTitle(n)}`,items:a})}selectNode(t,e){e?.stopPropagation(),e?.shiftKey?this.selectedNodeIds.update(i=>{let n=new Set(i);return n.has(t)?n.delete(t):n.add(t),n}):this.selectedNodeIds.set(/* @__PURE__ */ new Set([t])),this.selectedNodeId.set(t)}onNodePointerDown(t,e){if(e.target?.closest(`button, input, select`))return;e.stopPropagation(),e.shiftKey?this.selectedNodeIds.update(r=>{let u=new Set(r);return u.add(t.id),u}):this.selectedNodeIds().has(t.id)||this.selectedNodeIds.set(/* @__PURE__ */ new Set([t.id])),this.selectedNodeId.set(t.id);let n=this.selectedNodeIds().has(t.id)?this.selectedNodeIds():/* @__PURE__ */ new Set([t.id]),a=/* @__PURE__ */ new Map;for(let r of this.doc().nodes)n.has(r.id)&&a.set(r.id,{x:r.x,y:r.y});this.dragNodeState={nodeId:t.id,startX:e.clientX,startY:e.clientY,origPositions:a,moved:!1,origDoc:this.cloneDoc(this.doc())}}toggleGroupCombinatorInline(t,e){e.stopPropagation();let i=this.doc(),n=i.nodes.map(a=>a.id===t&&a.group?l(k({},a),{group:l(k({},a.group),{combinator:a.group.combinator===`AND`?`OR`:`AND`})}):a);this.commitDoc(l(k({},i),{nodes:n}))}toggleGroupNegateInline(t,e){e.stopPropagation();let i=this.doc(),n=i.nodes.map(a=>a.id===t&&a.group?l(k({},a),{group:l(k({},a.group),{negate:!a.group.negate})}):a);this.commitDoc(l(k({},i),{nodes:n}))}startCanvasPan(t){let e=t.target;e?.closest(`.vr-node`)||e?.closest(`button`)||(this.panCanvasState={startX:t.clientX,startY:t.clientY,origPanX:this.panX(),origPanY:this.panY()})}onCanvasClick(){this.wiringFromNodeId()&&this.wiringFromNodeId.set(null),this.wireFeedback.set(``)}updateSelectedCondition(t){let e=this.selectedNode();!e||e.kind!==`condition`||!e.condition||this.updateConditionNodeById(e.id,t)}updateConditionNodeById(t,e){let i=this.doc(),n=i.nodes.map(a=>{if(a.id!==t||a.kind!==`condition`||!a.condition)return a;let r=k(k({},a.condition),e);if(e.fieldId&&!e.operator){let u=i.fields.find(p=>p.id===e.fieldId),d=Ve(u).map(p=>p.value);d.includes(r.operator)||(r.operator=d[0]??`equals`),u?.enumValues?.length&&!e.value&&(r.value=u.enumValues[0])}return l(k({},a),{condition:r})});this.commitDoc(l(k({},i),{nodes:n}))}updateTargetNodeById(t,e){let i=this.doc(),n=i.nodes.map(a=>a.id===t&&a.kind===`target`?l(k({},a),{target:{fieldId:e}}):a);this.commitDoc(l(k({},i),{nodes:n}))}toggleQuickRuleBar(){let t=!this.quickRuleOpen();if(this.quickRuleOpen.set(t),this.quickRuleError.set(``),t){let e=this.doc().fields,i=e[0],n=e[1]??e[0];!this.quickSourceFieldId()&&i&&(this.quickSourceFieldId.set(i.id),this.onQuickSourceFieldChange(i.id)),!this.quickTargetFieldId()&&n&&this.quickTargetFieldId.set(n.id)}}onQuickSourceFieldChange(t){this.quickSourceFieldId.set(t);let e=this.doc().fields.find(n=>n.id===t),i=Ve(e);i.some(n=>n.value===this.quickOperator())||this.quickOperator.set(i[0]?.value??`equals`),e?.enumValues?.length?this.quickValue.set(e.enumValues[0]):e?.type===`boolean`&&this.quickValue.set(``)}addQuickExtraCondition(){let t=this.doc().fields;if(t.length===0)return;let e=t[1]??t[0],i=Ve(e);this.quickExtraConditions.update(n=>[...n,{sourceFieldId:e.id,operator:i[0]?.value??`equals`,value:e.enumValues?.[0]??``,compareMode:`constant`}])}updateQuickExtraCondition(t,e){let i=this.doc().fields;this.quickExtraConditions.update(n=>n.map((a,r)=>{if(r!==t)return a;let u=k(k({},a),e);if(e.sourceFieldId&&!e.operator){let d=i.find(y=>y.id===e.sourceFieldId),p=Ve(d);p.some(y=>y.value===u.operator)||(u.operator=p[0]?.value??`equals`),d?.enumValues?.length&&e.value===void 0&&(u.value=d.enumValues[0])}return u}))}removeQuickExtraCondition(t){this.quickExtraConditions.update(e=>e.filter((i,n)=>n!==t))}addQuickRule(){let t=this.doc().fields,e=this.quickSourceFieldId()||t[0]?.id,i=this.quickTargetFieldId()||t[1]?.id||t[0]?.id;if(!e||!i){this.quickRuleError.set(`Add at least one Schema Field first.`);return}this.quickRuleError.set(``);let n=this.quickExtraConditions(),a=this.quickElseEffectType(),r=Ge(this.doc(),k(l(k({sourceFieldId:e,operator:this.quickOperator(),value:this.quickValue(),compareMode:this.quickCompareMode(),compareFieldId:this.quickCompareFieldId()||t[1]?.id||t[0]?.id},n.length>0?{additionalConditions:n,combinator:this.quickCombinator()}:{}),{effectType:this.quickEffectType(),setValue:this.quickSetValue(),targetFieldId:i}),a?{elseEffectType:a,elseSetValue:this.quickElseSetValue()}:{}),()=>this.nextUniqueId(`vr`));this.commitDoc(r.doc),this.selectedNodeId.set(r.ids.effectId),this.selectedNodeIds.set(/* @__PURE__ */ new Set([r.ids.effectId])),this.quickExtraConditions.set([]),this.quickElseEffectType.set(``),this.quickElseSetValue.set(``),this.flashCopyNote(`Added & wired rule!`),setTimeout(()=>this.fitToView(),0)}insertRulePattern(t){if(!t)return;let e=Vi(t,this.doc().fields,this.selectedFieldId());if(!e){this.flashCopyNote(`Add at least one field first.`);return}let i=Ge(this.doc(),e,()=>this.nextUniqueId(`vr`));this.commitDoc(i.doc),this.selectedNodeId.set(i.ids.effectId),this.selectedNodeIds.set(/* @__PURE__ */ new Set([i.ids.effectId])),this.centerView.set(`canvas`),this.flashCopyNote(`Inserted rule pattern!`),setTimeout(()=>this.fitToView(),0)}addConditionToRule(t){let e=this.doc(),i=e.nodes.find(g=>g.id===t&&g.kind===`effect`);if(!i)return;let a=e.edges.filter(g=>g.toNodeId===t).map(g=>e.nodes.find(w=>w.id===g.fromNodeId)).filter(g=>!!g),r=e.fields[0];if(!r)return;let u=this.nextUniqueId(`vr`),d={id:u,kind:`condition`,x:Math.max(20,i.x-496),y:i.y+138,condition:{fieldId:r.id,operator:r.type===`boolean`?`isTrue`:`equals`,value:r.enumValues?.[0]??``}},p=a.find(g=>g.kind===`group`),y=[...e.nodes,d],C=[...e.edges];if(p)C.push({id:this.nextUniqueId(`ve`),fromNodeId:u,toNodeId:p.id});else if(a.length===1&&a[0].kind===`condition`){let g=a[0],w=this.nextUniqueId(`vr`),k={id:w,kind:`group`,x:Math.max(20,Math.round((g.x+i.x)/2)),y:i.y,group:{combinator:`AND`,label:`AND Group`}};y.push(k),C=C.filter(v=>!(v.fromNodeId===g.id&&v.toNodeId===t)),C.push({id:this.nextUniqueId(`ve`),fromNodeId:g.id,toNodeId:w},{id:this.nextUniqueId(`ve`),fromNodeId:u,toNodeId:w},{id:this.nextUniqueId(`ve`),fromNodeId:w,toNodeId:t})}else C.push({id:this.nextUniqueId(`ve`),fromNodeId:u,toNodeId:t});this.commitDoc(l(k({},e),{nodes:y,edges:C}));let _=this.tableRows().find(g=>g.effectNodeId===t);_&&this.expandedTableRowIds.update(g=>new Set(g).add(_.id)),this.flashCopyNote(`Added condition to rule.`)}addDefaultTableRule(){let t=this.doc().fields;if(t.length===0)return;let e=t[0],i=t[1]??t[0],n=Ge(this.doc(),{sourceFieldId:e.id,operator:e.type===`boolean`?`isTrue`:`equals`,value:e.enumValues?.[0]??``,effectType:`required`,targetFieldId:i.id},()=>this.nextUniqueId(`vr`));this.commitDoc(n.doc),this.selectedNodeId.set(n.ids.effectId),this.flashCopyNote(`Added new rule row.`)}focusRuleForTargetField(t,e){let i=this.doc(),n=new Map(i.nodes.map(d=>[d.id,d])),a=this.evalResult().nodeStates,r=[];for(let d of i.edges){let p=n.get(d.fromNodeId),y=n.get(d.toNodeId);p?.kind===`effect`&&y?.kind===`target`&&y.target?.fieldId===t&&(!e||p.effect?.effectType===e||p.effect?.elseEffectType===e)&&r.push(p)}let u=r.find(d=>a[d.id]?.active)??r[0];u&&(this.selectedNodeIds.set(/* @__PURE__ */ new Set([u.id])),this.focusNodeFromOutside(u.id),this.jumpToBlock(u.id))}openQuickRuleForField(t){if(this.quickRuleOpen.set(!0),this.quickTargetFieldId.set(t),!this.quickSourceFieldId()){let e=this.doc().fields.find(i=>i.id!==t)??this.doc().fields[0];e&&this.onQuickSourceFieldChange(e.id)}this.centerView()!==`canvas`&&this.centerView()!==`table`&&this.centerView.set(`canvas`)}getRemapTargetForDiag(t){return this.remapTargetByDiag()[t.id]||this.doc().fields[0]?.id||``}setRemapTargetForDiag(t,e){this.remapTargetByDiag.update(i=>l(k({},i),{[t]:e}))}remapMissingField(t,e){if(!t||!e||t===e)return;let i=this.doc(),n=i.nodes.map(a=>{if(a.kind===`condition`&&a.condition){let r=k({},a.condition);return r.fieldId===t&&(r.fieldId=e),r.compareFieldId===t&&(r.compareFieldId=e),l(k({},a),{condition:r})}return a.kind===`target`&&a.target?.fieldId===t?l(k({},a),{target:{fieldId:e}}):a});this.commitDoc(l(k({},i),{nodes:n})),this.flashCopyNote(`Remapped "${t}" \u2192 "${e}"`)}muteConflictingEffect(t){let e=this.doc(),i=t.nodeIds.filter(a=>e.nodes.some(r=>r.id===a&&r.kind===`effect`&&r.effect?.enabled!==!1)),n=i[i.length-1];n&&(this.updateEffectNode(n,{enabled:!1}),this.flashCopyNote(`Muted conflicting rule.`))}buildFromEnglishSentence(){let t=wi(this.quickEnglishText(),this.doc().fields);if(!t.ok||!t.spec){this.quickRuleError.set(t.error??`Could not parse rule sentence.`);return}this.quickRuleError.set(``),this.quickSourceFieldId.set(t.spec.sourceFieldId),this.quickOperator.set(t.spec.operator),this.quickValue.set(t.spec.value),this.quickEffectType.set(t.spec.effectType),this.quickSetValue.set(t.spec.setValue??``),this.quickTargetFieldId.set(t.spec.targetFieldId);let e=Ge(this.doc(),t.spec,()=>this.nextUniqueId(`vr`));this.commitDoc(e.doc),this.selectedNodeId.set(e.ids.effectId),this.quickEnglishText.set(``),this.flashCopyNote(`Rule created from plain English!`),setTimeout(()=>this.fitToView(),0)}cloneRule(t){let e=ki(this.doc(),t,()=>this.nextUniqueId(`vr`));this.commitDoc(e.doc),e.clonedEffectId&&this.selectedNodeId.set(e.clonedEffectId),this.flashCopyNote(`Duplicated rule chain.`)}getOperatorsForFieldId(t){return Ve(t?this.doc().fields.find(i=>i.id===t):void 0)}fieldInputType(t){return t===`number`||t===`integer`||t===`decimal`?`number`:t===`date`?`date`:t===`datetime`?`datetime-local`:t===`time`?`time`:`text`}getFieldById(t){return t?this.doc().fields.find(e=>e.id===t):void 0}operatorNeedsValueFor(t){return t?je(t):!0}saveCurrentScenario(){let t=this.doc(),e=t.scenarios??[],i=this.newScenarioName().trim()||`Scenario ${e.length+1}`,n={id:this.nextUniqueId(`sc`),name:i,values:JSON.parse(JSON.stringify(t.testValues))};this.commitDoc(l(k({},t),{scenarios:[...e,n]})),this.newScenarioName.set(``)}applyScenario(t){let e=this.doc(),i=l(k({},e),{testValues:JSON.parse(JSON.stringify(t))});this.doc.set(i),this.persistDoc(i)}removeScenario(t){let e=this.doc(),i=(e.scenarios??[]).filter(n=>n.id!==t);this.commitDoc(l(k({},e),{scenarios:i}))}toggleEffectMuted(t,e){e?.stopPropagation();let i=this.doc().nodes.find(n=>n.id===t&&n.kind===`effect`);i?.effect&&this.updateEffectNode(t,{enabled:i.effect.enabled===!1})}setAllEffectsEnabled(t){let e=this.doc(),i=e.nodes.map(n=>n.kind===`effect`&&n.effect?l(k({},n),{effect:l(k({},n.effect),{enabled:t})}):n);this.commitDoc(l(k({},e),{nodes:i})),this.flashCopyNote(t?`Enabled all rules.`:`Muted all rules.`)}jumpToBlock(t){if(!t)return;this.selectedNodeId.set(t),this.centerView.set(`canvas`);let e=this._canvasViewport?.nativeElement,i=this.doc().nodes.find(n=>n.id===t);if(e&&i){let n=this.zoom();this.panX.set(Math.round(e.clientWidth/2-(i.x+Se/2)*n)),this.panY.set(Math.round(e.clientHeight/2-(i.y+52)*n))}}isArrayWildcardField(t){return!!he(t)}getArrayTestRows(t){let e=this.doc().testValues[t];return Array.isArray(e)?e:[]}addArrayTestRow(t){let e=this.arrayFieldGroups().find(u=>u.arrayKey===t),i={};for(let u of e?.cols??[])i[u.itemPath]=u.field.defaultValue??``;let n=this.doc(),a=this.getArrayTestRows(t),r=l(k({},n),{testValues:l(k({},n.testValues),{[t]:[...a,i]})});this.doc.set(r),this.persistDoc(r)}updateArrayTestCell(t,e,i,n){let a=i.field,r=n;a.type===`number`||a.type===`integer`||a.type===`decimal`?r=n===``?``:Number.isFinite(Number(n))?Number(n):n:a.type===`boolean`&&(r=!!n);let u=this.doc(),p=this.getArrayTestRows(t).map((C,_)=>_===e?l(k({},C),{[i.itemPath]:r}):C),y=l(k({},u),{testValues:l(k({},u.testValues),{[t]:p})});this.doc.set(y),this.persistDoc(y)}removeArrayTestRow(t,e){let i=this.doc(),n=this.getArrayTestRows(t).filter((r,u)=>u!==e),a=l(k({},i),{testValues:l(k({},i.testValues),{[t]:n})});this.doc.set(a),this.persistDoc(a)}captureBaseline(){this.baselineDoc.set(this.cloneDoc(this.doc())),this.flashCopyNote(`Baseline snapshot updated.`)}openVersionDiffInContractDiff(){this.handoff.send(`contract-diff`,_e(this.baselineDoc()),{v2:_e(this.doc())})}toggleEnumChoiceInCondition(t){let e=this.selectedNode();if(!e||e.kind!==`condition`||!e.condition)return;let i=e.condition.value.split(`,`).map(r=>r.trim()).filter(Boolean),a=i.some(r=>r.toLowerCase()===t.toLowerCase())?i.filter(r=>r.toLowerCase()!==t.toLowerCase()):[...i,t];this.updateSelectedCondition({value:a.join(`, `)})}isEnumChoiceSelected(t){let e=this.selectedNode();return!e||e.kind!==`condition`||!e.condition?!1:e.condition.value.split(`,`).map(i=>i.trim().toLowerCase()).includes(t.toLowerCase())}updateSelectedGroup(t){let e=this.selectedNode();if(!e||e.kind!==`group`||!e.group)return;let i=this.doc(),n=i.nodes.map(a=>a.id===e.id&&a.group?l(k({},a),{group:k(k({},a.group),t)}):a);this.commitDoc(l(k({},i),{nodes:n}))}updateEffectNode(t,e){let i=this.doc(),n=i.nodes.map(a=>{if(a.id!==t||!a.effect)return a;let r=k(k({},a.effect),e);return e.effectType===`setValue`&&r.setValue===void 0&&(r.setValue=`true`),e.elseEffectType===``?(delete r.elseEffectType,delete r.elseSetValue,delete r.elseMessage):e.elseEffectType===`setValue`&&r.elseSetValue===void 0&&(r.elseSetValue=`true`),l(k({},a),{effect:r})});this.commitDoc(l(k({},i),{nodes:n}))}toggleTableRowExpand(t){this.expandedTableRowIds.update(e=>{let i=new Set(e);return i.has(t)?i.delete(t):i.add(t),i})}isTableRowExpanded(t){return this.expandedTableRowIds().has(t)}getUpstreamConditionNodesForEffect(t){let e=this.doc(),i=new Map(e.nodes.map(u=>[u.id,u])),n=/* @__PURE__ */ new Set,a=[],r=u=>{if(n.has(u))return;n.add(u);let d=i.get(u);if(d){if(d.kind===`condition`){a.push(d);return}for(let p of e.edges)p.toNodeId===u&&r(p.fromNodeId)}};return r(t),a}updateSelectedTargetField(t){let e=this.selectedNode();if(!e||e.kind!==`target`)return;let i=this.doc(),n=i.nodes.map(a=>a.id===e.id?l(k({},a),{target:{fieldId:t}}):a);this.commitDoc(l(k({},i),{nodes:n}))}setTestValue(t,e){let i=e;if(t.type===`number`||t.type===`integer`||t.type===`decimal`)if(e===``||e===null)i=``;else{let r=Number(e);i=Number.isFinite(r)?r:e}else t.type===`boolean`&&(i=!!e);let n=this.doc(),a=l(k({},n),{testValues:l(k({},n.testValues),{[t.id]:i})});this.doc.set(a),this.persistDoc(a)}resetTestValues(){let t=this.doc(),e=l(k({},t),{testValues:re(t.fields)});this.doc.set(e),this.persistDoc(e)}adjustZoom(t){let e=this._canvasViewport?.nativeElement.getBoundingClientRect(),i=e?e.width/2:360,n=e?e.height/2:240;H(this.vpState,i,n,this.zoom()+t)}resetView(){this.zoom.set(1),this.panX.set(0),this.panY.set(0)}cycleWheelMode(){this.wheelMode.set(fe(this.wheelMode()))}openIoDrawer(t){if(this.importError.set(``),this.ioDrawer()===t){this.ioDrawer.set(`none`);return}t===`import-rules`?this.importText.set(this.exportedJson()):t===`import-baseline`?this.importText.set(_e(this.baselineDoc())):t===`import-fields`&&this.importText.set(JSON.stringify({planTier:`enterprise`,country:`DE`,seats:25,annualBilling:!0,vatNumber:``},null,2)),this.ioDrawer.set(t)}applyRulesJsonImport(){let t=kt(this.importText());if(!t.ok||!t.doc){this.importError.set(t.error??`Invalid Validation Rules JSON`);return}this.syncSeqFromDoc(t.doc),this.commitDoc(t.doc),this.selectedNodeId.set(t.doc.nodes[0]?.id??``),this.ioDrawer.set(`none`),this.importError.set(``),this.flashCopyNote(`Imported rule set cleanly`),setTimeout(()=>this.fitToView(),0)}applyBaselineImport(){let t=kt(this.importText());if(!t.ok||!t.doc){this.importError.set(t.error??`Invalid baseline Validation Rules JSON`);return}this.baselineDoc.set(t.doc),this.ioDrawer.set(`none`),this.importError.set(``),this.inspectorCollapsed.set(!1),this.rightTab.set(`diagnostics`),this.flashCopyNote(`Baseline v1 loaded for comparison`)}applyFieldsJsonImport(){try{let{fields:t,testValues:e,sourceKind:i}=et(this.importText()),n=this.doc(),a=new Set(t.map(k=>k.id)),r=/* @__PURE__ */ new Set;for(let k of n.nodes)k.kind===`condition`&&k.condition?.fieldId&&r.add(k.condition.fieldId),k.kind===`condition`&&k.condition?.compareMode===`field`&&k.condition.compareFieldId&&r.add(k.condition.compareFieldId),k.kind===`target`&&k.target?.fieldId&&r.add(k.target.fieldId);let u=r.size>0&&Array.from(r).every(k=>a.has(k)),p=r.size>0&&Array.from(r).some(k=>a.has(k)),y=p?n.nodes:[],C=p?n.edges:[],_=p?n.scenarios:[],g=k({},e);if(p)for(let k of t)k.id in n.testValues&&!(k.id in g)&&(g[k.id]=n.testValues[k.id]);this.commitDoc(l(k({},n),{fields:t,nodes:y,edges:C,scenarios:_,testValues:g})),p?u||(this.inspectorCollapsed.set(!1),this.rightTab.set(`diagnostics`)):(this.selectedNodeId.set(``),this.wiringFromNodeId.set(null),this.resetView()),this.selectedFieldId.set(t[0]?.id??null),this.quickTargetFieldId.set(t[0]?.id??``),this.ioDrawer.set(`none`),this.importError.set(``);let w={"sql-ddl":`SQL column(s)`,"json-schema":`JSON Schema field(s)`,json:`JSON field(s)`,typescript:`TypeScript field(s)`,csharp:`C# property field(s)`,java:`Java field(s)`,go:`Go struct field(s)`,python:`Python model field(s)`,graphql:`GraphQL field(s)`,prisma:`Prisma field(s)`,zod:`Zod schema field(s)`,openapi:`OpenAPI field(s)`,yaml:`YAML field(s)`,csv:`CSV column(s)`,"field-list":`field(s)`};this.flashCopyNote(u?`Loaded ${t.length} ${w[i]??`schema field(s)`}`:p?`Loaded ${t.length} ${w[i]??`schema field(s)`} (kept rules \u2014 check Audit for unmapped fields)`:`Loaded ${t.length} ${w[i]??`schema field(s)`} (canvas cleared for new schema)`)}catch(t){this.importError.set(t instanceof Error?t.message:`Could not parse TypeScript, C#, Java, SQL DDL, JSON/JSON Schema, YAML, GraphQL, Zod, or CSV fields.`)}}async copyRulesJson(){await d(this.exportedJson()),this.flashCopyNote(`Rules JSON copied`)}downloadRulesJson(){r$1(`${Fe(this.doc().name)}.rules.json`,this.exportedJson(),`application/json;charset=utf-8`)}async copySqlScript(){await d(this.generatedSqlScript()),this.flashCopyNote(`SQL script copied`)}downloadSqlScript(){let t=this.sqlMode()===`sp`?`.sp`:``;r$1(`${Fe(this.doc().name)}.${this.sqlDialect()}${t}.sql`,this.generatedSqlScript(),`text/plain;charset=utf-8`)}async copyAngularService(){await d(this.generatedAngularService()),this.flashCopyNote(`Angular service copied`)}downloadAngularService(){r$1(`dynamic-validation-rule.service.ts`,this.generatedAngularService(),`text/typescript;charset=utf-8`)}async copyServerOrSpecCode(){await d(this.generatedServerOrSpecCode()),this.flashCopyNote(`Generated validator / spec copied`)}downloadServerOrSpecCode(){let t=this.serverTarget(),e=Fe(this.doc().name),i=t===`csharp`?`${e}.validator.cs`:t===`spec`?`${e}.rules.spec.ts`:`${e}.server-validator.ts`;r$1(i,this.generatedServerOrSpecCode(),`text/plain;charset=utf-8`)}focusNodeFromOutside(t){this.selectedNodeId.set(t),this.centerView.set(`canvas`),this.rightTab.set(`inspector`)}duplicateNode(t){let e=this.doc(),i=e.nodes.find(a=>a.id===t);if(!i)return;let n=JSON.parse(JSON.stringify(i));n.id=this.nextUniqueId(`vr`),n.x=i.x+30,n.y=i.y+42,this.commitDoc(l(k({},e),{nodes:[...e.nodes,n]})),this.selectedNodeId.set(n.id),this.rightTab.set(`inspector`)}disconnectNodeEdges(t){let e=this.doc(),i=e.edges.filter(n=>n.fromNodeId!==t&&n.toNodeId!==t);i.length!==e.edges.length&&this.commitDoc(l(k({},e),{edges:i}))}openCanvasContextMenu(t){let e=t.target;if(e?.closest(`.vr-node`)||e?.closest(`.vr-edge-del`))return;let i=this.clientToStagePoint(t),n=this.doc().fields,a=n.map(u=>({label:`${u.label} (${u.type})`,icon:`filter_alt`,action:()=>this.addBlock(`condition`,{fieldId:u.id,x:i.x,y:i.y})})),r=n.map(u=>({label:u.label,icon:`gps_fixed`,action:()=>this.addBlock(`target`,{fieldId:u.id,x:i.x,y:i.y})}));this.ctxMenu.open(t,{title:`Validation Rule Canvas`,items:[{label:`Add Condition Block Here`,icon:`filter_alt`,children:a},{label:`Add Logic Group Here`,icon:`join_inner`,children:[{label:`AND Group (All must match)`,icon:`join_inner`,action:()=>this.addBlock(`group`,{combinator:`AND`,x:i.x,y:i.y})},{label:`OR Group (Any matches)`,icon:`alt_route`,action:()=>this.addBlock(`group`,{combinator:`OR`,x:i.x,y:i.y})},{label:`NOT Group (Negated AND)`,icon:`block`,action:()=>this.addBlock(`group`,{combinator:`AND`,negate:!0,x:i.x,y:i.y})}]},{label:`Add Effect Block Here`,icon:`bolt`,children:[{label:`Set Required`,icon:`star`,action:()=>this.addBlock(`effect`,{effectType:`required`,x:i.x,y:i.y})},{label:`Set Optional`,icon:`star_border`,action:()=>this.addBlock(`effect`,{effectType:`optional`,x:i.x,y:i.y})},{label:`Set Disabled`,icon:`block`,action:()=>this.addBlock(`effect`,{effectType:`disabled`,x:i.x,y:i.y})},{label:`Set Read-Only`,icon:`lock`,action:()=>this.addBlock(`effect`,{effectType:`readonly`,x:i.x,y:i.y})},{label:`Set Hidden`,icon:`visibility_off`,action:()=>this.addBlock(`effect`,{effectType:`hidden`,x:i.x,y:i.y})},{label:`Set Field Value`,icon:`edit_note`,action:()=>this.addBlock(`effect`,{effectType:`setValue`,x:i.x,y:i.y})},{label:`Clear Field Value`,icon:`backspace`,action:()=>this.addBlock(`effect`,{effectType:`clearValue`,x:i.x,y:i.y})},{label:`Set Warning`,icon:`warning_amber`,action:()=>this.addBlock(`effect`,{effectType:`warning`,x:i.x,y:i.y})}]},{label:`Add Target Field Here`,icon:`gps_fixed`,children:r},{kind:`separator`},{label:`Auto Layout Graph`,icon:`auto_awesome_mosaic`,action:()=>this.autoLayout()},{label:`Fit Graph to View`,icon:`fit_screen`,action:()=>this.fitToView()},{label:`Undo`,icon:`undo`,shortcut:`Ctrl+Z`,disabled:!this.canUndo(),action:()=>this.undo()},{label:`Redo`,icon:`redo`,shortcut:`Ctrl+Y`,disabled:!this.canRedo(),action:()=>this.redo()},{kind:`separator`},{label:`Open Rules Table View`,icon:`table_rows`,action:()=>this.centerView.set(`table`)},{label:`Open SQL Schema & Upsert Query`,icon:`storage`,action:()=>this.centerView.set(`sql`)},{label:`Open Angular Service (.ts)`,icon:`code`,action:()=>this.centerView.set(`angular`)},{label:`Open Live Test Simulator`,icon:`play_circle`,action:()=>{this.inspectorCollapsed.set(!1),this.rightTab.set(`test`)}},{kind:`separator`},{label:`Copy SQL Upsert Script`,icon:`content_copy`,action:()=>{this.copySqlScript()}},{label:`Copy Get Rule Stored Proc (API)`,icon:`storage`,action:()=>{this.sqlMode.set(`sp`),this.copySqlScript()}},{label:`Copy Angular Service (.ts)`,icon:`content_copy`,action:()=>{this.copyAngularService()}}]})}openNodeContextMenu(t,e){t.stopPropagation(),this.selectedNodeId.set(e.id);let i=this.doc().fields,n=this.doc().edges.filter(r=>r.fromNodeId===e.id||r.toNodeId===e.id).length,a=[];e.kind===`condition`&&e.condition?a.push({label:`Switch Driving Field`,icon:`swap_horiz`,children:i.map(r=>({label:`${r.label} (${r.type})`,checked:r.id===e.condition?.fieldId,action:()=>this.updateSelectedCondition({fieldId:r.id})}))},{label:`Wire into Next Step`,icon:`arrow_forward`,children:[{label:`→ + AND Group`,icon:`join_inner`,action:()=>this.addBlock(`group`,{combinator:`AND`,connectFromId:e.id})},{label:`→ + OR Group`,icon:`alt_route`,action:()=>this.addBlock(`group`,{combinator:`OR`,connectFromId:e.id})},{label:`→ + Required Effect`,icon:`star`,action:()=>this.addBlock(`effect`,{effectType:`required`,connectFromId:e.id})},{label:`→ + Disabled Effect`,icon:`block`,action:()=>this.addBlock(`effect`,{effectType:`disabled`,connectFromId:e.id})},{label:`→ + Hidden Effect`,icon:`visibility_off`,action:()=>this.addBlock(`effect`,{effectType:`hidden`,connectFromId:e.id})}]}):e.kind===`group`&&e.group?a.push({label:`Combine with AND (All)`,icon:`join_inner`,checked:e.group.combinator===`AND`,action:()=>this.updateSelectedGroup({combinator:`AND`})},{label:`Combine with OR (Any)`,icon:`alt_route`,checked:e.group.combinator===`OR`,action:()=>this.updateSelectedGroup({combinator:`OR`})},{label:`Negate Result (NOT)`,icon:`block`,checked:!!e.group.negate,action:()=>this.updateSelectedGroup({negate:!e.group.negate})},{kind:`separator`},{label:`+ Nest Condition into Group`,icon:`filter_alt`,action:()=>this.addBlock(`condition`,{connectToId:e.id})},{label:`+ Nest Sub-Group into Group`,icon:`alt_route`,action:()=>this.addBlock(`group`,{combinator:`OR`,connectToId:e.id})},{label:`→ + Connect Effect Block`,icon:`star`,action:()=>this.addBlock(`effect`,{effectType:`required`,connectFromId:e.id})}):e.kind===`effect`&&e.effect?a.push({label:e.effect.enabled===!1?`Unmute Rule`:`Mute Rule (Keep Wired)`,icon:e.effect.enabled===!1?`volume_up`:`volume_off`,action:()=>this.toggleEffectMuted(e.id)},{kind:`separator`},{label:`Effect: Required`,icon:`star`,checked:e.effect.effectType===`required`,action:()=>this.updateEffectNode(e.id,{effectType:`required`})},{label:`Effect: Optional`,icon:`star_border`,checked:e.effect.effectType===`optional`,action:()=>this.updateEffectNode(e.id,{effectType:`optional`})},{label:`Effect: Disabled`,icon:`block`,checked:e.effect.effectType===`disabled`,action:()=>this.updateEffectNode(e.id,{effectType:`disabled`})},{label:`Effect: Read-Only`,icon:`lock`,checked:e.effect.effectType===`readonly`,action:()=>this.updateEffectNode(e.id,{effectType:`readonly`})},{label:`Effect: Hidden`,icon:`visibility_off`,checked:e.effect.effectType===`hidden`,action:()=>this.updateEffectNode(e.id,{effectType:`hidden`})},{label:`Effect: Set Value`,icon:`edit_note`,checked:e.effect.effectType===`setValue`,action:()=>this.updateEffectNode(e.id,{effectType:`setValue`})},{label:`Effect: Clear Value`,icon:`backspace`,checked:e.effect.effectType===`clearValue`,action:()=>this.updateEffectNode(e.id,{effectType:`clearValue`})},{label:`Effect: Min Value`,icon:`vertical_align_bottom`,checked:e.effect.effectType===`min`,action:()=>this.updateEffectNode(e.id,{effectType:`min`})},{label:`Effect: Max Value`,icon:`vertical_align_top`,checked:e.effect.effectType===`max`,action:()=>this.updateEffectNode(e.id,{effectType:`max`})},{label:`Effect: Min Length`,icon:`short_text`,checked:e.effect.effectType===`minLength`,action:()=>this.updateEffectNode(e.id,{effectType:`minLength`})},{label:`Effect: Max Length`,icon:`notes`,checked:e.effect.effectType===`maxLength`,action:()=>this.updateEffectNode(e.id,{effectType:`maxLength`})},{label:`Effect: Regex Pattern`,icon:`regular_expression`,checked:e.effect.effectType===`pattern`,action:()=>this.updateEffectNode(e.id,{effectType:`pattern`})},{label:`Effect: Warning`,icon:`warning_amber`,checked:e.effect.effectType===`warning`,action:()=>this.updateEffectNode(e.id,{effectType:`warning`})},{label:`Effect: Custom Error`,icon:`error_outline`,checked:e.effect.effectType===`customError`,action:()=>this.updateEffectNode(e.id,{effectType:`customError`})},{label:`→ Connect Target Field`,icon:`gps_fixed`,children:i.map(r=>({label:r.label,icon:`gps_fixed`,action:()=>this.addBlock(`target`,{fieldId:r.id,connectFromId:e.id})}))}):e.kind===`target`&&e.target&&a.push({label:`Change Target Field`,icon:`swap_horiz`,children:i.map(r=>({label:r.label,checked:r.id===e.target?.fieldId,action:()=>this.updateSelectedTargetField(r.id)}))},{label:`+ Add Incoming Effect`,icon:`star`,action:()=>this.addBlock(`effect`,{effectType:`required`,connectToId:e.id})}),a.push({kind:`separator`}),e.kind!==`target`&&a.push({label:`Start Wire from Output Port`,icon:`cable`,action:()=>this.wiringFromNodeId.set(e.id)}),this.wiringFromNodeId()&&e.kind!==`condition`&&this.wiringFromNodeId()!==e.id&&a.push({label:`Complete Active Wire into Input`,icon:`link`,action:()=>this.completeWiring(e.id,t)}),a.push({label:`Duplicate Block`,icon:`content_copy`,action:()=>this.duplicateNode(e.id)},{label:`Inspect in Sidebar`,icon:`tune`,action:()=>{this.inspectorCollapsed.set(!1),this.rightTab.set(`inspector`)}},{label:`Disconnect All Wires`,icon:`link_off`,disabled:n===0,disabledReason:`Block has no connected wires`,action:()=>this.disconnectNodeEdges(e.id)},{kind:`separator`},{label:`Delete Block`,icon:`delete_outline`,shortcut:`Del`,danger:!0,action:()=>this.removeNode(e.id)}),this.ctxMenu.open(t,{title:this.nodeSummaryTitle(e),items:a})}openEdgeContextMenu(t,e){t.stopPropagation();let i=this.doc().edges.find(n=>n.id===e);i&&this.ctxMenu.open(t,{title:`Rule Connection Wire`,items:[{label:`Inspect Source Block`,icon:`west`,action:()=>this.focusNodeFromOutside(i.fromNodeId)},{label:`Inspect Target Block`,icon:`east`,action:()=>this.focusNodeFromOutside(i.toNodeId)},{kind:`separator`},{label:`Disconnect Wire`,icon:`link_off`,danger:!0,action:()=>this.removeEdge(e)}]})}openFieldContextMenu(t){let{event:e,field:i}=t;this.selectedFieldId.set(i.id),this.ctxMenu.open(e,{title:`${i.label} (${i.type})`,items:[{label:`Edit Field Properties (${i.label})`,icon:`edit`,action:()=>{this.fieldsCollapsed.set(!1),this.fieldPanel?.startEditField(i)}},{label:`+ Add Condition on ${i.label}`,icon:`filter_alt`,action:()=>this.addBlock(`condition`,{fieldId:i.id})},{label:`+ Add Target for ${i.label}`,icon:`gps_fixed`,action:()=>this.addBlock(`target`,{fieldId:i.id})},{label:`Edit Value in Live Test`,icon:`play_circle`,action:()=>{this.inspectorCollapsed.set(!1),this.rightTab.set(`test`)}},{kind:`separator`},{label:`Remove Field from Schema`,icon:`delete_outline`,danger:!0,disabled:this.doc().fields.length<=1,disabledReason:`Keep at least 1 field in schema`,action:()=>this.removeField(i.id)}]})}clientToStagePoint(t){let e=this._canvasViewport?.nativeElement;if(!e)return{x:180,y:120};let i=e.getBoundingClientRect();return{x:(t.clientX-i.left-this.panX())/this.zoom(),y:(t.clientY-i.top-this.panY())/this.zoom()}}fieldLabel(t){return this.doc().fields.find(e=>e.id===t)?.label??t}nodeSummaryTitle(t){if(t.kind===`condition`)return this.fieldLabel(t.condition?.fieldId??``);if(t.kind===`group`)return`${t.group?.negate?`NOT `:``}${t.group?.combinator??`AND`} Group`;if(t.kind===`effect`){let e=t.effect?.effectType??`required`;return e===`setValue`?`Set Value (${t.effect?.setValue??``})`:e===`clearValue`?`Clear Value`:e===`min`||e===`max`||e===`minLength`||e===`maxLength`||e===`pattern`?`${e.toUpperCase()} (${t.effect?.setValue??``})`:e===`warning`?`Warning`:e===`customError`?`Custom Error`:`Set ${e.charAt(0).toUpperCase()+e.slice(1)}`}return`Target: ${this.fieldLabel(t.target?.fieldId??``)}`}nodeSubtitle(t){if(t.kind===`condition`&&t.condition){if(!je(t.condition.operator))return t.condition.operator;let e=t.condition.compareMode===`field`&&t.condition.compareFieldId?this.fieldLabel(t.condition.compareFieldId):t.condition.value||`""`;return`${t.condition.operator} ${e}`}if(t.kind===`group`)return t.group?.label?.trim()||`Combine incoming conditions`;if(t.kind===`effect`){let e=t.effect?.elseEffectType?` \xB7 else ${t.effect.elseEffectType}`:``;return(t.effect?.message?.trim()||(t.effect?.enabled===!1?`Rule is muted`:`Apply UI & validation rule`))+e}return t.target?.fieldId??``}nodeIcon(t){return t.kind===`condition`?`filter_alt`:t.kind===`group`?t.group?.combinator===`OR`?`alt_route`:`join_inner`:t.kind===`effect`?t.effect?.enabled===!1?`volume_off`:t.effect?.effectType===`disabled`?`block`:t.effect?.effectType===`readonly`?`lock`:t.effect?.effectType===`optional`?`star_border`:t.effect?.effectType===`hidden`?`visibility_off`:t.effect?.effectType===`setValue`?`edit_note`:t.effect?.effectType===`clearValue`?`backspace`:t.effect?.effectType===`min`||t.effect?.effectType===`max`||t.effect?.effectType===`minLength`||t.effect?.effectType===`maxLength`?`straighten`:t.effect?.effectType===`pattern`?`code`:t.effect?.effectType===`warning`?`warning_amber`:t.effect?.effectType===`customError`?`error_outline`:`star`:`gps_fixed`}flashCopyNote(t){this.copyNote.set(t),setTimeout(()=>this.copyNote.set(``),2200)}handleWindowPointerMove(t){let e=this.zoom();if(this.dragNodeState){let i=(t.clientX-this.dragNodeState.startX)/e,n=(t.clientY-this.dragNodeState.startY)/e,a=Math.round(i/10)*10,r=Math.round(n/10)*10;(a!==0||r!==0)&&(this.dragNodeState.moved=!0);let u=this.dragNodeState.origPositions;this.doc.update(d=>l(k({},d),{nodes:d.nodes.map(p=>{let y=u.get(p.id);return y?l(k({},p),{x:Math.max(10,y.x+a),y:Math.max(10,y.y+r)}):p})}))}else if(this.panCanvasState){let i=t.clientX-this.panCanvasState.startX,n=t.clientY-this.panCanvasState.startY;this.panX.set(Math.round(this.panCanvasState.origPanX+i)),this.panY.set(Math.round(this.panCanvasState.origPanY+n))}else if(this.wireDragState&&this._canvasViewport?.nativeElement){if(!this.wireDragState.dragged&&Math.hypot(t.clientX-this.wireDragState.startX,t.clientY-this.wireDragState.startY)>8&&(this.wireDragState.dragged=!0,this.wiringFromNodeId.set(this.wireDragState.fromNodeId)),this.wireDragState.dragged){let i=this._canvasViewport.nativeElement.getBoundingClientRect();this.pointerPos.set({x:(t.clientX-i.left-this.panX())/e,y:(t.clientY-i.top-this.panY())/e})}}else if(this.wiringFromNodeId()&&this._canvasViewport?.nativeElement){let i=this._canvasViewport.nativeElement.getBoundingClientRect();this.pointerPos.set({x:(t.clientX-i.left-this.panX())/e,y:(t.clientY-i.top-this.panY())/e})}}handleWindowPointerUp(t){if(this.dragNodeState&&(this.dragNodeState.moved&&(this.history.push(this.dragNodeState.origDoc),this.syncHistoryFlags()),this.dragNodeState=null,this.persistDoc(this.doc())),this.wireDragState){let e=this.wireDragState;if(this.wireDragState=null,e.dragged&&t&&this._canvasViewport?.nativeElement){let i=this._canvasViewport.nativeElement.getBoundingClientRect(),n=t.clientX>=i.left&&t.clientX<=i.right&&t.clientY>=i.top&&t.clientY<=i.bottom;this.wiringFromNodeId.set(null),this.suppressNextPortClick=!0,setTimeout(()=>this.suppressNextPortClick=!1,0),n&&this.openDropWireMenu(e.fromNodeId,t,this.clientToStagePoint(t))}}this.panCanvasState=null}commitDoc(t){this.history.push(this.cloneDoc(this.doc())),this.doc.set(t),this.syncHistoryFlags(),this.persistDoc(t)}syncHistoryFlags(){this.canUndo.set(this.history.canUndo),this.canRedo.set(this.history.canRedo)}persistDoc(t){tp(`validation-rules`,_e(t))}syncSeqFromDoc(t){let e=this.seq,i=n=>{let a=/(\d+)$/.exec(n);a&&(e=Math.max(e,Number(a[1])))};t.nodes.forEach(n=>i(n.id)),t.edges.forEach(n=>i(n.id)),t.scenarios?.forEach(n=>i(n.id)),this.seq=e}nextUniqueId(t=`vr`){let e=this.doc(),i=/* @__PURE__ */ new Set([...e.nodes.map(a=>a.id),...e.edges.map(a=>a.id),...(e.scenarios??[]).map(a=>a.id)]),n=`${t}_${++this.seq}`;for(;i.has(n);)n=`${t}_${++this.seq}`;return n}cloneDoc(t){return JSON.parse(JSON.stringify(t))}static ɵfac=function(e){return new(e||o)};static ɵcmp=Lv({type:o,selectors:[[`app-validation-rules`]],viewQuery:function(e,i){if(e&1&&Bf($n,5)(Dn,5),e&2){let n;DE(n=wE())&&(i.fieldPanel=n.first),DE(n=wE())&&(i.canvasViewport=n.first)}},hostBindings:function(e,i){e&1&&jf(`keydown`,function(a){return i.onKeyDown(a)},km)},decls:98,vars:48,consts:[[`fieldPanel`,``],[`canvasViewport`,``],[`toolPath`,`validation-rules`,3,`hasOptions`],[`shellHeaderActions`,``,1,`dt-header-actions`],[`type`,`button`,`aria-label`,`Undo`,`title`,`Undo (Ctrl+Z)`,1,`dt-btn-secondary`,3,`click`,`disabled`],[`type`,`button`,`aria-label`,`Redo`,`title`,`Redo (Ctrl+Y)`,1,`dt-btn-secondary`,3,`click`,`disabled`],[`type`,`button`,`title`,`Auto-arrange Condition → Group → Effect → Target blocks`,1,`dt-btn-secondary`,3,`click`],[`type`,`button`,`title`,`Generate DB tables and dynamic INSERT/UPDATE SQL from this rule graph`,1,`dt-btn-secondary`,3,`click`],[`type`,`button`,`title`,`Copy or download generic Angular validation rule service (.ts)`,1,`dt-btn-primary`,3,`click`],[1,`vr-shell`],[1,`vr-top-card`],[1,`vr-row`,`between`,`vr-top-pad`],[1,`vr-row`],[1,`vr-inline-field`],[`type`,`text`,`placeholder`,`Rule set name`,`aria-label`,`Rule set name`,1,`vr-name-input`,3,`input`,`value`],[`aria-label`,`Load validation preset`,1,`vr-preset-select`,3,`change`,`value`],[3,`value`],[`role`,`status`,1,`vr-copy-badge`],[`type`,`button`,`title`,`Import fields from TypeScript, C#, Java, SQL DDL, JSON, JSON Schema, OpenAPI, YAML, GraphQL, Prisma, Zod, or CSV`,1,`pill-btn`,3,`click`],[`type`,`button`,`title`,`Import Validation Rules JSON`,1,`pill-btn`,3,`click`],[`type`,`button`,`title`,`View, copy, or download Validation Rules JSON`,1,`pill-btn`,3,`click`],[`type`,`button`,1,`pill-btn`,3,`click`,`title`],[1,`vr-io-drawer`],[1,`vr-workspace`],[1,`vr-fields-card`],[1,`vr-center-card`],[1,`dt-panel-header`,`vr-center-head`],[`type`,`button`,`aria-label`,`Show Fields panel`,`title`,`Show Schema Fields panel`,1,`vr-mini-btn`],[`role`,`tablist`,`aria-label`,`Rule designer views`,1,`seg-group`],[`type`,`button`,`role`,`tab`,1,`seg-btn`,3,`click`],[1,`vr-row`,`push-right`],[`type`,`button`,`title`,`Inspect conflicts & cycle warnings`,1,`pill-btn`,`vr-warn-pill`,3,`click`],[`type`,`button`,1,`vr-mini-btn`,3,`click`,`title`],[1,`vr-codegen-pane`],[1,`vr-right-card`],[1,`dt-panel-header`,`vr-io-head`],[1,`dt-panel-title`],[`type`,`button`,1,`dt-btn-primary`],[`type`,`button`,1,`dt-btn-secondary`,3,`click`],[1,`vr-io-body`],[`language`,`json`,`height`,`190px`,`ariaLabel`,`Exported validation rules JSON`,3,`value`,`readOnly`],[`type`,`button`,1,`dt-btn-primary`,3,`click`],[`height`,`190px`,`ariaLabel`,`Import schema or rules editor`,3,`valueChange`,`value`,`language`],[`role`,`alert`,1,`vr-error-bar`],[1,`dt-panel-header`,`vr-panel-head`],[`type`,`button`,`aria-label`,`Hide Fields panel`,`title`,`Collapse Fields panel for wider canvas`,1,`vr-mini-btn`,3,`click`],[3,`fieldSelected`,`addConditionForField`,`addTargetForField`,`createField`,`updateField`,`removeField`,`fieldDragStart`,`fieldContextMenu`,`fields`,`fieldStates`,`selectedFieldId`],[`type`,`button`,`aria-label`,`Show Fields panel`,`title`,`Show Schema Fields panel`,1,`vr-mini-btn`,3,`click`],[`type`,`button`,1,`seg-btn`,3,`click`,`title`],[`type`,`button`,`aria-label`,`Zoom out`,`title`,`Zoom out`,1,`vr-mini-btn`,3,`click`],[1,`vr-zoom-pct`],[`type`,`button`,`aria-label`,`Zoom in`,`title`,`Zoom in`,1,`vr-mini-btn`,3,`click`],[`type`,`button`,`aria-label`,`Fit graph to view`,`title`,`Fit entire graph in view`,1,`vr-mini-btn`,3,`click`],[`type`,`button`,`aria-label`,`Reset zoom and pan`,`title`,`Reset zoom & pan (100%)`,1,`vr-mini-btn`,3,`click`],[`aria-label`,`One-click quick rule builder`,1,`vr-quick-drawer`],[`type`,`text`,`placeholder`,`Plain English: e.g. "billingCountry is required when accountType is current"`,`aria-label`,`Plain English quick rule`,1,`vr-ctrl`,`vr-quick-english-input`,3,`input`,`keydown.enter`,`value`],[1,`vr-q-word`],[`aria-label`,`Quick rule driving field`,1,`vr-ctrl`,3,`change`,`value`],[`aria-label`,`Quick rule operator`,1,`vr-ctrl`,3,`change`,`value`],[`aria-label`,`Quick rule target field`,1,`vr-ctrl`,3,`change`,`value`],[`aria-label`,`Quick rule effect`,1,`vr-ctrl`,3,`change`,`value`],[`value`,`required`],[`value`,`optional`],[`value`,`disabled`],[`value`,`readonly`],[`value`,`hidden`],[`value`,`setValue`],[`value`,`clearValue`],[`value`,`min`],[`value`,`max`],[`value`,`minLength`],[`value`,`maxLength`],[`value`,`pattern`],[`value`,`warning`],[`value`,`customError`],[`type`,`text`,`aria-label`,`Quick rule effect argument`,1,`vr-inline-input`,3,`value`,`placeholder`],[`type`,`button`,`title`,`Add another AND/OR condition to this rule`,1,`pill-btn`,3,`click`],[1,`vr-quick-extra-list`],[`aria-label`,`Quick rule else effect`,1,`vr-ctrl`,3,`change`,`value`],[`value`,``],[`type`,`text`,`aria-label`,`Quick rule else argument`,1,`vr-ctrl`,`vr-inline-input`,3,`value`,`placeholder`],[`aria-label`,`Quick rule comparison target mode`,1,`vr-ctrl`,3,`change`,`value`],[`value`,`constant`],[`value`,`field`],[`aria-label`,`Quick rule right-hand comparison field`,1,`vr-ctrl`,3,`value`],[`aria-label`,`Quick rule comparison value`,1,`vr-ctrl`,3,`value`],[`type`,`text`,`placeholder`,`Value`,`aria-label`,`Quick rule comparison value`,1,`vr-ctrl`,`vr-inline-input`,3,`value`],[`aria-label`,`Quick rule right-hand comparison field`,1,`vr-ctrl`,3,`change`,`value`],[`aria-label`,`Quick rule comparison value`,1,`vr-ctrl`,3,`change`,`value`],[`type`,`text`,`placeholder`,`Value`,`aria-label`,`Quick rule comparison value`,1,`vr-ctrl`,`vr-inline-input`,3,`input`,`value`],[`type`,`text`,`aria-label`,`Quick rule effect argument`,1,`vr-inline-input`,3,`input`,`value`,`placeholder`],[`role`,`radiogroup`,`aria-label`,`Quick rule combinator`,1,`seg-group`],[`type`,`button`,1,`seg-btn`,3,`click`],[`aria-label`,`Extra condition field`,1,`vr-ctrl`,3,`change`,`value`],[`aria-label`,`Extra condition operator`,1,`vr-ctrl`,3,`change`,`value`],[`type`,`text`,`placeholder`,`Value`,`aria-label`,`Extra condition value`,1,`vr-ctrl`,`vr-inline-input`,3,`value`],[`type`,`button`,`aria-label`,`Remove extra condition`,1,`vr-table-btn`,3,`click`],[`type`,`text`,`placeholder`,`Value`,`aria-label`,`Extra condition value`,1,`vr-ctrl`,`vr-inline-input`,3,`input`,`value`],[`type`,`text`,`aria-label`,`Quick rule else argument`,1,`vr-ctrl`,`vr-inline-input`,3,`input`,`value`,`placeholder`],[`aria-label`,`Add rule blocks`,1,`vr-canvas-palette`],[`type`,`button`,`title`,`Open 1-click Quick Rule & Plain English rule builder`,1,`vr-add-chip`,`quick`,3,`click`],[`aria-label`,`Insert reusable rule pattern`,`title`,`Append a common pre-wired rule pattern using your current fields`,1,`vr-jump-select`,3,`change`,`value`],[`type`,`button`,`title`,`Add a driving Condition block`,1,`vr-add-chip`,`cond`,3,`click`],[`type`,`button`,`title`,`Add nested AND group`,1,`vr-add-chip`,`grp`,3,`click`],[`type`,`button`,`title`,`Add nested OR group`,1,`vr-add-chip`,`grp`,3,`click`],[`type`,`button`,`title`,`Add Required effect`,1,`vr-add-chip`,`eff`,3,`click`],[`type`,`button`,`title`,`Add Disabled effect`,1,`vr-add-chip`,`eff`,3,`click`],[`type`,`button`,`title`,`Add Hidden effect`,1,`vr-add-chip`,`eff`,3,`click`],[`type`,`button`,`title`,`Add Set Value effect`,1,`vr-add-chip`,`eff`,3,`click`],[`type`,`button`,`title`,`Add Clear Value effect`,1,`vr-add-chip`,`eff`,3,`click`],[`type`,`button`,`title`,`Add Target Field block`,1,`vr-add-chip`,`tgt`,3,`click`],[`type`,`button`,`title`,`Dim unrelated blocks & wires outside the selected chain`,1,`vr-add-chip`,3,`click`],[`type`,`search`,`placeholder`,`Find block…`,`aria-label`,`Search blocks on canvas`,1,`vr-ctrl`,`vr-canvas-search`,3,`input`,`value`],[`aria-label`,`Jump to rule block on canvas`,`title`,`Jump directly to any block on canvas`,1,`vr-jump-select`,3,`value`],[1,`vr-canvas-tip`],[`role`,`status`,1,`vr-wire-alert`],[1,`vr-canvas-viewport`,`graph-viewport`,3,`pointerdown`,`dragover`,`drop`,`contextmenu`,`click`],[1,`vr-canvas-stage`],[1,`vr-svg-layer`],[1,`vr-wire`,3,`active`,`error`,`muted`,`chain-hit`,`dimmed`],[1,`vr-wire`,`preview`],[`type`,`button`,`aria-label`,`Disconnect rule wire`,`title`,`Disconnect wire (Right-click for wire options)`,1,`vr-edge-del`,3,`left`,`top`],[3,`class`,`selected`,`chain-hit`,`search-hit`,`dimmed`,`state-true`,`state-false`,`state-error`,`state-muted`,`wire-ready`,`left`,`top`,`width`],[1,`vr-diag-card`,`vr-canvas-empty`],[`aria-label`,`Jump to rule block on canvas`,`title`,`Jump directly to any block on canvas`,1,`vr-jump-select`,3,`change`,`value`],[1,`vr-wire`,3,`contextmenu`,`click`],[`type`,`button`,`aria-label`,`Disconnect rule wire`,`title`,`Disconnect wire (Right-click for wire options)`,1,`vr-edge-del`,3,`contextmenu`,`click`],[3,`pointerdown`,`contextmenu`,`click`],[1,`vr-node-head`],[1,`vr-node-ico`],[1,`vr-node-title`],[1,`vr-state-badge`],[`type`,`button`,`aria-label`,`Delete rule block`,`title`,`Delete block`,1,`vr-node-del`,3,`click`],[1,`vr-node-sub-row`],[1,`vr-node-sub`],[`type`,`button`,1,`vr-node-prio-chip`,3,`muted`,`title`],[1,`vr-node-inline-edit`],[1,`vr-node-ports`],[`type`,`button`,`title`,`Input port (drop wire or click after selecting upstream output)`,1,`vr-port`,`in`,3,`ready`],[1,`vr-kind-pill`],[`type`,`button`,`title`,`Output port (drag to port/canvas or click to wire)`,1,`vr-port`,`out`,3,`wiring`],[`type`,`button`,`title`,`Click to toggle AND / OR`,1,`vr-node-inline-pill`,3,`click`],[`type`,`button`,`title`,`Click to toggle NOT negation`,1,`vr-node-inline-pill`,3,`click`],[`type`,`button`,1,`vr-node-prio-chip`,3,`click`,`title`],[1,`vr-node-inline-edit`,3,`pointerdown`,`click`],[`aria-label`,`Quick edit condition operator`,1,`vr-ctrl`,`vr-node-inline-ctrl`,3,`change`,`value`],[`type`,`text`,`placeholder`,`Value…`,`aria-label`,`Quick edit condition value`,1,`vr-ctrl`,`vr-node-inline-ctrl`,3,`value`],[`type`,`text`,`placeholder`,`Value…`,`aria-label`,`Quick edit condition value`,1,`vr-ctrl`,`vr-node-inline-ctrl`,3,`input`,`value`],[`type`,`button`,`title`,`Input port (drop wire or click after selecting upstream output)`,1,`vr-port`,`in`,3,`pointerup`,`click`],[1,`vr-port-dot`],[`type`,`button`,`title`,`Output port (drag to port/canvas or click to wire)`,1,`vr-port`,`out`,3,`pointerdown`,`click`],[1,`vr-diag-card`,`vr-canvas-empty`,3,`pointerdown`],[1,`vr-table-toolbar`],[`type`,`button`,1,`vr-add-chip`,`quick`,3,`click`],[`type`,`search`,`placeholder`,`Filter rules, fields, messages…`,`aria-label`,`Filter rules table`,1,`vr-inline-input`,3,`input`,`value`],[`role`,`tablist`,`aria-label`,`Filter rules by status`,1,`seg-group`],[`type`,`button`,`title`,`Append a new Condition → Effect → Target row`,1,`vr-add-chip`,3,`click`],[`type`,`button`,1,`vr-table-btn`,3,`click`],[1,`vr-table-wrap`],[1,`vr-table`],[3,`row-active`,`row-warn`],[`type`,`checkbox`,3,`change`,`checked`],[1,`vr-table-warn`],[1,`vr-ctrl`,`vr-inline-select`,3,`change`,`value`],[`type`,`text`,1,`vr-inline-input`,`vr-tbl-val`,3,`value`,`placeholder`],[`type`,`text`,`placeholder`,`Reason / message…`,1,`vr-inline-input`,`vr-tbl-msg`,3,`input`,`value`],[`title`,`Else effect when condition is false`,1,`vr-ctrl`,`vr-inline-select`,3,`change`,`value`],[`type`,`number`,1,`vr-prio-input`,3,`input`,`value`],[1,`vr-live-pill`],[`type`,`button`,`title`,`Add another AND/OR condition to this rule`,1,`vr-table-btn`,3,`click`],[`type`,`button`,`title`,`Duplicate this rule chain`,1,`vr-table-btn`,3,`click`],[`type`,`button`,`title`,`Remove this rule effect`,1,`vr-table-btn`,3,`click`],[1,`vr-ctrl`,`vr-inline-select`,3,`value`],[`type`,`text`,1,`vr-ctrl`,`vr-inline-input`,3,`value`],[`type`,`text`,1,`vr-ctrl`,`vr-inline-input`,3,`input`,`value`],[1,`vr-row`,`between`],[1,`vr-table-cond`],[1,`vr-table-compound-list`],[`aria-label`,`Compound condition field`,1,`vr-ctrl`,`vr-inline-select`,3,`change`,`value`],[`aria-label`,`Compound condition operator`,1,`vr-ctrl`,`vr-inline-select`,3,`change`,`value`],[`type`,`text`,`aria-label`,`Compound condition value`,1,`vr-ctrl`,`vr-inline-input`,3,`value`],[`type`,`text`,`aria-label`,`Compound condition value`,1,`vr-ctrl`,`vr-inline-input`,3,`input`,`value`],[`type`,`text`,1,`vr-inline-input`,`vr-tbl-val`,3,`input`,`value`,`placeholder`],[`colspan`,`7`,1,`vr-empty-td`],[1,`vr-codegen-bar`],[`role`,`radiogroup`,`aria-label`,`SQL dialect`,1,`seg-group`],[`role`,`radiogroup`,`aria-label`,`SQL script scope`,1,`seg-group`],[`type`,`button`,`title`,`Stored procedure / function to fetch 1, multiple, or all rule sets in an API endpoint`,1,`seg-btn`,3,`click`],[1,`vr-codegen-editor`],[`language`,`sql`,`height`,`clamp(280px, calc(100dvh - 420px), 520px)`,`ariaLabel`,`Generated SQL schema and dynamic upsert queries`,3,`value`,`readOnly`],[`type`,`text`,`placeholder`,`DynamicValidationRuleService`,`aria-label`,`Angular service class name`,1,`vr-name-input`,3,`input`,`value`],[1,`vr-check-row`],[`language`,`typescript`,`height`,`clamp(280px, calc(100dvh - 420px), 520px)`,`ariaLabel`,`Generated generic Angular validation rule service`,3,`value`,`readOnly`],[`role`,`radiogroup`,`aria-label`,`Server validator or unit test export target`,1,`seg-group`],[`role`,`radiogroup`,`aria-label`,`C# validator style`,1,`seg-group`],[`height`,`clamp(280px, calc(100dvh - 420px), 520px)`,`ariaLabel`,`Generated backend validator or unit test suite`,3,`value`,`readOnly`,`language`],[1,`dt-panel-header`,`vr-right-head`],[`role`,`tablist`,`aria-label`,`Rule inspector tabs`,1,`seg-group`],[1,`vr-right-body`],[1,`vr-inspector-box`],[1,`vr-rules-english-list`],[`type`,`button`,1,`vr-english-item`,3,`active`,`conflict`],[1,`vr-muted-note`],[1,`vr-inspector-title`],[1,`vr-field-ctrl`],[1,`vr-english-box`],[1,`vr-ctrl`,3,`change`,`value`],[`type`,`button`,1,`pill-btn`,3,`click`],[`role`,`radiogroup`,`aria-label`,`Condition comparison target mode`,1,`seg-group`],[`type`,`button`,1,`vr-choice-chip`,3,`active`],[`type`,`button`,1,`vr-choice-chip`,3,`click`],[`value`,`true`],[`value`,`false`],[1,`vr-ctrl`,3,`input`,`type`,`value`],[`role`,`radiogroup`,`aria-label`,`Group combinator`,1,`seg-group`],[`type`,`text`,`placeholder`,`Optional group description`,1,`vr-ctrl`,3,`input`,`value`],[`role`,`radiogroup`,`aria-label`,`Effect type`,1,`vr-effect-grid`],[`type`,`button`,`role`,`radio`,1,`vr-effect-chip`,3,`click`],[`type`,`number`,1,`vr-ctrl`,`vr-prio-input`,3,`input`,`value`],[`type`,`text`,`placeholder`,`Reason shown when rule fires…`,1,`vr-ctrl`,3,`input`,`value`],[1,`vr-row`,`vr-quick-target-row`],[`aria-label`,`Target field to connect`,1,`vr-ctrl`,3,`change`,`value`],[`type`,`button`,`title`,`Clone this entire rule chain`,1,`pill-btn`,3,`click`],[`placeholder`,`Constraint value…`,1,`vr-ctrl`,3,`input`,`type`,`value`],[`placeholder`,`Value assigned when rule fires…`,1,`vr-ctrl`,3,`input`,`type`,`value`],[`type`,`text`,`placeholder`,`Value when condition is false…`,1,`vr-ctrl`,3,`input`,`value`],[`type`,`button`,1,`vr-english-item`,3,`click`],[1,`vr-row`,`between`,`vr-muted-meta`],[`role`,`status`,1,`vr-test-summary-errs`],[`type`,`text`,`placeholder`,`Save test case name…`,`aria-label`,`Test scenario name`,1,`vr-ctrl`,`vr-inline-input`,3,`input`,`value`],[1,`vr-scenario-chip`],[1,`vr-test-fields`],[1,`vr-array-test-box`],[`type`,`button`,1,`vr-scenario-apply`,3,`click`],[`type`,`button`,1,`vr-scenario-del`,3,`click`],[1,`vr-test-card`,3,`is-req`,`is-dis`,`is-hid`,`is-conflict`],[1,`vr-test-card`],[1,`vr-row`,`between`,`vr-test-top`],[1,`vr-req-star`],[1,`vr-test-chips`],[`type`,`button`,`title`,`Jump to driving rule`,1,`vr-chip`,`req`,`vr-chip-btn`],[`type`,`button`,`title`,`Jump to driving rule`,1,`vr-chip`,`dis`,`vr-chip-btn`],[`type`,`button`,`title`,`Jump to driving rule`,1,`vr-chip`,`hid`,`vr-chip-btn`],[1,`vr-chip`,`conflict`],[`type`,`button`,`title`,`Create a new rule targeting this field`,1,`vr-chip`,`vr-chip-btn`,3,`click`],[1,`vr-hidden-notice`],[1,`vr-ctrl`,3,`id`,`disabled`,`value`],[1,`vr-ctrl`,3,`id`,`disabled`,`readOnly`,`type`,`value`,`placeholder`],[1,`vr-test-msg`],[1,`vr-test-warn`],[1,`vr-test-conflict`],[`type`,`button`,`title`,`Jump to driving rule`,1,`vr-chip`,`req`,`vr-chip-btn`,3,`click`],[`type`,`button`,`title`,`Jump to driving rule`,1,`vr-chip`,`dis`,`vr-chip-btn`,3,`click`],[`type`,`button`,`title`,`Jump to driving rule`,1,`vr-chip`,`hid`,`vr-chip-btn`,3,`click`],[`type`,`checkbox`,3,`change`,`id`,`disabled`,`checked`],[1,`vr-ctrl`,3,`change`,`id`,`disabled`,`value`],[1,`vr-ctrl`,3,`input`,`id`,`disabled`,`readOnly`,`type`,`value`,`placeholder`],[1,`vr-array-row-card`],[1,`vr-ctrl`,3,`disabled`,`value`],[1,`vr-ctrl`,3,`type`,`disabled`,`readOnly`,`value`],[`type`,`checkbox`,3,`change`,`disabled`,`checked`],[1,`vr-ctrl`,3,`change`,`disabled`,`value`],[1,`vr-ctrl`,3,`input`,`type`,`disabled`,`readOnly`,`value`],[1,`vr-version-diff-box`],[`type`,`button`,`title`,`Save current rules as the comparison baseline`,1,`pill-btn`,3,`click`],[`type`,`button`,`title`,`Paste older v1 rule JSON to compare`,1,`pill-btn`,3,`click`],[`type`,`button`,`title`,`Open baseline & current rule set side-by-side in Contract Diff`,1,`pill-btn`,3,`click`],[3,`class`],[1,`vr-diag-list`],[1,`vr-diag-badge`],[1,`vr-diff-copy`],[1,`vr-diag-head`],[`type`,`button`,1,`pill-btn`],[`aria-label`,`Select replacement field`,1,`vr-ctrl`,`vr-inline-select`,3,`change`,`value`]],template:function(e,i){e&1&&(Qo$1(0,`app-tool-shell`,2)(1,`div`,3)(2,`button`,4),jf(`click`,function(){return i.undo()}),Qo$1(3,`mat-icon`),GE(4,`undo`),nc(),Qo$1(5,`span`),GE(6,`Undo`),nc()(),Qo$1(7,`button`,5),jf(`click`,function(){return i.redo()}),Qo$1(8,`mat-icon`),GE(9,`redo`),nc(),Qo$1(10,`span`),GE(11,`Redo`),nc()(),Qo$1(12,`button`,6),jf(`click`,function(){return i.autoLayout()}),Qo$1(13,`mat-icon`),GE(14,`auto_awesome_mosaic`),nc(),Qo$1(15,`span`),GE(16,`Auto Layout`),nc()(),Qo$1(17,`button`,7),jf(`click`,function(){return i.centerView.set(`sql`)}),Qo$1(18,`mat-icon`),GE(19,`storage`),nc(),Qo$1(20,`span`),GE(21,`SQL DB Query`),nc()(),Qo$1(22,`button`,8),jf(`click`,function(){return i.centerView.set(`angular`)}),Qo$1(23,`mat-icon`),GE(24,`code`),nc(),Qo$1(25,`span`),GE(26,`Angular Service`),nc()()(),Qo$1(27,`div`,9)(28,`mat-card`,10)(29,`div`,11)(30,`div`,12)(31,`label`,13)(32,`span`),GE(33,`Rule Set`),nc(),Qo$1(34,`input`,14),jf(`input`,function(a){return i.updateRuleSetName(a.target.value)}),nc()(),Qo$1(35,`label`,13)(36,`span`),GE(37,`Preset`),nc(),Qo$1(38,`select`,15),jf(`change`,function(a){return i.loadPreset(a.target.value)}),cE(39,Bn,2,2,`option`,16,ie),nc()()(),Qo$1(41,`div`,12),rE(42,Pn,2,1,`span`,17),Qo$1(43,`button`,18),jf(`click`,function(){return i.openIoDrawer(`import-fields`)}),Qo$1(44,`mat-icon`),GE(45,`schema`),nc(),Qo$1(46,`span`),GE(47,`Import Fields`),nc()(),Qo$1(48,`button`,19),jf(`click`,function(){return i.openIoDrawer(`import-rules`)}),Qo$1(49,`mat-icon`),GE(50,`upload_file`),nc(),Qo$1(51,`span`),GE(52,`Import JSON`),nc()(),Qo$1(53,`button`,20),jf(`click`,function(){return i.openIoDrawer(`export-rules`)}),Qo$1(54,`mat-icon`),GE(55,`download`),nc(),Qo$1(56,`span`),GE(57,`Export JSON`),nc()(),Qo$1(58,`button`,21),jf(`click`,function(){return i.toggleFullscreen()}),Qo$1(59,`mat-icon`),GE(60),nc(),Qo$1(61,`span`),GE(62),nc()()()(),rE(63,Zn,17,3,`div`,22),nc(),Qo$1(64,`div`,23),rE(65,eo,9,4,`mat-card`,24),Qo$1(66,`mat-card`,25)(67,`div`,26)(68,`div`,12),rE(69,to,3,0,`button`,27),Qo$1(70,`div`,28)(71,`button`,29),jf(`click`,function(){return i.centerView.set(`canvas`)}),GE(72,` Canvas `),nc(),Qo$1(73,`button`,29),jf(`click`,function(){return i.centerView.set(`table`)}),GE(74),nc(),Qo$1(75,`button`,29),jf(`click`,function(){return i.centerView.set(`sql`)}),GE(76,` SQL DB `),nc(),Qo$1(77,`button`,29),jf(`click`,function(){return i.centerView.set(`angular`)}),GE(78,` Angular `),nc(),Qo$1(79,`button`,29),jf(`click`,function(){return i.centerView.set(`server`)}),GE(80,` Server & Tests `),nc()()(),Qo$1(81,`div`,30),rE(82,io,16,3),Qo$1(83,`button`,31),jf(`click`,function(){return i.inspectorCollapsed.set(!1),i.rightTab.set(`diagnostics`)}),Qo$1(84,`mat-icon`),GE(85),nc(),Qo$1(86,`span`),GE(87),nc()(),Qo$1(88,`button`,32),jf(`click`,function(){return i.inspectorCollapsed.set(!i.inspectorCollapsed())}),Qo$1(89,`mat-icon`),GE(90,`view_sidebar`),nc()()()(),rE(91,Co,1,1),rE(92,Jo,49,24)(93,ga,45,14)(94,ya,31,16,`div`,33)(95,va,23,4,`div`,33)(96,ba,23,10,`div`,33),nc(),rE(97,Hr,13,11,`mat-card`,34),nc()()()),e&2&&(Af(`hasOptions`,!1),py(2),Af(`disabled`,!i.canUndo()),py(5),Af(`disabled`,!i.canRedo()),py(20),Wf(`fullscreen`,i.isFullscreen()),py(7),Af(`value`,i.doc().name),py(4),Af(`value`,i.selectedPresetId()),py(),lE(i.presets),py(3),iE(i.copyNote()?42:-1),py(16),Af(`title`,i.isFullscreen()?`Exit Full Screen (Esc or F)`:`Expand Designer Full Screen (F)`),py(2),Xf(i.isFullscreen()?`fullscreen_exit`:`fullscreen`),py(2),Xf(i.isFullscreen()?`Exit Full Screen`:`Full Screen`),py(),iE(i.ioDrawer()!==`none`?63:-1),py(),Wf(`fields-collapsed`,i.fieldsCollapsed())(`inspector-collapsed`,i.inspectorCollapsed()),py(),iE(i.fieldsCollapsed()?-1:65),py(),Wf(`codegen-active`,i.centerView()===`sql`||i.centerView()===`angular`||i.centerView()===`server`),py(3),iE(i.fieldsCollapsed()?69:-1),py(2),Wf(`active`,i.centerView()===`canvas`),kf(`aria-selected`,i.centerView()===`canvas`),py(2),Wf(`active`,i.centerView()===`table`),kf(`aria-selected`,i.centerView()===`table`),py(),ac(` Table (`,i.tableRows().length,`) `),py(),Wf(`active`,i.centerView()===`sql`),kf(`aria-selected`,i.centerView()===`sql`),py(2),Wf(`active`,i.centerView()===`angular`),kf(`aria-selected`,i.centerView()===`angular`),py(2),Wf(`active`,i.centerView()===`server`),kf(`aria-selected`,i.centerView()===`server`),py(3),iE(i.centerView()===`canvas`?82:-1),py(),Wf(`has-warn`,i.errorOrWarningCount()>0),py(2),Xf(i.errorOrWarningCount()>0?`warning_amber`:`check_circle`),py(2),ac(``,i.errorOrWarningCount(),` Audit`),py(),Wf(`active`,!i.inspectorCollapsed()),Af(`title`,i.inspectorCollapsed()?`Show Inspector & Live Test`:`Hide Inspector panel`),kf(`aria-label`,i.inspectorCollapsed()?`Show Inspector panel`:`Hide Inspector panel`),py(3),iE(i.centerView()===`canvas`||i.centerView()===`table`?91:-1),py(),iE(i.centerView()===`canvas`?92:i.centerView()===`table`?93:i.centerView()===`sql`?94:i.centerView()===`angular`?95:96),py(5),iE(i.inspectorCollapsed()?-1:97))},dependencies:[_,I,Ue$1,Ge$1,B,dt,V],styles:[`app-validation-rules{display:block}app-validation-rules .push-right{margin-left:auto}.vr-shell{display:flex;flex-direction:column;gap:10px;font-size:var(--%NS%dt-font-xs)}.vr-shell button,.vr-shell input,.vr-shell select{font-family:var(--%NS%dt-font);font-size:var(--%NS%dt-font-xs)}.vr-shell.fullscreen{position:fixed;inset:0;z-index:900;width:100vw;height:100dvh;padding:10px 14px;box-sizing:border-box;background:var(--%NS%dt-bg);overflow:hidden}.vr-top-card{padding:8px 12px}.vr-row{display:flex;align-items:center;flex-wrap:wrap;gap:6px;min-width:0}.vr-row.between{justify-content:space-between}.vr-row.vr-top-pad{gap:10px}.vr-ctrl,.vr-inline-field input,.vr-inline-field select{min-height:28px;padding:3px 8px;border-radius:var(--%NS%dt-radius-sm);border:1px solid var(--%NS%dt-border);background:var(--%NS%dt-surface);color:var(--%NS%dt-text)}.vr-inline-field{display:inline-flex;align-items:center;gap:6px;font-weight:700;color:var(--%NS%dt-text-muted)}.vr-inline-field input,.vr-inline-field select{min-height:30px;padding:4px 10px;border-radius:var(--%NS%dt-radius-pill);background:var(--%NS%dt-surface-2)}.vr-name-input{min-width:170px}.vr-codegen-bar .vr-name-input{width:clamp(200px,26ch,290px);min-width:0;max-width:100%}.vr-preset-select{min-width:190px}.vr-copy-badge{padding:3px 10px;border-radius:var(--%NS%dt-radius-pill);border:1px solid var(--%NS%dt-success-border);background:var(--%NS%dt-success-bg);color:var(--%NS%dt-success);font-weight:700}.vr-io-drawer{margin-top:8px;border-top:1px solid var(--%NS%dt-border);padding-top:8px}.vr-io-body,.vr-rules-english-list,.vr-test-fields,.vr-diag-list,.vr-field-ctrl,.vr-diff-copy,.vr-array-test-box{display:flex;flex-direction:column;gap:7px;min-width:0}.vr-inspector-box,.vr-version-diff-box,.vr-test-card,.vr-diag-card,.vr-array-row-card,.vr-english-item{display:flex;flex-direction:column;gap:7px;min-width:0;padding:9px 10px;border-radius:var(--%NS%dt-radius-md);border:1px solid var(--%NS%dt-border);background:var(--%NS%dt-surface-2)}.vr-canvas-empty{position:absolute;inset:0;margin:auto;width:fit-content;height:fit-content;max-width:340px;border-style:dashed;text-align:center;z-index:2}.vr-array-row-card{padding:8px;border-radius:var(--%NS%dt-radius-sm);background:var(--%NS%dt-surface);gap:6px}.vr-array-test-box{padding:9px 10px;border-radius:var(--%NS%dt-radius-md);border:1px dashed var(--%NS%dt-accent-border);background:var(--%NS%dt-surface-header);gap:8px}.vr-error-bar,.vr-test-summary-errs{display:flex;flex-direction:column;gap:3px;padding:7px 9px;border-radius:var(--%NS%dt-radius-sm);border:1px solid var(--%NS%dt-error-border);background:var(--%NS%dt-error-bg);color:var(--%NS%dt-error);font-weight:600}.vr-workspace{--%NS%vr-l: 236px;--%NS%vr-r: 316px;display:grid;grid-template-columns:var(--%NS%vr-l) minmax(0,1fr) var(--%NS%vr-r);gap:10px;align-items:stretch}.vr-workspace.fields-collapsed{grid-template-columns:minmax(0,1fr) var(--%NS%vr-r)}.vr-workspace.inspector-collapsed{grid-template-columns:var(--%NS%vr-l) minmax(0,1fr)}.vr-workspace.fields-collapsed.inspector-collapsed{grid-template-columns:minmax(0,1fr)}.fullscreen .vr-workspace{flex:1;min-height:0}@media(max-width:1420px){.vr-workspace{--%NS%vr-l: 212px;--%NS%vr-r: 288px}}@media(max-width:1120px){.vr-workspace{grid-template-columns:var(--%NS%vr-l) minmax(0,1fr)}.vr-workspace.fields-collapsed{grid-template-columns:minmax(0,1fr)}}@media(max-width:820px){.vr-workspace{grid-template-columns:minmax(0,1fr)!important}}.vr-fields-card,.vr-center-card,.vr-right-card{display:flex;flex-direction:column;min-width:0;height:clamp(560px,100dvh - 210px,840px)}.vr-fields-card.codegen-active,.vr-center-card.codegen-active,.vr-right-card.codegen-active{height:auto;min-height:clamp(560px,100dvh - 210px,840px)}.fullscreen .vr-fields-card,.fullscreen .vr-center-card,.fullscreen .vr-right-card{height:100%;min-height:0}@media(max-width:820px){.vr-fields-card,.vr-center-card,.vr-right-card{height:auto;max-height:none}}.vr-panel-head,.vr-center-head,.vr-right-head,.vr-io-head{flex:none;height:auto;min-height:44px;justify-content:space-between;gap:8px}.vr-center-head:before,.vr-right-head:before{display:none}.vr-mini-btn,.vr-edge-del,.vr-node-del{display:inline-flex;align-items:center;justify-content:center;padding:0;cursor:pointer}.vr-mini-btn{width:28px;height:28px;overflow:hidden;border-radius:var(--%NS%dt-radius-xs);border:1px solid var(--%NS%dt-border);background:var(--%NS%dt-surface-2);color:var(--%NS%dt-text);cursor:pointer}.vr-mini-btn.active{border-color:var(--%NS%dt-accent);background:var(--%NS%dt-accent-soft);color:var(--%NS%dt-accent-text)}.vr-mini-btn mat-icon{font-size:16px;width:16px;height:16px}.vr-zoom-pct{min-width:40px;text-align:center;font-weight:700;color:var(--%NS%dt-text-muted)}.vr-warn-pill.has-warn{border-color:var(--%NS%dt-warning-border);background:var(--%NS%dt-warning-bg);color:var(--%NS%dt-warning)}.vr-canvas-palette,.vr-table-toolbar,.vr-codegen-bar{flex:none;display:flex;align-items:center;flex-wrap:wrap;gap:6px;padding:7px 10px;border-bottom:1px solid var(--%NS%dt-border);background:var(--%NS%dt-surface)}.vr-add-chip,.vr-table-btn,.vr-port,.vr-choice-chip{display:inline-flex;align-items:center;gap:4px;min-height:26px;padding:2px 10px;border-radius:var(--%NS%dt-radius-pill);border:1px solid var(--%NS%dt-border);background:var(--%NS%dt-surface-2);color:var(--%NS%dt-text);font-weight:600;cursor:pointer}.vr-add-chip mat-icon,.vr-table-btn mat-icon{font-size:14px;width:14px;height:14px}.vr-add-chip.quick,.vr-table-btn.quick{border-color:var(--%NS%dt-accent);background:var(--%NS%dt-accent-soft);color:var(--%NS%dt-accent-text);font-weight:700}.vr-add-chip.quick.active,.vr-table-btn.quick.active{background:var(--%NS%dt-accent);color:var(--%NS%dt-surface)}.vr-add-chip.cond:hover,.vr-add-chip:hover,.vr-table-btn.cond:hover,.vr-table-btn:hover{border-color:var(--%NS%dt-accent);background:var(--%NS%dt-accent-soft);color:var(--%NS%dt-accent-text)}.vr-add-chip.grp:hover,.vr-table-btn.grp:hover{border-color:var(--%NS%dt-border-strong);background:var(--%NS%dt-surface-header)}.vr-add-chip.eff:hover,.vr-table-btn.eff:hover{border-color:var(--%NS%dt-warning-border);background:var(--%NS%dt-warning-bg);color:var(--%NS%dt-warning)}.vr-add-chip.tgt:hover,.vr-table-btn.tgt:hover{border-color:var(--%NS%dt-success-border);background:var(--%NS%dt-success-bg);color:var(--%NS%dt-success)}.vr-jump-select{max-width:175px;min-height:26px;border-radius:var(--%NS%dt-radius-pill);background:var(--%NS%dt-surface-2)}.vr-canvas-tip{margin-left:auto;color:var(--%NS%dt-text-muted)}.vr-io-body{padding-top:8px}.vr-field-ctrl{gap:4px;font-weight:600;color:var(--%NS%dt-text-muted)}.vr-wire-alert mat-icon,.vr-inspector-title mat-icon{font-size:16px;width:16px;height:16px}.vr-wire-alert{display:flex;align-items:center;gap:6px;padding:6px 12px;background:var(--%NS%dt-warning-bg);border-bottom:1px solid var(--%NS%dt-warning-border);color:var(--%NS%dt-warning);font-weight:600}.vr-canvas-viewport{position:relative;flex:1 1 0%;min-height:280px;overflow:hidden;cursor:grab;-webkit-user-select:none;user-select:none;touch-action:none;background-color:var(--%NS%dt-surface-2);background-image:radial-gradient(var(--%NS%dt-border-strong) 1px,transparent 1px);background-size:20px 20px}.vr-canvas-viewport:active{cursor:grabbing}.vr-canvas-stage{position:relative;transform-origin:0 0;will-change:transform}.vr-svg-layer{position:absolute;inset:0;pointer-events:none;overflow:visible}.vr-wire{fill:none;stroke:var(--%NS%dt-border-strong);stroke-width:2.5px;pointer-events:stroke;cursor:pointer}.vr-wire.active{stroke:var(--%NS%dt-success);stroke-width:3px}.vr-wire.error{stroke:var(--%NS%dt-error);stroke-dasharray:5 3}.vr-wire.muted{stroke:var(--%NS%dt-border-strong);stroke-dasharray:4 4;opacity:.45}.vr-wire.chain-hit{stroke:var(--%NS%dt-accent);stroke-width:3.5px;opacity:1}.vr-wire.preview{stroke:var(--%NS%dt-accent);stroke-dasharray:6 4;pointer-events:none}.vr-wire:hover{stroke:var(--%NS%dt-error);stroke-width:3.5px}.vr-edge-del,.vr-node-del{width:20px;height:20px;color:var(--%NS%dt-text-muted)}.vr-edge-del mat-icon,.vr-node-del mat-icon{font-size:13px;width:13px;height:13px}.vr-edge-del:hover,.vr-node-del:hover{border-color:var(--%NS%dt-error-border);background:var(--%NS%dt-error-bg);color:var(--%NS%dt-error)}.vr-edge-del{position:absolute;border-radius:var(--%NS%dt-radius-pill);border:1px solid var(--%NS%dt-border-strong);background:var(--%NS%dt-surface);opacity:.8}.vr-edge-del:hover{opacity:1}.vr-node-del{border:0;border-radius:var(--%NS%dt-radius-xs);background:transparent}.vr-node{position:absolute;border-radius:var(--%NS%dt-radius-md);border:1px solid var(--%NS%dt-border-strong);background:var(--%NS%dt-surface);color:var(--%NS%dt-text);box-shadow:var(--%NS%dt-shadow-card);cursor:grab}.vr-node.kind-condition{border-left:4px solid var(--%NS%dt-accent)}.vr-node.kind-group{border-left:4px solid var(--%NS%dt-diagram-uq-fg)}.vr-node.kind-effect{border-left:4px solid var(--%NS%dt-warning)}.vr-node.kind-target{border-left:4px solid var(--%NS%dt-success)}.vr-node:active{cursor:grabbing}.vr-node.selected{border-color:var(--%NS%dt-accent);box-shadow:0 0 0 2px var(--%NS%dt-focus-ring)}.vr-node.chain-hit{border-color:var(--%NS%dt-accent-border);box-shadow:0 0 0 1px var(--%NS%dt-accent)}.vr-node.state-true{border-top:3px solid var(--%NS%dt-success)}.vr-node.state-false{border-top:3px solid var(--%NS%dt-border-strong)}.vr-node.state-error{border-top:3px solid var(--%NS%dt-error)}.vr-node.state-muted{opacity:.58;border-style:dashed}.vr-node.wire-ready{border-color:var(--%NS%dt-accent)}.vr-node-head,.vr-node-sub-row,.vr-node-ports,.vr-inspector-title,.vr-diag-head{display:flex;align-items:center;gap:6px}.vr-node-head{gap:5px;padding:7px 8px;background:var(--%NS%dt-surface-header);border-bottom:1px solid var(--%NS%dt-border);border-radius:var(--%NS%dt-radius-md) var(--%NS%dt-radius-md) 0 0}.vr-node-ico{font-size:15px;width:15px;height:15px;color:var(--%NS%dt-accent-text);flex:none}.vr-node-title,.vr-node-sub{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.vr-node-title{font-weight:700}.vr-state-badge,.vr-live-pill,.vr-chip,.vr-diag-badge{display:inline-flex;align-items:center;padding:1px 7px;border-radius:var(--%NS%dt-radius-pill);font-weight:700;border:1px solid var(--%NS%dt-border);background:var(--%NS%dt-surface-2);color:var(--%NS%dt-text-muted);flex:none}.vr-state-badge.true,.vr-live-pill.on{border-color:var(--%NS%dt-success-border);background:var(--%NS%dt-success-bg);color:var(--%NS%dt-success)}.vr-live-pill.err{border-color:var(--%NS%dt-error-border);background:var(--%NS%dt-error-bg);color:var(--%NS%dt-error)}.vr-state-badge.muted{border-style:dashed;background:var(--%NS%dt-surface)}.vr-port{gap:5px;padding:2px 8px}.vr-port.ready,.vr-port.wiring{border-color:var(--%NS%dt-accent);background:var(--%NS%dt-accent-soft);color:var(--%NS%dt-accent-text)}.vr-port-dot{width:8px;height:8px;border-radius:var(--%NS%dt-radius-pill);background:var(--%NS%dt-accent)}.vr-codegen-pane{flex:1;min-height:0;display:flex;flex-direction:column}.vr-codegen-editor{flex:1;min-height:280px;overflow:hidden;padding:8px 10px;box-sizing:border-box}.vr-right-body{flex:1;min-height:0;overflow-y:auto;padding:var(--%NS%dt-space-3);display:flex;flex-direction:column;gap:12px}.vr-inspector-title{font-size:var(--%NS%dt-font-sm);font-weight:700}.vr-inspector-title mat-icon{color:var(--%NS%dt-accent-text)}.vr-quick-target-row select{flex:1;min-width:0}.vr-node-sub-row{justify-content:space-between;padding:6px 8px 2px 9px}.vr-node-sub{font-family:var(--%NS%dt-code-font);color:var(--%NS%dt-text-muted)}.vr-node-prio-chip{flex:none;padding:1px 6px;border-radius:var(--%NS%dt-radius-pill);border:1px solid var(--%NS%dt-border);background:var(--%NS%dt-surface-2);color:var(--%NS%dt-text-muted);font-family:var(--%NS%dt-code-font);font-weight:700;cursor:pointer}.vr-node-prio-chip.muted{text-decoration:line-through;border-style:dashed}.vr-node-prio-chip:hover{border-color:var(--%NS%dt-accent);color:var(--%NS%dt-accent-text)}.vr-node-ports{justify-content:space-between;padding:6px 8px 8px;gap:8px}.vr-kind-pill,.vr-muted-note,.vr-muted-meta,.vr-q-word{color:var(--%NS%dt-text-muted)}.vr-kind-pill,.vr-q-word{font-weight:600}.vr-choice-chip{background:var(--%NS%dt-surface)}.vr-choice-chip.active{border-color:var(--%NS%dt-accent);background:var(--%NS%dt-accent-soft);color:var(--%NS%dt-accent-text)}.vr-check-row{display:inline-flex;align-items:center;gap:8px;cursor:pointer}
`],encapsulation:2})};export{Oi as ValidationRulesTool};