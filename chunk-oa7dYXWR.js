import{a as y,i as x,n as N,r as h,t as D}from"./chunk-DuaX_ZfR.js";import{t as E}from"./chunk-BYWcM_xj.js";import{_ as re,d as fe,f as he$1,g as pe,l as de$1,o as P,r as H,s as Y}from"./chunk-D3UXh9UD.js";import{d as st$1}from"./chunk-DLEnM0SB.js";import"./chunk-CmkDl6K1.js";import{n as g,r as p,t as c}from"./chunk-BVbeRR-X.js";import"./chunk-C09FJn09.js";import{t as V}from"./chunk-vpD55OV9.js";import{t as r}from"./chunk-BM-IeVB4.js";import{t as B}from"./chunk-Vx_jSPLD.js";import{$t as nc,A as np,B as Bf,Cn as k,Ct as ZE,En as d,Et as ac,F as ts,Ft as iE,Gt as km,H as DI,Ht as jl,I as $n$1,J as GE,Kt as lE,L as Af,Mt as ep,Nt as gE,Ot as cE,P as tp,Q as IR,U as DR,V as DE,Vt as jf,Wt as kf,Xt as mE,Y as Gf,Yt as le$1,an as py,bn as wE,bt as Xf,c as f,d as r$1,et as KE,g as Gt,h as Ge$1,ln as rp,lt as Qo$1,mn as sp,on as rE,ot as Of,pt as Sl,rn as op,rt as Nl,tt as Lv,un as sE,ut as RE,v as Ue,vt as Wf,wn as l,wt as aE,xt as YE,yn as w}from"./main-OJUMCTUD.js";import{n as _,t as I$1}from"./chunk-Dy2P-kBK.js";function oe(n){return(n.includes(`.`)&&n.split(`.`).pop()||n).replace(/([a-z])([A-Z])/g,`$1 $2`).replace(/[_-]+/g,` `).replace(/^\w/,e=>e.toUpperCase())}function ct(n,t){if(!(n===void 0||n===``)){if(t===`boolean`)return n===`true`;if(t===`number`||t===`integer`||t===`decimal`){let e=Number(n);return Number.isFinite(e)?e:void 0}return n}}function Zt(n){return n?n.defaultValue!==void 0?n.defaultValue:n.type===`boolean`?!1:n.type===`number`||n.type===`integer`||n.type===`decimal`?0:n.type===`enum`?n.enumValues?.[0]??``:n.type===`date`?`2026-01-15`:n.type===`datetime`?`2026-01-15T10:30:00Z`:n.type===`time`?`10:30`:n.type===`guid`?``:n.type===`array`?[]:n.type===`object`?{}:``:``}function te(n){let t={};for(let e of n)t[e.id]=Zt(e);return t}function wi(n,t){let e=t.split(`.`),i=n;for(let o of e){if(!i||typeof i!=`object`||!(o in i))return;i=i[o]}return i}function ei(n){let t=[],e=(i,o)=>{let r=o?`${o}.${i.name}`:i.name;if(i.type===`object`&&i.children.length>0){for(let s of i.children)e(s,i.id===n.root.id?``:r);return}let a=`string`,c=(i.format||``).toLowerCase();i.enumValues&&i.enumValues.length>0?a=`enum`:i.type===`boolean`?a=`boolean`:i.type===`integer`?a=`integer`:i.type===`number`?a=c===`decimal`?`decimal`:`number`:i.type===`array`?a=`array`:i.type===`object`?a=`object`:c===`date-time`||c===`datetime`?a=`datetime`:c===`time`?a=`time`:c===`uuid`||c===`guid`?a=`guid`:c===`date`&&(a=`date`),t.push({id:r,name:r,label:oe(i.name),type:a,format:i.format||void 0,required:i.required,enumValues:i.enumValues?.length?[...i.enumValues]:void 0,defaultValue:ct(i.defaultValue,a),description:i.description})};return e(n.root,``),t}function Ve(n){let e=ei(re(n).doc);if(e.length===0)throw new Error(`No leaf properties found to turn into form fields.`);let i=te(e);try{let o=JSON.parse(n);if(o&&typeof o==`object`&&!Array.isArray(o)&&!(`properties`in o)&&!(`$schema`in o))for(let r of e){let a=wi(o,r.id);a!==void 0&&(i[r.id]=a)}}catch{}return{fields:e,testValues:i}}function Ii(n){if(n.enumValues&&n.enumValues.length>0)return`enum`;if(n.isArray)return`array`;let t=(n.type||``).toUpperCase();return/BOOL|^BIT$/.test(t)?`boolean`:/\b(?:BIGINT|SMALLINT|TINYINT|INTEGER|INT|SERIAL|BIGSERIAL)\b/.test(t)?`integer`:/\b(?:DECIMAL|NUMERIC|MONEY|FLOAT|DOUBLE|REAL|NUMBER)\b/.test(t)?`number`:/\b(?:DATETIME|DATETIME2|DATETIMEOFFSET|TIMESTAMP|TIMESTAMPTZ)\b/.test(t)?`datetime`:/\bTIME\b/.test(t)?`time`:/\bDATE\b/.test(t)?`date`:/\b(?:UNIQUEIDENTIFIER|UUID|GUID)\b/.test(t)?`guid`:/\b(?:JSON|JSONB)\b/.test(t)?`object`:`string`}function Fi(n,t){if(n===void 0||n===``)return;let e=n.trim().replace(/^['"]|['"]$/g,``);if(!/^(NULL|NOW\(\)|CURRENT_TIMESTAMP|GETDATE\(\)|SYSUTCDATETIME\(\))$/i.test(e))return ct(e,t)}function ie(n,t,e=`{`,i=`}`){if(t<0||n[t]!==e)return null;let o=0,r=null,a=!1,c=!1;for(let s=t;s<n.length;s++){let u=n[s],g=n[s+1]??``;if(a){u===`
`&&(a=!1);continue}if(c){u===`*`&&g===`/`&&(c=!1,s++);continue}if(r){if(u===`\\`){s++;continue}u===r&&(r=null);continue}if(u===`/`&&g===`/`){a=!0,s++;continue}if(u===`/`&&g===`*`){c=!0,s++;continue}if(u===`"`||u===`'`||u==="`"){r=u;continue}if(u===e)o++;else if(u===i&&(o--,o===0))return{body:n.slice(t+1,s),endIdx:s}}return null}function Le(n,t,e=!1){let i=[],o=0,r=0,a=0,c=0,s=null,u=!1,g=!1,v=0;for(let y=0;y<n.length;y++){let V=n[y],k=n[y+1]??``;if(u){V===`
`&&(u=!1,t.includes(`
`)&&o===0&&r===0&&a===0&&c===0&&(i.push(n.slice(v,y)),v=y+1));continue}if(g){V===`*`&&k===`/`&&(g=!1,y++);continue}if(s){if(V===`\\`){y++;continue}V===s&&(s=null);continue}if(V===`/`&&k===`/`){u=!0,y++;continue}if(V===`/`&&k===`*`){g=!0,y++;continue}if(V===`"`||V===`'`||V==="`"){s=V;continue}if(V===`{`)o++;else if(V===`}`){if(e&&o===0)break;o=Math.max(0,o-1)}else V===`[`?r++:V===`]`?r=Math.max(0,r-1):V===`(`?a++:V===`)`?a=Math.max(0,a-1):V===`<`?c++:V===`>`&&n[y-1]!==`=`&&(c=Math.max(0,c-1));o===0&&r===0&&a===0&&c===0&&t.includes(V)&&(i.push(n.slice(v,y)),v=y+1)}let _=n.slice(v);return _.trim()&&i.push(_),i}function se(n){let t=[],e=``,i=null;for(let o=0;o<n.length;o++){let r=n[o],a=n[o+1]??``;if(i){if(r===`\\`){e+=r+a,o++;continue}r===i&&(i=null),e+=r;continue}if(r===`"`||r===`'`||r==="`"){i=r,e+=r;continue}if(r===`/`&&a===`/`){let c=n.indexOf(`
`,o+2),s=c===-1?n.length:c,u=n.slice(o+2,s).trim();u&&t.push(u),o=s-1;continue}if(r===`/`&&a===`*`){let c=n.indexOf(`*/`,o+2),s=c===-1?n.length:c,u=n.slice(o+2,s).replace(/^\s*\*\s?/gm,``).trim();u&&t.push(u),o=c===-1?n.length:c+1;continue}e+=r}return{clean:e.trim(),comment:t.length?t.join(` `).trim():void 0}}function lt(n){let t=Le(n,[`|`]).map(o=>o.trim()).filter(Boolean),e=!1,i=[];for(let o of t)/^(null|undefined|None|nil|void)$/i.test(o)?e=!0:i.push(o);return{parts:i,nullable:e}}function st(n){let t=n.trim().replace(/!+$/,``),e=!1,i=!1;t.endsWith(`?`)&&(i=!0,t=t.slice(0,-1).trim()),t.startsWith(`readonly `)&&(t=t.slice(9).trim());let o=/^(?:Nullable|Optional|std::optional)<\s*(.+)\s*>$/i.exec(t);if(o&&(i=!0,t=o[1].trim()),t.startsWith(`*`)&&(i=!0,t=t.slice(1).trim()),t.endsWith(`[]`))e=!0,t=t.slice(0,-2).trim();else if(t.startsWith(`[]`)&&t.length>2)e=!0,t=t.slice(2).trim();else if(t.startsWith(`[`)&&t.endsWith(`]`))e=!0,t=t.slice(1,-1).trim().replace(/!+$/,``);else{let r=/^(?:Array|ReadonlyArray|List|IList|IEnumerable|ICollection|IReadOnlyList|IReadOnlyCollection|HashSet|Set|Collection)\s*<\s*(.+)\s*>$/i.exec(t),a=/^(?:list|Sequence|Iterable|FrozenSet|set)\s*\[\s*(.+)\s*\]$/i.exec(t);r?(e=!0,t=r[1].trim()):a&&(e=!0,t=a[1].trim())}return t.startsWith(`(`)&&t.endsWith(`)`)&&(t=t.slice(1,-1).trim()),t=t.replace(/!+$/,``),t.endsWith(`?`)&&(i=!0,t=t.slice(0,-1).trim()),{elementType:t,isArray:e,isNullableWrapper:i}}function ti(n){let e=n.trim().replace(/^.*\./,``).toLowerCase();return/^(bool|boolean)$/.test(e)?`boolean`:/^(int|int16|int32|int64|integer|long|short|byte|sbyte|uint|uint32|uint64|ulong|ushort|bigint|biginteger|smallint)$/.test(e)?`integer`:/^(number|float|float32|float64|double|decimal|bigdecimal|numeric)$/.test(e)?`number`:/^(datetime|datetimeoffset|localdatetime|offsetdatetime|zoneddatetime|instant|timestamp|timestamptz)$/.test(e)?`datetime`:/^(time|timeonly|localtime)$/.test(e)?`time`:/^(date|dateonly|localdate)$/.test(e)?`date`:/^(uuid|guid)$/.test(e)?`guid`:/^(object|record|dict|map)$/.test(e)?`object`:`string`}function Ai(n,t){if(t)return t;let e=n.toLowerCase();if(e.includes(`email`))return`email`;if(/(website|avatar|homepage|callback|redirect).*url|\burl\b/.test(e))return`url`}function ut(n){if(n.length<2)return;let t=[];for(let e of n){let i=/^(['"])(.*)\1$/.exec(e.trim());if(!i)return;t.push(i[2])}return t}function Ae(n,t,e,i,o,r){return{id:n,name:n,label:oe(t),type:i,format:Ai(t,i===`date`?`date`:e.formatHint),required:!e.optional&&!e.nullable,enumValues:o?.length?[...o]:void 0,defaultValue:ct(e.defaultValue,i),description:r??e.description}}function le(n){let t=Array.from(n.values()).filter(s=>s.kind===`object`&&s.props.length>0);if(t.length===0)throw new Error(`No properties or fields found in the pasted class or interface.`);let e=/* @__PURE__ */ new Set;for(let s of t)for(let u of s.props){let{parts:g}=lt(u.rawType);for(let v of g){let{elementType:_}=st(v);_&&_!==s.name&&n.has(_)&&e.add(_)}}let i=t.find(s=>s.name===`Root`)??t.find(s=>!e.has(s.name))??t[0],o=[],r=/* @__PURE__ */ new Set,a=s=>{r.has(s.id)||(r.add(s.id),o.push(s))},c=(s,u,g,v)=>{for(let _ of s.props){let y=u?`${u}.${_.name}`:_.name,{parts:V,nullable:k$1}=lt(_.rawType),x=_.enumValues??ut(V),S=st(V[0]??_.rawType),b=_.nullable||k$1||S.isNullableWrapper,R=l(k({},_),{nullable:b});if(x&&x.length>0){a(Ae(y,_.name,R,`enum`,x));continue}let A=!!(_.isArray||S.isArray),U=n.get(S.elementType);if(U?.kind===`enum`){a(Ae(y,_.name,R,A?`array`:`enum`,A?void 0:U.enumValues,A?`${S.elementType}[]`:_.description));continue}if(U?.kind===`object`&&U.props.length>0&&!g.has(U.name)&&v<3){let F=new Set(g);F.add(U.name),A?(a(Ae(y,_.name,R,`array`,void 0,_.description??`${S.elementType}[]`)),c(U,`${y}[*]`,F,v+1)):c(U,y,F,v+1);continue}if(A){a(Ae(y,_.name,R,`array`,void 0,_.description??_.rawType.trim()));continue}let O=ti(S.elementType);a(Ae(y,_.name,R,O))}};if(c(i,``,/* @__PURE__ */ new Set([i.name]),0),o.length===0)throw new Error(`Could not extract any fields from the pasted model.`);return o}function dt(n,t,e){let i=[],o=Le(n,[`;`,`,`,`
`]);for(let r of o){let{clean:a,comment:c}=se(r);if(!a||/^(?:index\s*:|\[.*\]:)/.test(a)||/^[A-Za-z_$][\w$]*\s*(?:<[^>]+>)?\s*\([^)]*\)\s*(?::|\{)/.test(a))continue;let s=a.replace(/(?:@\w+(?:\([^)]*\))?\s*)+/g,``).replace(/^(?:public|private|protected|readonly|override|static|declare|abstract)\s+/g,``).trim(),u=/^([A-Za-z_$][\w$]*|['"][^'"]+['"])\s*(\?)?\s*(?:!)?\s*:\s*([\s\S]+)$/.exec(s);if(!u)continue;let g=u[1].replace(/^['"]|['"]$/g,``),v=!!u[2],_=u[3].trim(),y,V=Li(_);if(V!==-1&&_[V+1]!==`>`&&(y=_.slice(V+1).trim(),_=_.slice(0,V).trim()),_.startsWith(`{`)&&_.endsWith(`}`)){let x=`${e}_${g}`,T=dt(_.slice(1,-1),t,x);T.length>0&&(t.set(x,{kind:`object`,name:x,props:T}),_=x)}let k=/@IsEmail\b/i.test(a)?`email`:/@IsUrl\b/i.test(a)?`url`:void 0;i.push({name:g,rawType:_,optional:v,nullable:!1,defaultValue:y?.replace(/^['"]|['"]$/g,``),description:c,formatHint:k})}return i}function Li(n){let t=0,e=null;for(let i=0;i<n.length;i++){let o=n[i];if(e){if(o===`\\`){i++;continue}o===e&&(e=null);continue}if(o===`"`||o===`'`||o==="`"){e=o;continue}if(o===`{`||o===`(`||o===`[`||o===`<`)t++;else if(o===`}`||o===`)`||o===`]`||o===`>`&&n[i-1]!==`=`)t=Math.max(0,t-1);else if(o===`=`&&n[i+1]!==`>`&&t===0)return i}return-1}function Di(n){let t=/* @__PURE__ */ new Map,e=/\b(?:export\s+)?(?:const\s+)?enum\s+([A-Za-z_$][\w$]*)\s*\{/g,i;for(;(i=e.exec(n))!==null;){let s=ie(n,i.index+i[0].length-1);if(!s)continue;let u=s.body.split(`,`).map(g=>se(g).clean).filter(Boolean).map(g=>{let v=g.indexOf(`=`);return(v!==-1?g.slice(v+1):g).trim().replace(/^['"]|['"]$/g,``)}).filter(Boolean);u.length&&t.set(i[1],{kind:`enum`,name:i[1],props:[],enumValues:u})}let o=/\b(?:export\s+)?type\s+([A-Za-z_$][\w$]*)\s*(?:<[^>]+>)?\s*=\s*([^;{}\n]+)/g,r;for(;(r=o.exec(n))!==null;){let u=ut(Le(r[2],[`|`]).map(g=>g.trim()).filter(Boolean));u&&t.set(r[1],{kind:`enum`,name:r[1],props:[],enumValues:u})}let a=/\b(?:export\s+)?(?:abstract\s+)?(?:declare\s+)?(?:interface|class|type)\s+([A-Za-z_$][\w$]*)(?:\s*<[^>]+>)?(?:\s+extends\s+[^{=]+|\s+implements\s+[^{]+|\s*=\s*)?\s*\{/g,c;for(;(c=a.exec(n))!==null;){let s=c[1],g=ie(n,c.index+c[0].length-1);if(!g)continue;let v=dt(g.body,t,s),_=/\bconstructor\s*\(/.exec(g.body);if(_){let y=_.index+_[0].length-1,V=ie(g.body,y,`(`,`)`);if(V){let k=dt(V.body,t,s);for(let x of k)v.some(T=>T.name===x.name)||v.push(x)}}v.length>0&&t.set(s,{kind:`object`,name:s,props:v}),a.lastIndex=g.endIdx+1}return t}function Yt(n){let t=/* @__PURE__ */ new Map,e=/\b(?:public|internal|private|protected)?\s*enum\s+([A-Za-z_]\w*)\s*(?::\s*\w+\s*)?\{/g,i;for(;(i=e.exec(n))!==null;){let s=ie(n,i.index+i[0].length-1);if(!s)continue;let u=s.body.split(`,`).map(g=>se(g).clean.split(`=`)[0].trim()).filter(Boolean);u.length&&t.set(i[1],{kind:`enum`,name:i[1],props:[],enumValues:u})}let o=/\b(?:public|internal|private|protected)?\s*(?:sealed\s+|partial\s+|readonly\s+)?(?:record(?:\s+struct|\s+class)?|class)\s+([A-Za-z_]\w*)(?:<[^>]+>)?\s*\(/g,r;for(;(r=o.exec(n))!==null;){let u=ie(n,r.index+r[0].length-1,`(`,`)`);if(!u)continue;let g=ii(u.body);g.length>0&&t.set(r[1],{kind:`object`,name:r[1],props:g})}let a=/\b(?:public|internal|private|protected|file)?\s*(?:sealed\s+|abstract\s+|partial\s+|static\s+|readonly\s+)*(?:class|record(?:\s+struct|\s+class)?|struct)\s+([A-Za-z_]\w*)(?:<[^>]+>)?(?:\s*:\s*[^{]+)?\s*\{/g,c;for(;(c=a.exec(n))!==null;){let s=c[1],u=ie(n,c.index+c[0].length-1);if(!u)continue;let g=t.get(s)?.props??[],v=$i(u.body),_=[...g];for(let y of v)_.some(V=>V.name===y.name)||_.push(y);_.length>0&&t.set(s,{kind:`object`,name:s,props:_}),a.lastIndex=u.endIdx+1}return t}function $i(n){let t=[],e=n.replace(/\r\n?/g,`
`).split(`
`),i=[];for(let o of e){let{clean:r,comment:a}=se(o);if(!r)continue;let c=r;for(;c.startsWith(`[`);){let g=c.indexOf(`]`);if(g===-1)break;i.push(c.slice(1,g)),c=c.slice(g+1).trim()}if(!c)continue;if(c.split(`=`)[0].includes(`(`)||/^(?:return|if|for|while|switch|get|set)\b/.test(c)){i=[];continue}let u=/^(?:(?:public|internal|private|protected|required|virtual|override|readonly|new|static)\s+)*([A-Za-z_][A-Za-z0-9_<>\[\]?,.\s]*?)\s+([A-Za-z_]\w*)\s*(?:\{[^}]*\}(?:\s*=\s*([^;]+);)?|\s*(?:=\s*([^;]+))?;)/.exec(c);if(u){let g=u[1].trim(),v=u[2],_=i.join(` `),V=!(/\bRequired\b/.test(_)||/\brequired\b/.test(c.split(g)[0]??``))&&g.endsWith(`?`),k=/JsonPropertyName\s*\(\s*"([^"]+)"/.exec(_)?.[1],x=(u[3]??u[4])?.trim(),T=x&&!/^(string\.Empty|new\b|default\b|null\b)/i.test(x)?x.replace(/^['"]|['"]$/g,``).replace(/[mfdsul]+$/i,``):void 0;t.push({name:k??v,rawType:g,optional:!1,nullable:V,defaultValue:T,description:a,formatHint:/\bEmailAddress\b/.test(_)?`email`:/\bUrl\b/.test(_)?`url`:void 0})}i=[]}return t}function ii(n){let t=[],e=Le(n,[`,`]);for(let i of e){let{clean:o,comment:r}=se(i);if(!o)continue;let c=o.replace(/\[[^\]]+\]\s*/g,``).replace(/(?:@\w+(?:\([^)]*\))?\s*)+/g,``).replace(/^(?:val|var|readonly)\s+/,``).trim().split(`=`),s=c[0].trim(),u=c[1]?.trim().replace(/^['"]|['"]$/g,``),g=/^([A-Za-z_][A-Za-z0-9_<>\[\]?,.\s]*?)\s+([A-Za-z_]\w*)$/.exec(s);if(!g)continue;let v=g[1].trim(),_=v.endsWith(`?`)||/@Nullable\b/.test(o),y=/@Email\b|EmailAddress/i.test(o)?`email`:void 0;t.push({name:g[2],rawType:v,optional:!1,nullable:_,defaultValue:u,description:r,formatHint:y})}return t}function Xt(n){let t=/* @__PURE__ */ new Map,e=/\b(?:public|protected|private)?\s*enum\s+([A-Za-z_]\w*)\s*\{/g,i;for(;(i=e.exec(n))!==null;){let s=ie(n,i.index+i[0].length-1);if(!s)continue;let g=(s.body.split(`;`)[0]??``).split(`,`).map(v=>se(v).clean.split(`(`)[0].trim()).filter(Boolean);g.length&&t.set(i[1],{kind:`enum`,name:i[1],props:[],enumValues:g})}let o=/\b(?:public|protected|private)?\s*record\s+([A-Za-z_]\w*)(?:<[^>]+>)?\s*\(/g,r;for(;(r=o.exec(n))!==null;){let u=ie(n,r.index+r[0].length-1,`(`,`)`);if(!u)continue;let g=ii(u.body);g.length>0&&t.set(r[1],{kind:`object`,name:r[1],props:g})}let a=/\b(?:public|protected|private)?\s*(?:static\s+|final\s+|abstract\s+)*(?:class|interface|record)\s+([A-Za-z_]\w*)(?:<[^>]+>)?(?:\s*\([^)]*\))?(?:\s+(?:extends|implements)\s+[^{]+)?\s*\{/g,c;for(;(c=a.exec(n))!==null;){let s=c[1],u=ie(n,c.index+c[0].length-1);if(!u)continue;let g=t.get(s)?.props??[],v=Mi(u.body),_=[...g];for(let y of v)_.some(V=>V.name===y.name)||_.push(y);_.length>0&&t.set(s,{kind:`object`,name:s,props:_}),a.lastIndex=u.endIdx+1}return t}function Mi(n){let t=[],e=n.replace(/\r\n?/g,`
`).split(`
`),i=[];for(let o of e){let{clean:r,comment:a}=se(o);if(!r)continue;let c=r;for(;c.startsWith(`@`);){let g=/^@([A-Za-z_]\w*(?:\s*\([^)]*\))?)\s*/.exec(c);if(!g)break;i.push(g[1]),c=c.slice(g[0].length).trim()}if(!c)continue;if(/\b(?:class|interface|enum|record)\b/.test(c)){i=[];continue}if(c.split(`=`)[0].includes(`(`)||c.startsWith(`{`)||c.startsWith(`}`)){i=[];continue}let u=/^(?:(?:private|protected|public|static|final|transient|volatile)\s+)*([A-Za-z_][A-Za-z0-9_<>\[\],.\s?]*?)\s+([A-Za-z_]\w*)\s*(?:=\s*([^;]+))?;/.exec(c);if(u){let g=u[1].trim(),v=u[2],_=i.join(` `),V=!/\b(?:NotNull|NotBlank|NotEmpty|NonNull)\b/.test(_)&&/\bNullable\b/.test(_),k=/JsonProperty\s*\(\s*"([^"]+)"/.exec(_)?.[1],x=u[3]?.trim(),T=x&&!/^(null|List\.of|Set\.of|new\b|Collections\.)/i.test(x)?x.replace(/^['"]|['"]$/g,``).replace(/[fFdDlL]+$/,``):void 0;t.push({name:k??v,rawType:g,optional:!1,nullable:V,defaultValue:T,description:a,formatHint:/\bEmail\b/.test(_)?`email`:/\bURL\b/.test(_)?`url`:void 0})}i=[]}return t}function Oi(n){let t=/* @__PURE__ */ new Map,e=/\btype\s+([A-Za-z_]\w*)\s+struct\s*\{/g,i;for(;(i=e.exec(n))!==null;){let o=ie(n,i.index+i[0].length-1);if(!o)continue;let r=[];for(let a of o.body.split(/\r?\n/)){let{clean:c,comment:s}=se(a);if(!c)continue;let u=/^([A-Za-z_]\w*)\s+(\*?\[\][A-Za-z0-9_.*\[\]]+|\*?[A-Za-z0-9_.*\[\]]+)(?:\s+`([^`]*)`)?/.exec(c);if(!u)continue;let g=u[3]??``,v=/json:"([^"]+)"/.exec(g)?.[1];if(v===`-`)continue;let _=v?v.split(`,`):[],y=(_[0]&&_[0]!==`omitempty`?_[0]:u[1]).trim(),V=u[2].trim();r.push({name:y,rawType:V,optional:_.includes(`omitempty`),nullable:V.startsWith(`*`),description:s})}r.length>0&&t.set(i[1],{kind:`object`,name:i[1],props:r}),e.lastIndex=o.endIdx+1}return t}function qi(n){let t=/* @__PURE__ */ new Map,e=n.replace(/\r\n?/g,`
`).split(`
`),i=null,o=()=>{i&&(i.props.length>0||(i.enumValues?.length??0)>0)&&t.set(i.name,i),i=null};for(let r of e){let a=/^class\s+([A-Za-z_]\w*)\s*(?:\(([^)]*)\))?\s*:/.exec(r.trim());if(a&&!r.startsWith(` `)&&!r.startsWith(`	`)){o();let x=a[2]??``;i=/\bEnum\b/.test(x)?{kind:`enum`,name:a[1],props:[],enumValues:[]}:{kind:`object`,name:a[1],props:[]};continue}if(!i)continue;let c=r.trim();if(!c||c.startsWith(`#`)||c.startsWith(`def `)||c.startsWith(`@`))continue;if(i.kind===`enum`){let x=/^[A-Za-z_]\w*\s*=\s*(['"]?)([^'"#\n]+)\1/.exec(c);x&&i.enumValues?.push(x[2].trim());continue}let s=/^([a-zA-Z_]\w*)\s*:\s*([^=#]+?)(?:\s*=\s*([^#]+))?(?:\s*#\s*(.*))?$/.exec(c);if(!s)continue;let u=s[2].trim(),g=!1,v=/^Optional\s*\[\s*(.+)\s*\]$/.exec(u);v&&(g=!0,u=v[1].trim());let _,y=/^Literal\s*\[\s*(.+)\s*\]$/.exec(u);y&&(_=y[1].split(`,`).map(x=>x.trim().replace(/^['"]|['"]$/g,``)).filter(Boolean));let V=s[3]?.trim();V&&/\bNone\b/.test(V)&&(g=!0);let k=V&&!/^(None|Field\(|default_factory)/.test(V)?V.replace(/^['"]|['"]$/g,``):void 0;i.props.push({name:s[1],rawType:u,optional:g,nullable:!1,enumValues:_,defaultValue:k,description:s[4]?.trim()})}return o(),t}function Pi(n){let t=/* @__PURE__ */ new Map,e=/\b(?:type|input|interface|enum)\s+([A-Za-z_]\w*)(?:\s+implements\s+[^{]+)?\s*\{/g,i;for(;(i=e.exec(n))!==null;){let o=i[0].trim().split(/\s+/)[0],r=i[1],a=ie(n,i.index+i[0].length-1);if(a){if(o===`enum`){let c=a.body.split(/[\r\n,]+/).map(s=>s.replace(/#.*$/,``).trim()).filter(Boolean);c.length&&t.set(r,{kind:`enum`,name:r,props:[],enumValues:c})}else{let c=[];for(let s of a.body.split(/\r?\n/)){let u=s.replace(/#.*$/,``).trim();if(!u)continue;let g=/^([A-Za-z_]\w*)(?:\([^)]*\))?\s*:\s*([^\s=]+)(?:\s*=\s*(.+))?$/.exec(u);if(!g)continue;let v=g[2].trim(),_=v.endsWith(`!`);c.push({name:g[1],rawType:v===`ID!`||v===`ID`?`string`:v,optional:!_,nullable:!_,defaultValue:g[3]?.trim().replace(/^['"]|['"]$/g,``)})}c.length>0&&t.set(r,{kind:`object`,name:r,props:c})}e.lastIndex=a.endIdx+1}}return t}function Bi(n){let t=/* @__PURE__ */ new Map,e=/\b(?:model|enum)\s+([A-Za-z_]\w*)\s*\{/g,i;for(;(i=e.exec(n))!==null;){let o=i[0].trim().startsWith(`enum`),r=i[1],a=ie(n,i.index+i[0].length-1);if(a){if(o){let c=a.body.split(/\r?\n/).map(s=>s.replace(/\/\/.*$/,``).trim()).filter(Boolean);c.length&&t.set(r,{kind:`enum`,name:r,props:[],enumValues:c})}else{let c=[];for(let s of a.body.split(/\r?\n/)){let u=se(s).clean;if(!u||u.startsWith(`@@`))continue;let g=/^([A-Za-z_]\w*)\s+([A-Za-z_]\w*(?:\[\]|\?)?)(?:\s+(.*))?$/.exec(u);if(!g)continue;let v=g[2].trim(),_=g[3]??``;_.includes(`@relation`);let y=/@default\(([^)]+)\)/.exec(_)?.[1],V=y&&!/^(autoincrement|uuid|cuid|now)\(/i.test(y)?y.replace(/^['"]|['"]$/g,``):void 0;c.push({name:g[1],rawType:v.replace(/\bDateTime\b/,`Date`).replace(/\bJson\b/,`string`),optional:v.endsWith(`?`),nullable:!1,defaultValue:V})}c.length>0&&t.set(r,{kind:`object`,name:r,props:c})}e.lastIndex=a.endIdx+1}}return t}function Ui(n){let t=/* @__PURE__ */ new Map,e=/(?:(?:export\s+)?(?:const|let)\s+([A-Za-z_$][\w$]*)\s*=\s*)?z\.object\s*\(\s*\{/g,i=0,o;for(;(o=e.exec(n))!==null;){i++;let r=o[1]||(i===1?`Root`:`Model${i}`),a=ie(n,o.index+o[0].length-1);if(!a)continue;let c=[];for(let s of Le(a.body,[`,`,`
`])){let{clean:u,comment:g}=se(s);if(!u)continue;let v=/^([A-Za-z_$][\w$]*|['"][^'"]+['"])\s*:\s*([\s\S]+)$/.exec(u);if(!v)continue;let _=v[1].replace(/^['"]|['"]$/g,``),y=v[2].trim(),V=/\.optional\(\)|\.nullish\(\)/.test(y),k=/\.nullable\(\)/.test(y),x=`string`,T;/z\.enum\s*\(\s*\[([^\]]+)\]/.test(y)?(T=/z\.enum\s*\(\s*\[([^\]]+)\]/.exec(y)[1].split(`,`).map(R=>R.trim().replace(/^['"]|['"]$/g,``)).filter(Boolean),x=`enum`):/z\.array\s*\(/.test(y)||/\.array\(\)/.test(y)?x=`unknown[]`:/z\.boolean\s*\(/.test(y)?x=`boolean`:/z\.number\s*\([^)]*\).*\.int\(\)/.test(y)?x=`integer`:/z\.number\s*\(/.test(y)?x=`number`:(/z\.date\s*\(/.test(y)||/\.datetime\(\)/.test(y))&&(x=`date`);let S=/\.default\s*\(([^)]+)\)/.exec(y);c.push({name:_,rawType:x,optional:V,nullable:k,enumValues:T,defaultValue:S?S[1].trim().replace(/^['"]|['"]$/g,``):void 0,description:g,formatHint:/\.email\(\)/.test(y)?`email`:/\.url\(\)/.test(y)?`url`:void 0})}c.length>0&&t.set(r,{kind:`object`,name:r,props:c}),e.lastIndex=a.endIdx+1}return t}function Qt(n){let t=n.components?.schemas??n.definitions;if(!t||typeof t!=`object`||Array.isArray(t))return null;let e=t,i=Object.keys(e).filter(c=>e[c]&&typeof e[c]==`object`);if(!i.length)return null;let r=e[i.find(c=>/^(Root|Order|Request|Create|Payload)/i.test(c))??i[0]];return JSON.stringify(l(k({$schema:`https://json-schema.org/draft/2020-12/schema`},r),{$defs:e})).replace(/#\/components\/schemas\//g,`#/$defs/`)}function ji(n){let t=p(n),e=c(n,t);if(e.length===0||e[0].length<2)return null;let i=e[0].map(a=>a.trim()).filter(Boolean);if(i.length<2||i.some(a=>a.includes(`{`)||a.includes(`;`)))return null;let o=e[1]??[],r=i.map((a,c)=>{let s=a.replace(/\s+/g,`_`),u=o[c],g$1=u!==void 0?g(u):void 0,v=`string`;return typeof g$1==`boolean`?v=`boolean`:typeof g$1==`number`?v=Number.isInteger(g$1)?`integer`:`number`:typeof g$1==`string`&&/^\d{4}-\d{2}-\d{2}/.test(g$1)&&(v=`date`),{id:s,name:s,label:oe(a),type:v,required:!0,defaultValue:g$1??void 0}});return{fields:r,testValues:te(r)}}var Hi=/^(?:string|str|text|varchar|char|uuid|guid|email|url|number|num|float|float32|float64|double|decimal|bigdecimal|numeric|int|int16|int32|int64|integer|long|short|byte|bigint|biginteger|bool|boolean|date|datetime|datetimeoffset|dateonly|localdate|localdatetime|instant|timestamp|time|any|unknown|object|[\w$.]+\[\]|Array<.+>|List<.+>|list\[.+\]|Optional<.+>|Nullable<.+>|(?:string|number|boolean|Date)\s*\|\s*(?:null|undefined)|['"][^'"]+['"](?:\s*\|\s*['"][^'"]+['"])+)$/i;function Wi(n){let t=n.replace(/\r\n?/g,`
`).split(`
`).map(o=>o.trim().replace(/[;,]+$/,``).trim()).filter(o=>o&&!o.startsWith(`//`)&&!o.startsWith(`#`)&&!o.startsWith(`/*`));if(!t.length)return null;let e=[],i=/* @__PURE__ */ new Set;for(let o of t){let r=/^([A-Za-z_$][\w$.-]*)\s*(\?)?\s*:\s*(.+)$/.exec(o);if(r){let a=r[3].trim();if(!Hi.test(a))return null;let c=r[1];if(i.has(c))continue;i.add(c);let{parts:s,nullable:u}=lt(a),g=ut(s),v=st(s[0]??a),_=g?`enum`:v.isArray?`array`:ti(v.elementType);e.push({id:c,name:c,label:oe(c),type:_,enumValues:g,required:!r[2]&&!u&&!v.isNullableWrapper});continue}if(/^[A-Za-z_$][\w$.-]*$/.test(o)){if(i.has(o))continue;i.add(o),e.push({id:o,name:o,label:oe(o),type:`string`,required:!0});continue}return null}return e.length?e:null}function Ki(n){return/\b(?:export\s+)?interface\s+[A-Za-z_$][\w$]*/.test(n)||/\b(?:export\s+)?type\s+[A-Za-z_$][\w$]*\s*(?:<[^>]+>)?\s*=/.test(n)||/\b(?:export\s+)?class\s+[A-Za-z_$][\w$]*[\s\S]*?:\s*(?:string|number|boolean|Date|Array<|Record<|[A-Za-z_$]\w*\[\])/.test(n)}function Ji(n){return/\{\s*get\s*;/.test(n)||/\bnamespace\s+[A-Za-z_][\w.]*\s*[;{]/.test(n)||/\busing\s+System\b/.test(n)||/\[(?:Required|EmailAddress|StringLength|MaxLength|MinLength|Range|Phone|Url|JsonPropertyName)\b/.test(n)||/\b(?:public|internal)\s+(?:sealed\s+|partial\s+)?record\s+[A-Za-z_]\w*\s*\(/.test(n)||/\b(?:class|record|struct)\s+[A-Za-z_]\w*/.test(n)&&/\b(?:decimal|bool|DateTime|DateTimeOffset|Guid|IReadOnlyList<|IEnumerable<|ICollection<|Task<)\b/.test(n)}function Gi(n){return/^\s*package\s+[A-Za-z_][\w.]*\s*;/m.test(n)||/^\s*import\s+(?:java|jakarta|javax)\./m.test(n)||/@(?:NotNull|NotBlank|NotEmpty|Size|Email|Data|Getter|Setter|Entity|JsonProperty)\b/.test(n)||/\b(?:class|interface|record)\s+[A-Za-z_]\w*/.test(n)&&/\b(?:String|BigDecimal|BigInteger|LocalDate|LocalDateTime|Instant|OffsetDateTime|ArrayList<|List<|Set<|Map<|boolean|double)\b/.test(n)}function Ke(n){let t=n.trim();if(!t)throw new Error(`Paste TypeScript, C#, Java, SQL DDL, JSON, JSON Schema, YAML, GraphQL, Zod, or CSV first.`);if(/\bCREATE\s+TABLE\b|\bALTER\s+TABLE\b/i.test(t)&&!t.startsWith(`{`)&&!t.startsWith(`[`)){let a=st$1(t).tables.filter(g=>g.columns.length>0);if(a.length===0)throw new Error(`No table columns found in SQL DDL.`);let c=a.length>1,s=[],u=/* @__PURE__ */ new Set;for(let g of a)for(let v of g.columns){let _=c?`${g.name}.${v.name}`:v.name,y=u.has(_)?`${g.name}_${v.name}`:_;u.add(y);let V=Ii(v);s.push({id:y,name:y,label:c?`${oe(g.name)} ${oe(v.name)}`:oe(v.name),type:V,required:!v.nullable&&!v.autoIncrement,enumValues:v.enumValues?.length?[...v.enumValues]:void 0,defaultValue:Fi(v.defaultValue,V),description:v.comment})}return{fields:s,testValues:te(s),sourceKind:`sql-ddl`}}if(t.startsWith(`{`)||t.startsWith(`[`)){try{let a=JSON.parse(t);if(a&&typeof a==`object`&&!Array.isArray(a)){let c=Qt(a);if((typeof a.openapi==`string`||typeof a.swagger==`string`)&&c){let g=Ve(c);return l(k({},g),{sourceKind:`openapi`})}let s=Ve(t),u=`properties`in a||`$schema`in a;return l(k({},s),{sourceKind:u?`json-schema`:`json`})}}catch{}let r=Ve(t);return l(k({},r),{sourceKind:`json`})}if(/\bz\.object\s*\(/.test(t)){let r=Ui(t);if(r.size>0){let a=le(r);return{fields:a,testValues:te(a),sourceKind:`zod`}}}if(/^\s*model\s+[A-Za-z_]\w*\s*\{/m.test(t)){let r=Bi(t);if(r.size>0){let a=le(r);return{fields:a,testValues:te(a),sourceKind:`prisma`}}}if(/\btype\s+[A-Za-z_]\w*\s+struct\s*\{/.test(t)){let r=Oi(t);if(r.size>0){let a=le(r);return{fields:a,testValues:te(a),sourceKind:`go`}}}if(Ji(t)){let r=Yt(t);if(r.size>0){let a=le(r);return{fields:a,testValues:te(a),sourceKind:`csharp`}}}if(Gi(t)){let r=Xt(t);if(r.size>0){let a=le(r);return{fields:a,testValues:te(a),sourceKind:`java`}}}if(/^\s*(?:@dataclass\b|class\s+[A-Za-z_]\w*\s*(?:\([^)]*\))?\s*:)/m.test(t)){let r=qi(t);if(r.size>0){let a=le(r);return{fields:a,testValues:te(a),sourceKind:`python`}}}if(Ki(t)){let r=Di(t);if(r.size>0){let a=le(r);return{fields:a,testValues:te(a),sourceKind:`typescript`}}}if(/^\s*(?:type|input|interface|enum)\s+[A-Za-z_]\w*(?:\s+implements\s+[^{]+)?\s*\{/m.test(t)){let r=Pi(t);if(r.size>0){let a=le(r);return{fields:a,testValues:te(a),sourceKind:`graphql`}}}if(/\b(?:class|record|struct)\s+[A-Za-z_]\w*/.test(t)){let r=Yt(t);if(r.size>0){let c=le(r);return{fields:c,testValues:te(c),sourceKind:`csharp`}}let a=Xt(t);if(a.size>0){let c=le(a);return{fields:c,testValues:te(c),sourceKind:`java`}}}let i=Wi(t);if(i)return{fields:i,testValues:te(i),sourceKind:`field-list`};if(/^[\s-]*[A-Za-z_][\w-]*\s*:/m.test(t)&&!/[{};]/.test(t))try{let r=E(t,2,!1),a=JSON.parse(r);if(a&&typeof a==`object`&&!Array.isArray(a)){let c=Qt(a);if((typeof a.openapi==`string`||typeof a.swagger==`string`)&&c){let u=Ve(c);return l(k({},u),{sourceKind:`openapi`})}let s=Ve(r);return l(k({},s),{sourceKind:`yaml`})}}catch{}let o=ji(t);if(o)return l(k({},o),{sourceKind:`csv`});throw new Error(`Could not parse input. Supported formats: TypeScript interface/class, C# class/record, Java class/record, SQL DDL, JSON/JSON Schema, OpenAPI/YAML, Go, Python, GraphQL, Prisma, Zod, or CSV.`)}var Ge=[{value:`equals`,label:`equals (=)`,needsValue:!0},{value:`notEquals`,label:`does not equal (≠)`,needsValue:!0},{value:`in`,label:`is one of (in)`,needsValue:!0,types:[`string`,`enum`,`number`,`integer`,`decimal`,`date`,`datetime`,`time`,`guid`,`array`]},{value:`notIn`,label:`is not one of`,needsValue:!0,types:[`string`,`enum`,`number`,`integer`,`decimal`,`date`,`datetime`,`time`,`guid`,`array`]},{value:`contains`,label:`contains`,needsValue:!0,types:[`string`,`enum`,`guid`,`array`,`object`]},{value:`gt`,label:`greater than (>)`,needsValue:!0,types:[`number`,`integer`,`decimal`,`date`,`datetime`,`time`]},{value:`gte`,label:`greater or equal (≥)`,needsValue:!0,types:[`number`,`integer`,`decimal`,`date`,`datetime`,`time`]},{value:`lt`,label:`less than (<)`,needsValue:!0,types:[`number`,`integer`,`decimal`,`date`,`datetime`,`time`]},{value:`lte`,label:`less or equal (≤)`,needsValue:!0,types:[`number`,`integer`,`decimal`,`date`,`datetime`,`time`]},{value:`isEmpty`,label:`is empty / blank`,needsValue:!1},{value:`isNotEmpty`,label:`is provided / not empty`,needsValue:!1},{value:`isTrue`,label:`is true`,needsValue:!1,types:[`boolean`]},{value:`isFalse`,label:`is false`,needsValue:!1,types:[`boolean`]},{value:`matchesRegex`,label:`matches regex`,needsValue:!0,types:[`string`,`guid`]}];var me=216;var Ze=44;function $e(n){let t=Ge.find(e=>e.value===n);return t?t.needsValue:!0}function Re(n){return n?Ge.filter(t=>!t.types||t.types.includes(n.type)):Ge}function di(n,t){if(!t)return!0;let e=Ge.find(i=>i.value===n);return!e?.types||e.types.includes(t)}function Me(n,t,e,i,o=!1){if(e===i)return{ok:!1,reason:`Cannot connect a block to itself.`};let r=n.find(s=>s.id===e),a=n.find(s=>s.id===i);return!r||!a?{ok:!1,reason:`Block not found.`}:t.some(s=>s.fromNodeId===e&&s.toNodeId===i)?{ok:!1,reason:`Wire already exists.`}:r.kind===`condition`&&(a.kind===`group`||a.kind===`effect`)||r.kind===`group`&&(a.kind===`group`||a.kind===`effect`)||r.kind===`effect`&&a.kind===`target`?!o&&y(n,t,e,i,!1)?{ok:!1,reason:`Wiring this connection creates a circular dependency.`}:{ok:!0}:{ok:!1,reason:`Cannot wire ${r.kind} output into ${a.kind} input (expected Condition/Group \u2192 Group/Effect \u2192 Target).`}}var ni=6;var zi=512;function ze(n){if(typeof n!=`string`||n.length===0||n.length>zi)return!1;let t=!1,e=[];for(let i=0;i<n.length;i++){let o=n[i];if(o===`\\`){i++;continue}if(o===`[`&&!t){t=!0;continue}if(o===`]`&&t){t=!1;continue}if(!t){if(o===`(`){e.push(!1);continue}if(o===`)`){let r=e.pop()??!1,a=n[i+1]??``;if(a===`+`||a===`*`||a===`{`){if(r)return!1;e.length>0&&(e[e.length-1]=!0)}continue}(o===`+`||o===`*`||o===`{`)&&e.length>0&&(e[e.length-1]=!0)}}try{return new RegExp(n),!0}catch{return!1}}function xe(n){if(typeof n==`number`)return Number.isFinite(n)?n:null;if(typeof n!=`string`)return null;let t=n.trim().replace(/[\s\u00A0\u202F']/g,``);if(!t)return null;let e=/^[+-]/.exec(t),i=e?e[0]:``;if(i&&(t=t.slice(1)),!t)return null;let o=t.lastIndexOf(`.`),r=t.lastIndexOf(`,`);if(o!==-1&&r!==-1)r>o?t=t.replace(/\./g,``).replace(`,`,`.`):t=t.replace(/,/g,``);else if(r!==-1)if((t.match(/,/g)||[]).length>1){if(!/^\d{1,3}(,\d{3})+$/.test(t))return null;t=t.replace(/,/g,``)}else/^[1-9]\d{0,2},\d{3}$/.test(t)?t=t.replace(`,`,``):t=t.replace(`,`,`.`);else if(o!==-1&&(t.match(/\./g)||[]).length>1){if(!/^\d{1,3}(\.\d{3})+$/.test(t))return null;t=t.replace(/\./g,``)}if(!/^(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?$/.test(t))return null;let a=Number(i+t);return Number.isFinite(a)?a:null}function Ye(n){if(n instanceof Date)return Number.isNaN(n.getTime())?null:n.getUTCHours()===0&&n.getUTCMinutes()===0&&n.getUTCSeconds()===0&&n.getUTCMilliseconds()===0&&(n.getHours()!==0||n.getMinutes()!==0)?Date.UTC(n.getUTCFullYear(),n.getUTCMonth(),n.getUTCDate()):Date.UTC(n.getFullYear(),n.getMonth(),n.getDate());if(typeof n!=`string`)return null;let t=n.trim();if(!t)return null;let e=/^(\d{4})-(\d{2})-(\d{2})(?:$|[T\s])/.exec(t);if(!e)return null;let i=Number(e[1]),o=Number(e[2]),r=Number(e[3]);if(o<1||o>12||r<1||r>31)return null;let a=new Date(Date.UTC(i,o-1,r));return a.getUTCFullYear()!==i||a.getUTCMonth()!==o-1||a.getUTCDate()!==r?null:a.getTime()}function ci(n){if(n instanceof Date)return Number.isNaN(n.getTime())?null:n.getTime();if(typeof n!=`string`)return null;let t=n.trim();if(!t)return null;if(/^(\d{4})-(\d{2})-(\d{2})$/.exec(t))return Ye(t);let i=/^(\d{4})-(\d{2})-(\d{2})(?:T|\s)(\d{2}):(\d{2})(?::(\d{2})(?:\.(\d{1,9}))?)?(Z|[+-]\d{2}:?\d{2})?$/.exec(t);if(!i||Ye(`${i[1]}-${i[2]}-${i[3]}`)===null)return null;let o=Number(i[4]),r=Number(i[5]),a=Number(i[6]??`0`);if(o>23||r>59||a>59)return null;let c=t.includes(` `)?t.replace(` `,`T`):t,s=Date.parse(c);return Number.isFinite(s)?s:null}function ui(n){if(n instanceof Date)return Number.isNaN(n.getTime())?null:((n.getHours()*60+n.getMinutes())*60+n.getSeconds())*1e3+n.getMilliseconds();if(typeof n!=`string`)return null;let t=n.trim();if(!t)return null;let e=/^(\d{2}):(\d{2})(?::(\d{2})(?:\.(\d{1,3})\d*)?)?$/.exec(t),i=/^(?:\d{4}-\d{2}-\d{2}(?:T|\s))(\d{2}):(\d{2})(?::(\d{2})(?:\.(\d{1,3})\d*)?)?(?:Z|[+-]\d{2}:?\d{2})?$/.exec(t),o=e??i;if(!o)return null;let r=Number(o[1]),a=Number(o[2]),c=Number(o[3]??`0`),s=Number((o[4]??`0`).padEnd(3,`0`));return r>23||a>59||c>59?null:((r*60+a)*60+c)*1e3+s}function Xe(n){if(typeof n==`boolean`)return n;if(typeof n==`number`)return n===1?!0:n===0?!1:null;if(typeof n!=`string`)return null;let t=n.trim().toLowerCase();return t===`true`||t===`1`||t===`yes`||t===`on`?!0:t===`false`||t===`0`||t===`no`||t===`off`?!1:null}function fi(n){if(typeof n!=`string`)return null;let t=n.trim().replace(/^[{(\s]+|[})\s]+$/g,``);if(!t)return null;if(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(t))return t.toLowerCase();if(/^[0-9a-f]{32}$/i.test(t)){let e=t.toLowerCase();return`${e.slice(0,8)}-${e.slice(8,12)}-${e.slice(12,16)}-${e.slice(16,20)}-${e.slice(20)}`}return null}function Ce(n){if(n==null||n===-1||n===`-1`)return[];if(Array.isArray(n))return n.filter(t=>t!==-1&&t!==`-1`);if(typeof n==`string`){let t=n.trim();if(!t)return[];if(t.startsWith(`[`)&&t.endsWith(`]`))try{let e=JSON.parse(t);if(Array.isArray(e))return e.filter(i=>i!==-1&&i!==`-1`)}catch{}return pi(t).filter(e=>e!==`-1`)}return[n]}function pi(n){let t=(n??``).trim();if(!t)return[];if(t.startsWith(`[`)&&t.endsWith(`]`))try{let a=JSON.parse(t);if(Array.isArray(a))return a.map(c=>String(c).trim()).filter(Boolean)}catch{}let e=[],i=``,o=null;for(let a=0;a<t.length;a++){let c=t[a];if((c===`"`||c===`'`)&&t[a-1]!==`\\`){o===c?o=null:o?i+=c:o=c;continue}if(!o&&(c===`,`||c===`;`||c===`|`)){let s=i.trim();s&&e.push(s),i=``;continue}i+=c}let r=i.trim();return r&&e.push(r),e}function De(n,t){if(n==null)return!0;if(t===`boolean`)return typeof n==`boolean`?!1:typeof n==`string`?n.trim()===``:typeof n==`number`?!Number.isFinite(n):!1;if(t===`number`||t===`integer`||t===`decimal`)return typeof n==`number`?!Number.isFinite(n):typeof n==`string`?n.trim()===``:!1;if(t===`array`||Array.isArray(n))return Ce(n).length===0;if(t===`object`){if(typeof n==`string`)return n.trim()===``||n.trim()===`{}`;if(typeof n==`object`&&!(n instanceof Date))return Object.keys(n).length===0}return n instanceof Date?Number.isNaN(n.getTime()):typeof n==`number`?!Number.isFinite(n):typeof n==`boolean`?!1:typeof n==`string`?n.trim()===``:typeof n==`object`?Object.keys(n).length===0:!1}function ft(n,t){return n==null?``:n instanceof Date?Number.isNaN(n.getTime())?``:n.toISOString():t===`array`||Array.isArray(n)?Ce(n).map(e=>String(e)).join(`,`):typeof n==`object`?JSON.stringify(n):String(n).trim()}function Qe(n,t){return t===`date`?Ye(n):t===`datetime`?ci(n):t===`time`?ui(n):xe(n)}function Je(n,t,e=!1){let i=t?.type;if(De(n,i))return{ok:!1,empty:!0,kind:`string`,val:null};if(i===`date`){let r=Ye(n);return r!==null?{ok:!0,empty:!1,kind:`number`,val:r}:{ok:!1,empty:!1,kind:`number`,val:null}}if(i===`datetime`){let r=ci(n);return r!==null?{ok:!0,empty:!1,kind:`number`,val:r}:{ok:!1,empty:!1,kind:`number`,val:null}}if(i===`time`){let r=ui(n);return r!==null?{ok:!0,empty:!1,kind:`number`,val:r}:{ok:!1,empty:!1,kind:`number`,val:null}}if(i===`number`||i===`integer`||i===`decimal`){let r=xe(n);return r!==null?{ok:!0,empty:!1,kind:`number`,val:r}:{ok:!1,empty:!1,kind:`number`,val:null}}if(i===`boolean`){let r=Xe(n);return r!==null?{ok:!0,empty:!1,kind:`boolean`,val:r}:{ok:!1,empty:!1,kind:`boolean`,val:null}}if(i===`guid`){let r=fi(String(n));return r!==null?{ok:!0,empty:!1,kind:`guid`,val:r}:{ok:!1,empty:!1,kind:`guid`,val:null}}if(i===`enum`){let r=String(n).trim();if(e&&t?.enumValues?.length){let a=t.enumValues.find(c=>c.toLowerCase()===r.toLowerCase());return a!==void 0?{ok:!0,empty:!1,kind:`enum`,val:a.toLowerCase()}:{ok:!1,empty:!1,kind:`enum`,val:null}}return{ok:!0,empty:!1,kind:`enum`,val:r.toLowerCase()}}if(i===`array`){let r=Ce(n);return r.length>0?{ok:!0,empty:!1,kind:`array`,val:r.map(a=>String(a).trim().toLowerCase())}:{ok:!1,empty:!0,kind:`array`,val:[]}}if(i===`object`){if(typeof n==`object`&&!Array.isArray(n)&&!(n instanceof Date))return Object.keys(n).length>0?{ok:!0,empty:!1,kind:`object`,val:n}:{ok:!1,empty:!0,kind:`object`,val:null};if(typeof n==`string`)try{let r=JSON.parse(n);if(r&&typeof r==`object`&&!Array.isArray(r))return Object.keys(r).length>0?{ok:!0,empty:!1,kind:`object`,val:r}:{ok:!1,empty:!0,kind:`object`,val:null}}catch{return{ok:!1,empty:!1,kind:`object`,val:null}}return{ok:!1,empty:!1,kind:`object`,val:null}}return{ok:!0,empty:!1,kind:`string`,val:ft(n).toLowerCase()}}function ce(n){let t=n.match(/^([A-Za-z0-9_$.-]+?)\[(?:\*|\s*)\]\.(.+)$/);return t?{arrayKey:t[1],itemPath:t[2]}:null}function he(n,t){if(t in n)return n[t];if(!t.includes(`.`))return;let e=t.split(`.`).filter(Boolean),i=n;for(let o of e){if(!i||typeof i!=`object`||!(o in i))return;i=i[o]}return i}function Yi(n,t,e){if(e&&!di(n.operator,e.type))return{active:!1,reason:`Operator "${n.operator}" is incompatible with ${e.type}`};let i=he(t,n.fieldId),o=n.compareMode===`field`&&!!n.compareFieldId,r=o?he(t,n.compareFieldId):n.value??``,a=r instanceof Date?r.toISOString():r==null?``:typeof r==`object`?JSON.stringify(r):String(r),c=e?.label??n.fieldId,s=De(i,e?.type),u=s?`<empty>`:i instanceof Date?i.toISOString():Array.isArray(i)?JSON.stringify(i):String(i);switch(n.operator){case`isEmpty`:return{active:s,reason:`${c} = ${u} (${s?`empty`:`filled`})`};case`isNotEmpty`:return{active:!s,reason:`${c} = ${u} (${s?`empty`:`filled`})`};case`isTrue`:{let g=Xe(i);return{active:g===!0,reason:`${c} is ${g===!0?`true`:String(i)}`}}case`isFalse`:{let g=Xe(i);return{active:g===!1,reason:`${c} is ${g===!1?`false`:String(i)}`}}case`equals`:case`notEquals`:{let g=Je(i,e,!1),v=Je(r,e,!o),_=g.empty&&v.empty,y=!1;if(g.ok&&v.ok)if(g.kind===`array`&&Array.isArray(g.val)&&Array.isArray(v.val)){let k=g.val,x=v.val;y=k.length===x.length&&k.every((T,S)=>T===x[S])}else g.kind===`object`?y=JSON.stringify(g.val)===JSON.stringify(v.val):y=g.val===v.val;return{active:n.operator===`equals`?y:!_&&!y,reason:`${c} (${u}) ${n.operator===`equals`?`==`:`!=`} "${a}"`}}case`in`:case`notIn`:{let v=(Array.isArray(r)?r.map(String):pi(a)).map(k=>Je(k,e,!o)).filter(k=>k.ok),_=Je(i,e,!1),y=!1;if(_.ok&&v.length>0)if(e?.type===`array`&&Array.isArray(_.val)){let k=_.val,x=v.flatMap(T=>Array.isArray(T.val)?T.val:[String(T.val)]);y=k.some(T=>x.includes(T))}else y=v.some(k=>k.val===_.val);return{active:n.operator===`in`?y:!y,reason:`${c} (${u}) ${n.operator} [${a}]`}}case`contains`:{if(s||De(r))return{active:!1,reason:`${c} (${u}) contains "${a}"`};let g=a.trim().toLowerCase(),v=!1;return e?.type===`array`||Array.isArray(i)?v=Ce(i).some(y=>String(y).trim().toLowerCase().includes(g)):e?.type===`object`&&typeof i==`object`&&i!==null?v=Object.keys(i).some(_=>_.toLowerCase()===g)||JSON.stringify(i).toLowerCase().includes(g):v=ft(i,e?.type).toLowerCase().includes(g),{active:v,reason:`${c} (${u}) contains "${a}"`}}case`gt`:case`gte`:case`lt`:case`lte`:{let g=e?.type===`date`||e?.type===`datetime`||e?.type===`time`?e.type:`number`,v=Qe(i,g),_=Qe(r,g);return v===null||_===null?{active:!1,reason:`${c} (${u}) not comparable to "${a}"`}:{active:n.operator===`gt`?v>_:n.operator===`gte`?v>=_:n.operator===`lt`?v<_:v<=_,reason:`${c} (${u}) ${n.operator} ${a}`}}case`matchesRegex`:return s||!a||!ze(a)?{active:!1,reason:`Invalid or empty regex /${a}/`}:{active:new RegExp(a).test(ft(i,e?.type)),reason:`${c} /${a}/`}}}function Ne(n,t,e){return(n&&n.trim()?n.trim():t).replace(/\{label\}/g,e.label).replace(/\{value\}/g,e.value??``).replace(/\{otherLabel\}/g,e.otherLabel??``)}function oi(n,t){return n==null?``:n instanceof Date?Number.isNaN(n.getTime())?``:n.toISOString():t?.type===`array`||Array.isArray(n)?Ce(n).join(`, `):typeof n==`object`?JSON.stringify(n):String(n)}function Xi(n,t){let e=n??``;if(!t)return e;if(t.type===`boolean`)return Xe(e)??!1;if(t.type===`number`||t.type===`integer`||t.type===`decimal`){if(e.trim()===``)return``;let i=xe(e);return i===null?e:t.type===`integer`?Math.trunc(i):i}if(t.type===`guid`)return fi(e)??e.trim();if(t.type===`array`)return Ce(e);if(t.type===`object`)try{let i=JSON.parse(e);if(i&&typeof i==`object`&&!Array.isArray(i))return i}catch{return e}return e}function Qi(n,t,e,i,o){let r=et(n,e,o);for(let c of r)if(c.condition?.compareMode===`field`&&c.condition.compareFieldId)return i.get(c.condition.compareFieldId)?.label??c.condition.compareFieldId;for(let c of r){let s=c.condition?.fieldId;if(s&&s!==t)return i.get(s)?.label??s}let a=r[0]?.condition?.fieldId;return a?i.get(a)?.label??a:``}function ri(n,t,e,i){let o=n?.type;if(o===`date`||o===`datetime`||o===`time`){let c=Qe(t,o),s=Qe(e,o);return c===null||s===null?null:i===`min`?c<s:c>s}let r=xe(e);if(r===null)return null;if(o===`string`||o===`guid`){let c=String(t).length;return i===`min`?c<r:c>r}if(o===`array`){let c=Ce(t).length;return i===`min`?c<r:c>r}let a=xe(t);return a===null?null:i===`min`?a<r:a>r}function ai(n,t,e,i){let o=n?.type;return o===`string`||o===`guid`?i===`min`?`${t} must be at least ${e} characters.`:`${t} must be at most ${e} characters.`:o===`array`?i===`min`?`${t} must have at least ${e} items.`:`${t} must have at most ${e} items.`:o===`date`||o===`datetime`||o===`time`?i===`min`?`${t} must be on or after ${e}.`:`${t} must be on or before ${e}.`:i===`min`?`${t} must be \u2265 ${e}.`:`${t} must be \u2264 ${e}.`}function li(n,t,e,i,o,r){let a=k({},t),c={},s={},u=0,g=!1;for(let v=0;v<ni;v++){c={};let _=(S,b)=>{if(c[S])return c[S];if(b.has(S))return{nodeId:S,evaluated:!1,active:!1,inCycle:!0,reason:`Circular dependency detected`};let R=e.get(S);if(!R)return{nodeId:S,evaluated:!1,active:!1,reason:`Missing block`};if(r.has(S)){let F={nodeId:S,evaluated:!1,active:!1,inCycle:!0,reason:`Involved in a cycle`};return c[S]=F,F}let A=new Set(b);A.add(S);let U=o.get(S)??[],O;if(R.kind===`condition`&&R.condition){let F=i.get(R.condition.fieldId),j=Yi(R.condition,a,F);O={nodeId:S,evaluated:!0,active:j.active,reason:j.reason}}else if(R.kind===`group`&&R.group)if(U.length===0)O={nodeId:S,evaluated:!1,active:!1,reason:`Connect at least 1 Condition or Group`};else{let F=U.map(ee=>_(ee,A)),j=R.group.combinator,z=j===`AND`?F.every(ee=>ee.evaluated&&ee.active):F.some(ee=>ee.evaluated&&ee.active),X=R.group.negate?!z:z,re=F.filter(ee=>ee.active).length;O={nodeId:S,evaluated:!0,active:X,reason:`${R.group.negate?`NOT ${j}`:j}: ${re}/${F.length} inputs true`}}else if(R.kind===`effect`&&R.effect)if(R.effect.enabled===!1)O={nodeId:S,evaluated:!0,active:!1,reason:`Muted (disabled rule)`};else if(U.length===0)O={nodeId:S,evaluated:!1,active:!1,reason:`Connect an upstream Condition or Group`};else{let j=U.map(z=>_(z,A)).some(z=>z.evaluated&&z.active);O={nodeId:S,evaluated:!0,active:j,reason:j?`Fires "${R.effect.effectType}"`:`Condition not met`}}else if(R.kind===`target`&&R.target){let F=U.map(X=>_(X,A)),j=F.some(X=>X.evaluated),z=F.some(X=>X.evaluated&&X.active);O={nodeId:S,evaluated:j,active:z,reason:U.length===0?`Connect an Effect block`:z?`Rule applied`:`Normal default state`}}else O={nodeId:S,evaluated:!1,active:!1,reason:`Unconfigured block`};return c[S]=O,O};for(let S of n.nodes)_(S.id,/* @__PURE__ */ new Set);s={};for(let S of n.fields)s[S.id]={fieldId:S.id,baseRequired:!!S.required,required:!!S.required,disabled:!1,hidden:!1,hasValueOverride:!1,customErrors:[],validationErrors:[],structuredErrors:[],activeEffects:[],messages:[],conflict:!1};u=0;let y=/* @__PURE__ */ new Map,V=/* @__PURE__ */ new Map,k$2=k({},t),x=n.nodes.filter(S=>S.kind===`effect`&&!!S.effect&&c[S.id]?.active).sort((S,b)=>(S.effect?.priority??100)-(b.effect?.priority??100));for(let S of x){if(!S.effect)continue;let b=n.edges.filter(R=>R.fromNodeId===S.id).map(R=>e.get(R.toNodeId)).filter(R=>!!(R&&R.kind===`target`&&R.target));for(let R of b){let A=R.target.fieldId,U=i.get(A),O=s[A]??{fieldId:A,baseRequired:!1,required:!1,disabled:!1,hidden:!1,hasValueOverride:!1,customErrors:[],validationErrors:[],structuredErrors:[],activeEffects:[],messages:[],conflict:!1};s[A]=O;let F=S.effect.effectType,j=Qi(S.id,A,e,i,o);if(!O.otherLabel&&j&&(O.otherLabel=j),u++,O.activeEffects.includes(F)||O.activeEffects.push(F),F===`required`&&(O.required=!0,S.effect.message?.trim()&&(O.requiredMessage=S.effect.message.trim())),F===`disabled`&&(O.disabled=!0),F===`hidden`&&(O.hidden=!0),F===`min`&&S.effect.setValue!==void 0&&S.effect.setValue.trim()!==``){O.minBound=S.effect.setValue.trim();let z=xe(O.minBound);z!==null&&(O.minValue=z),S.effect.message?.trim()&&(O.minMessage=S.effect.message.trim())}if(F===`max`&&S.effect.setValue!==void 0&&S.effect.setValue.trim()!==``){O.maxBound=S.effect.setValue.trim();let z=xe(O.maxBound);z!==null&&(O.maxValue=z),S.effect.message?.trim()&&(O.maxMessage=S.effect.message.trim())}if(F===`pattern`&&S.effect.setValue&&(O.pattern=S.effect.setValue,S.effect.message?.trim()&&(O.patternMessage=S.effect.message.trim())),F===`customError`){let z=S.effect.message?.trim()||S.effect.setValue?.trim()||``,X=V.get(A)??[];X.push({raw:z,otherLabel:j}),V.set(A,X)}if(F===`setValue`){let z=De(he(t,A),U?.type),X=!!S.effect.onlyIfEmpty;if(!X||z){let re=Xi(S.effect.setValue,U);O.hasValueOverride=!0,O.onlyIfEmpty=X,O.resetOnFalse=!!S.effect.resetOnFalse,O.assignedValue=re,k$2[A]=re;let ue=y.get(A)??[];ue.push(`set:${String(re)}`),y.set(A,ue)}}if(F===`clearValue`){let z=U?.type===`boolean`?!1:U?.type===`array`?[]:U?.type===`object`?{}:``;O.hasValueOverride=!0,O.resetOnFalse=!!S.effect.resetOnFalse,O.assignedValue=z,k$2[A]=z;let X=y.get(A)??[];X.push(`clear`),y.set(A,X)}if(F!==`customError`&&S.effect.message?.trim()){let z=U?.label??A,X=S.effect.setValue??oi(he(k$2,A),U),re=Ne(S.effect.message,S.effect.message,{label:z,value:X,otherLabel:j});O.messages.includes(re)||O.messages.push(re)}}}for(let S of Object.values(s)){let b=i.get(S.fieldId),R=b?.label??S.fieldId,A=he(k$2,S.fieldId),U=oi(A,b),O=De(A,b?.type),F=[];if(!S.disabled&&!S.hidden){let ue=b?.type===`boolean`&&b.format===`checkbox`&&A!==!0;if(S.required&&(O||ue)){let ee=Ne(S.requiredMessage,`${R} is required.`,{label:R,value:U,otherLabel:S.otherLabel});F.push({kind:`required`,message:ee})}if(S.minBound!==void 0&&!O&&ri(b,A,S.minBound,`min`)===!0){let ye=Ne(S.minMessage,ai(b,R,S.minBound,`min`),{label:R,value:S.minBound,otherLabel:S.otherLabel});F.push({kind:`min`,message:ye})}if(S.maxBound!==void 0&&!O&&ri(b,A,S.maxBound,`max`)===!0){let ye=Ne(S.maxMessage,ai(b,R,S.maxBound,`max`),{label:R,value:S.maxBound,otherLabel:S.otherLabel});F.push({kind:`max`,message:ye})}if(S.pattern&&!O){if(!ze(S.pattern))F.push({kind:`pattern`,message:`Invalid or unsafe regex pattern configured.`});else if(!new RegExp(S.pattern).test(String(A))){let ee=Ne(S.patternMessage,`${R} does not match pattern /${S.pattern}/.`,{label:R,value:U,otherLabel:S.otherLabel});F.push({kind:`pattern`,message:ee})}}for(let ee of V.get(S.fieldId)??[]){let ye=Ne(ee.raw,`${R} failed custom validation.`,{label:R,value:U,otherLabel:ee.otherLabel});S.customErrors.includes(ye)||S.customErrors.push(ye),F.push({kind:`customError`,message:ye})}}S.structuredErrors=F,S.validationErrors=F.map(ue=>ue.message);let j=S.activeEffects.includes(`required`),z=S.activeEffects.includes(`hidden`),X=S.activeEffects.includes(`disabled`),re=Array.from(new Set(y.get(S.fieldId)??[]));S.required&&z||j&&z?(S.conflict=!0,S.conflictDetail=`Contradiction: field is both required and hidden at runtime.`):j&&X?(S.conflict=!0,S.conflictDetail=`Contradiction: field is dynamically required while disabled.`):re.length>1&&(S.conflict=!0,S.conflictDetail=`Contradiction: multiple active rules assign conflicting values (${re.join(` vs `)}).`)}let T=JSON.stringify(k$2)!==JSON.stringify(a);if(a=k$2,!T)break;v===ni-1&&(g=!0)}return k({nodeStates:c,fieldStates:s,effectiveValues:a,activeEffectCount:u},g?{passLimitReached:!0}:{})}function Ee(n){let t=new Map(n.fields.map(g=>[g.id,g])),e=new Map(n.nodes.map(g=>[g.id,g])),i=/* @__PURE__ */ new Map;for(let g of n.nodes)i.set(g.id,[]);for(let g of n.edges)e.has(g.fromNodeId)&&e.has(g.toNodeId)&&i.get(g.toNodeId).push(g.fromNodeId);let o=h(n.nodes,n.edges),r=new Set(o.cycleNodes),a=li(n,n.testValues,e,t,i,r),c=n.fields.map(g=>({field:g,parsed:ce(g.id)})).filter(g=>!!g.parsed);if(c.length===0)return a;let s=Array.from(new Set(c.map(g=>g.parsed.arrayKey))),u={};for(let g of s){let v=he(n.testValues,g);if(!Array.isArray(v))continue;let _=c.filter(V=>V.parsed.arrayKey===g),y=[];for(let V of v){let k$3=V&&typeof V==`object`?V:{},x=k({},n.testValues);for(let b of _)x[b.field.id]=he(k$3,b.parsed.itemPath);let T=li(n,x,e,t,i,r),S={};for(let b of _)T.fieldStates[b.field.id]&&(S[b.field.id]=T.fieldStates[b.field.id]);y.push(S)}u[g]=y}return Object.keys(u).length>0?l(k({},a),{arrayRowStates:u}):a}function et(n,t,e,i=/* @__PURE__ */ new Set){if(i.has(n))return[];i.add(n);let o=t.get(n);if(!o)return[];if(o.kind===`condition`)return[o];let r=[];for(let a of e.get(n)??[])r.push(...et(a,t,e,i));return r}function _e(n,t,e=/* @__PURE__ */ new Set){if(e.has(n))return`[Cycle]`;let i=new Set(e);i.add(n);let o=t.nodes.find(s=>s.id===n);if(!o)return`?`;let r=new Map(t.fields.map(s=>[s.id,s]));if(o.kind===`condition`&&o.condition){let u=r.get(o.condition.fieldId)?.label??o.condition.fieldId,g=o.condition.operator,v=o.condition.compareMode===`field`&&o.condition.compareFieldId?r.get(o.condition.compareFieldId):void 0,_=v?v.label:o.condition.value,y=v?v.label:`"${_}"`;switch(g){case`isEmpty`:return`${u} is empty`;case`isNotEmpty`:return`${u} is provided`;case`isTrue`:return`${u} is checked`;case`isFalse`:return`${u} is unchecked`;case`equals`:return`${u} is ${y}`;case`notEquals`:return`${u} is not ${y}`;case`in`:return`${u} is one of [${_}]`;case`notIn`:return`${u} is none of [${_}]`;case`contains`:return`${u} contains ${y}`;case`gt`:return`${u} > ${_}`;case`gte`:return`${u} \u2265 ${_}`;case`lt`:return`${u} < ${_}`;case`lte`:return`${u} \u2264 ${_}`;case`matchesRegex`:return`${u} matches /${_}/`}}let a=t.edges.filter(s=>s.toNodeId===n).map(s=>s.fromNodeId);if(a.length===0)return o.kind===`group`?`(Empty Group)`:o.kind===`effect`?`(Unwired Effect)`:`(Unwired Target)`;let c=a.map(s=>_e(s,t,i));if(o.kind===`group`&&o.group){let s=c.length===1?c[0]:`(${c.join(` ${o.group.combinator} `)})`;return o.group.negate?`NOT ${s}`:s}return c.length===1?c[0]:c.join(` OR `)}function Zi(n){return n.effectType===`required`?`make required`:n.effectType===`disabled`?`disable`:n.effectType===`hidden`?`hide`:n.effectType===`clearValue`?`clear value of`:n.effectType===`min`?`enforce min ${n.setValue??`0`} on`:n.effectType===`max`?`enforce max ${n.setValue??`0`} on`:n.effectType===`pattern`?`enforce regex /${n.setValue??``}/ on`:n.effectType===`customError`?`fail validation ("${n.message||n.setValue||`Invalid`}") on`:`set value to "${n.setValue??``}" on`}function Te(n,t){let e=t??Ee(n),i=new Map(n.fields.map(c=>[c.id,c])),o=new Map(n.nodes.map(c=>[c.id,c])),r=/* @__PURE__ */ new Map;for(let c of n.nodes)r.set(c.id,[]);for(let c of n.edges)o.has(c.fromNodeId)&&o.has(c.toNodeId)&&r.get(c.toNodeId).push(c.fromNodeId);let a=[];for(let c of n.edges){let s=o.get(c.fromNodeId),u=o.get(c.toNodeId);if(!s||s.kind!==`effect`||!s.effect||!u||u.kind!==`target`||!u.target)continue;let v=i.get(u.target.fieldId)?.label??u.target.fieldId,_=_e(s.id,n),y=et(s.id,o,r),V=Array.from(new Set(y.map(S=>S.condition?.fieldId).filter(S=>!!S))),k=!!e.nodeStates[s.id]?.active,x=e.fieldStates[u.target.fieldId],T=s.effect.message?.trim()?` \u2014 "${s.effect.message.trim()}"`:``;a.push({id:`${s.id}__${u.id}`,effectNodeId:s.id,targetNodeId:u.id,targetFieldId:u.target.fieldId,targetFieldLabel:v,effectType:s.effect.effectType,conditionText:_,sentence:`When ${_}, ${Zi(s.effect)} ${v}${T}.`,active:k,drivingFieldIds:V,hasConflict:!!x?.conflict})}return a}function mi(n,t){let e=t??Ee(n),i=[],o=new Map(n.fields.map(x=>[x.id,x])),r=new Map(n.nodes.map(x=>[x.id,x])),a=/* @__PURE__ */ new Map,c=/* @__PURE__ */ new Map;for(let x of n.nodes)a.set(x.id,[]),c.set(x.id,[]);for(let x of n.edges)r.has(x.fromNodeId)&&r.has(x.toNodeId)&&(a.get(x.toNodeId).push(x.fromNodeId),c.get(x.fromNodeId).push(x.toNodeId));let s=h(n.nodes,n.edges);s.hasCycle&&i.push({id:`diag-graph-cycle`,severity:`error`,kind:`graph-cycle`,title:`Graph cycle detected (${s.cycleNodes.length} blocks)`,detail:`Blocks ${s.cycleNodes.join(`, `)} form a circular wire loop and cannot evaluate cleanly.`,nodeIds:s.cycleNodes,fieldIds:[]});let u=/* @__PURE__ */ new Map,g=/* @__PURE__ */ new Map;for(let x of n.edges){let T=r.get(x.fromNodeId),S=r.get(x.toNodeId);if(!T||T.kind!==`effect`||!T.effect||!S||S.kind!==`target`||!S.target)continue;let b=S.target.fieldId,R=g.get(b)??[];R.push({effectType:T.effect.effectType,setValue:T.effect.setValue,effectNodeId:T.id,targetNodeId:S.id,active:!!e.nodeStates[T.id]?.active}),g.set(b,R);let A=et(T.id,r,a);for(let U of A){let O=U.condition?.fieldId;if(O)if(O===b){let F=o.get(O)?.label??O;i.push({id:`diag-self-${U.id}-${S.id}`,severity:`warning`,kind:`self-dependency`,title:`Self-referential rule on ${F}`,detail:`A condition reading "${F}" drives an "${T.effect.effectType}" effect on "${F}" itself.`,nodeIds:[U.id,T.id,S.id],fieldIds:[O]})}else u.has(O)||u.set(O,/* @__PURE__ */ new Set),u.get(O).add(b)}}let v=/* @__PURE__ */ new Set,_=/* @__PURE__ */ new Set,y=[],V=/* @__PURE__ */ new Set,k=x=>{v.add(x),_.add(x),y.push(x);for(let T of u.get(x)??[])if(_.has(T)){let S=y.indexOf(T),b=[...y.slice(S),T],R=[...b].slice(0,-1).sort().join(`|`);if(!V.has(R)){V.add(R);let A=b.map(U=>o.get(U)?.label??U);i.push({id:`diag-fcycle-${R}`,severity:`error`,kind:`field-cycle`,title:`Circular field dependency: ${A.join(` → `)}`,detail:`Fields form a mutually dependent loop (${A.join(` → `)}), causing ambiguous UI state.`,nodeIds:[],fieldIds:b.slice(0,-1)})}}else v.has(T)||k(T);y.pop(),_.delete(x)};for(let x of u.keys())v.has(x)||k(x);for(let[x,T]of g.entries()){let S=o.get(x)?.label??x,b=T.filter(F=>F.effectType===`required`),R=T.filter(F=>F.effectType===`hidden`),A=T.filter(F=>F.effectType===`disabled`);if(b.length>0&&R.length>0){let F=b.some(j=>j.active)&&R.some(j=>j.active);i.push({id:`diag-conflict-req-hidden-${x}`,severity:F?`error`:`warning`,kind:`contradiction`,title:F?`Active conflict on ${S}: Required + Hidden`:`Potential conflict on ${S}: Required vs Hidden`,detail:F?`"${S}" is simultaneously marked Required and Hidden under the current test values.`:`"${S}" has rules that can make it both Required and Hidden; verify conditions stay mutually exclusive.`,nodeIds:[...b,...R].flatMap(j=>[j.effectNodeId,j.targetNodeId]),fieldIds:[x]})}if(b.length>0&&A.length>0){let F=b.some(j=>j.active)&&A.some(j=>j.active);i.push({id:`diag-conflict-req-disabled-${x}`,severity:F?`error`:`warning`,kind:`contradiction`,title:F?`Active conflict on ${S}: Required + Disabled`:`Potential conflict on ${S}: Required vs Disabled`,detail:F?`"${S}" is simultaneously Required and Disabled under the current test values, blocking form submission.`:`"${S}" has both Required and Disabled effects targeting it.`,nodeIds:[...b,...A].flatMap(j=>[j.effectNodeId,j.targetNodeId]),fieldIds:[x]})}let U=T.filter(F=>F.active&&(F.effectType===`setValue`||F.effectType===`clearValue`));new Set(U.map(F=>F.effectType===`clearValue`?`__clear__`:String(F.setValue??``))).size>1&&i.push({id:`diag-conflict-value-${x}`,severity:`error`,kind:`contradiction`,title:`Conflicting value assignment on ${S}`,detail:`Multiple active rules assign incompatible values to "${S}" under the current test values.`,nodeIds:U.flatMap(F=>[F.effectNodeId,F.targetNodeId]),fieldIds:[x]})}for(let x of n.nodes){let T=a.get(x.id)?.length??0,S=c.get(x.id)?.length??0;x.kind===`condition`&&S===0?i.push({id:`diag-orphan-${x.id}`,severity:`info`,kind:`unconnected`,title:`Unwired Condition block`,detail:`Condition "${_e(x.id,n)}" is not wired to any Group or Effect.`,nodeIds:[x.id],fieldIds:x.condition?.fieldId?[x.condition.fieldId]:[]}):x.kind===`group`&&(T===0||S===0)?i.push({id:`diag-orphan-${x.id}`,severity:`info`,kind:`unconnected`,title:`Incomplete Logic Group`,detail:`Logic Group (${x.group?.combinator??`AND`}) needs both incoming Conditions and an outgoing Effect/Group wire.`,nodeIds:[x.id],fieldIds:[]}):x.kind===`effect`&&(T===0||S===0)?i.push({id:`diag-orphan-${x.id}`,severity:`info`,kind:`unconnected`,title:`Incomplete Effect block`,detail:`Effect (${x.effect?.effectType??`required`}) needs an incoming Condition/Group and an outgoing Target field wire.`,nodeIds:[x.id],fieldIds:[]}):x.kind===`target`&&T===0&&i.push({id:`diag-orphan-${x.id}`,severity:`info`,kind:`unconnected`,title:`Unwired Target Field block`,detail:`Target "${o.get(x.target?.fieldId??``)?.label??x.target?.fieldId??``}" has no incoming Effect wire.`,nodeIds:[x.id],fieldIds:x.target?.fieldId?[x.target.fieldId]:[]})}for(let x of n.nodes)if(x.kind===`condition`&&x.condition){let T=o.get(x.condition.fieldId);T&&!di(x.condition.operator,T.type)&&i.push({id:`diag-op-${x.id}`,severity:`warning`,kind:`invalid-operator`,title:`Incompatible operator "${x.condition.operator}" on ${T.label}`,detail:`Operator "${x.condition.operator}" is not valid for field type "${T.type}".`,nodeIds:[x.id],fieldIds:[T.id]}),x.condition.operator===`matchesRegex`&&x.condition.value&&!ze(x.condition.value)&&i.push({id:`diag-regex-${x.id}`,severity:`error`,kind:`invalid-regex`,title:`Invalid or unsafe regex pattern`,detail:`Regex /${x.condition.value}/ failed syntax or nested-quantifier safety validation.`,nodeIds:[x.id],fieldIds:x.condition.fieldId?[x.condition.fieldId]:[]})}else x.kind===`effect`&&x.effect?.effectType===`pattern`&&x.effect.setValue&&!ze(x.effect.setValue)&&i.push({id:`diag-regex-${x.id}`,severity:`error`,kind:`invalid-regex`,title:`Invalid or unsafe pattern effect`,detail:`Regex /${x.effect.setValue}/ failed syntax or nested-quantifier safety validation.`,nodeIds:[x.id],fieldIds:[]});return i}function _i(n,t,e){let i=Te(n,t),o=new Map(n.nodes.map(a=>[a.id,a])),r=new Map(n.fields.map(a=>[a.id,a]));return i.map(a=>{let c=o.get(a.effectNodeId),s=e.filter(v=>v.severity!==`info`&&(v.nodeIds.includes(a.effectNodeId)||v.nodeIds.includes(a.targetNodeId)||v.fieldIds.includes(a.targetFieldId))),u=n.edges.filter(v=>v.toNodeId===a.effectNodeId).map(v=>o.get(v.fromNodeId)).filter(v=>!!v),g=u.length===1&&u[0].kind===`condition`?u[0]:void 0;return{id:a.id,effectNodeId:a.effectNodeId,targetNodeId:a.targetNodeId,conditionText:a.conditionText,drivingFields:a.drivingFieldIds.map(v=>r.get(v)?.label??v),effectType:a.effectType,effectValue:c?.effect?.setValue??``,targetFieldId:a.targetFieldId,targetFieldLabel:a.targetFieldLabel,message:c?.effect?.message??``,active:a.active,warningCount:s.length,warningText:s.map(v=>v.title).join(`; `),isSingleCondition:!!g,primaryConditionNodeId:g?.id,primaryFieldId:g?.condition?.fieldId,primaryOperator:g?.condition?.operator,primaryValue:g?.condition?.value??``,primaryCompareMode:g?.condition?.compareMode??`constant`,primaryCompareFieldId:g?.condition?.compareFieldId??``,enabled:c?.effect?.enabled!==!1,priority:c?.effect?.priority??100}})}function en(n){if(n.kind===`condition`)return 0}function gi(n){let t=D(n.nodes,n.edges,{colGap:248,rowGap:138,startX:20,startY:20,fixedLayerFn:en}),e=1;for(let u of t)if(u.kind===`group`){let g=Math.round((u.x-20)/248);g>e&&(e=g)}let o=20+(t.some(u=>u.kind===`group`)?e+1:1)*248,r=o+248,a=t.map(u=>u.kind===`effect`&&u.x<o?l(k({},u),{x:o}):u.kind===`target`&&u.x<r?l(k({},u),{x:r}):u),c=/* @__PURE__ */ new Map;for(let u of a){let g=Math.round(u.x/20)*20,v=c.get(g)??[];v.push(u),c.set(g,v)}let s=/* @__PURE__ */ new Map;for(let u of c.values())u.sort((g,v)=>g.y-v.y),u.forEach((g,v)=>{s.set(g.id,l(k({},g),{y:Math.max(g.y,20+v*138)}))});return l(k({},n),{nodes:a.map(u=>s.get(u.id)??u)})}function de(n){return JSON.stringify(n,null,2)}function ge(n){let t=JSON.parse(n);if(!t||typeof t!=`object`)throw new Error(`Rules JSON must be an object.`);if(!Array.isArray(t.fields)||t.fields.length===0)throw new Error(`Rules JSON must include a non-empty "fields" array.`);if(!Array.isArray(t.nodes)||!Array.isArray(t.edges))throw new Error(`Rules JSON must include "nodes" and "edges" arrays.`);let e=t.fields.map((s,u)=>({id:String(s.id||s.name||`field_${u}`),name:String(s.name||s.id||`field_${u}`),label:String(s.label||oe(String(s.name||s.id||`field_${u}`))),type:s.type||`string`,format:s.format,required:!!s.required,enumValues:Array.isArray(s.enumValues)?s.enumValues.map(String):void 0,defaultValue:s.defaultValue,description:s.description})),i=e[0].id,o=t.nodes.map((s,u)=>({id:String(s.id||`node_${u}`),kind:s.kind||`condition`,x:typeof s.x==`number`&&Number.isFinite(s.x)?s.x:40+u%4*260,y:typeof s.y==`number`&&Number.isFinite(s.y)?s.y:40+Math.floor(u/4)*140,condition:s.kind===`condition`?k(k({fieldId:s.condition?.fieldId||i,operator:s.condition?.operator||`equals`,value:String(s.condition?.value??``)},s.condition?.compareMode?{compareMode:s.condition.compareMode}:{}),s.condition?.compareFieldId?{compareFieldId:s.condition.compareFieldId}:{}):s.condition,group:s.kind===`group`?{combinator:s.group?.combinator===`OR`?`OR`:`AND`,negate:!!s.group?.negate,label:s.group?.label}:s.group,effect:s.kind===`effect`?k(k(k(k({effectType:s.effect?.effectType||`required`,setValue:s.effect?.setValue!==void 0?String(s.effect.setValue):void 0,message:s.effect?.message},s.effect?.enabled!==void 0?{enabled:s.effect.enabled!==!1}:{}),typeof s.effect?.priority==`number`?{priority:s.effect.priority}:{}),s.effect?.onlyIfEmpty!==void 0?{onlyIfEmpty:!!s.effect.onlyIfEmpty}:{}),s.effect?.resetOnFalse!==void 0?{resetOnFalse:!!s.effect.resetOnFalse}:{}):s.effect,target:s.kind===`target`?{fieldId:s.target?.fieldId||i}:s.target})),r=t.edges.filter(s=>s&&typeof s.fromNodeId==`string`&&typeof s.toNodeId==`string`).map((s,u)=>({id:String(s.id||`edge_${u}`),fromNodeId:s.fromNodeId,toNodeId:s.toNodeId})),a=k(k({},te(e)),t.testValues&&typeof t.testValues==`object`?t.testValues:{}),c=Array.isArray(t.scenarios)?t.scenarios.filter(s=>s&&typeof s==`object`).map((s,u)=>({id:String(s.id||`sc_${u+1}`),name:String(s.name||`Scenario ${u+1}`),values:s.values&&typeof s.values==`object`?k({},s.values):{}})):void 0;return k({version:1,name:String(t.name||`Imported Validation Rules`),fields:e,nodes:o,edges:r,testValues:a},c?.length?{scenarios:c}:{})}var Oe=[{id:`enterprise-checkout`,name:`Enterprise Checkout & Tax`,description:`Nested (OR + AND) rules across accountType, country & orderTotal driving required, hidden & disabled fields`,doc:{version:1,name:`Enterprise Checkout Rules`,fields:[{id:`accountType`,name:`accountType`,label:`Account Type`,type:`enum`,enumValues:[`personal`,`business`,`enterprise`],defaultValue:`enterprise`,required:!0},{id:`billingCountry`,name:`billingCountry`,label:`Billing Country`,type:`enum`,enumValues:[`US`,`DE`,`FR`,`UK`,`IN`],defaultValue:`DE`,required:!0},{id:`orderTotal`,name:`orderTotal`,label:`Order Total`,type:`number`,defaultValue:2500},{id:`taxExempt`,name:`taxExempt`,label:`Tax Exempt`,type:`boolean`,defaultValue:!1},{id:`vatNumber`,name:`vatNumber`,label:`VAT / Tax ID`,type:`string`,defaultValue:``},{id:`poNumber`,name:`poNumber`,label:`Purchase Order #`,type:`string`,defaultValue:``},{id:`promoCode`,name:`promoCode`,label:`Promo Code`,type:`string`,defaultValue:``}],nodes:[{id:`c1`,kind:`condition`,x:20,y:20,condition:{fieldId:`accountType`,operator:`in`,value:`business, enterprise`}},{id:`c2`,kind:`condition`,x:20,y:158,condition:{fieldId:`billingCountry`,operator:`in`,value:`DE, FR, UK`}},{id:`c3`,kind:`condition`,x:20,y:296,condition:{fieldId:`orderTotal`,operator:`gte`,value:`1000`}},{id:`c4`,kind:`condition`,x:20,y:434,condition:{fieldId:`taxExempt`,operator:`isTrue`,value:``}},{id:`c5`,kind:`condition`,x:20,y:572,condition:{fieldId:`accountType`,operator:`equals`,value:`enterprise`}},{id:`g_or`,kind:`group`,x:268,y:220,group:{combinator:`OR`,label:`EU or High Value`}},{id:`g_and`,kind:`group`,x:516,y:110,group:{combinator:`AND`,label:`VAT Mandate`}},{id:`e_req_vat`,kind:`effect`,x:764,y:110,effect:{effectType:`required`,message:`VAT ID required for EU or ≥ $1,000 B2B orders`}},{id:`e_dis_po`,kind:`effect`,x:516,y:434,effect:{effectType:`disabled`,message:`Purchase Order # locked when Tax Exempt is checked`}},{id:`e_hide_promo`,kind:`effect`,x:516,y:572,effect:{effectType:`hidden`,message:`Enterprise contracts use negotiated pricing instead of promos`}},{id:`t_vat`,kind:`target`,x:1012,y:110,target:{fieldId:`vatNumber`}},{id:`t_po`,kind:`target`,x:764,y:434,target:{fieldId:`poNumber`}},{id:`t_promo`,kind:`target`,x:764,y:572,target:{fieldId:`promoCode`}}],edges:[{id:`e1`,fromNodeId:`c2`,toNodeId:`g_or`},{id:`e2`,fromNodeId:`c3`,toNodeId:`g_or`},{id:`e3`,fromNodeId:`c1`,toNodeId:`g_and`},{id:`e4`,fromNodeId:`g_or`,toNodeId:`g_and`},{id:`e5`,fromNodeId:`g_and`,toNodeId:`e_req_vat`},{id:`e6`,fromNodeId:`e_req_vat`,toNodeId:`t_vat`},{id:`e7`,fromNodeId:`c4`,toNodeId:`e_dis_po`},{id:`e8`,fromNodeId:`e_dis_po`,toNodeId:`t_po`},{id:`e9`,fromNodeId:`c5`,toNodeId:`e_hide_promo`},{id:`e10`,fromNodeId:`e_hide_promo`,toNodeId:`t_promo`}],testValues:{accountType:`enterprise`,billingCountry:`DE`,orderTotal:2500,taxExempt:!1,vatNumber:``,poNumber:``,promoCode:``}}},{id:`account-tax-exempt`,name:`Account Current / Saving & Tax Exempt`,description:`billingCountry required when accountType = current; auto-set taxExempt = true when accountType = saving and orderTotal has value`,doc:{version:1,name:`Account Type Tax Rules`,fields:[{id:`accountType`,name:`accountType`,label:`Account Type`,type:`enum`,enumValues:[`current`,`saving`,`business`],defaultValue:`saving`,required:!0},{id:`billingCountry`,name:`billingCountry`,label:`Billing Country`,type:`string`,defaultValue:``},{id:`orderTotal`,name:`orderTotal`,label:`Order Total`,type:`number`,defaultValue:500},{id:`taxExempt`,name:`taxExempt`,label:`Tax Exempt`,type:`boolean`,defaultValue:!1}],nodes:[{id:`ac_c1`,kind:`condition`,x:20,y:20,condition:{fieldId:`accountType`,operator:`equals`,value:`current`}},{id:`ac_e1`,kind:`effect`,x:516,y:20,effect:{effectType:`required`,message:`Billing country is required for Current accounts`}},{id:`ac_t1`,kind:`target`,x:764,y:20,target:{fieldId:`billingCountry`}},{id:`ac_c2`,kind:`condition`,x:20,y:170,condition:{fieldId:`orderTotal`,operator:`isNotEmpty`,value:``}},{id:`ac_c3`,kind:`condition`,x:20,y:310,condition:{fieldId:`accountType`,operator:`equals`,value:`saving`}},{id:`ac_g1`,kind:`group`,x:268,y:235,group:{combinator:`AND`,label:`Saving + Order Total`}},{id:`ac_e2`,kind:`effect`,x:516,y:235,effect:{effectType:`setValue`,setValue:`true`,message:`Saving accounts with an order total are automatically marked tax exempt`}},{id:`ac_t2`,kind:`target`,x:764,y:235,target:{fieldId:`taxExempt`}}],edges:[{id:`ae1`,fromNodeId:`ac_c1`,toNodeId:`ac_e1`},{id:`ae2`,fromNodeId:`ac_e1`,toNodeId:`ac_t1`},{id:`ae3`,fromNodeId:`ac_c2`,toNodeId:`ac_g1`},{id:`ae4`,fromNodeId:`ac_c3`,toNodeId:`ac_g1`},{id:`ae5`,fromNodeId:`ac_g1`,toNodeId:`ac_e2`},{id:`ae6`,fromNodeId:`ac_e2`,toNodeId:`ac_t2`}],testValues:{accountType:`saving`,billingCountry:``,orderTotal:500,taxExempt:!1}}},{id:`conflict-cycle-demo`,name:`Conflict & Cycle Audit Demo`,description:`Pre-wired contradiction (Required + Hidden) and A → B → A field cycle to preview diagnostics`,doc:{version:1,name:`Conflict & Cycle Demo`,fields:[{id:`employmentType`,name:`employmentType`,label:`Employment Type`,type:`enum`,enumValues:[`full_time`,`contractor`,`intern`],defaultValue:`contractor`},{id:`requiresSecurityReview`,name:`requiresSecurityReview`,label:`Security Review`,type:`boolean`,defaultValue:!0},{id:`agencyName`,name:`agencyName`,label:`Agency Name`,type:`string`,defaultValue:``}],nodes:[{id:`c1`,kind:`condition`,x:28,y:28,condition:{fieldId:`employmentType`,operator:`equals`,value:`contractor`}},{id:`c2`,kind:`condition`,x:28,y:174,condition:{fieldId:`requiresSecurityReview`,operator:`isTrue`,value:``}},{id:`c3`,kind:`condition`,x:28,y:320,condition:{fieldId:`agencyName`,operator:`isEmpty`,value:``}},{id:`g1`,kind:`group`,x:304,y:96,group:{combinator:`AND`,label:`Contractor + Review`}},{id:`e1`,kind:`effect`,x:580,y:28,effect:{effectType:`required`,message:`Contractors must supply Agency Name`}},{id:`e2`,kind:`effect`,x:580,y:174,effect:{effectType:`hidden`,message:`Hide Agency Name during security review (contradicts Required!)`}},{id:`e3`,kind:`effect`,x:580,y:320,effect:{effectType:`disabled`,message:`Creates cycle Agency Name → Security Review → Agency Name`}},{id:`t1`,kind:`target`,x:856,y:96,target:{fieldId:`agencyName`}},{id:`t2`,kind:`target`,x:856,y:320,target:{fieldId:`requiresSecurityReview`}}],edges:[{id:`ed1`,fromNodeId:`c1`,toNodeId:`g1`},{id:`ed2`,fromNodeId:`c2`,toNodeId:`g1`},{id:`ed3`,fromNodeId:`c1`,toNodeId:`e1`},{id:`ed4`,fromNodeId:`g1`,toNodeId:`e2`},{id:`ed5`,fromNodeId:`e1`,toNodeId:`t1`},{id:`ed6`,fromNodeId:`e2`,toNodeId:`t1`},{id:`ed7`,fromNodeId:`c3`,toNodeId:`e3`},{id:`ed8`,fromNodeId:`e3`,toNodeId:`t2`}],testValues:{employmentType:`contractor`,requiresSecurityReview:!0,agencyName:``}}},{id:`order-line-items`,name:`Line Items, Cross-Field & Constraints`,description:`Showcases FormArray rows (items[*].qty → discountCode required), cross-field < check, min constraint, and saved test scenarios`,doc:{version:1,name:`Order Line-Item Rules`,fields:[{id:`startTotal`,name:`startTotal`,label:`Min Order Total`,type:`number`,defaultValue:100},{id:`endTotal`,name:`endTotal`,label:`Submitted Total`,type:`number`,defaultValue:80},{id:`promoCode`,name:`promoCode`,label:`Promo Code`,type:`string`,defaultValue:`SAVE10`},{id:`items[*].qty`,name:`items[*].qty`,label:`Line Qty`,type:`integer`,defaultValue:12},{id:`items[*].discountCode`,name:`items[*].discountCode`,label:`Row Discount Code`,type:`string`,defaultValue:``}],nodes:[{id:`li_c1`,kind:`condition`,x:20,y:20,condition:{fieldId:`endTotal`,operator:`lt`,value:``,compareMode:`field`,compareFieldId:`startTotal`}},{id:`li_e1`,kind:`effect`,x:516,y:20,effect:{effectType:`customError`,setValue:`Below min`,message:`Submitted Total cannot be less than Min Order Total`,enabled:!0,priority:50}},{id:`li_t1`,kind:`target`,x:764,y:20,target:{fieldId:`endTotal`}},{id:`li_c2`,kind:`condition`,x:20,y:170,condition:{fieldId:`promoCode`,operator:`isNotEmpty`,value:``}},{id:`li_e2`,kind:`effect`,x:516,y:170,effect:{effectType:`pattern`,setValue:`^[A-Z0-9-]{4,}$`,message:`Promo code must be 4+ uppercase characters`,enabled:!0,priority:100}},{id:`li_t2`,kind:`target`,x:764,y:170,target:{fieldId:`promoCode`}},{id:`li_c3`,kind:`condition`,x:20,y:320,condition:{fieldId:`items[*].qty`,operator:`gte`,value:`10`}},{id:`li_e3`,kind:`effect`,x:516,y:320,effect:{effectType:`required`,message:`Bulk orders (qty ≥ 10) require a row discount code`,enabled:!0,priority:100}},{id:`li_t3`,kind:`target`,x:764,y:320,target:{fieldId:`items[*].discountCode`}}],edges:[{id:`le1`,fromNodeId:`li_c1`,toNodeId:`li_e1`},{id:`le2`,fromNodeId:`li_e1`,toNodeId:`li_t1`},{id:`le3`,fromNodeId:`li_c2`,toNodeId:`li_e2`},{id:`le4`,fromNodeId:`li_e2`,toNodeId:`li_t2`},{id:`le5`,fromNodeId:`li_c3`,toNodeId:`li_e3`},{id:`le6`,fromNodeId:`li_e3`,toNodeId:`li_t3`}],testValues:{startTotal:100,endTotal:80,promoCode:`SAVE10`,"items[*].qty":12,"items[*].discountCode":``,items:[{qty:12,discountCode:``},{qty:2,discountCode:``}]},scenarios:[{id:`sc_failing`,name:`Under Minimum Total`,values:{startTotal:100,endTotal:80,promoCode:`bad`,"items[*].qty":12,"items[*].discountCode":``}},{id:`sc_valid`,name:`Valid Order`,values:{startTotal:100,endTotal:150,promoCode:`SAVE10`,"items[*].qty":4,"items[*].discountCode":``}}]}}];function pt(n,t){let e=n.toLowerCase().replace(/[^a-z0-9]+/g,` `).trim(),i=null;for(let o of t){let r=[o.id,o.name,o.label].map(c=>c.toLowerCase().replace(/[^a-z0-9]+/g,` `).trim()).filter(Boolean),a=o.id.replace(/([a-z])([A-Z])/g,`$1 $2`).toLowerCase().trim();a&&r.push(a);for(let c of r)if(e.includes(c)){let s=c.length;(!i||s>i.score)&&(i={field:o,score:s})}}return i?.field}function tn(n,t){let e=pt(n,t);if(!e)return{ok:!1,error:`Could not match a driving field in "${n}".`};let i=e.type===`boolean`?`isTrue`:`equals`,o=``;if(/\bis\s+(?:not\s+empty|provided|present|filled)\b|\bhas\s+(?:a\s+)?value\b/i.test(n))i=`isNotEmpty`;else if(/\bis\s+(?:empty|blank|missing)\b/i.test(n))i=`isEmpty`;else if(/\bis\s+false\b/i.test(n))i=`isFalse`;else if(/\bis\s+true\b/i.test(n))i=`isTrue`;else{let s=n.match(/(?:\bdoes\s+not\s+equal\b|\bis\s+not\b|!=|<>|\bequals?\b|\bis\b|>=|<=|>|<|\bcontains?\b|=)\s*['"]?(.+?)['"]?$/i);if(s){let u=s[0].toLowerCase();o=s[1].trim(),u.startsWith(`does not`)||u.startsWith(`is not`)||u.startsWith(`!=`)||u.startsWith(`<>`)?i=`notEquals`:u.startsWith(`>=`)?i=`gte`:u.startsWith(`<=`)?i=`lte`:u.startsWith(`>`)?i=`gt`:u.startsWith(`<`)?i=`lt`:u.startsWith(`contain`)?i=`contains`:i=`equals`}}let r=o?pt(o,t):void 0,a=r&&r.id!==e.id?`field`:`constant`,c=a===`field`?r.id:void 0;return{ok:!0,cond:{sourceFieldId:e.id,operator:i,value:a===`field`?``:o,compareMode:a,compareFieldId:c}}}function yi(n,t){let e=n.trim();if(!e)return{ok:!1,error:`Type a rule sentence first.`};if(t.length===0)return{ok:!1,error:`Add at least one schema field first.`};let i=e,o=e,r=e.match(/^(?:when|if)\s+(.+?)(?:\s+then\s+|,\s*)(.+)$/i),a=e.match(/^(.+?)\s+(?:when|if)\s+(.+)$/i);if(r)i=r[1],o=r[2];else if(a)o=a[1],i=a[2];else return{ok:!1,error:`Include "when" or "if" — e.g. "billingCountry is required when accountType is current".`};let c=/\s+or\s+/i.test(i),s=c?`OR`:`AND`,u=i.split(c?/\s+or\s+/i:/\s+and\s+/i).map(k=>k.trim()).filter(Boolean),g=[];for(let k of u){let x=tn(k,t);if(!x.ok)return{ok:!1,error:x.error};g.push(x.cond)}if(g.length===0)return{ok:!1,error:`Could not parse condition in "${i}".`};let v=g[0],_=pt(o,t)??t.find(k=>k.id===v.sourceFieldId);if(!_)return{ok:!1,error:`Could not match a target field in "${o}".`};let y=`required`,V;if(/\b(?:disabled?|read\s*-?\s*only|locked)\b/i.test(o))y=`disabled`;else if(/\b(?:hidden|hide)\b/i.test(o))y=`hidden`;else if(/\b(?:clear|reset|empty)\b/i.test(o))y=`clearValue`;else if(/\b(?:error|fail|reject|invalid)\b/i.test(o))y=`customError`,V=o.replace(/^.*?(?:error|fail|reject|invalid)\s*(?::|with)?\s*/i,``).trim()||`Rule validation failed`;else if(/\bmin(?:imum)?\s*(?:=|is|of)?\s*(-?\d+(?:\.\d+)?)/i.test(o))y=`min`,V=o.match(/\bmin(?:imum)?\s*(?:=|is|of)?\s*(-?\d+(?:\.\d+)?)/i)?.[1]??`0`;else if(/\bmax(?:imum)?\s*(?:=|is|of)?\s*(-?\d+(?:\.\d+)?)/i.test(o))y=`max`,V=o.match(/\bmax(?:imum)?\s*(?:=|is|of)?\s*(-?\d+(?:\.\d+)?)/i)?.[1]??`0`;else if(/\brequired?\b/i.test(o))y=`required`;else{let k=o.match(/(?:\bhas\s+value(?:\s+as|\s+of)?|\bset\s+(?:value\s+)?(?:to|=)|\bdefaults?\s+to|=|\bis)\s*['"]?(.+?)['"]?$/i);k&&(y=`setValue`,V=k[1].trim())}return{ok:!0,spec:l(k({sourceFieldId:v.sourceFieldId,operator:v.operator,value:v.value,compareMode:v.compareMode,compareFieldId:v.compareFieldId},g.length>1?{additionalConditions:g.slice(1),combinator:s}:{}),{effectType:y,setValue:V,targetFieldId:_.id})}}function mt(n,t,e){let i=n.nodes.reduce((V,k)=>Math.max(V,k.y),-110),o=n.nodes.length===0?28:i+138,r=[{sourceFieldId:t.sourceFieldId,operator:t.operator,value:t.value,compareMode:t.compareMode,compareFieldId:t.compareFieldId},...t.additionalConditions??[]],a=[],c=[],s=[];r.forEach((V,k$4)=>{let x=e();s.push(x),a.push({id:x,kind:`condition`,x:20,y:o+k$4*138,condition:k({fieldId:V.sourceFieldId,operator:V.operator,value:V.value},V.compareMode===`field`&&V.compareFieldId?{compareMode:`field`,compareFieldId:V.compareFieldId}:{})})});let u=e(),g=e(),v=o+Math.round((r.length-1)*138/2),_;if(r.length>1){_=e();let V=t.combinator??`AND`;a.push({id:_,kind:`group`,x:268,y:v,group:{combinator:V,label:`${V} (${r.length} rules)`}});for(let k of s)c.push({id:e(),fromNodeId:k,toNodeId:_});c.push({id:e(),fromNodeId:_,toNodeId:u})}else c.push({id:e(),fromNodeId:s[0],toNodeId:u});let y=[`setValue`,`min`,`max`,`pattern`,`customError`].includes(t.effectType);return a.push({id:u,kind:`effect`,x:516,y:v,effect:l(k({effectType:t.effectType},y?{setValue:t.setValue??``}:{}),{message:t.effectType===`customError`?t.message||t.setValue||`Rule failed`:t.message??``,enabled:!0,priority:100})}),a.push({id:g,kind:`target`,x:764,y:v,target:{fieldId:t.targetFieldId}}),c.push({id:e(),fromNodeId:u,toNodeId:g}),{doc:l(k({},n),{nodes:[...n.nodes,...a],edges:[...n.edges,...c]}),ids:k({conditionId:s[0],effectId:u,targetId:g},_?{groupId:_}:{})}}function vi(n,t,e){let i=new Map(n.nodes.map(u=>[u.id,u]));if(!i.has(t))return{doc:n};let o=/* @__PURE__ */ new Set([t]),r=[t];for(;r.length>0;){let u=r.shift();for(let g of n.edges)g.toNodeId===u&&!o.has(g.fromNodeId)&&(o.add(g.fromNodeId),r.push(g.fromNodeId))}for(let u of n.edges)u.fromNodeId===t&&o.add(u.toNodeId);let a=/* @__PURE__ */ new Map,c=[];for(let u of o){let g=i.get(u);if(!g)continue;let v=e();a.set(u,v),c.push(l(k({},JSON.parse(JSON.stringify(g))),{id:v,y:g.y+138}))}let s=[];for(let u of n.edges)if(o.has(u.fromNodeId)&&o.has(u.toNodeId)){let g=a.get(u.fromNodeId),v=a.get(u.toNodeId);g&&v&&s.push({id:e(),fromNodeId:g,toNodeId:v})}return{doc:l(k({},n),{nodes:[...n.nodes,...c],edges:[...n.edges,...s]}),clonedEffectId:a.get(t)}}function si(n){let t=Te(n),e=new Map(n.nodes.map(o=>[o.id,o])),i=/* @__PURE__ */ new Map;for(let o of t){let r=e.get(o.effectNodeId),a=`${o.effectNodeId}__${o.targetNodeId}`;i.set(a,{key:a,targetFieldId:o.targetFieldId,targetLabel:o.targetFieldLabel,effectType:o.effectType,setValue:r?.effect?.setValue??``,conditionText:o.conditionText,enabled:r?.effect?.enabled!==!1,priority:r?.effect?.priority??100,message:r?.effect?.message??``,sentence:o.sentence})}return i}function bi(n,t){let e=[],i=new Map(n.fields.map(s=>[s.id,s])),o=new Map(t.fields.map(s=>[s.id,s]));for(let[s,u]of o){let g=i.get(s);if(!g){e.push({id:`fld-add-${s}`,scope:`field`,changeType:`added`,severity:u.required?`breaking`:`non-breaking`,target:s,title:`Added field "${u.label}"${u.required?` (required)`:``}`,detail:u.required?`New required field "${s}" (${u.type}) will reject older payloads that omit it.`:`New optional field "${s}" (${u.type}) added to schema.`});continue}g.type!==u.type&&e.push({id:`fld-type-${s}`,scope:`field`,changeType:`modified`,severity:`breaking`,target:s,title:`Changed type of "${u.label}": ${g.type} -> ${u.type}`,detail:`Field "${s}" type changed from ${g.type} to ${u.type}.`}),!g.required&&u.required?e.push({id:`fld-req-on-${s}`,scope:`field`,changeType:`modified`,severity:`breaking`,target:s,title:`"${u.label}" became baseline required`,detail:`Baseline required toggled from false to true on "${s}".`}):g.required&&!u.required&&e.push({id:`fld-req-off-${s}`,scope:`field`,changeType:`modified`,severity:`non-breaking`,target:s,title:`"${u.label}" became optional`,detail:`Baseline required relaxed from true to false on "${s}".`})}for(let[s,u]of i)o.has(s)||e.push({id:`fld-rem-${s}`,scope:`field`,changeType:`removed`,severity:`breaking`,target:s,title:`Removed field "${u.label}"`,detail:`Field "${s}" existed in baseline schema and was removed.`});let r=si(n),a=si(t),c=/* @__PURE__ */ new Set([`required`,`min`,`max`,`pattern`,`customError`]);for(let[s,u]of a){let g=r.get(s);if(!g){let y=u.enabled&&c.has(u.effectType);e.push({id:`rule-add-${s}`,scope:`rule`,changeType:`added`,severity:y?`breaking`:`non-breaking`,target:u.targetFieldId,title:`Added ${u.effectType} rule on "${u.targetLabel}"`,detail:u.sentence});continue}let v=[],_=!1;g.conditionText!==u.conditionText&&(v.push(`Condition: "${g.conditionText}" -> "${u.conditionText}"`),_=!0),g.targetFieldId!==u.targetFieldId&&(v.push(`Target: ${g.targetFieldId} -> ${u.targetFieldId}`),_=!0),g.effectType!==u.effectType&&(v.push(`Effect: ${g.effectType} -> ${u.effectType}`),_=!0),g.setValue!==u.setValue&&(v.push(`Value/Constraint: "${g.setValue}" -> "${u.setValue}"`),(u.effectType===`min`&&Number(u.setValue)>Number(g.setValue)||u.effectType===`max`&&Number(u.setValue)<Number(g.setValue)||u.effectType===`pattern`||u.effectType===`customError`)&&(_=!0)),g.enabled!==u.enabled&&(v.push(`Enabled: ${g.enabled} -> ${u.enabled}`),u.enabled&&c.has(u.effectType)&&(_=!0)),g.priority!==u.priority&&v.push(`Priority: ${g.priority} -> ${u.priority}`),g.message!==u.message&&u.effectType===`customError`&&v.push(`Message: "${g.message}" -> "${u.message}"`),v.length>0&&e.push({id:`rule-mod-${s}`,scope:`rule`,changeType:`modified`,severity:_?`breaking`:`info`,target:u.targetFieldId,title:`Modified ${u.effectType} rule on "${u.targetLabel}"`,detail:v.join(` | `)})}for(let[s,u]of r)a.has(s)||e.push({id:`rule-rem-${s}`,scope:`rule`,changeType:`removed`,severity:u.enabled&&c.has(u.effectType)?`non-breaking`:`info`,target:u.targetFieldId,title:`Removed ${u.effectType} rule from "${u.targetLabel}"`,detail:u.sentence});return{baseName:n.name,targetName:t.name,breakingCount:e.filter(s=>s.severity===`breaking`).length,nonBreakingCount:e.filter(s=>s.severity===`non-breaking`).length,infoCount:e.filter(s=>s.severity===`info`).length,items:e}}var an=(n,t)=>t.id;function ln(n,t){if(n&1){let e=gE();Qo$1(0,`input`,28),jf(`input`,function(o){Sl(e);let r=mE(2);return Nl(r.newFieldEnumCsv.set(o.target.value))}),nc()}if(n&2){let e=mE(2);Af(`value`,e.newFieldEnumCsv())}}function sn(n,t){if(n&1){let e=gE();Qo$1(0,`div`,4)(1,`div`,8)(2,`input`,9),jf(`input`,function(o){Sl(e);let r=mE();return Nl(r.newFieldName.set(o.target.value))}),nc(),Qo$1(3,`select`,10),jf(`change`,function(o){Sl(e);let r=mE();return Nl(r.newFieldType.set(o.target.value))}),Qo$1(4,`option`,11),GE(5,`string`),nc(),Qo$1(6,`option`,12),GE(7,`number`),nc(),Qo$1(8,`option`,13),GE(9,`integer`),nc(),Qo$1(10,`option`,14),GE(11,`decimal`),nc(),Qo$1(12,`option`,15),GE(13,`boolean`),nc(),Qo$1(14,`option`,16),GE(15,`enum`),nc(),Qo$1(16,`option`,17),GE(17,`date`),nc(),Qo$1(18,`option`,18),GE(19,`datetime`),nc(),Qo$1(20,`option`,19),GE(21,`time`),nc(),Qo$1(22,`option`,20),GE(23,`guid`),nc(),Qo$1(24,`option`,21),GE(25,`array`),nc(),Qo$1(26,`option`,22),GE(27,`object`),nc()()(),rE(28,ln,1,1,`input`,23),Qo$1(29,`label`,24)(30,`input`,25),jf(`change`,function(o){Sl(e);let r=mE();return Nl(r.newFieldRequired.set(o.target.checked))}),nc(),Qo$1(31,`span`),GE(32,`Always required`),nc()(),Qo$1(33,`div`,26)(34,`button`,27),jf(`click`,function(){Sl(e);let o=mE();return Nl(o.submitNewField())}),GE(35,`Add to Schema`),nc(),Qo$1(36,`button`,27),jf(`click`,function(){Sl(e);let o=mE();return Nl(o.addOpen.set(!1))}),GE(37,`Cancel`),nc()()()}if(n&2){let e=mE();py(2),Af(`value`,e.newFieldName()),py(),Af(`value`,e.newFieldType()),py(25),iE(e.newFieldType()===`enum`?28:-1),py(2),Af(`checked`,e.newFieldRequired())}}function dn(n,t){n&1&&(Qo$1(0,`em`,34),GE(1,`*`),nc())}function cn(n,t){if(n&1){let e=gE();Qo$1(0,`button`,42),jf(`click`,function(){Sl(e);let o=mE().$implicit,r=mE();return Nl(r.removeField.emit(o.id))}),Qo$1(1,`mat-icon`),GE(2,`close`),nc()()}}function un(n,t){if(n&1&&(Qo$1(0,`span`,43),GE(1),nc()),n&2){let e=mE(2).$implicit;py(),ac(`enum(`,e.enumValues.length,`)`)}}function fn(n,t){n&1&&(Qo$1(0,`span`,44),GE(1,`Required`),nc())}function pn(n,t){n&1&&(Qo$1(0,`span`,45),GE(1,`Disabled`),nc())}function mn(n,t){n&1&&(Qo$1(0,`span`,46),GE(1,`Hidden`),nc())}function _n(n,t){n&1&&(Qo$1(0,`span`,44),GE(1,`Auto-Set`),nc())}function gn(n,t){n&1&&(Qo$1(0,`span`,47),GE(1,`Conflict`),nc())}function yn(n,t){if(n&1&&(Qo$1(0,`div`,37),rE(1,un,2,1,`span`,43),rE(2,fn,2,0,`span`,44),rE(3,pn,2,0,`span`,45),rE(4,mn,2,0,`span`,46),rE(5,_n,2,0,`span`,44),rE(6,gn,2,0,`span`,47),nc()),n&2){let e=mE().$implicit,i=KE(0);py(),iE(e.enumValues?.length?1:-1),py(),iE(i?.required?2:-1),py(),iE(i?.disabled?3:-1),py(),iE(i?.hidden?4:-1),py(),iE(i?.hasValueOverride?5:-1),py(),iE(i?.conflict?6:-1)}}function vn(n,t){if(n&1){let e=gE();Qo$1(0,`input`,51),jf(`input`,function(o){Sl(e);let r=mE(3);return Nl(r.editEnumCsv.set(o.target.value))}),nc()}if(n&2){let e=mE(3);Af(`value`,e.editEnumCsv())}}function bn(n,t){if(n&1){let e=gE();Qo$1(0,`div`,38)(1,`div`,8)(2,`input`,48),jf(`input`,function(o){Sl(e);let r=mE(2);return Nl(r.editLabel.set(o.target.value))}),nc(),Qo$1(3,`select`,49),jf(`change`,function(o){Sl(e);let r=mE(2);return Nl(r.editType.set(o.target.value))}),Qo$1(4,`option`,11),GE(5,`string`),nc(),Qo$1(6,`option`,12),GE(7,`number`),nc(),Qo$1(8,`option`,13),GE(9,`integer`),nc(),Qo$1(10,`option`,14),GE(11,`decimal`),nc(),Qo$1(12,`option`,15),GE(13,`boolean`),nc(),Qo$1(14,`option`,16),GE(15,`enum`),nc(),Qo$1(16,`option`,17),GE(17,`date`),nc(),Qo$1(18,`option`,18),GE(19,`datetime`),nc(),Qo$1(20,`option`,19),GE(21,`time`),nc(),Qo$1(22,`option`,20),GE(23,`guid`),nc(),Qo$1(24,`option`,21),GE(25,`array`),nc(),Qo$1(26,`option`,22),GE(27,`object`),nc()()(),rE(28,vn,1,1,`input`,50),Qo$1(29,`label`,24)(30,`input`,25),jf(`change`,function(o){Sl(e);let r=mE(2);return Nl(r.editRequired.set(o.target.checked))}),nc(),Qo$1(31,`span`),GE(32,`Always required`),nc()(),Qo$1(33,`div`,26)(34,`button`,27),jf(`click`,function(){Sl(e);let o=mE().$implicit,r=mE();return Nl(r.saveFieldEdit(o))}),GE(35,`Save`),nc(),Qo$1(36,`button`,27),jf(`click`,function(){Sl(e);let o=mE(2);return Nl(o.editingFieldId.set(null))}),GE(37,`Cancel`),nc()()()}if(n&2){let e=mE(2);py(2),Af(`value`,e.editLabel()),py(),Af(`value`,e.editType()),py(25),iE(e.editType()===`enum`?28:-1),py(2),Af(`checked`,e.editRequired())}}function hn(n,t){if(n&1){let e=gE();sp(0),Qo$1(1,`div`,29),jf(`contextmenu`,function(o){let r=Sl(e).$implicit,a=mE();return Nl(a.fieldContextMenu.emit({event:o,field:r}))}),Qo$1(2,`div`,30)(3,`button`,31),jf(`click`,function(){let o=Sl(e).$implicit,r=mE();return Nl(r.fieldSelected.emit(o.id))}),Qo$1(4,`span`,32),GE(5),nc(),Qo$1(6,`span`,33),GE(7),rE(8,dn,2,0,`em`,34),nc()(),Qo$1(9,`button`,35),jf(`click`,function(){let o=Sl(e).$implicit,r=mE();return Nl(r.startEditField(o))}),Qo$1(10,`mat-icon`),GE(11,`edit`),nc()(),rE(12,cn,3,0,`button`,36),nc(),rE(13,yn,7,6,`div`,37),rE(14,bn,38,4,`div`,38),Qo$1(15,`div`,39)(16,`button`,40),jf(`click`,function(){let o=Sl(e).$implicit,r=mE();return Nl(r.addConditionForField.emit(o.id))}),GE(17,` + Condition `),nc(),Qo$1(18,`button`,41),jf(`click`,function(){let o=Sl(e).$implicit,r=mE();return Nl(r.addTargetForField.emit(o.id))}),GE(19,` + Target `),nc()()()}if(n&2){let e=t.$implicit,i=mE(),o=YE(i.fieldStates()[e.id]);py(),Wf(`selected`,i.selectedFieldId()===e.id)(`is-hidden`,o?.hidden)(`is-conflict`,o?.conflict),py(2),kf(`title`,e.label+` (`+e.name+`)`),py(2),Xf(e.type),py(),kf(`title`,e.name),py(),ac(` `,e.name),py(),iE(o?.required??e.required?8:-1),py(4),iE(i.fields().length>1?12:-1),py(),iE(e.enumValues?.length||o?.required||o?.disabled||o?.hidden||o?.hasValueOverride||o?.conflict?13:-1),py(),iE(i.editingFieldId()===e.id?14:-1)}}function xn(n,t){n&1&&(Qo$1(0,`div`,7),GE(1,`No matching fields. Add a field or import JSON / Schema.`),nc())}var tt=class n{fields=DR.required();fieldStates=DR({});selectedFieldId=DR(null);fieldSelected=IR();addConditionForField=IR();addTargetForField=IR();createField=IR();updateField=IR();removeField=IR();fieldContextMenu=IR();filterQuery=$n$1(``);addOpen=$n$1(!1);newFieldName=$n$1(``);newFieldType=$n$1(`string`);newFieldEnumCsv=$n$1(``);newFieldRequired=$n$1(!1);editingFieldId=$n$1(null);editLabel=$n$1(``);editType=$n$1(`string`);editEnumCsv=$n$1(``);editRequired=$n$1(!1);filteredFields=DI(()=>{let t=this.filterQuery().trim().toLowerCase(),e=this.fields();return t?e.filter(i=>i.name.toLowerCase().includes(t)||i.label.toLowerCase().includes(t)||i.type.toLowerCase().includes(t)):e});submitNewField(){let t=this.newFieldName().trim();if(!t)return;let e=t.replace(/\s+/g,`_`),i=this.newFieldType(),o=i===`enum`?this.newFieldEnumCsv().split(`,`).map(r=>r.trim()).filter(Boolean):void 0;this.createField.emit({id:e,name:e,label:oe(e),type:i,required:this.newFieldRequired(),enumValues:o&&o.length>0?o:i===`enum`?[`optionA`,`optionB`]:void 0,defaultValue:i===`boolean`?!1:i===`number`||i===`integer`||i===`decimal`?0:i===`array`?[]:i===`object`?{}:o?.[0]??``}),this.newFieldName.set(``),this.newFieldEnumCsv.set(``),this.newFieldRequired.set(!1),this.addOpen.set(!1)}startEditField(t){if(this.editingFieldId()===t.id){this.editingFieldId.set(null);return}this.editingFieldId.set(t.id),this.editLabel.set(t.label),this.editType.set(t.type),this.editEnumCsv.set(t.enumValues?.join(`, `)??``),this.editRequired.set(!!t.required)}saveFieldEdit(t){let e=this.editType(),i=e===`enum`?this.editEnumCsv().split(`,`).map(o=>o.trim()).filter(Boolean):void 0;this.updateField.emit(l(k({},t),{label:this.editLabel().trim()||t.label,type:e,required:this.editRequired(),enumValues:i&&i.length>0?i:e===`enum`?[`optionA`,`optionB`]:void 0,defaultValue:e===`boolean`?!!t.defaultValue:e===`number`||e===`integer`||e===`decimal`?typeof t.defaultValue==`number`?t.defaultValue:0:i?.[0]??(typeof t.defaultValue==`string`?t.defaultValue:``)})),this.editingFieldId.set(null)}static ɵfac=function(e){return new(e||n)};static ɵcmp=Lv({type:n,selectors:[[`app-schema-field-panel`]],inputs:{fields:[1,`fields`],fieldStates:[1,`fieldStates`],selectedFieldId:[1,`selectedFieldId`]},outputs:{fieldSelected:`fieldSelected`,addConditionForField:`addConditionForField`,addTargetForField:`addTargetForField`,createField:`createField`,updateField:`updateField`,removeField:`removeField`,fieldContextMenu:`fieldContextMenu`},decls:13,vars:3,consts:[[1,`sfp-panel`],[1,`sfp-search-row`],[`type`,`search`,`placeholder`,`Filter fields…`,`aria-label`,`Filter schema fields`,1,`sfp-search-input`,3,`input`,`value`],[`type`,`button`,`aria-label`,`Add custom field`,`title`,`Add a new schema field`,1,`sfp-action-btn`,3,`click`],[1,`sfp-add-drawer`],[1,`sfp-list`],[1,`sfp-row`,3,`selected`,`is-hidden`,`is-conflict`],[1,`sfp-empty`],[1,`sfp-add-grid`],[`type`,`text`,`placeholder`,`fieldName or items[*].qty`,`aria-label`,`New field name`,3,`input`,`value`],[`aria-label`,`New field type`,3,`change`,`value`],[`value`,`string`],[`value`,`number`],[`value`,`integer`],[`value`,`decimal`],[`value`,`boolean`],[`value`,`enum`],[`value`,`date`],[`value`,`datetime`],[`value`,`time`],[`value`,`guid`],[`value`,`array`],[`value`,`object`],[`type`,`text`,`placeholder`,`Enum choices: basic, pro, enterprise`,`aria-label`,`Enum values comma separated`,1,`sfp-search-input`,3,`value`],[1,`sfp-check-line`],[`type`,`checkbox`,3,`change`,`checked`],[1,`sfp-add-actions`],[`type`,`button`,1,`sfp-action-btn`,3,`click`],[`type`,`text`,`placeholder`,`Enum choices: basic, pro, enterprise`,`aria-label`,`Enum values comma separated`,1,`sfp-search-input`,3,`input`,`value`],[1,`sfp-row`,3,`contextmenu`],[1,`sfp-row-head`],[`type`,`button`,1,`sfp-select-btn`,3,`click`],[1,`sfp-type-badge`],[1,`sfp-name`],[1,`sfp-req-star`],[`type`,`button`,`aria-label`,`Edit field`,`title`,`Edit field label, type & enum choices`,1,`sfp-action-btn`,3,`click`],[`type`,`button`,`aria-label`,`Remove field`,`title`,`Remove field from schema`,1,`sfp-action-btn`,`danger`],[1,`sfp-badges`],[1,`sfp-edit-box`],[1,`sfp-row-actions`],[`type`,`button`,`title`,`Add Condition block driven by this field`,1,`sfp-action-btn`,3,`click`],[`type`,`button`,`title`,`Add Target block affected by rules`,1,`sfp-action-btn`,3,`click`],[`type`,`button`,`aria-label`,`Remove field`,`title`,`Remove field from schema`,1,`sfp-action-btn`,`danger`,3,`click`],[1,`sfp-chip`],[1,`sfp-chip`,`req`],[1,`sfp-chip`,`dis`],[1,`sfp-chip`,`hid`],[1,`sfp-chip`,`conflict`],[`type`,`text`,`placeholder`,`Display label`,`aria-label`,`Edit field label`,3,`input`,`value`],[`aria-label`,`Edit field type`,3,`change`,`value`],[`type`,`text`,`placeholder`,`current, saving, business`,`aria-label`,`Edit enum values comma separated`,1,`sfp-search-input`,3,`value`],[`type`,`text`,`placeholder`,`current, saving, business`,`aria-label`,`Edit enum values comma separated`,1,`sfp-search-input`,3,`input`,`value`]],template:function(e,i){e&1&&(Qo$1(0,`div`,0)(1,`div`,1)(2,`input`,2),jf(`input`,function(r){return i.filterQuery.set(r.target.value)}),nc(),Qo$1(3,`button`,3),jf(`click`,function(){return i.addOpen.set(!i.addOpen())}),Qo$1(4,`mat-icon`),GE(5,`add`),nc(),Qo$1(6,`span`),GE(7,`Field`),nc()()(),rE(8,sn,38,4,`div`,4),Qo$1(9,`div`,5),cE(10,hn,20,15,`div`,6,an,!1,xn,2,0,`div`,7),nc()()),e&2&&(py(2),Af(`value`,i.filterQuery()),py(6),iE(i.addOpen()?8:-1),py(2),lE(i.filteredFields()))},dependencies:[Ue,Ge$1],styles:[`[_nghost-%COMP%]{display:flex;flex-direction:column;min-height:0;height:100%}.sfp-panel[_ngcontent-%COMP%]{display:flex;flex-direction:column;height:100%;min-height:0;background:var(--%NS%dt-surface)}.sfp-search-row[_ngcontent-%COMP%]{display:flex;align-items:center;gap:6px;padding:8px 10px;border-bottom:1px solid var(--%NS%dt-border);background:var(--%NS%dt-surface-header)}.sfp-search-input[_ngcontent-%COMP%]{flex:1 1 auto;min-width:0;min-height:30px;padding:4px 10px;border-radius:var(--%NS%dt-radius-pill);border:1px solid var(--%NS%dt-border);background:var(--%NS%dt-surface-2);color:var(--%NS%dt-text);font-family:var(--%NS%dt-font);font-size:var(--%NS%dt-font-xs)}.sfp-search-input[_ngcontent-%COMP%]:focus{outline:none;border-color:var(--%NS%dt-accent)}.sfp-add-drawer[_ngcontent-%COMP%]{display:flex;flex-direction:column;gap:6px;padding:8px 10px;border-bottom:1px solid var(--%NS%dt-border);background:var(--%NS%dt-surface-2)}.sfp-add-grid[_ngcontent-%COMP%]{display:grid;grid-template-columns:1fr 100px;gap:6px}.sfp-add-grid[_ngcontent-%COMP%]   input[_ngcontent-%COMP%], .sfp-add-grid[_ngcontent-%COMP%]   select[_ngcontent-%COMP%]{min-width:0;min-height:30px;padding:4px 8px;border-radius:var(--%NS%dt-radius-sm);border:1px solid var(--%NS%dt-border);background:var(--%NS%dt-surface);color:var(--%NS%dt-text);font-family:var(--%NS%dt-font);font-size:var(--%NS%dt-font-xs)}.sfp-add-actions[_ngcontent-%COMP%]{display:flex;align-items:center;gap:6px;flex-wrap:wrap}.sfp-edit-box[_ngcontent-%COMP%]{display:flex;flex-direction:column;gap:6px;padding:8px;border-radius:var(--%NS%dt-radius-sm);border:1px solid var(--%NS%dt-border);background:var(--%NS%dt-surface-2)}.sfp-check-line[_ngcontent-%COMP%]{display:inline-flex;align-items:center;gap:6px;font-size:var(--%NS%dt-font-xs);color:var(--%NS%dt-text);cursor:pointer}.sfp-list[_ngcontent-%COMP%]{flex:1 1 auto;min-height:0;overflow-y:auto;padding:6px;display:flex;flex-direction:column;gap:6px;background:var(--%NS%dt-surface-2)}.sfp-row[_ngcontent-%COMP%]{display:flex;flex-direction:column;gap:6px;padding:8px 10px;border-radius:var(--%NS%dt-radius-md);border:1px solid var(--%NS%dt-border);background:var(--%NS%dt-surface);color:var(--%NS%dt-text)}.sfp-row.selected[_ngcontent-%COMP%]{border-color:var(--%NS%dt-accent);box-shadow:0 0 0 1px var(--%NS%dt-focus-ring)}.sfp-row.is-hidden[_ngcontent-%COMP%]{border-style:dashed;background:var(--%NS%dt-surface-header)}.sfp-row.is-conflict[_ngcontent-%COMP%]{border-color:var(--%NS%dt-error)}.sfp-row-head[_ngcontent-%COMP%]{display:flex;align-items:center;gap:6px;min-width:0}.sfp-select-btn[_ngcontent-%COMP%]{flex:1 1 auto;min-width:0;display:flex;align-items:center;gap:6px;padding:0;border:0;background:transparent;color:inherit;font:inherit;text-align:left;cursor:pointer}@media(max-width:760px){.sfp-select-btn[_ngcontent-%COMP%]{min-height:var(--%NS%dt-touch-min)}}.sfp-type-badge[_ngcontent-%COMP%]{font-size:var(--%NS%dt-font-xs);font-weight:700;padding:1px 6px;border-radius:var(--%NS%dt-radius-xs);font-family:var(--%NS%dt-code-font);background:var(--%NS%dt-surface-2);border:1px solid var(--%NS%dt-border);color:var(--%NS%dt-text);flex-shrink:0}.sfp-name[_ngcontent-%COMP%]{flex:1 1 auto;min-width:0;font-size:var(--%NS%dt-font-xs);font-weight:600;font-family:var(--%NS%dt-code-font);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.sfp-req-star[_ngcontent-%COMP%]{color:var(--%NS%dt-diagram-req-star);font-style:normal;font-weight:700;margin-left:2px}.sfp-badges[_ngcontent-%COMP%]{display:flex;align-items:center;flex-wrap:wrap;gap:4px}.sfp-chip[_ngcontent-%COMP%]{font-size:var(--%NS%dt-font-xs);font-weight:700;padding:1px 6px;border-radius:var(--%NS%dt-radius-pill);border:1px solid var(--%NS%dt-border);background:var(--%NS%dt-surface-2);color:var(--%NS%dt-text-muted)}.sfp-chip.req[_ngcontent-%COMP%]{border-color:var(--%NS%dt-accent-border);background:var(--%NS%dt-accent-soft);color:var(--%NS%dt-accent-text)}.sfp-chip.dis[_ngcontent-%COMP%]{border-color:var(--%NS%dt-warning-border);background:var(--%NS%dt-warning-bg);color:var(--%NS%dt-warning)}.sfp-chip.hid[_ngcontent-%COMP%]{border-color:var(--%NS%dt-border-strong);background:var(--%NS%dt-surface-header);color:var(--%NS%dt-text-muted)}.sfp-chip.conflict[_ngcontent-%COMP%]{border-color:var(--%NS%dt-error-border);background:var(--%NS%dt-error-bg);color:var(--%NS%dt-error)}.sfp-row-actions[_ngcontent-%COMP%]{display:flex;align-items:center;flex-wrap:wrap;gap:4px}.sfp-action-btn[_ngcontent-%COMP%]{display:inline-flex;align-items:center;gap:3px;min-height:24px;padding:2px 8px;border-radius:var(--%NS%dt-radius-pill);border:1px solid var(--%NS%dt-border);background:var(--%NS%dt-surface-2);color:var(--%NS%dt-text);font-family:var(--%NS%dt-font);font-size:var(--%NS%dt-font-xs);font-weight:600;cursor:pointer}.sfp-action-btn[_ngcontent-%COMP%]   mat-icon[_ngcontent-%COMP%]{font-size:14px;width:14px;height:14px}.sfp-action-btn[_ngcontent-%COMP%]:hover{border-color:var(--%NS%dt-accent-border);background:var(--%NS%dt-accent-soft);color:var(--%NS%dt-accent-text)}.sfp-action-btn.danger[_ngcontent-%COMP%]:hover{border-color:var(--%NS%dt-error-border);background:var(--%NS%dt-error-bg);color:var(--%NS%dt-error)}@media(max-width:760px){.sfp-action-btn[_ngcontent-%COMP%]{min-height:var(--%NS%dt-touch-min)}}.sfp-empty[_ngcontent-%COMP%]{padding:20px 12px;text-align:center;font-size:var(--%NS%dt-font-xs);color:var(--%NS%dt-text-muted)}`]})};function I(n){return`'${(n??``).replace(/'/g,`''`)}'`}function Se(n){return n.toLowerCase().replace(/[^a-z0-9]+/g,`-`).replace(/^-+|-+$/g,``)||`validation-rule-set`}function _t(n,t,e=/* @__PURE__ */ new Set){if(e.has(n))return{kind:`unwired`};let i=new Set(e);i.add(n);let o=t.nodes.find(c=>c.id===n);if(!o)return{kind:`unwired`};if(o.kind===`condition`&&o.condition)return k({kind:`condition`,fieldId:o.condition.fieldId,operator:o.condition.operator,value:o.condition.value},o.condition.compareMode===`field`&&o.condition.compareFieldId?{compareMode:`field`,compareFieldId:o.condition.compareFieldId}:{});let a=t.edges.filter(c=>c.toNodeId===n).map(c=>c.fromNodeId).map(c=>_t(c,t,i));return o.kind===`group`&&o.group?{kind:`group`,combinator:o.group.combinator,negate:!!o.group.negate,children:a}:a.length===1?a[0]:{kind:`group`,combinator:`OR`,negate:!1,children:a}}var Ei=/* @__PURE__ */ new Set([`setValue`,`min`,`max`,`pattern`,`customError`]);function Cn(n){let t=new Map(n.nodes.map(o=>[o.id,o])),e=new Map(n.fields.map(o=>[o.id,o])),i=[];for(let o of n.edges){let r=t.get(o.fromNodeId),a=t.get(o.toNodeId);if(!r||r.kind!==`effect`||!r.effect||!a||a.kind!==`target`||!a.target)continue;let c=_t(r.id,n),s=_e(r.id,n),u=e.get(a.target.fieldId)?.label??a.target.fieldId,g=r.effect.effectType,v=Ei.has(g)?r.effect.setValue??``:g===`clearValue`?``:null,_=typeof r.effect.priority==`number`&&Number.isFinite(r.effect.priority)?Math.round(r.effect.priority):100,y=r.effect.enabled!==!1;i.push({compiledId:`${r.id}__${a.id}`,targetFieldId:a.target.fieldId,effectType:g,effectValue:v,conditionExprJson:JSON.stringify(c),englishSummary:`When ${s} -> ${g}${v!==null?` (${v})`:``} ${u}`,effectMessage:r.effect.message??``,priority:_,isActive:y})}return i.sort((o,r)=>o.priority-r.priority||o.compiledId.localeCompare(r.compiledId)),i}function hi(n){return n===`sqlserver`?`-- ============================================================================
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
    effect_type      NVARCHAR(24)  NULL CHECK (effect_type IS NULL OR effect_type IN ('required', 'disabled', 'hidden', 'setValue', 'clearValue', 'customError', 'min', 'max', 'pattern')),
    effect_value     NVARCHAR(MAX) NULL,
    effect_message   NVARCHAR(500) NULL,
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
    effect_type          NVARCHAR(24)  NOT NULL CHECK (effect_type IN ('required', 'disabled', 'hidden', 'setValue', 'clearValue', 'customError', 'min', 'max', 'pattern')),
    effect_value         NVARCHAR(MAX) NULL,
    condition_expr_json  NVARCHAR(MAX) NOT NULL,
    english_summary      NVARCHAR(500) NOT NULL,
    effect_message       NVARCHAR(500) NULL,
    priority             INT           NOT NULL DEFAULT 100,
    is_active            BIT           NOT NULL DEFAULT 1,
    CONSTRAINT PK_vr_compiled_rules PRIMARY KEY (rule_set_key, compiled_rule_id),
    CONSTRAINT FK_vr_compiled_ruleset FOREIGN KEY (rule_set_key) REFERENCES dbo.vr_rule_sets (rule_set_key) ON DELETE CASCADE
  );
END;`:n===`postgresql`?`-- ============================================================================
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
  effect_type      VARCHAR(24)  CHECK (effect_type IS NULL OR effect_type IN ('required', 'disabled', 'hidden', 'setValue', 'clearValue', 'customError', 'min', 'max', 'pattern')),
  effect_value     TEXT,
  effect_message   VARCHAR(500),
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
  effect_type          VARCHAR(24)  NOT NULL CHECK (effect_type IN ('required', 'disabled', 'hidden', 'setValue', 'clearValue', 'customError', 'min', 'max', 'pattern')),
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
);`}function xi(n,t,e){let i=I(e),o=I(JSON.stringify(n.fields)),r=n.scenarios?.length?I(JSON.stringify(n.scenarios)):`NULL`,a=Cn(n),c=n.nodes.map(_=>{let y=_.condition?.fieldId??_.target?.fieldId??null,V=_.condition?.operator??null,k=_.condition?_.condition.value:null,x=_.condition?.compareMode??(_.kind===`condition`?`constant`:null),T=_.condition?.compareMode===`field`?_.condition.compareFieldId??null:null,S=_.group?.combinator??null,b=_.group?.negate?1:0,R=_.effect?.effectType??null,A=R&&Ei.has(R)?_.effect.setValue??``:R===`clearValue`?``:null,U=_.effect?.message??null,O=_.effect?.enabled===!1?0:1,F=typeof _.effect?.priority==`number`?Math.round(_.effect.priority):100,j=_.effect?.onlyIfEmpty?1:0,z=_.effect?.resetOnFalse?1:0,X=_.group?.label??null;return{id:_.id,kind:_.kind,fieldId:y,op:V,val:k,compareMode:x,compareFieldId:T,comb:S,neg:b,effType:R,effVal:A,effMsg:U,isEnabled:O,priority:F,onlyIfEmpty:j,resetOnFalse:z,label:X,x:Math.round(_.x),y:Math.round(_.y)}});if(t===`sqlserver`){let _=c.map(x=>I(x.id)).join(`, `),y=n.edges.map(x=>I(x.id)).join(`, `),V=a.map(x=>I(x.compiledId)).join(`, `),k=[`-- ============================================================================`,`-- Dynamic Save / Update Query (INSERT + UPDATE via MERGE) for: ${n.name}`,`-- Nodes: ${n.nodes.length} | Wires: ${n.edges.length} | Compiled Rules: ${a.length}`,`-- ============================================================================`,`BEGIN TRANSACTION;`,``,`-- 1. Insert or update rule set metadata`,`MERGE INTO dbo.vr_rule_sets AS target`,`USING (VALUES (${i}, ${I(n.name)}, ${n.version}, ${o}, ${r})) AS src (rule_set_key, name, version, schema_fields_json, scenarios_json)`,`ON target.rule_set_key = src.rule_set_key`,`WHEN MATCHED THEN`,`  UPDATE SET name = src.name, version = target.version + 1, schema_fields_json = src.schema_fields_json, scenarios_json = src.scenarios_json, updated_at = SYSUTCDATETIME()`,`WHEN NOT MATCHED THEN`,`  INSERT (rule_set_key, name, version, schema_fields_json, scenarios_json) VALUES (src.rule_set_key, src.name, src.version, src.schema_fields_json, src.scenarios_json);`,``,`-- 2. Remove deleted edges / blocks / compiled rules for this rule set`,n.edges.length?`DELETE FROM dbo.vr_rule_edges WHERE rule_set_key = ${i} AND edge_id NOT IN (${y});`:`DELETE FROM dbo.vr_rule_edges WHERE rule_set_key = ${i};`,c.length?`DELETE FROM dbo.vr_rule_blocks WHERE rule_set_key = ${i} AND block_id NOT IN (${_});`:`DELETE FROM dbo.vr_rule_blocks WHERE rule_set_key = ${i};`,a.length?`DELETE FROM dbo.vr_compiled_rules WHERE rule_set_key = ${i} AND compiled_rule_id NOT IN (${V});`:`DELETE FROM dbo.vr_compiled_rules WHERE rule_set_key = ${i};`];if(c.length>0){k.push(``,`-- 3. Upsert visual blocks (Condition / Group / Effect / Target)`);let x=c.map(T=>`  (${i}, ${I(T.id)}, ${I(T.kind)}, ${T.fieldId?I(T.fieldId):`NULL`}, ${T.op?I(T.op):`NULL`}, ${T.val!==null?I(T.val):`NULL`}, ${T.compareMode?I(T.compareMode):`NULL`}, ${T.compareFieldId?I(T.compareFieldId):`NULL`}, ${T.comb?I(T.comb):`NULL`}, ${T.neg}, ${T.effType?I(T.effType):`NULL`}, ${T.effVal!==null?I(T.effVal):`NULL`}, ${T.effMsg?I(T.effMsg):`NULL`}, ${T.isEnabled}, ${T.priority}, ${T.onlyIfEmpty}, ${T.resetOnFalse}, ${T.label?I(T.label):`NULL`}, ${T.x}, ${T.y})`).join(`,
`);k.push(`MERGE INTO dbo.vr_rule_blocks AS target`,`USING (VALUES
${x}
) AS src (rule_set_key, block_id, block_kind, field_id, operator, compare_value, compare_mode, compare_field_id, combinator, negate_flag, effect_type, effect_value, effect_message, is_enabled, priority, only_if_empty, reset_on_false, label, pos_x, pos_y)`,`ON target.rule_set_key = src.rule_set_key AND target.block_id = src.block_id`,`WHEN MATCHED THEN`,`  UPDATE SET block_kind = src.block_kind, field_id = src.field_id, operator = src.operator, compare_value = src.compare_value, compare_mode = src.compare_mode, compare_field_id = src.compare_field_id, combinator = src.combinator, negate_flag = src.negate_flag, effect_type = src.effect_type, effect_value = src.effect_value, effect_message = src.effect_message, is_enabled = src.is_enabled, priority = src.priority, only_if_empty = src.only_if_empty, reset_on_false = src.reset_on_false, label = src.label, pos_x = src.pos_x, pos_y = src.pos_y`,`WHEN NOT MATCHED THEN`,`  INSERT (rule_set_key, block_id, block_kind, field_id, operator, compare_value, compare_mode, compare_field_id, combinator, negate_flag, effect_type, effect_value, effect_message, is_enabled, priority, only_if_empty, reset_on_false, label, pos_x, pos_y)`,`  VALUES (src.rule_set_key, src.block_id, src.block_kind, src.field_id, src.operator, src.compare_value, src.compare_mode, src.compare_field_id, src.combinator, src.negate_flag, src.effect_type, src.effect_value, src.effect_message, src.is_enabled, src.priority, src.only_if_empty, src.reset_on_false, src.label, src.pos_x, src.pos_y);`)}if(n.edges.length>0){k.push(``,`-- 4. Upsert block connection wires`);let x=n.edges.map(T=>`  (${i}, ${I(T.id)}, ${I(T.fromNodeId)}, ${I(T.toNodeId)})`).join(`,
`);k.push(`MERGE INTO dbo.vr_rule_edges AS target`,`USING (VALUES
${x}
) AS src (rule_set_key, edge_id, from_block_id, to_block_id)`,`ON target.rule_set_key = src.rule_set_key AND target.edge_id = src.edge_id`,`WHEN MATCHED THEN`,`  UPDATE SET from_block_id = src.from_block_id, to_block_id = src.to_block_id`,`WHEN NOT MATCHED THEN`,`  INSERT (rule_set_key, edge_id, from_block_id, to_block_id) VALUES (src.rule_set_key, src.edge_id, src.from_block_id, src.to_block_id);`)}if(a.length>0){k.push(``,`-- 5. Upsert compiled runtime rules (for fast API/backend lookup)`);let x=a.map(T=>`  (${i}, ${I(T.compiledId)}, ${I(T.targetFieldId)}, ${I(T.effectType)}, ${T.effectValue!==null?I(T.effectValue):`NULL`}, ${I(T.conditionExprJson)}, ${I(T.englishSummary)}, ${T.effectMessage?I(T.effectMessage):`NULL`}, ${T.priority}, ${T.isActive?1:0})`).join(`,
`);k.push(`MERGE INTO dbo.vr_compiled_rules AS target`,`USING (VALUES
${x}
) AS src (rule_set_key, compiled_rule_id, target_field_id, effect_type, effect_value, condition_expr_json, english_summary, effect_message, priority, is_active)`,`ON target.rule_set_key = src.rule_set_key AND target.compiled_rule_id = src.compiled_rule_id`,`WHEN MATCHED THEN`,`  UPDATE SET target_field_id = src.target_field_id, effect_type = src.effect_type, effect_value = src.effect_value, condition_expr_json = src.condition_expr_json, english_summary = src.english_summary, effect_message = src.effect_message, priority = src.priority, is_active = src.is_active`,`WHEN NOT MATCHED THEN`,`  INSERT (rule_set_key, compiled_rule_id, target_field_id, effect_type, effect_value, condition_expr_json, english_summary, effect_message, priority, is_active)`,`  VALUES (src.rule_set_key, src.compiled_rule_id, src.target_field_id, src.effect_type, src.effect_value, src.condition_expr_json, src.english_summary, src.effect_message, src.priority, src.is_active);`)}return k.push(``,`COMMIT TRANSACTION;`,``,`-- Verify saved rules:`,`SELECT target_field_id, effect_type, effect_value, priority, is_active, english_summary, condition_expr_json FROM dbo.vr_compiled_rules WHERE rule_set_key = ${i} ORDER BY priority;`),k.join(`
`)}if(t===`postgresql`){let _=c.map(x=>I(x.id)).join(`, `),y=n.edges.map(x=>I(x.id)).join(`, `),V=a.map(x=>I(x.compiledId)).join(`, `),k=[`-- ============================================================================`,`-- Dynamic Save / Update Query (INSERT ... ON CONFLICT DO UPDATE) for: ${n.name}`,`-- Nodes: ${n.nodes.length} | Wires: ${n.edges.length} | Compiled Rules: ${a.length}`,`-- ============================================================================`,`BEGIN;`,``,`INSERT INTO vr_rule_sets (rule_set_key, name, version, schema_fields_json, scenarios_json)`,`VALUES (${i}, ${I(n.name)}, ${n.version}, ${o}::jsonb, ${r===`NULL`?`NULL`:`${r}::jsonb`})`,`ON CONFLICT (rule_set_key) DO UPDATE SET`,`  name = EXCLUDED.name,`,`  version = vr_rule_sets.version + 1,`,`  schema_fields_json = EXCLUDED.schema_fields_json,`,`  scenarios_json = EXCLUDED.scenarios_json,`,`  updated_at = NOW();`,``,n.edges.length?`DELETE FROM vr_rule_edges WHERE rule_set_key = ${i} AND edge_id NOT IN (${y});`:`DELETE FROM vr_rule_edges WHERE rule_set_key = ${i};`,c.length?`DELETE FROM vr_rule_blocks WHERE rule_set_key = ${i} AND block_id NOT IN (${_});`:`DELETE FROM vr_rule_blocks WHERE rule_set_key = ${i};`,a.length?`DELETE FROM vr_compiled_rules WHERE rule_set_key = ${i} AND compiled_rule_id NOT IN (${V});`:`DELETE FROM vr_compiled_rules WHERE rule_set_key = ${i};`];if(c.length>0){let x=c.map(T=>`  (${i}, ${I(T.id)}, ${I(T.kind)}, ${T.fieldId?I(T.fieldId):`NULL`}, ${T.op?I(T.op):`NULL`}, ${T.val!==null?I(T.val):`NULL`}, ${T.compareMode?I(T.compareMode):`NULL`}, ${T.compareFieldId?I(T.compareFieldId):`NULL`}, ${T.comb?I(T.comb):`NULL`}, ${T.neg?`TRUE`:`FALSE`}, ${T.effType?I(T.effType):`NULL`}, ${T.effVal!==null?I(T.effVal):`NULL`}, ${T.effMsg?I(T.effMsg):`NULL`}, ${T.isEnabled?`TRUE`:`FALSE`}, ${T.priority}, ${T.onlyIfEmpty?`TRUE`:`FALSE`}, ${T.resetOnFalse?`TRUE`:`FALSE`}, ${T.label?I(T.label):`NULL`}, ${T.x}, ${T.y})`).join(`,
`);k.push(``,`INSERT INTO vr_rule_blocks (rule_set_key, block_id, block_kind, field_id, operator, compare_value, compare_mode, compare_field_id, combinator, negate_flag, effect_type, effect_value, effect_message, is_enabled, priority, only_if_empty, reset_on_false, label, pos_x, pos_y)`,`VALUES
${x}`,`ON CONFLICT (rule_set_key, block_id) DO UPDATE SET`,`  block_kind = EXCLUDED.block_kind, field_id = EXCLUDED.field_id, operator = EXCLUDED.operator,`,`  compare_value = EXCLUDED.compare_value, compare_mode = EXCLUDED.compare_mode, compare_field_id = EXCLUDED.compare_field_id,`,`  combinator = EXCLUDED.combinator, negate_flag = EXCLUDED.negate_flag, effect_type = EXCLUDED.effect_type,`,`  effect_value = EXCLUDED.effect_value, effect_message = EXCLUDED.effect_message, is_enabled = EXCLUDED.is_enabled,`,`  priority = EXCLUDED.priority, only_if_empty = EXCLUDED.only_if_empty, reset_on_false = EXCLUDED.reset_on_false,`,`  label = EXCLUDED.label, pos_x = EXCLUDED.pos_x, pos_y = EXCLUDED.pos_y;`)}if(n.edges.length>0){let x=n.edges.map(T=>`  (${i}, ${I(T.id)}, ${I(T.fromNodeId)}, ${I(T.toNodeId)})`).join(`,
`);k.push(``,`INSERT INTO vr_rule_edges (rule_set_key, edge_id, from_block_id, to_block_id)`,`VALUES
${x}`,`ON CONFLICT (rule_set_key, edge_id) DO UPDATE SET`,`  from_block_id = EXCLUDED.from_block_id, to_block_id = EXCLUDED.to_block_id;`)}if(a.length>0){let x=a.map(T=>`  (${i}, ${I(T.compiledId)}, ${I(T.targetFieldId)}, ${I(T.effectType)}, ${T.effectValue!==null?I(T.effectValue):`NULL`}, ${I(T.conditionExprJson)}::jsonb, ${I(T.englishSummary)}, ${T.effectMessage?I(T.effectMessage):`NULL`}, ${T.priority}, ${T.isActive?`TRUE`:`FALSE`})`).join(`,
`);k.push(``,`INSERT INTO vr_compiled_rules (rule_set_key, compiled_rule_id, target_field_id, effect_type, effect_value, condition_expr_json, english_summary, effect_message, priority, is_active)`,`VALUES
${x}`,`ON CONFLICT (rule_set_key, compiled_rule_id) DO UPDATE SET`,`  target_field_id = EXCLUDED.target_field_id, effect_type = EXCLUDED.effect_type, effect_value = EXCLUDED.effect_value,`,`  condition_expr_json = EXCLUDED.condition_expr_json, english_summary = EXCLUDED.english_summary,`,`  effect_message = EXCLUDED.effect_message, priority = EXCLUDED.priority, is_active = EXCLUDED.is_active;`)}return k.push(``,`COMMIT;`,``,`SELECT target_field_id, effect_type, effect_value, priority, is_active, english_summary, condition_expr_json FROM vr_compiled_rules WHERE rule_set_key = ${i} ORDER BY priority;`),k.join(`
`)}let s=c.map(_=>I(_.id)).join(`, `),u=n.edges.map(_=>I(_.id)).join(`, `),g=a.map(_=>I(_.compiledId)).join(`, `),v=[`-- ============================================================================`,`-- Dynamic Save / Update Query (INSERT ... ON DUPLICATE KEY UPDATE) for: ${n.name}`,`-- Nodes: ${n.nodes.length} | Wires: ${n.edges.length} | Compiled Rules: ${a.length}`,`-- ============================================================================`,`START TRANSACTION;`,``,`INSERT INTO vr_rule_sets (rule_set_key, name, version, schema_fields_json, scenarios_json)`,`VALUES (${i}, ${I(n.name)}, ${n.version}, ${o}, ${r})`,`ON DUPLICATE KEY UPDATE`,`  name = VALUES(name),`,`  version = version + 1,`,`  schema_fields_json = VALUES(schema_fields_json),`,`  scenarios_json = VALUES(scenarios_json);`,``,n.edges.length?`DELETE FROM vr_rule_edges WHERE rule_set_key = ${i} AND edge_id NOT IN (${u});`:`DELETE FROM vr_rule_edges WHERE rule_set_key = ${i};`,c.length?`DELETE FROM vr_rule_blocks WHERE rule_set_key = ${i} AND block_id NOT IN (${s});`:`DELETE FROM vr_rule_blocks WHERE rule_set_key = ${i};`,a.length?`DELETE FROM vr_compiled_rules WHERE rule_set_key = ${i} AND compiled_rule_id NOT IN (${g});`:`DELETE FROM vr_compiled_rules WHERE rule_set_key = ${i};`];if(c.length>0){let _=c.map(y=>`  (${i}, ${I(y.id)}, ${I(y.kind)}, ${y.fieldId?I(y.fieldId):`NULL`}, ${y.op?I(y.op):`NULL`}, ${y.val!==null?I(y.val):`NULL`}, ${y.compareMode?I(y.compareMode):`NULL`}, ${y.compareFieldId?I(y.compareFieldId):`NULL`}, ${y.comb?I(y.comb):`NULL`}, ${y.neg}, ${y.effType?I(y.effType):`NULL`}, ${y.effVal!==null?I(y.effVal):`NULL`}, ${y.effMsg?I(y.effMsg):`NULL`}, ${y.isEnabled}, ${y.priority}, ${y.onlyIfEmpty}, ${y.resetOnFalse}, ${y.label?I(y.label):`NULL`}, ${y.x}, ${y.y})`).join(`,
`);v.push(``,`INSERT INTO vr_rule_blocks (rule_set_key, block_id, block_kind, field_id, operator, compare_value, compare_mode, compare_field_id, combinator, negate_flag, effect_type, effect_value, effect_message, is_enabled, priority, only_if_empty, reset_on_false, label, pos_x, pos_y)`,`VALUES
${_}`,`ON DUPLICATE KEY UPDATE`,`  block_kind = VALUES(block_kind), field_id = VALUES(field_id), operator = VALUES(operator),`,`  compare_value = VALUES(compare_value), compare_mode = VALUES(compare_mode), compare_field_id = VALUES(compare_field_id),`,`  combinator = VALUES(combinator), negate_flag = VALUES(negate_flag), effect_type = VALUES(effect_type),`,`  effect_value = VALUES(effect_value), effect_message = VALUES(effect_message), is_enabled = VALUES(is_enabled),`,`  priority = VALUES(priority), only_if_empty = VALUES(only_if_empty), reset_on_false = VALUES(reset_on_false),`,`  label = VALUES(label), pos_x = VALUES(pos_x), pos_y = VALUES(pos_y);`)}if(n.edges.length>0){let _=n.edges.map(y=>`  (${i}, ${I(y.id)}, ${I(y.fromNodeId)}, ${I(y.toNodeId)})`).join(`,
`);v.push(``,`INSERT INTO vr_rule_edges (rule_set_key, edge_id, from_block_id, to_block_id)`,`VALUES
${_}`,`ON DUPLICATE KEY UPDATE`,`  from_block_id = VALUES(from_block_id), to_block_id = VALUES(to_block_id);`)}if(a.length>0){let _=a.map(y=>`  (${i}, ${I(y.compiledId)}, ${I(y.targetFieldId)}, ${I(y.effectType)}, ${y.effectValue!==null?I(y.effectValue):`NULL`}, ${I(y.conditionExprJson)}, ${I(y.englishSummary)}, ${y.effectMessage?I(y.effectMessage):`NULL`}, ${y.priority}, ${y.isActive?1:0})`).join(`,
`);v.push(``,`INSERT INTO vr_compiled_rules (rule_set_key, compiled_rule_id, target_field_id, effect_type, effect_value, condition_expr_json, english_summary, effect_message, priority, is_active)`,`VALUES
${_}`,`ON DUPLICATE KEY UPDATE`,`  target_field_id = VALUES(target_field_id), effect_type = VALUES(effect_type), effect_value = VALUES(effect_value),`,`  condition_expr_json = VALUES(condition_expr_json), english_summary = VALUES(english_summary),`,`  effect_message = VALUES(effect_message), priority = VALUES(priority), is_active = VALUES(is_active);`)}return v.push(``,`COMMIT;`,``,`SELECT target_field_id, effect_type, effect_value, priority, is_active, english_summary, condition_expr_json FROM vr_compiled_rules WHERE rule_set_key = ${i} ORDER BY priority;`),v.join(`
`)}function En(n,t){let e=I(t),i=I(`${t},secondary-rules`);return n===`sqlserver`?`-- ============================================================================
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
EXEC dbo.usp_GetValidationRules @RuleSetKeys = NULL, @OnlyActive = 1, @IncludeGraph = 1;`:n===`postgresql`?`-- ============================================================================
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
CALL sp_get_validation_rules(NULL, 1, 1);`}function Ti(n,t){let e=(t.ruleSetKey||Se(n.name)).trim();Ee(n);return t.mode===`ddl`?hi(t.dialect):t.mode===`upsert`?xi(n,t.dialect,e):t.mode===`sp`?En(t.dialect,e):`${hi(t.dialect)}

${xi(n,t.dialect,e)}`}function Si(n,t){let e=(t?.serviceName||`DynamicValidationRuleService`).replace(/[^a-zA-Z0-9_]/g,``)||`DynamicValidationRuleService`,i=t?.includePresetRules!==!1,o=`DEFAULT_VALIDATION_RULE_SET`;return`import {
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
  | 'equals' | 'notEquals' | 'in' | 'notIn' | 'contains'
  | 'gt' | 'gte' | 'lt' | 'lte'
  | 'isEmpty' | 'isNotEmpty' | 'isTrue' | 'isFalse' | 'matchesRegex';
export type RuleEffectKind =
  | 'required' | 'disabled' | 'hidden' | 'setValue' | 'clearValue' | 'customError' | 'min' | 'max' | 'pattern';
export type ValidationBlockKind = 'condition' | 'group' | 'effect' | 'target';
export type ValidationErrorKind = 'required' | 'min' | 'max' | 'pattern' | 'customError';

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
  effect?: { effectType: RuleEffectKind; setValue?: string; message?: string; enabled?: boolean; priority?: number; onlyIfEmpty?: boolean; resetOnFalse?: boolean };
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
  hidden: boolean;
  hasValueOverride: boolean;
  assignedValue?: unknown;
  onlyIfEmpty?: boolean;
  resetOnFalse?: boolean;
  minValue?: number;
  maxValue?: number;
  minBound?: string;
  maxBound?: string;
  requiredMessage?: string;
  minMessage?: string;
  maxMessage?: string;
  patternMessage?: string;
  otherLabel?: string;
  pattern?: string;
  customErrors: string[];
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
  assignedValues: Record<string, unknown>;
  messages: Record<string, string[]>;
  passLimitReached?: boolean;
}
${i?`
/** Exported rule graph ready to load or seed from your API/DB */
export const ${o}: ValidationRuleDocument = ${de(n)};
`:``}
const MAX_EVAL_PASSES = 6;
const MAX_REGEX_LENGTH = 512;

const OPERATOR_ALLOWED_TYPES: Partial<Record<RuleOperator, RuleFieldType[]>> = {
  in: ['string', 'enum', 'number', 'integer', 'decimal', 'date', 'datetime', 'time', 'guid', 'array'],
  notIn: ['string', 'enum', 'number', 'integer', 'decimal', 'date', 'datetime', 'time', 'guid', 'array'],
  contains: ['string', 'enum', 'guid', 'array', 'object'],
  gt: ['number', 'integer', 'decimal', 'date', 'datetime', 'time'],
  gte: ['number', 'integer', 'decimal', 'date', 'datetime', 'time'],
  lt: ['number', 'integer', 'decimal', 'date', 'datetime', 'time'],
  lte: ['number', 'integer', 'decimal', 'date', 'datetime', 'time'],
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
  readonly defaultRules: ValidationRuleDocument | undefined = ${i?o:`undefined`};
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
    const assignedValues: Record<string, unknown> = {};
    const messages: Record<string, string[]> = {};
    let passLimitReached = false;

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
          result = this.evalCondition(node.condition, effectiveValues, fieldById.get(node.condition.fieldId));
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
          fieldId: f.id, required: req, disabled: false, hidden: false, hasValueOverride: false,
          customErrors: [], validationErrors: [], structuredErrors: [], messages: [], conflict: false,
        };
        requiredFields[f.id] = req;
        disabledFields[f.id] = false;
        hiddenFields[f.id] = false;
        delete assignedValues[f.id];
        messages[f.id] = [];
      }

      const customErrEntries = new Map<string, Array<{ raw: string; otherLabel: string }>>();
      const nextEffectiveValues: Record<string, unknown> = { ...rawValues };
      const sortedEffects = doc.nodes
        .filter(n => n.kind === 'effect' && Boolean(n.effect) && nodeStates[n.id])
        .sort((a, b) => (a.effect?.priority ?? 100) - (b.effect?.priority ?? 100));

      for (const n of sortedEffects) {
        if (!n.effect) continue;
        const targets = doc.edges
          .filter(e => e.fromNodeId === n.id)
          .map(e => nodeById.get(e.toNodeId))
          .filter((t): t is ValidationBlockNode => Boolean(t?.kind === 'target' && t.target));

        for (const t of targets) {
          const fid = t.target!.fieldId;
          const targetField = fieldById.get(fid);
          const st = fieldStates[fid] ?? (fieldStates[fid] = {
            fieldId: fid, required: false, disabled: false, hidden: false, hasValueOverride: false,
            customErrors: [], validationErrors: [], structuredErrors: [], messages: [], conflict: false,
          });
          const otherLabel = resolveOtherLabel(n.id, fid);
          if (!st.otherLabel && otherLabel) st.otherLabel = otherLabel;

          if (n.effect.effectType === 'required') {
            st.required = requiredFields[fid] = true;
            if (n.effect.message?.trim()) st.requiredMessage = n.effect.message.trim();
          }
          if (n.effect.effectType === 'disabled') st.disabled = disabledFields[fid] = true;
          if (n.effect.effectType === 'hidden') st.hidden = hiddenFields[fid] = true;
          if (n.effect.effectType === 'min' && n.effect.setValue !== undefined && n.effect.setValue.trim() !== '') {
            st.minBound = n.effect.setValue.trim();
            const minN = parseLocaleNumber(st.minBound);
            if (minN !== null) st.minValue = minN;
            if (n.effect.message?.trim()) st.minMessage = n.effect.message.trim();
          }
          if (n.effect.effectType === 'max' && n.effect.setValue !== undefined && n.effect.setValue.trim() !== '') {
            st.maxBound = n.effect.setValue.trim();
            const maxN = parseLocaleNumber(st.maxBound);
            if (maxN !== null) st.maxValue = maxN;
            if (n.effect.message?.trim()) st.maxMessage = n.effect.message.trim();
          }
          if (n.effect.effectType === 'pattern' && n.effect.setValue) {
            st.pattern = n.effect.setValue;
            if (n.effect.message?.trim()) st.patternMessage = n.effect.message.trim();
          }
          if (n.effect.effectType === 'customError') {
            const errRaw = n.effect.message?.trim() || n.effect.setValue?.trim() || '';
            const arr = customErrEntries.get(fid) ?? [];
            arr.push({ raw: errRaw, otherLabel });
            customErrEntries.set(fid, arr);
          }
          if (n.effect.effectType === 'setValue') {
            const rawCur = this.readFieldValue(rawValues, fid);
            if (!n.effect.onlyIfEmpty || isEmptyValue(rawCur, targetField?.type)) {
              const val = this.parseTypedValue(n.effect.setValue, targetField);
              st.hasValueOverride = true;
              st.onlyIfEmpty = Boolean(n.effect.onlyIfEmpty);
              st.resetOnFalse = Boolean(n.effect.resetOnFalse);
              st.assignedValue = val;
              assignedValues[fid] = val;
              nextEffectiveValues[fid] = val;
            }
          }
          if (n.effect.effectType === 'clearValue') {
            const cleared = targetField?.type === 'boolean' ? false : targetField?.type === 'array' ? [] : targetField?.type === 'object' ? {} : '';
            st.hasValueOverride = true;
            st.resetOnFalse = Boolean(n.effect.resetOnFalse);
            st.assignedValue = cleared;
            assignedValues[fid] = cleared;
            nextEffectiveValues[fid] = cleared;
          }
          if (n.effect.effectType !== 'customError' && n.effect.message?.trim()) {
            const formatted = formatMessageTemplate(n.effect.message, n.effect.message, {
              label: targetField?.label ?? fid,
              value: n.effect.setValue ?? String(this.readFieldValue(nextEffectiveValues, fid) ?? ''),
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
          if (st.pattern && !emptyVal) {
            if (!isSafeRegexPattern(st.pattern)) {
              structured.push({ kind: 'pattern', message: 'Invalid or unsafe regex pattern configured.' });
            } else if (!new RegExp(st.pattern).test(String(fVal))) {
              structured.push({
                kind: 'pattern',
                message: formatMessageTemplate(st.patternMessage, \`\${label} does not match pattern /\${st.pattern}/.\`, { label, value: displayVal, otherLabel: st.otherLabel }),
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

    return { nodeStates, fieldStates, hiddenFields, requiredFields, disabledFields, assignedValues, messages, ...(passLimitReached ? { passLimitReached: true } : {}) };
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
      if (st.pattern) {
        fns.push(isSafeRegexPattern(st.pattern) ? Validators.pattern(st.pattern) : () => ({ invalidPattern: st.pattern }));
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
    field?: RuleFieldDef
  ): boolean {
    if (field && !isOperatorCompatible(cond.operator, field.type)) return false;
    const actual = this.readFieldValue(values, cond.fieldId);
    const isFieldCompare = cond.compareMode === 'field' && Boolean(cond.compareFieldId);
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
        const pt = this.parseComparable(targetRaw, field, !isFieldCompare);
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
        const choices = rawList.map(c => this.parseComparable(c, field, !isFieldCompare)).filter(c => c.ok);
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
      case 'contains': {
        if (actualBlank || isEmptyValue(targetRaw)) return false;
        const needle = String(targetRaw ?? '').trim().toLowerCase();
        if (field?.type === 'array' || Array.isArray(actual)) {
          return normalizeArrayItems(actual).some(item => String(item).trim().toLowerCase().includes(needle));
        }
        if (field?.type === 'object' && typeof actual === 'object' && actual !== null) {
          return Object.keys(actual as object).some(k => k.toLowerCase() === needle) || JSON.stringify(actual).toLowerCase().includes(needle);
        }
        return String(actual).trim().toLowerCase().includes(needle);
      }
      case 'gt':
      case 'gte':
      case 'lt':
      case 'lte': {
        const ft = field?.type;
        const a = ft === 'date' ? parseDateYmdMs(actual) : ft === 'datetime' ? parseDateTimeMs(actual) : ft === 'time' ? parseTimeMs(actual) : parseLocaleNumber(actual);
        const b = ft === 'date' ? parseDateYmdMs(targetRaw) : ft === 'datetime' ? parseDateTimeMs(targetRaw) : ft === 'time' ? parseTimeMs(targetRaw) : parseLocaleNumber(targetRaw);
        if (a === null || b === null) return false;
        return cond.operator === 'gt' ? a > b : cond.operator === 'gte' ? a >= b : cond.operator === 'lt' ? a < b : a <= b;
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
  readonly hidden = signal(false);
  readonly required = signal(false);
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
    this.hidden.set(st.hidden);
    this.required.set(st.required);
    this.renderer.setProperty(this.el.nativeElement, 'disabled', st.disabled);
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
`}function qe(n){let e=n.replace(/\[\*\]/g,`Item`).replace(/[^a-zA-Z0-9]+(.)/g,(o,r)=>r.toUpperCase()).replace(/[^a-zA-Z0-9]/g,``)||`Field`,i=/^[0-9]/.test(e)?`Field${e}`:e;return i.charAt(0).toUpperCase()+i.slice(1)}function G(n){return JSON.stringify(n??``)}function Vi(n,t,e){if(n.kind===`unwired`)return`false`;if(n.kind===`group`){let g=(n.children??[]).map(y=>Vi(y,t,e));if(g.length===0)return`false`;let v=n.combinator===`AND`?` && `:` || `,_=g.length===1?g[0]:`(${g.join(v)})`;return n.negate?`!(${_})`:_}let i=n.fieldId??``,r=`dto.${t.get(i)??qe(i)}`,a=n.compareMode===`field`&&!!n.compareFieldId,c=a?t.get(n.compareFieldId)??qe(n.compareFieldId):``,s=a?`dto.${c}`:G(n.value),u=e.get(i)?.type;switch(n.operator){case`isEmpty`:return`IsBlank(${r})`;case`isNotEmpty`:return`!IsBlank(${r})`;case`isTrue`:return`EqualsTrue(${r})`;case`isFalse`:return`!EqualsTrue(${r})`;case`equals`:return u===`number`||u===`integer`?`CompareDec(${r}, ${s}) == 0`:`TextEq(${r}, ${s})`;case`notEquals`:return u===`number`||u===`integer`?`CompareDec(${r}, ${s}) != 0`:`!TextEq(${r}, ${s})`;case`in`:return`MatchesList(${r}, ${s})`;case`notIn`:return`!MatchesList(${r}, ${s})`;case`contains`:return`ContainsText(${r}, ${s})`;case`gt`:return`CompareDec(${r}, ${s}) > 0`;case`gte`:return`CompareDec(${r}, ${s}) >= 0`;case`lt`:return`CompareDec(${r}, ${s}) < 0`;case`lte`:return`CompareDec(${r}, ${s}) <= 0`;case`matchesRegex`:return`(!IsBlank(${r}) && Regex.IsMatch(${r}?.ToString() ?? "", ${s}))`;default:return`false`}}function Ni(n,t){let e=Te(n),i=t.className||Se(n.name).replace(/[^A-Za-z0-9]/g,``)||`OrderPayload`,o=i.charAt(0).toUpperCase()+i.slice(1);if(t.target===`csharp`){let a=new Map(n.fields.map(b=>[b.id,b])),c=/* @__PURE__ */ new Map,s=/* @__PURE__ */ new Set;for(let b of n.fields){let R=qe(b.id);s.has(R)&&(R=`${R}${s.size+1}`),s.add(R),c.set(b.id,R)}let u=n.fields.map(b=>`    public ${b.type===`boolean`?`bool?`:b.type===`integer`?`long?`:b.type===`number`?`decimal?`:`string?`} ${c.get(b.id)} { get; set; }`).join(`
`),g=e.map((b,R)=>`        // Rule ${R+1}: ${b.sentence}`).join(`
`),v=new Map(n.nodes.map(b=>[b.id,b])),_=[],y=0;for(let b of n.edges){let R=v.get(b.fromNodeId),A=v.get(b.toNodeId);if(!R||R.kind!==`effect`||!R.effect||!A||A.kind!==`target`||!A.target)continue;let O=Vi(_t(R.id,n),c,a),F=A.target.fieldId,j=a.get(F)?.label??F,z=c.get(F)??qe(F),X=_e(R.id,n);_.push({index:y++,priority:R.effect.priority??100,enabled:R.effect.enabled!==!1,effectType:R.effect.effectType,setValue:R.effect.setValue??``,message:R.effect.message?.trim()??``,targetFieldId:F,targetLabel:j,targetProp:z,condExpr:O,sentence:`When ${X} -> ${R.effect.effectType} ${j}`})}_.sort((b,R)=>b.priority-R.priority||b.index-R.index);let V=[],k=[],x=[];for(let b of _){let R=`cond_${b.index}`;if(!b.enabled){x.push(`        // [MUTED Prio ${b.priority}] ${b.sentence}`);continue}if(b.effectType===`hidden`)V.push(`        if (${b.condExpr}) hiddenFields.Add(${G(b.targetFieldId)}); // ${b.sentence}`);else if(b.effectType===`disabled`)V.push(`        if (${b.condExpr}) disabledFields.Add(${G(b.targetFieldId)}); // ${b.sentence}`);else if(b.effectType===`setValue`){let A=a.get(b.targetFieldId),U=A?.type===`boolean`?b.setValue.trim().toLowerCase()===`true`?`true`:`false`:A?.type===`integer`?`${Math.trunc(Number(b.setValue)||0)}L`:A?.type===`number`?`${Number(b.setValue)||0}m`:G(b.setValue);k.push(`        // [Prio ${b.priority}] ${b.sentence}
        if (${b.condExpr}) dto.${b.targetProp} = ${U};`)}else if(b.effectType===`clearValue`)k.push(`        // [Prio ${b.priority}] ${b.sentence}
        if (${b.condExpr}) dto.${b.targetProp} = null;`);else if(b.effectType===`required`){let A=b.message||`${b.targetLabel} is required.`;x.push(`        // [Prio ${b.priority}] ${b.sentence}
        var ${R} = ${b.condExpr};
        if (${R} && !hiddenFields.Contains(${G(b.targetFieldId)}) && !disabledFields.Contains(${G(b.targetFieldId)}) && IsBlank(dto.${b.targetProp}))
        {
            errors.Add(new ValidationResult(${G(A)}, new[] { ${G(b.targetFieldId)} }));
        }`)}else if(b.effectType===`min`){let A=Number(b.setValue),U=Number.isFinite(A)?`${A}m`:`0m`,O=b.message||`${b.targetLabel} must be >= ${Number.isFinite(A)?A:0}.`;x.push(`        // [Prio ${b.priority}] ${b.sentence}
        if ((${b.condExpr}) && !hiddenFields.Contains(${G(b.targetFieldId)}) && !disabledFields.Contains(${G(b.targetFieldId)}) && !IsBlank(dto.${b.targetProp}) && CompareDec(dto.${b.targetProp}, ${U}) < 0)
        {
            errors.Add(new ValidationResult(${G(O)}, new[] { ${G(b.targetFieldId)} }));
        }`)}else if(b.effectType===`max`){let A=Number(b.setValue),U=Number.isFinite(A)?`${A}m`:`0m`,O=b.message||`${b.targetLabel} must be <= ${Number.isFinite(A)?A:0}.`;x.push(`        // [Prio ${b.priority}] ${b.sentence}
        if ((${b.condExpr}) && !hiddenFields.Contains(${G(b.targetFieldId)}) && !disabledFields.Contains(${G(b.targetFieldId)}) && !IsBlank(dto.${b.targetProp}) && CompareDec(dto.${b.targetProp}, ${U}) > 0)
        {
            errors.Add(new ValidationResult(${G(O)}, new[] { ${G(b.targetFieldId)} }));
        }`)}else if(b.effectType===`pattern`){let A=b.message||`${b.targetLabel} does not match pattern /${b.setValue}/.`;x.push(`        // [Prio ${b.priority}] ${b.sentence}
        if ((${b.condExpr}) && !hiddenFields.Contains(${G(b.targetFieldId)}) && !disabledFields.Contains(${G(b.targetFieldId)}) && !IsBlank(dto.${b.targetProp}) && !Regex.IsMatch(dto.${b.targetProp}?.ToString() ?? "", ${G(b.setValue)}))
        {
            errors.Add(new ValidationResult(${G(A)}, new[] { ${G(b.targetFieldId)} }));
        }`)}else if(b.effectType===`customError`){let A=b.message||b.setValue||`Validation failed for ${b.targetLabel}.`;x.push(`        // [Prio ${b.priority}] ${b.sentence}
        if ((${b.condExpr}) && !hiddenFields.Contains(${G(b.targetFieldId)}) && !disabledFields.Contains(${G(b.targetFieldId)}))
        {
            errors.Add(new ValidationResult(${G(A)}, new[] { ${G(b.targetFieldId)} }));
        }`)}}let T=_.filter(b=>b.enabled&&[`required`,`min`,`max`,`pattern`,`customError`].includes(b.effectType)).map(b=>{if(b.effectType===`required`)return`        RuleFor(x => x.${b.targetProp}).NotEmpty().WithMessage(${G(b.message||`${b.targetLabel} is required.`)}).When(dto => ${b.condExpr});`;if(b.effectType===`min`){let R=Number(b.setValue),A=Number.isFinite(R)?`${R}m`:`0m`;return`        RuleFor(x => x.${b.targetProp}).Must(v => v == null || CompareDec(v, ${A}) >= 0).WithMessage(${G(b.message||`${b.targetLabel} must be >= ${Number.isFinite(R)?R:0}.`)}).When(dto => ${b.condExpr});`}if(b.effectType===`max`){let R=Number(b.setValue),A=Number.isFinite(R)?`${R}m`:`0m`;return`        RuleFor(x => x.${b.targetProp}).Must(v => v == null || CompareDec(v, ${A}) <= 0).WithMessage(${G(b.message||`${b.targetLabel} must be <= ${Number.isFinite(R)?R:0}.`)}).When(dto => ${b.condExpr});`}return b.effectType===`pattern`?`        RuleFor(x => x.${b.targetProp} == null ? "" : x.${b.targetProp}.ToString()).Matches(${G(b.setValue)}).WithMessage(${G(b.message||`${b.targetLabel} format is invalid.`)}).When(dto => (${b.condExpr}) && dto.${b.targetProp} != null);`:b.effectType===`customError`?`        RuleFor(x => x.${b.targetProp}).Must(_ => false).WithMessage(${G(b.message||b.setValue||`Validation failed`)}).When(dto => ${b.condExpr});`:`        // ${b.effectType} (${b.setValue}) on ${b.targetProp}`}).join(`
`),S=t.csharpStyle===`fluent`?`
// FluentValidation variant (requires FluentValidation NuGet package)
public class ${o}FluentValidator : FluentValidation.AbstractValidator<${o}Request>
{
    public ${o}FluentValidator()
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

public class ${o}Request : IValidatableObject
{
${u}

    public IEnumerable<ValidationResult> Validate(ValidationContext validationContext)
    {
${g||`        // No wired rules yet.`}
        return ${o}ServerValidator.Validate(this);
    }
}

public static class ${o}ServerValidator
{
    public static List<ValidationResult> Validate(${o}Request dto)
    {
        var errors = new List<ValidationResult>();
        var hiddenFields = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
        var disabledFields = new HashSet<string>(StringComparer.OrdinalIgnoreCase);

        // 1. Dynamic value overrides (sorted by rule priority)
${k.join(`
`)||`        // No setValue / clearValue rules`}

        // 2. Dynamic visibility / lock tracking
${V.join(`
`)||`        // No hidden / disabled rules`}

        // 3. Baseline required checks
${n.fields.filter(b=>b.required).map(b=>{let R=c.get(b.id)??qe(b.id);return`        if (!hiddenFields.Contains(${G(b.id)}) && !disabledFields.Contains(${G(b.id)}) && IsBlank(dto.${R})) errors.Add(new ValidationResult(${G(`${b.label} is required.`)}, new[] { ${G(b.id)} }));`}).join(`
`)||`        // Optional baseline fields`}

        // 4. Compiled visual rules (required, min, max, pattern, customError)
${x.join(`

`)||`        // No wired validation rules`}

        return errors;
    }

    private static bool IsBlank(object? v) => v == null || string.IsNullOrWhiteSpace(v.ToString());
    private static bool EqualsTrue(object? v) => v is bool b ? b : string.Equals(v?.ToString(), "true", StringComparison.OrdinalIgnoreCase);
    private static bool TextEq(object? a, object? b) => string.Equals((a?.ToString() ?? "").Trim(), (b?.ToString() ?? "").Trim(), StringComparison.OrdinalIgnoreCase);
    private static bool ContainsText(object? haystack, object? needle)
    {
        var n = (needle?.ToString() ?? "").Trim();
        return n.Length > 0 && (haystack?.ToString() ?? "").IndexOf(n, StringComparison.OrdinalIgnoreCase) >= 0;
    }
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
}
${S}`}let r=i.replace(/[^A-Za-z0-9_]/g,``).toUpperCase()||`RULE_SET`;return`/* Self-contained backend validator generated for: ${n.name} (zero external imports) */
export interface ServerRuleFieldDef {
  id: string;
  label: string;
  type: 'string' | 'number' | 'integer' | 'boolean' | 'enum' | 'date' | 'array';
  required?: boolean;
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
    effect?: { effectType: string; setValue?: string; message?: string; enabled?: boolean; priority?: number; onlyIfEmpty?: boolean };
    target?: { fieldId: string };
  }>;
  edges: Array<{ id: string; fromNodeId: string; toNodeId: string }>;
}

export const ${r}_RULE_DOC: ServerValidationRuleDocument = ${de(n)};

export interface ServerValidationResponse {
  valid: boolean;
  fieldErrors: Record<string, string[]>;
  hiddenFields: string[];
  disabledFields: string[];
  effectivePayload: Record<string, unknown>;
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

function evalServerCondition(
  cond: NonNullable<ServerValidationRuleDocument['nodes'][number]['condition']>,
  values: Record<string, unknown>,
  fieldType?: ServerRuleFieldDef['type']
): boolean {
  const actual = readServerPath(values, cond.fieldId);
  const expected = cond.compareMode === 'field' && cond.compareFieldId
    ? String(readServerPath(values, cond.compareFieldId) ?? '')
    : (cond.value ?? '');
  const isBlank = actual === undefined || actual === null || (typeof actual === 'string' && actual.trim() === '') || (Array.isArray(actual) && actual.length === 0);

  switch (cond.operator) {
    case 'isEmpty': return isBlank;
    case 'isNotEmpty': return !isBlank;
    case 'isTrue': return actual === true || String(actual).toLowerCase() === 'true';
    case 'isFalse': return actual === false || actual === undefined || String(actual).toLowerCase() === 'false';
    case 'equals': return String(actual ?? '').trim().toLowerCase() === expected.trim().toLowerCase();
    case 'notEquals': return String(actual ?? '').trim().toLowerCase() !== expected.trim().toLowerCase();
    case 'in':
    case 'notIn': {
      const list = expected.split(',').map(x => x.trim().toLowerCase()).filter(Boolean);
      const hit = Array.isArray(actual)
        ? actual.some(x => list.includes(String(x).trim().toLowerCase()))
        : list.includes(String(actual ?? '').trim().toLowerCase());
      return cond.operator === 'in' ? hit : !hit;
    }
    case 'contains': return Boolean(expected.trim()) && String(actual ?? '').toLowerCase().includes(expected.trim().toLowerCase());
    case 'gt':
    case 'gte':
    case 'lt':
    case 'lte': {
      if (fieldType === 'boolean') return false;
      const a = typeof actual === 'number' ? actual : Number(actual);
      const b = Number(expected);
      if (!Number.isFinite(a) || !Number.isFinite(b)) return false;
      return cond.operator === 'gt' ? a > b : cond.operator === 'gte' ? a >= b : cond.operator === 'lt' ? a < b : a <= b;
    }
    case 'matchesRegex':
      try { return new RegExp(expected).test(String(actual ?? '')); } catch { return false; }
    default: return false;
  }
}

/** Drop-in Express / Fastify / NestJS backend validator matching the visual rule graph with zero imports. */
export function validate${o}OnServer(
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

  let effectiveValues: Record<string, unknown> = { ...payload };
  const hiddenSet = new Set<string>();
  const disabledSet = new Set<string>();
  const requiredSet = new Set<string>(doc.fields.filter(f => f.required).map(f => f.id));
  const minByField = new Map<string, number>();
  const maxByField = new Map<string, number>();
  const patternByField = new Map<string, { regex: string; message?: string }>();
  const customErrorsByField = new Map<string, string[]>();
  const reqMessages = new Map<string, string>();

  for (let pass = 0; pass < 3; pass++) {
    hiddenSet.clear();
    disabledSet.clear();
    requiredSet.clear();
    for (const f of doc.fields) if (f.required) requiredSet.add(f.id);
    minByField.clear();
    maxByField.clear();
    patternByField.clear();
    customErrorsByField.clear();
    reqMessages.clear();

    const nodeActive = new Map<string, boolean>();
    const evalNode = (id: string, seen = new Set<string>()): boolean => {
      if (nodeActive.has(id)) return nodeActive.get(id)!;
      if (seen.has(id)) return false;
      const n = nodeById.get(id);
      if (!n) return false;
      const nextSeen = new Set(seen);
      nextSeen.add(id);
      const parents = incoming.get(id) ?? [];
      let res = false;
      if (n.kind === 'condition' && n.condition) {
        res = evalServerCondition(n.condition, effectiveValues, fieldById.get(n.condition.fieldId)?.type);
      } else if (n.kind === 'group' && n.group && parents.length > 0) {
        const base = n.group.combinator === 'AND' ? parents.every(p => evalNode(p, nextSeen)) : parents.some(p => evalNode(p, nextSeen));
        res = n.group.negate ? !base : base;
      } else if (n.kind === 'effect') {
        res = n.effect?.enabled !== false && parents.some(p => evalNode(p, nextSeen));
      } else if (n.kind === 'target') {
        res = parents.some(p => evalNode(p, nextSeen));
      }
      nodeActive.set(id, res);
      return res;
    };
    for (const n of doc.nodes) evalNode(n.id);

    const activeEffects = doc.nodes
      .filter(n => n.kind === 'effect' && n.effect && nodeActive.get(n.id))
      .sort((a, b) => (a.effect?.priority ?? 100) - (b.effect?.priority ?? 100));

    const nextValues: Record<string, unknown> = { ...payload };
    for (const eff of activeEffects) {
      const e = eff.effect!;
      const targets = doc.edges
        .filter(ed => ed.fromNodeId === eff.id)
        .map(ed => nodeById.get(ed.toNodeId))
        .filter(t => t?.kind === 'target' && t.target);
      for (const t of targets) {
        const fid = t!.target!.fieldId;
        if (e.effectType === 'required') {
          requiredSet.add(fid);
          if (e.message?.trim()) reqMessages.set(fid, e.message.trim());
        } else if (e.effectType === 'hidden') {
          hiddenSet.add(fid);
        } else if (e.effectType === 'disabled') {
          disabledSet.add(fid);
        } else if (e.effectType === 'min' && Number.isFinite(Number(e.setValue))) {
          minByField.set(fid, Number(e.setValue));
        } else if (e.effectType === 'max' && Number.isFinite(Number(e.setValue))) {
          maxByField.set(fid, Number(e.setValue));
        } else if (e.effectType === 'pattern' && e.setValue) {
          patternByField.set(fid, { regex: e.setValue, message: e.message?.trim() });
        } else if (e.effectType === 'customError') {
          const list = customErrorsByField.get(fid) ?? [];
          list.push(e.message?.trim() || e.setValue?.trim() || 'Validation failed.');
          customErrorsByField.set(fid, list);
        } else if (e.effectType === 'setValue') {
          const curVal = readServerPath(payload, fid);
          const curBlank = curVal === undefined || curVal === null || String(curVal).trim() === '';
          if (!e.onlyIfEmpty || curBlank) {
            const ft = fieldById.get(fid)?.type;
            const s = e.setValue ?? '';
            nextValues[fid] = ft === 'boolean' ? s.toLowerCase() === 'true' : (ft === 'number' || ft === 'integer') && Number.isFinite(Number(s)) ? Number(s) : s;
          }
        } else if (e.effectType === 'clearValue') {
          nextValues[fid] = fieldById.get(fid)?.type === 'boolean' ? false : '';
        }
      }
    }

    if (JSON.stringify(nextValues) === JSON.stringify(effectiveValues)) break;
    effectiveValues = nextValues;
  }

  const fieldErrors: Record<string, string[]> = {};
  for (const f of doc.fields) {
    if (hiddenSet.has(f.id) || disabledSet.has(f.id)) continue;
    const errs: string[] = [];
    const val = readServerPath(effectiveValues, f.id);
    const blank = val === undefined || val === null || String(val).trim() === '' || (Array.isArray(val) && val.length === 0);
    if (requiredSet.has(f.id) && blank) errs.push(reqMessages.get(f.id) || \`\${f.label} is required.\`);
    if (!blank && minByField.has(f.id) && Number(val) < minByField.get(f.id)!) errs.push(\`Must be >= \${minByField.get(f.id)}.\`);
    if (!blank && maxByField.has(f.id) && Number(val) > maxByField.get(f.id)!) errs.push(\`Must be <= \${maxByField.get(f.id)}.\`);
    if (!blank && patternByField.has(f.id)) {
      const p = patternByField.get(f.id)!;
      try { if (!new RegExp(p.regex).test(String(val))) errs.push(p.message || \`Does not match /\${p.regex}/.\`); } catch { errs.push('Invalid regex pattern.'); }
    }
    for (const ce of customErrorsByField.get(f.id) ?? []) errs.push(ce);
    if (errs.length > 0) fieldErrors[f.id] = errs;
  }

  return {
    valid: Object.keys(fieldErrors).length === 0,
    fieldErrors,
    hiddenFields: Array.from(hiddenSet),
    disabledFields: Array.from(disabledSet),
    effectivePayload: effectiveValues,
  };
}
`}function Ri(n,t=[]){let e=Te(n),i=n.fields.filter(u=>!ce(u.id)),o=/* @__PURE__ */ new Map;for(let u of n.fields){let g=ce(u.id);if(!g)continue;let v=o.get(g.arrayKey)??[];v.push({itemPath:g.itemPath,field:u}),o.set(g.arrayKey,v)}let r=i.map(u=>`      ${JSON.stringify(u.id)}: new FormControl(${JSON.stringify(n.testValues[u.id]??u.defaultValue??``)}),`);for(let[u,g]of o){let v=g.map(_=>`${JSON.stringify(_.itemPath)}: new FormControl(${JSON.stringify(_.field.defaultValue??``)})`).join(`, `);r.push(`      ${JSON.stringify(u)}: new FormArray([new FormGroup({ ${v} })]),`)}let a=r.join(`
`),c=t.map(u=>{let g=Ee(l(k({},n),{testValues:u.values})),v=[];for(let y of Object.values(g.fieldStates)){let V=!!ce(y.fieldId);y.required&&v.push(`    expect(res.requiredFields[${JSON.stringify(y.fieldId)}]).toBe(true);`),y.hidden&&v.push(`    expect(res.hiddenFields[${JSON.stringify(y.fieldId)}]).toBe(true);`),y.disabled&&(v.push(`    expect(res.disabledFields[${JSON.stringify(y.fieldId)}]).toBe(true);`),V||v.push(`    expect(form.get(${JSON.stringify(y.fieldId)})!.disabled).toBe(true);`)),y.hasValueOverride&&(v.push(`    expect(res.assignedValues[${JSON.stringify(y.fieldId)}]).toEqual(${JSON.stringify(y.assignedValue)});`),V||v.push(`    expect(form.get(${JSON.stringify(y.fieldId)})!.value).toEqual(${JSON.stringify(y.assignedValue)});`)),!V&&!y.disabled&&!y.hidden&&y.validationErrors.length>0&&(v.push(`    expect(res.fieldStates[${JSON.stringify(y.fieldId)}].validationErrors.length).toBeGreaterThan(0);`),v.push(`    expect(form.get(${JSON.stringify(y.fieldId)})!.invalid).toBe(true);`),y.customErrors.length>0&&v.push(`    expect(form.get(${JSON.stringify(y.fieldId)})!.errors?.['validationRuleError']).toBeTruthy();`))}let _={};for(let y of i)y.id in u.values&&(_[y.id]=u.values[y.id]);return`  it('evaluates saved scenario "${u.name.replace(/'/g,`\\'`)}"', () => {
    const form = buildForm();
    form.patchValue(${JSON.stringify(_)});
    const res = engine.applyToFormGroup(form, ruleDoc);
${v.length>0?v.join(`
`):`    expect(res).toBeTruthy();`}
  });`}).join(`

`);return`import { ${o.size>0?`FormArray, `:``}FormControl, FormGroup } from '@angular/forms';
import { describe, expect, it } from 'vitest';
import { ValidationRuleEngineService } from './validation-rule-engine.service';
import { ValidationRuleDocument } from './validation-rules.util';

const ruleDoc: ValidationRuleDocument = ${de(n)};

describe('${n.name.replace(/'/g,`\\'`)}', () => {
  const engine = new ValidationRuleEngineService();

  function buildForm() {
    return new FormGroup({
${a}
    });
  }

  it('applies baseline rules cleanly (${e.length} rule(s))', () => {
    const form = buildForm();
    const res = engine.applyToFormGroup(form, ruleDoc);
    expect(Object.keys(res.fieldStates).length).toBe(${n.fields.length});
  });

${c||`  // Save scenarios in the Live Test tab to emit assertion blocks for each case.`}
});
`}function gt(n){try{let t=JSON.parse(n.trim()),e=i=>{let o=Array.isArray(i.blocks)?i.blocks:null,r=Array.isArray(i.edges)?i.edges:null;if(!o||!r)return null;let a=[],c=i.schema_fields_json;if(typeof c==`string`)try{a=JSON.parse(c)}catch{}else Array.isArray(c)&&(a=c);if(a.length===0){let _=/* @__PURE__ */ new Set;for(let y of o)for(let V of[`fieldId`,`field_id`,`compareFieldId`,`compare_field_id`]){let k=y[V];typeof k==`string`&&k.trim()&&_.add(k.trim())}a=Array.from(_).map(y=>({id:y,name:y,label:y.replace(/([a-z])([A-Z])/g,`$1 $2`).replace(/^./,V=>V.toUpperCase()),type:`string`,defaultValue:``}))}let s,u=i.scenarios_json;if(typeof u==`string`)try{s=JSON.parse(u)}catch{}else Array.isArray(u)&&(s=u);let g=o.map((_,y)=>{let V=String(_.kind??_.block_kind??`condition`),k$5={id:String(_.id??_.block_id??`b_${y+1}`),kind:V,x:Number(_.x??_.pos_x??20+y%4*248),y:Number(_.y??_.pos_y??20+Math.floor(y/4)*138)};if(V===`condition`){let x=_.compareFieldId??_.compare_field_id,T=_.compareMode??_.compare_mode;k$5.condition=k({fieldId:String(_.fieldId??_.field_id??a[0]?.id??``),operator:String(_.operator??`equals`),value:String(_.value??_.compare_value??``)},T===`field`&&x?{compareMode:`field`,compareFieldId:String(x)}:{})}else if(V===`group`)k$5.group=k({combinator:_.combinator===`OR`?`OR`:`AND`,negate:!!(_.negate??_.negate_flag)},_.label?{label:String(_.label)}:{});else if(V===`effect`){let x=_.setValue??_.effect_value;k$5.effect=k(k(l(k(k({effectType:String(_.effectType??_.effect_type??`required`)},x!=null?{setValue:String(x)}:{}),_.message??_.effect_message?{message:String(_.message??_.effect_message)}:{}),{enabled:_.enabled!==!1&&_.is_enabled!==!1,priority:Number(_.priority??100)}),_.onlyIfEmpty??_.only_if_empty?{onlyIfEmpty:!!(_.onlyIfEmpty??_.only_if_empty)}:{}),_.resetOnFalse??_.reset_on_false?{resetOnFalse:!!(_.resetOnFalse??_.reset_on_false)}:{})}else k$5.target={fieldId:String(_.fieldId??_.field_id??a[0]?.id??``)};return k$5}),v=r.map((_,y)=>({id:String(_.id??_.edge_id??`e_${y+1}`),fromNodeId:String(_.fromNodeId??_.from_block_id??``),toNodeId:String(_.toNodeId??_.to_block_id??``)}));return ge(JSON.stringify(k({version:1,name:String(i.name??i.ruleSetName??`Imported DB Rules`),fields:a,nodes:g,edges:v,testValues:{}},Array.isArray(s)?{scenarios:s}:{})))};if(t&&typeof t==`object`&&!Array.isArray(t)){if(typeof t.schema_json==`string`)try{let o=ge(t.schema_json);if(o)return{ok:!0,doc:o}}catch{}if(Array.isArray(t.blocks)&&Array.isArray(t.edges)){let o=e(t);if(o)return{ok:!0,doc:o}}if(Array.isArray(t.fields)&&Array.isArray(t.nodes)){let o=ge(JSON.stringify(t));if(o)return{ok:!0,doc:o}}let i=Array.isArray(t.rules)?t.rules:Array.isArray(t.data)?t.data:null;if(i&&i.length>0)return Ci(i,String(t.ruleSetName||t.name||`Imported DB Rules`))}if(Array.isArray(t)&&t.length>0){let i=t[0];if(i&&typeof i==`object`&&Array.isArray(i.blocks)&&Array.isArray(i.edges)){let o=e(i);if(o)return{ok:!0,doc:o}}return Ci(t,`Imported DB Rules`)}return{ok:!1,error:`JSON is neither a valid ValidationRuleDocument nor DB rule rows.`}}catch(t){return{ok:!1,error:t instanceof Error?t.message:`Invalid JSON.`}}}function Ci(n,t){let e=/* @__PURE__ */ new Set,i=[],o=[],r=1;for(let s of n){let u=String(s.condition_field??s.sourceFieldId??s.driving_field??``),g=String(s.target_field??s.targetFieldId??``);if(!u||!g)continue;e.add(u),e.add(g);let v=s.compare_field_id?String(s.compare_field_id):void 0,_=s.compare_mode===`field`||v?`field`:void 0;v&&e.add(v);let y=20+(r-1)*138,V=`db_c_${r}`,k$6=`db_e_${r}`,x=`db_t_${r}`;i.push({id:V,kind:`condition`,x:20,y,condition:k({fieldId:u,operator:String(s.operator??`equals`),value:String(s.compare_value??s.value??``)},_&&v?{compareMode:`field`,compareFieldId:v}:{})}),i.push({id:k$6,kind:`effect`,x:516,y,effect:k(k(l(k({effectType:String(s.effect_type??s.effectType??`required`)},s.effect_value!==void 0&&s.effect_value!==null?{setValue:String(s.effect_value)}:{}),{message:String(s.message??s.effect_message??``),enabled:s.enabled!==!1&&s.is_enabled!==!1&&s.is_active!==!1,priority:Number(s.priority??100)}),s.only_if_empty!==void 0?{onlyIfEmpty:!!s.only_if_empty}:{}),s.reset_on_false!==void 0?{resetOnFalse:!!s.reset_on_false}:{})}),i.push({id:x,kind:`target`,x:764,y,target:{fieldId:g}}),o.push({id:`db_ed1_${r}`,fromNodeId:V,toNodeId:k$6}),o.push({id:`db_ed2_${r}`,fromNodeId:k$6,toNodeId:x}),r++}if(i.length===0)return{ok:!1,error:`DB rows did not contain condition_field / target_field pairs.`};let a=Array.from(e).map(s=>({id:s,name:s,label:s.replace(/([a-z])([A-Z])/g,`$1 $2`).replace(/^./,u=>u.toUpperCase()),type:`string`,defaultValue:``})),c={};for(let s of a)c[s.id]=``;return{ok:!0,doc:{version:1,name:t,fields:a,nodes:i,edges:o,testValues:c}}}var Tn=[`fieldPanel`];var Sn=[`canvasViewport`];var Z=(n,t)=>t.id;var yt=(n,t)=>t.value;var Vn=(n,t)=>t.arrayKey;var Nn=(n,t)=>t.fieldId;var Rn=(n,t)=>t.field.id;function kn(n,t){if(n&1&&(Qo$1(0,`option`,16),GE(1),nc()),n&2){let e=t.$implicit;Af(`value`,e.id),py(),Xf(e.name)}}function wn(n,t){if(n&1&&(Qo$1(0,`span`,17),GE(1),nc()),n&2){let e=mE();py(),Xf(e.copyNote())}}function In(n,t){n&1&&GE(0,` Import Validation Rules JSON `)}function Fn(n,t){n&1&&GE(0,` Import Fields (TypeScript, C#, Java, SQL DDL, JSON, YAML, GraphQL, Zod, CSV) `)}function An(n,t){n&1&&GE(0,` Load Baseline v1 Rules JSON (for Version Diff) `)}function Ln(n,t){n&1&&GE(0,` Export Validation Rules JSON `)}function Dn(n,t){if(n&1){let e=gE();Qo$1(0,`button`,41),jf(`click`,function(){Sl(e);let o=mE(2);return Nl(o.applyRulesJsonImport())}),GE(1,`Apply Rules JSON`),nc()}}function $n(n,t){if(n&1){let e=gE();Qo$1(0,`button`,41),jf(`click`,function(){Sl(e);let o=mE(2);return Nl(o.applyFieldsJsonImport())}),GE(1,`Load Fields`),nc()}}function Mn(n,t){if(n&1){let e=gE();Qo$1(0,`button`,41),jf(`click`,function(){Sl(e);let o=mE(2);return Nl(o.applyBaselineImport())}),GE(1,`Load Baseline v1`),nc()}}function On(n,t){if(n&1){let e=gE();Qo$1(0,`button`,38),jf(`click`,function(){Sl(e);let o=mE(2);return Nl(o.copyRulesJson())}),GE(1,`Copy JSON`),nc(),Qo$1(2,`button`,41),jf(`click`,function(){Sl(e);let o=mE(2);return Nl(o.downloadRulesJson())}),GE(3,`Download .json`),nc()}}function qn(n,t){if(n&1&&Of(0,`app-code-editor`,40),n&2){let e=mE(2);Af(`value`,e.exportedJson())(`readOnly`,!0)}}function Pn(n,t){if(n&1&&(Qo$1(0,`div`,43),GE(1),nc()),n&2){let e=mE(3);py(),Xf(e.importError())}}function Bn(n,t){if(n&1){let e=gE();Qo$1(0,`app-code-editor`,42),op(`valueChange`,function(o){Sl(e);let r=mE(2);return ZE(r.importText,o)||(r.importText=o),Nl(o)}),nc(),rE(1,Pn,2,1,`div`,43)}if(n&2){let e=mE(2);rp(`value`,e.importText),Af(`language`,e.ioDrawer()===`import-fields`?`plaintext`:`json`),py(),iE(e.importError()?1:-1)}}function Un(n,t){if(n&1){let e=gE();Qo$1(0,`div`,22)(1,`div`,35)(2,`span`,36),rE(3,In,1,0)(4,Fn,1,0)(5,An,1,0)(6,Ln,1,0),nc(),Qo$1(7,`div`,12),rE(8,Dn,2,0,`button`,37)(9,$n,2,0,`button`,37)(10,Mn,2,0,`button`,37)(11,On,4,0),Qo$1(12,`button`,38),jf(`click`,function(){Sl(e);let o=mE();return Nl(o.ioDrawer.set(`none`))}),GE(13,`Close`),nc()()(),Qo$1(14,`div`,39),rE(15,qn,1,2,`app-code-editor`,40)(16,Bn,2,3),nc()()}if(n&2){let e=mE();py(3),iE(e.ioDrawer()===`import-rules`?3:e.ioDrawer()===`import-fields`?4:e.ioDrawer()===`import-baseline`?5:6),py(5),iE(e.ioDrawer()===`import-rules`?8:e.ioDrawer()===`import-fields`?9:e.ioDrawer()===`import-baseline`?10:11),py(7),iE(e.ioDrawer()===`export-rules`?15:16)}}function jn(n,t){if(n&1){let e=gE();Qo$1(0,`mat-card`,24)(1,`div`,44)(2,`span`,36),GE(3),nc(),Qo$1(4,`button`,45),jf(`click`,function(){Sl(e);let o=mE();return Nl(o.fieldsCollapsed.set(!0))}),Qo$1(5,`mat-icon`),GE(6,`chevron_left`),nc()()(),Qo$1(7,`app-schema-field-panel`,46,0),jf(`fieldSelected`,function(o){Sl(e);let r=mE();return Nl(r.selectedFieldId.set(o))})(`addConditionForField`,function(o){Sl(e);let r=mE();return Nl(r.addBlock(`condition`,{fieldId:o}))})(`addTargetForField`,function(o){Sl(e);let r=mE();return Nl(r.addBlock(`target`,{fieldId:o}))})(`createField`,function(o){Sl(e);let r=mE();return Nl(r.addField(o))})(`updateField`,function(o){Sl(e);let r=mE();return Nl(r.updateField(o))})(`removeField`,function(o){Sl(e);let r=mE();return Nl(r.removeField(o))})(`fieldContextMenu`,function(o){Sl(e);let r=mE();return Nl(r.openFieldContextMenu(o))}),nc()()}if(n&2){let e=mE();py(3),ac(`Schema Fields (`,e.doc().fields.length,`)`),py(4),Af(`fields`,e.doc().fields)(`fieldStates`,e.evalResult().fieldStates)(`selectedFieldId`,e.selectedFieldId())}}function Hn(n,t){if(n&1){let e=gE();Qo$1(0,`button`,47),jf(`click`,function(){Sl(e);let o=mE();return Nl(o.fieldsCollapsed.set(!1))}),Qo$1(1,`mat-icon`),GE(2,`view_list`),nc()()}}function Wn(n,t){if(n&1){let e=gE();Qo$1(0,`button`,48),jf(`click`,function(){Sl(e);let o=mE();return Nl(o.cycleWheelMode())}),GE(1),nc(),Qo$1(2,`button`,49),jf(`click`,function(){Sl(e);let o=mE();return Nl(o.adjustZoom(-.1))}),Qo$1(3,`mat-icon`),GE(4,`remove`),nc()(),Qo$1(5,`span`,50),GE(6),nc(),Qo$1(7,`button`,51),jf(`click`,function(){Sl(e);let o=mE();return Nl(o.adjustZoom(.1))}),Qo$1(8,`mat-icon`),GE(9,`add`),nc()(),Qo$1(10,`button`,52),jf(`click`,function(){Sl(e);let o=mE();return Nl(o.fitToView())}),Qo$1(11,`mat-icon`),GE(12,`fit_screen`),nc()(),Qo$1(13,`button`,53),jf(`click`,function(){Sl(e);let o=mE();return Nl(o.resetView())}),Qo$1(14,`mat-icon`),GE(15,`center_focus_strong`),nc()()}if(n&2){let e=mE();Af(`title`,e.wheelTooltip()),py(),ac(` `,e.wheelLabel(),` `),py(5),ac(``,(e.zoom()*100).toFixed(0),`%`)}}function Kn(n,t){if(n&1&&(Qo$1(0,`option`,16),GE(1),nc()),n&2){let e=t.$implicit;Af(`value`,e.id),py(),Xf(e.label)}}function Jn(n,t){if(n&1&&(Qo$1(0,`option`,16),GE(1),nc()),n&2){let e=t.$implicit;Af(`value`,e.value),py(),Xf(e.label)}}function Gn(n,t){if(n&1&&(Qo$1(0,`option`,16),GE(1),nc()),n&2){let e=t.$implicit;Af(`value`,e.id),py(),Xf(e.label)}}function zn(n,t){if(n&1){let e=gE();Qo$1(0,`select`,77),jf(`change`,function(o){Sl(e);let r=mE(4);return Nl(r.quickCompareFieldId.set(o.target.value))}),cE(1,Gn,2,2,`option`,16,Z),nc()}if(n&2){let e=mE(4);Af(`value`,e.quickCompareFieldId()),py(),lE(e.doc().fields)}}function Yn(n,t){if(n&1&&(Qo$1(0,`option`,16),GE(1),nc()),n&2){let e=t.$implicit;Af(`value`,e),py(),Xf(e)}}function Xn(n,t){if(n&1){let e=gE();Qo$1(0,`select`,78),jf(`change`,function(o){Sl(e);let r=mE(4);return Nl(r.quickValue.set(o.target.value))}),cE(1,Yn,2,2,`option`,16,aE),nc()}if(n&2){let e=mE(4);Af(`value`,e.quickValue()),py(),lE(e.quickSourceField().enumValues)}}function Qn(n,t){if(n&1){let e=gE();Qo$1(0,`input`,79),jf(`input`,function(o){Sl(e);let r=mE(4);return Nl(r.quickValue.set(o.target.value))}),nc()}if(n&2){let e=mE(4);Af(`value`,e.quickValue())}}function Zn(n,t){if(n&1){let e=gE();Qo$1(0,`select`,71),jf(`change`,function(o){Sl(e);let r=mE(3);return Nl(r.quickCompareMode.set(o.target.value))}),Qo$1(1,`option`,72),GE(2,`Value`),nc(),Qo$1(3,`option`,73),GE(4,`Field`),nc()(),rE(5,zn,3,1,`select`,74)(6,Xn,3,1,`select`,75)(7,Qn,1,1,`input`,76)}if(n&2){let e=mE(3);Af(`value`,e.quickCompareMode()),py(5),iE(e.quickCompareMode()===`field`?5:e.quickSourceField()?.enumValues?.length?6:7)}}function eo(n,t){if(n&1&&(Qo$1(0,`option`,16),GE(1),nc()),n&2){let e=t.$implicit;Af(`value`,e.id),py(),Xf(e.label)}}function to(n,t){if(n&1){let e=gE();Qo$1(0,`input`,80),jf(`input`,function(o){Sl(e);let r=mE(3);return Nl(r.quickSetValue.set(o.target.value))}),nc()}if(n&2){let e=mE(3);Af(`value`,e.quickSetValue())(`placeholder`,e.quickEffectType()===`customError`?`Error message`:e.quickEffectType()===`pattern`?`Regex pattern`:`Value`)}}function io(n,t){if(n&1&&(Qo$1(0,`div`,43),GE(1),nc()),n&2){let e=mE(3);py(),Xf(e.quickRuleError())}}function no(n,t){if(n&1){let e=gE();Qo$1(0,`div`,54)(1,`div`,12)(2,`input`,55),jf(`input`,function(o){Sl(e);let r=mE(2);return Nl(r.quickEnglishText.set(o.target.value))})(`keydown.enter`,function(){Sl(e);let o=mE(2);return Nl(o.buildFromEnglishSentence())}),nc(),Qo$1(3,`button`,41),jf(`click`,function(){Sl(e);let o=mE(2);return Nl(o.buildFromEnglishSentence())}),Qo$1(4,`mat-icon`),GE(5,`auto_fix_high`),nc(),Qo$1(6,`span`),GE(7,`Build from Text`),nc()()(),Qo$1(8,`div`,12)(9,`span`,56),GE(10,`When`),nc(),Qo$1(11,`select`,57),jf(`change`,function(o){Sl(e);let r=mE(2);return Nl(r.onQuickSourceFieldChange(o.target.value))}),cE(12,Kn,2,2,`option`,16,Z),nc(),Qo$1(14,`select`,58),jf(`change`,function(o){Sl(e);let r=mE(2);return Nl(r.quickOperator.set(o.target.value))}),cE(15,Jn,2,2,`option`,16,yt),nc(),rE(17,Zn,8,2),Qo$1(18,`span`,56),GE(19,`make`),nc(),Qo$1(20,`select`,59),jf(`change`,function(o){Sl(e);let r=mE(2);return Nl(r.quickTargetFieldId.set(o.target.value))}),cE(21,eo,2,2,`option`,16,Z),nc(),Qo$1(23,`select`,60),jf(`change`,function(o){Sl(e);let r=mE(2);return Nl(r.quickEffectType.set(o.target.value))}),Qo$1(24,`option`,61),GE(25,`Required`),nc(),Qo$1(26,`option`,62),GE(27,`Disabled`),nc(),Qo$1(28,`option`,63),GE(29,`Hidden`),nc(),Qo$1(30,`option`,64),GE(31,`Set Value`),nc(),Qo$1(32,`option`,65),GE(33,`Clear Value`),nc(),Qo$1(34,`option`,66),GE(35,`Min Value`),nc(),Qo$1(36,`option`,67),GE(37,`Max Value`),nc(),Qo$1(38,`option`,68),GE(39,`Regex Pattern`),nc(),Qo$1(40,`option`,69),GE(41,`Custom Error`),nc()(),rE(42,to,1,2,`input`,70),Qo$1(43,`button`,41),jf(`click`,function(){Sl(e);let o=mE(2);return Nl(o.addQuickRule())}),Qo$1(44,`mat-icon`),GE(45,`add_task`),nc(),Qo$1(46,`span`),GE(47,`Add & Wire`),nc()()(),rE(48,io,2,1,`div`,43),nc()}if(n&2){let e=mE(2);py(2),Af(`value`,e.quickEnglishText()),py(9),Af(`value`,e.quickSourceFieldId()),py(),lE(e.doc().fields),py(2),Af(`value`,e.quickOperator()),py(),lE(e.quickSourceOperators()),py(2),iE(e.quickNeedsValue()?17:-1),py(3),Af(`value`,e.quickTargetFieldId()),py(),lE(e.doc().fields),py(2),Af(`value`,e.quickEffectType()),py(19),iE(e.quickEffectType()===`setValue`||e.quickEffectType()===`min`||e.quickEffectType()===`max`||e.quickEffectType()===`pattern`||e.quickEffectType()===`customError`?42:-1),py(6),iE(e.quickRuleError()?48:-1)}}function oo(n,t){if(n&1&&rE(0,no,49,8,`div`,54),n&2){let e=mE();iE(e.quickRuleOpen()?0:-1)}}function ro(n,t){if(n&1&&(Qo$1(0,`option`,16),GE(1),nc()),n&2){let e=t.$implicit,i=mE(3);Af(`value`,e.id),py(),ep(``,e.kind.toUpperCase(),`: `,i.nodeSummaryTitle(e))}}function ao(n,t){if(n&1){let e=gE();Qo$1(0,`select`,103),jf(`change`,function(o){Sl(e);let r=mE(2);return Nl(r.jumpToBlock(o.target.value))}),cE(1,ro,2,3,`option`,16,Z),nc()}if(n&2){let e=mE(2);Af(`value`,e.selectedNodeId()),py(),lE(e.doc().nodes)}}function lo(n,t){n&1&&(Qo$1(0,`strong`),GE(1,`Wiring active:`),nc(),GE(2,` Click a highlighted ○ in port (or Esc) `))}function so(n,t){if(n&1&&GE(0),n&2){let e=mE(2);ep(` Drag blocks · Click out → in to wire · `,e.activeConditionCount(),`/`,e.totalConditionCount(),` conditions active `)}}function co(n,t){if(n&1&&(Qo$1(0,`div`,94)(1,`mat-icon`),GE(2,`info`),nc(),Qo$1(3,`span`),GE(4),nc()()),n&2){let e=mE(2);py(4),Xf(e.wireFeedback())}}function uo(n,t){if(n&1){let e=gE();jl(),Qo$1(0,`path`,104),jf(`contextmenu`,function(o){let r=Sl(e).$implicit,a=mE(2);return Nl(a.openEdgeContextMenu(o,r.id))})(`click`,function(o){let r=Sl(e).$implicit,a=mE(2);return Nl(a.removeEdge(r.id,o))}),nc()}if(n&2){let e=t.$implicit;Wf(`active`,e.active)(`error`,e.error)(`muted`,e.muted)(`chain-hit`,e.chainHit),kf(`d`,e.path)}}function fo(n,t){n&1&&(jl(),Of(0,`path`,99)),n&2&&kf(`d`,t)}function po(n,t){if(n&1){let e=gE();Qo$1(0,`button`,105),jf(`contextmenu`,function(o){let r=Sl(e).$implicit,a=mE(2);return Nl(a.openEdgeContextMenu(o,r.id))})(`click`,function(o){let r=Sl(e).$implicit,a=mE(2);return Nl(a.removeEdge(r.id,o))}),Qo$1(1,`mat-icon`),GE(2,`close`),nc()()}if(n&2){let e=t.$implicit;Gf(`left`,e.midX-10,`px`)(`top`,e.midY-10,`px`)}}function mo(n,t){n&1&&GE(0,` CYCLE `)}function _o(n,t){n&1&&GE(0,` MUTED `)}function go(n,t){if(n&1&&GE(0),n&2){mE();let e=KE(0);ac(` `,e?.active?`APPLIED`:`IDLE`,` `)}}function yo(n,t){if(n&1&&GE(0),n&2){mE();let e=KE(0);ac(` `,e?.active?`TRUE`:`FALSE`,` `)}}function vo(n,t){n&1&&GE(0,` UNWIRED `)}function bo(n,t){if(n&1){let e=gE();Qo$1(0,`button`,119),jf(`click`,function(o){Sl(e);let r=mE().$implicit,a=mE(2);return Nl(a.toggleEffectMuted(r.id,o))}),GE(1),nc()}if(n&2){let e=mE().$implicit;Wf(`muted`,e.effect.enabled===!1),Af(`title`,(e.effect.enabled===!1?`Unmute`:`Mute`)+` rule · Priority `+(e.effect.priority??100)),py(),ac(` P`,e.effect.priority??100,` `)}}function ho(n,t){if(n&1){let e=gE();Qo$1(0,`button`,120),jf(`click`,function(o){Sl(e);let r=mE().$implicit,a=mE(2);return Nl(a.completeWiring(r.id,o))}),Of(1,`span`,121),Qo$1(2,`span`),GE(3,`in`),nc()()}if(n&2){let e=mE().$implicit,i=mE(2);Wf(`ready`,i.canAcceptWire(e)),kf(`aria-label`,`Connect input to `+i.nodeSummaryTitle(e))}}function xo(n,t){n&1&&(Qo$1(0,`span`,117),GE(1,`Condition`),nc())}function Co(n,t){if(n&1){let e=gE();Qo$1(0,`button`,122),jf(`click`,function(o){Sl(e);let r=mE().$implicit,a=mE(2);return Nl(a.startWiring(r.id,o))}),Qo$1(1,`span`),GE(2,`out`),nc(),Of(3,`span`,121),nc()}if(n&2){let e=mE().$implicit,i=mE(2);Wf(`wiring`,i.wiringFromNodeId()===e.id),kf(`aria-label`,`Start wire from `+i.nodeSummaryTitle(e))}}function Eo(n,t){n&1&&(Qo$1(0,`span`,117),GE(1,`Target`),nc())}function To(n,t){if(n&1){let e=gE();sp(0),Qo$1(1,`div`,106),jf(`pointerdown`,function(o){let r=Sl(e).$implicit,a=mE(2);return Nl(a.onNodePointerDown(r,o))})(`contextmenu`,function(o){let r=Sl(e).$implicit,a=mE(2);return Nl(a.openNodeContextMenu(o,r))})(`click`,function(o){let r=Sl(e).$implicit,a=mE(2);return o.stopPropagation(),Nl(a.selectedNodeId.set(r.id))}),Qo$1(2,`div`,107)(3,`mat-icon`,108),GE(4),nc(),Qo$1(5,`span`,109),GE(6),nc(),Qo$1(7,`span`,110),rE(8,mo,1,0)(9,_o,1,0)(10,go,1,1)(11,yo,1,1)(12,vo,1,0),nc(),Qo$1(13,`button`,111),jf(`click`,function(o){let r=Sl(e).$implicit,a=mE(2);return Nl(a.removeNode(r.id,o))}),Qo$1(14,`mat-icon`),GE(15,`close`),nc()()(),Qo$1(16,`div`,112)(17,`div`,113),GE(18),nc(),rE(19,bo,2,4,`button`,114),nc(),Qo$1(20,`div`,115),rE(21,ho,4,3,`button`,116)(22,xo,2,0,`span`,117),rE(23,Co,4,3,`button`,118)(24,Eo,2,0,`span`,117),nc()()}if(n&2){let e=t.$implicit,i=mE(2),o=YE(i.evalResult().nodeStates[e.id]),r=i.diagnosticNodeIds().has(e.id);py(),RE(`vr-node kind-`+e.kind),Gf(`left`,e.x,`px`)(`top`,e.y,`px`)(`width`,i.nodeWidth,`px`),Wf(`selected`,i.selectedNodeId()===e.id)(`chain-hit`,i.selectedChainIds().nodes.has(e.id)&&i.selectedNodeId()!==e.id)(`state-true`,o?.evaluated&&o?.active)(`state-false`,o?.evaluated&&!o?.active)(`state-error`,r||o?.inCycle)(`state-muted`,e.kind===`effect`&&e.effect?.enabled===!1)(`wire-ready`,i.canAcceptWire(e)),py(3),Xf(i.nodeIcon(e)),py(),kf(`title`,i.nodeSummaryTitle(e)),py(),Xf(i.nodeSummaryTitle(e)),py(),Wf(`true`,o?.active)(`muted`,e.kind===`effect`&&e.effect?.enabled===!1),py(),iE(o?.inCycle?8:e.kind===`effect`&&e.effect?.enabled===!1?9:e.kind===`target`?10:o?.evaluated?11:12),py(9),kf(`title`,i.nodeSubtitle(e)),py(),Xf(i.nodeSubtitle(e)),py(),iE(e.kind===`effect`&&e.effect?19:-1),py(2),iE(e.kind!==`condition`?21:22),py(2),iE(e.kind!==`target`?23:24)}}function So(n,t){if(n&1&&(Qo$1(0,`div`,123),jf(`pointerdown`,function(i){return i.stopPropagation()}),Qo$1(1,`strong`),GE(2),nc(),Qo$1(3,`span`),GE(4,`Use `),Qo$1(5,`b`),GE(6,`+ Condition`),nc(),GE(7,`, `),Qo$1(8,`b`),GE(9,`+ Quick Rule`),nc(),GE(10,`, or the left Schema Fields panel to wire rules for the imported fields.`),nc()()),n&2){let e=mE(2);py(2),ac(`Schema loaded (`,e.doc().fields.length,` fields)`)}}function Vo(n,t){if(n&1){let e=gE();Qo$1(0,`div`,81)(1,`button`,82),jf(`click`,function(){Sl(e);let o=mE();return Nl(o.toggleQuickRuleBar())}),Qo$1(2,`mat-icon`),GE(3,`bolt`),nc(),Qo$1(4,`span`),GE(5),nc()(),Qo$1(6,`button`,83),jf(`click`,function(){Sl(e);let o=mE();return Nl(o.addBlock(`condition`))}),GE(7,` + Condition `),nc(),Qo$1(8,`button`,84),jf(`click`,function(){Sl(e);let o=mE();return Nl(o.addBlock(`group`,{combinator:`AND`}))}),GE(9,` + AND Group `),nc(),Qo$1(10,`button`,85),jf(`click`,function(){Sl(e);let o=mE();return Nl(o.addBlock(`group`,{combinator:`OR`}))}),GE(11,` + OR Group `),nc(),Qo$1(12,`button`,86),jf(`click`,function(){Sl(e);let o=mE();return Nl(o.addBlock(`effect`,{effectType:`required`}))}),GE(13,` + Required `),nc(),Qo$1(14,`button`,87),jf(`click`,function(){Sl(e);let o=mE();return Nl(o.addBlock(`effect`,{effectType:`disabled`}))}),GE(15,` + Disabled `),nc(),Qo$1(16,`button`,88),jf(`click`,function(){Sl(e);let o=mE();return Nl(o.addBlock(`effect`,{effectType:`hidden`}))}),GE(17,` + Hidden `),nc(),Qo$1(18,`button`,89),jf(`click`,function(){Sl(e);let o=mE();return Nl(o.addBlock(`effect`,{effectType:`setValue`}))}),GE(19,` + Set Value `),nc(),Qo$1(20,`button`,90),jf(`click`,function(){Sl(e);let o=mE();return Nl(o.addBlock(`effect`,{effectType:`clearValue`}))}),GE(21,` + Clear `),nc(),Qo$1(22,`button`,91),jf(`click`,function(){Sl(e);let o=mE();return Nl(o.addBlock(`target`))}),GE(23,` + Target `),nc(),rE(24,ao,3,1,`select`,92),Qo$1(25,`span`,93),rE(26,lo,3,0)(27,so,1,2),nc()(),rE(28,co,5,1,`div`,94),Qo$1(29,`div`,95,1),jf(`pointerdown`,function(o){Sl(e);let r=mE();return Nl(r.startCanvasPan(o))})(`contextmenu`,function(o){Sl(e);let r=mE();return Nl(r.openCanvasContextMenu(o))})(`click`,function(){Sl(e);let o=mE();return Nl(o.onCanvasClick())}),Qo$1(31,`div`,96),jl(),Qo$1(32,`svg`,97),cE(33,uo,1,9,`path`,98,Z),rE(35,fo,1,1,`path`,99),nc(),cE(36,po,3,4,`button`,100,Z),cE(38,To,25,36,`div`,101,Z),nc(),rE(40,So,11,1,`div`,102),nc()}if(n&2){let e,i=mE();py(),Wf(`active`,i.quickRuleOpen()),py(4),Xf(i.quickRuleOpen()?`Close Quick Rule`:`+ Quick Rule`),py(19),iE(i.doc().nodes.length>0?24:-1),py(2),iE(i.wiringFromNodeId()?26:27),py(2),iE(i.wireFeedback()?28:-1),py(),Gf(`background-position`,i.panX()+`px `+i.panY()+`px`)(`background-size`,20*i.zoom()+`px `+20*i.zoom()+`px`),py(2),Gf(`width`,i.stageBounds().width,`px`)(`height`,i.stageBounds().height,`px`)(`transform`,`translate(`+i.panX()+`px, `+i.panY()+`px) scale(`+i.zoom()+`)`),py(),kf(`width`,i.stageBounds().width)(`height`,i.stageBounds().height),py(),lE(i.renderedWires()),py(2),iE((e=i.previewWirePath())?35:-1,e),py(),lE(i.renderedWires()),py(2),lE(i.doc().nodes),py(2),iE(i.doc().nodes.length===0?40:-1)}}function No(n,t){if(n&1&&(Qo$1(0,`option`,16),GE(1),nc()),n&2){let e=t.$implicit;Af(`value`,e.id),py(),Xf(e.label)}}function Ro(n,t){if(n&1&&(Qo$1(0,`option`,16),GE(1),nc()),n&2){let e=t.$implicit;Af(`value`,e.value),py(),Xf(e.label)}}function ko(n,t){if(n&1&&(Qo$1(0,`option`,16),GE(1),nc()),n&2){let e=t.$implicit;Af(`value`,e.id),py(),Xf(e.label)}}function wo(n,t){if(n&1){let e=gE();Qo$1(0,`select`,136),jf(`change`,function(o){Sl(e);let r=mE(3).$implicit,a=mE(2);return Nl(a.updateConditionNodeById(r.primaryConditionNodeId,{compareFieldId:o.target.value}))}),cE(1,ko,2,2,`option`,16,Z),nc()}if(n&2){let e=mE(3).$implicit,i=mE(2);Af(`value`,e.primaryCompareFieldId),kf(`aria-label`,`Compare field for `+e.targetFieldLabel),py(),lE(i.doc().fields)}}function Io(n,t){if(n&1&&(Qo$1(0,`option`,16),GE(1),nc()),n&2){let e=t.$implicit;Af(`value`,e),py(),Xf(e)}}function Fo(n,t){if(n&1){let e=gE();Qo$1(0,`select`,136),jf(`change`,function(o){Sl(e);let r=mE(3).$implicit,a=mE(2);return Nl(a.updateConditionNodeById(r.primaryConditionNodeId,{value:o.target.value}))}),cE(1,Io,2,2,`option`,16,aE),nc()}if(n&2){mE();let e=KE(0),i=mE(2).$implicit;Af(`value`,i.primaryValue),kf(`aria-label`,`Condition value for `+i.targetFieldLabel),py(),lE(e.enumValues)}}function Ao(n,t){if(n&1){let e=gE();Qo$1(0,`input`,145),jf(`input`,function(o){Sl(e);let r=mE(3).$implicit,a=mE(2);return Nl(a.updateConditionNodeById(r.primaryConditionNodeId,{value:o.target.value}))}),nc()}if(n&2){let e=mE(3).$implicit;Af(`value`,e.primaryValue),kf(`aria-label`,`Condition value for `+e.targetFieldLabel)}}function Lo(n,t){if(n&1){let e=gE();sp(0),Qo$1(1,`select`,136),jf(`change`,function(o){Sl(e);let r=mE(2).$implicit,a=mE(2);return Nl(a.updateConditionNodeById(r.primaryConditionNodeId,{compareMode:o.target.value,compareFieldId:r.primaryCompareFieldId||a.doc().fields[0]?.id}))}),Qo$1(2,`option`,72),GE(3,`Val`),nc(),Qo$1(4,`option`,73),GE(5,`Fld`),nc()(),rE(6,wo,3,2,`select`,143)(7,Fo,3,2,`select`,143)(8,Ao,1,2,`input`,144)}if(n&2){let e=mE(2).$implicit,i=YE(mE(2).getFieldById(e.primaryFieldId));py(),Af(`value`,e.primaryCompareMode??`constant`),kf(`aria-label`,`Compare mode for `+e.targetFieldLabel),py(5),iE(e.primaryCompareMode===`field`?6:i?.enumValues?.length&&e.primaryOperator!==`in`&&e.primaryOperator!==`notIn`?7:8)}}function Do(n,t){if(n&1){let e=gE();Qo$1(0,`div`,12)(1,`select`,136),jf(`change`,function(o){Sl(e);let r=mE().$implicit,a=mE(2);return Nl(a.updateConditionNodeById(r.primaryConditionNodeId,{fieldId:o.target.value}))}),cE(2,No,2,2,`option`,16,Z),nc(),Qo$1(4,`select`,136),jf(`change`,function(o){Sl(e);let r=mE().$implicit,a=mE(2);return Nl(a.updateConditionNodeById(r.primaryConditionNodeId,{operator:o.target.value}))}),cE(5,Ro,2,2,`option`,16,yt),nc(),rE(7,Lo,9,4),nc()}if(n&2){let e=mE().$implicit,i=mE(2);py(),Af(`value`,e.primaryFieldId),kf(`aria-label`,`Condition field for `+e.targetFieldLabel),py(),lE(i.doc().fields),py(2),Af(`value`,e.primaryOperator),kf(`aria-label`,`Condition operator for `+e.targetFieldLabel),py(),lE(i.getOperatorsForFieldId(e.primaryFieldId)),py(2),iE(i.operatorNeedsValueFor(e.primaryOperator)?7:-1)}}function $o(n,t){if(n&1&&(Qo$1(0,`span`,134),GE(1),nc()),n&2){let e=mE().$implicit;kf(`title`,e.conditionText),py(),Xf(e.conditionText)}}function Mo(n,t){if(n&1&&(Qo$1(0,`div`,135),GE(1),nc()),n&2){let e=mE().$implicit;kf(`title`,e.warningText),py(),Xf(e.warningText)}}function Oo(n,t){if(n&1){let e=gE();Qo$1(0,`input`,146),jf(`input`,function(o){Sl(e);let r=mE().$implicit,a=mE(2);return Nl(a.updateEffectNode(r.effectNodeId,{setValue:o.target.value}))}),nc()}if(n&2){let e=mE().$implicit;Af(`value`,e.effectValue)(`placeholder`,e.effectType===`pattern`?`regex`:e.effectType===`customError`?`error`:`value`),kf(`aria-label`,`Effect argument for `+e.targetFieldLabel)}}function qo(n,t){if(n&1&&(Qo$1(0,`option`,16),GE(1),nc()),n&2){let e=t.$implicit;Af(`value`,e.id),py(),Xf(e.label)}}function Po(n,t){if(n&1){let e=gE();Qo$1(0,`tr`)(1,`td`)(2,`input`,133),jf(`change`,function(o){let r=Sl(e).$implicit,a=mE(2);return Nl(a.updateEffectNode(r.effectNodeId,{enabled:o.target.checked}))}),nc()(),Qo$1(3,`td`),rE(4,Do,8,5,`div`,12)(5,$o,2,2,`span`,134),rE(6,Mo,2,2,`div`,135),nc(),Qo$1(7,`td`)(8,`div`,12)(9,`select`,136),jf(`change`,function(o){let r=Sl(e).$implicit,a=mE(2);return Nl(a.updateEffectNode(r.effectNodeId,{effectType:o.target.value}))}),Qo$1(10,`option`,61),GE(11,`required`),nc(),Qo$1(12,`option`,62),GE(13,`disabled`),nc(),Qo$1(14,`option`,63),GE(15,`hidden`),nc(),Qo$1(16,`option`,64),GE(17,`setValue`),nc(),Qo$1(18,`option`,65),GE(19,`clearValue`),nc(),Qo$1(20,`option`,66),GE(21,`min`),nc(),Qo$1(22,`option`,67),GE(23,`max`),nc(),Qo$1(24,`option`,68),GE(25,`pattern`),nc(),Qo$1(26,`option`,69),GE(27,`customError`),nc()(),rE(28,Oo,1,3,`input`,137),Qo$1(29,`input`,138),jf(`input`,function(o){let r=Sl(e).$implicit,a=mE(2);return Nl(a.updateEffectNode(r.effectNodeId,{message:o.target.value}))}),nc()()(),Qo$1(30,`td`)(31,`select`,136),jf(`change`,function(o){let r=Sl(e).$implicit,a=mE(2);return Nl(a.updateTargetNodeById(r.targetNodeId,o.target.value))}),cE(32,qo,2,2,`option`,16,Z),nc()(),Qo$1(34,`td`)(35,`input`,139),jf(`input`,function(o){let r=Sl(e).$implicit,a=mE(2);return Nl(a.updateEffectNode(r.effectNodeId,{priority:+o.target.value||100}))}),nc()(),Qo$1(36,`td`)(37,`span`,140),GE(38),nc()(),Qo$1(39,`td`)(40,`div`,12)(41,`button`,129),jf(`click`,function(){let o=Sl(e).$implicit,r=mE(2);return Nl(r.focusNodeFromOutside(o.effectNodeId))}),GE(42,` Inspect `),nc(),Qo$1(43,`button`,141),jf(`click`,function(){let o=Sl(e).$implicit,r=mE(2);return Nl(r.cloneRule(o.effectNodeId))}),GE(44,` Clone `),nc(),Qo$1(45,`button`,142),jf(`click`,function(){let o=Sl(e).$implicit,r=mE(2);return Nl(r.removeNode(o.effectNodeId))}),GE(46,` Delete `),nc()()()()}if(n&2){let e=t.$implicit,i=mE(2);Wf(`row-active`,e.active)(`row-warn`,e.warningCount>0),py(2),Af(`checked`,e.enabled),kf(`aria-label`,`Enable rule for `+e.targetFieldLabel),py(2),iE(e.isSingleCondition&&e.primaryConditionNodeId?4:5),py(2),iE(e.warningCount>0?6:-1),py(3),Af(`value`,e.effectType),kf(`aria-label`,`Effect for `+e.targetFieldLabel),py(19),iE(e.effectType===`setValue`||e.effectType===`min`||e.effectType===`max`||e.effectType===`pattern`||e.effectType===`customError`?28:-1),py(),Af(`value`,e.message),kf(`aria-label`,`Rule message for `+e.targetFieldLabel),py(2),Af(`value`,e.targetFieldId),kf(`aria-label`,`Target field for rule `+e.id),py(),lE(i.doc().fields),py(3),Af(`value`,e.priority),kf(`aria-label`,`Priority for rule `+e.id),py(2),Wf(`on`,e.active),py(),ac(` `,e.enabled?e.active?`TRUE`:`FALSE`:`MUTED`,` `)}}function Bo(n,t){n&1&&(Qo$1(0,`tr`)(1,`td`,147),GE(2,` No complete rules yet. Click `),Qo$1(3,`strong`),GE(4,`+ Add Quick Rule`),nc(),GE(5,` above or wire blocks on the Canvas. `),nc()())}function Uo(n,t){if(n&1){let e=gE();Qo$1(0,`div`,124)(1,`button`,125),jf(`click`,function(){Sl(e);let o=mE();return Nl(o.toggleQuickRuleBar())}),Qo$1(2,`mat-icon`),GE(3,`bolt`),nc(),Qo$1(4,`span`),GE(5),nc()(),Qo$1(6,`input`,126),jf(`input`,function(o){Sl(e);let r=mE();return Nl(r.tableSearch.set(o.target.value))}),nc(),Qo$1(7,`div`,127)(8,`button`,128),jf(`click`,function(){Sl(e);let o=mE();return Nl(o.tableFilter.set(`all`))}),GE(9),nc(),Qo$1(10,`button`,128),jf(`click`,function(){Sl(e);let o=mE();return Nl(o.tableFilter.set(`active`))}),GE(11,`True`),nc(),Qo$1(12,`button`,128),jf(`click`,function(){Sl(e);let o=mE();return Nl(o.tableFilter.set(`muted`))}),GE(13,`Muted`),nc(),Qo$1(14,`button`,128),jf(`click`,function(){Sl(e);let o=mE();return Nl(o.tableFilter.set(`warnings`))}),GE(15,`Audit`),nc()(),Qo$1(16,`div`,30)(17,`button`,129),jf(`click`,function(){Sl(e);let o=mE();return Nl(o.setAllEffectsEnabled(!0))}),GE(18,`Enable All`),nc(),Qo$1(19,`button`,129),jf(`click`,function(){Sl(e);let o=mE();return Nl(o.setAllEffectsEnabled(!1))}),GE(20,`Mute All`),nc()()(),Qo$1(21,`div`,130)(22,`table`,131)(23,`thead`)(24,`tr`)(25,`th`),GE(26,`On`),nc(),Qo$1(27,`th`),GE(28,`Condition (When)`),nc(),Qo$1(29,`th`),GE(30,`Effect & Value`),nc(),Qo$1(31,`th`),GE(32,`Target Field`),nc(),Qo$1(33,`th`),GE(34,`Prio`),nc(),Qo$1(35,`th`),GE(36,`Live State`),nc(),Qo$1(37,`th`),GE(38,`Actions`),nc()()(),Qo$1(39,`tbody`),cE(40,Po,47,20,`tr`,132,Z,!1,Bo,6,0,`tr`),nc()()()}if(n&2){let e=mE();py(),Wf(`active`,e.quickRuleOpen()),py(4),Xf(e.quickRuleOpen()?`Hide Quick Rule`:`+ Add Quick Rule`),py(),Af(`value`,e.tableSearch()),py(2),Wf(`active`,e.tableFilter()===`all`),py(),ac(`All (`,e.tableRows().length,`)`),py(),Wf(`active`,e.tableFilter()===`active`),py(2),Wf(`active`,e.tableFilter()===`muted`),py(2),Wf(`active`,e.tableFilter()===`warnings`),py(26),lE(e.filteredTableRows())}}function jo(n,t){if(n&1){let e=gE();Qo$1(0,`div`,33)(1,`div`,148)(2,`div`,149)(3,`button`,128),jf(`click`,function(){Sl(e);let o=mE();return Nl(o.sqlDialect.set(`sqlserver`))}),GE(4,`SQL Server`),nc(),Qo$1(5,`button`,128),jf(`click`,function(){Sl(e);let o=mE();return Nl(o.sqlDialect.set(`postgresql`))}),GE(6,`PostgreSQL`),nc(),Qo$1(7,`button`,128),jf(`click`,function(){Sl(e);let o=mE();return Nl(o.sqlDialect.set(`mysql`))}),GE(8,`MySQL`),nc()(),Qo$1(9,`div`,150)(10,`button`,128),jf(`click`,function(){Sl(e);let o=mE();return Nl(o.sqlMode.set(`full`))}),GE(11,`DDL + Upsert`),nc(),Qo$1(12,`button`,128),jf(`click`,function(){Sl(e);let o=mE();return Nl(o.sqlMode.set(`ddl`))}),GE(13,`CREATE Tables`),nc(),Qo$1(14,`button`,128),jf(`click`,function(){Sl(e);let o=mE();return Nl(o.sqlMode.set(`upsert`))}),GE(15,`INSERT / UPDATE`),nc(),Qo$1(16,`button`,151),jf(`click`,function(){Sl(e);let o=mE();return Nl(o.sqlMode.set(`sp`))}),GE(17,`Get Rule SP (API)`),nc()(),Qo$1(18,`div`,30)(19,`button`,38),jf(`click`,function(){Sl(e);let o=mE();return Nl(o.copySqlScript())}),Qo$1(20,`mat-icon`),GE(21,`content_copy`),nc(),Qo$1(22,`span`),GE(23,`Copy SQL`),nc()(),Qo$1(24,`button`,41),jf(`click`,function(){Sl(e);let o=mE();return Nl(o.downloadSqlScript())}),Qo$1(25,`mat-icon`),GE(26,`download`),nc(),Qo$1(27,`span`),GE(28,`Download .sql`),nc()()()(),Qo$1(29,`div`,152),Of(30,`app-code-editor`,153),nc()()}if(n&2){let e=mE();py(3),Wf(`active`,e.sqlDialect()===`sqlserver`),py(2),Wf(`active`,e.sqlDialect()===`postgresql`),py(2),Wf(`active`,e.sqlDialect()===`mysql`),py(3),Wf(`active`,e.sqlMode()===`full`),py(2),Wf(`active`,e.sqlMode()===`ddl`),py(2),Wf(`active`,e.sqlMode()===`upsert`),py(2),Wf(`active`,e.sqlMode()===`sp`),py(14),Af(`value`,e.generatedSqlScript())(`readOnly`,!0)}}function Ho(n,t){if(n&1){let e=gE();Qo$1(0,`div`,33)(1,`div`,148)(2,`label`,13)(3,`span`),GE(4,`Service Class`),nc(),Qo$1(5,`input`,154),jf(`input`,function(o){Sl(e);let r=mE();return Nl(r.serviceClassName.set(o.target.value))}),nc()(),Qo$1(6,`label`,155)(7,`input`,133),jf(`change`,function(o){Sl(e);let r=mE();return Nl(r.includePresetInService.set(o.target.checked))}),nc(),Qo$1(8,`span`),GE(9,`Embed current rule set constant`),nc()(),Qo$1(10,`div`,30)(11,`button`,38),jf(`click`,function(){Sl(e);let o=mE();return Nl(o.copyAngularService())}),Qo$1(12,`mat-icon`),GE(13,`content_copy`),nc(),Qo$1(14,`span`),GE(15,`Copy Service (.ts)`),nc()(),Qo$1(16,`button`,41),jf(`click`,function(){Sl(e);let o=mE();return Nl(o.downloadAngularService())}),Qo$1(17,`mat-icon`),GE(18,`download`),nc(),Qo$1(19,`span`),GE(20,`Download .ts`),nc()()()(),Qo$1(21,`div`,152),Of(22,`app-code-editor`,156),nc()()}if(n&2){let e=mE();py(5),Af(`value`,e.serviceClassName()),py(2),Af(`checked`,e.includePresetInService()),py(15),Af(`value`,e.generatedAngularService())(`readOnly`,!0)}}function Wo(n,t){if(n&1){let e=gE();Qo$1(0,`div`,158)(1,`button`,128),jf(`click`,function(){Sl(e);let o=mE(2);return Nl(o.csharpStyle.set(`validatable`))}),GE(2,`IValidatableObject`),nc(),Qo$1(3,`button`,128),jf(`click`,function(){Sl(e);let o=mE(2);return Nl(o.csharpStyle.set(`fluent`))}),GE(4,`+ FluentValidation`),nc()()}if(n&2){let e=mE(2);py(),Wf(`active`,e.csharpStyle()===`validatable`),py(2),Wf(`active`,e.csharpStyle()===`fluent`)}}function Ko(n,t){if(n&1){let e=gE();Qo$1(0,`div`,33)(1,`div`,148)(2,`div`,157)(3,`button`,128),jf(`click`,function(){Sl(e);let o=mE();return Nl(o.serverTarget.set(`typescript`))}),GE(4,`TypeScript Server`),nc(),Qo$1(5,`button`,128),jf(`click`,function(){Sl(e);let o=mE();return Nl(o.serverTarget.set(`csharp`))}),GE(6,`C# Validator`),nc(),Qo$1(7,`button`,128),jf(`click`,function(){Sl(e);let o=mE();return Nl(o.serverTarget.set(`spec`))}),GE(8,`Form Tests (.spec.ts)`),nc()(),rE(9,Wo,5,4,`div`,158),Qo$1(10,`div`,30)(11,`button`,38),jf(`click`,function(){Sl(e);let o=mE();return Nl(o.copyServerOrSpecCode())}),Qo$1(12,`mat-icon`),GE(13,`content_copy`),nc(),Qo$1(14,`span`),GE(15,`Copy Code`),nc()(),Qo$1(16,`button`,41),jf(`click`,function(){Sl(e);let o=mE();return Nl(o.downloadServerOrSpecCode())}),Qo$1(17,`mat-icon`),GE(18,`download`),nc(),Qo$1(19,`span`),GE(20,`Download`),nc()()()(),Qo$1(21,`div`,152),Of(22,`app-code-editor`,159),nc()()}if(n&2){let e=mE();py(3),Wf(`active`,e.serverTarget()===`typescript`),py(2),Wf(`active`,e.serverTarget()===`csharp`),py(2),Wf(`active`,e.serverTarget()===`spec`),py(2),iE(e.serverTarget()===`csharp`?9:-1),py(13),Af(`value`,e.generatedServerOrSpecCode())(`readOnly`,!0)(`language`,e.serverTarget()===`csharp`?`csharp`:`typescript`)}}function Jo(n,t){if(n&1&&(Qo$1(0,`option`,16),GE(1),nc()),n&2){let e=t.$implicit;Af(`value`,e.id),py(),ep(``,e.label,` (`,e.type,`)`)}}function Go(n,t){if(n&1&&(Qo$1(0,`option`,16),GE(1),nc()),n&2){let e=t.$implicit;Af(`value`,e.value),py(),Xf(e.label)}}function zo(n,t){if(n&1&&(Qo$1(0,`option`,16),GE(1),nc()),n&2){let e=t.$implicit;Af(`value`,e.id),py(),ep(``,e.label,` (`,e.type,`)`)}}function Yo(n,t){if(n&1){let e=gE();Qo$1(0,`label`,168)(1,`span`),GE(2,`Compare Target Field`),nc(),Qo$1(3,`select`,170),jf(`change`,function(o){Sl(e);let r=mE(6);return Nl(r.updateSelectedCondition({compareFieldId:o.target.value}))}),cE(4,zo,2,3,`option`,16,Z),nc()()}if(n&2){let e=mE(3),i=mE(3);py(3),Af(`value`,e.condition.compareFieldId||i.doc().fields[0]?.id),py(),lE(i.doc().fields)}}function Xo(n,t){if(n&1){let e=gE();Qo$1(0,`button`,174),jf(`click`,function(){let o=Sl(e).$implicit,r=mE(8);return Nl(r.toggleEnumChoiceInCondition(o))}),GE(1),nc()}if(n&2){let e=t.$implicit,i=mE(8);Wf(`active`,i.isEnumChoiceSelected(e)),kf(`aria-pressed`,i.isEnumChoiceSelected(e)),py(),ac(` `,e,` `)}}function Qo(n,t){if(n&1&&(Qo$1(0,`div`,168)(1,`span`),GE(2,`Pick Enum Values`),nc(),Qo$1(3,`div`,12),cE(4,Xo,2,4,`button`,173,aE),nc()()),n&2){mE();let e=KE(0);py(4),lE(e.enumValues)}}function Zo(n,t){if(n&1&&(Qo$1(0,`option`,16),GE(1),nc()),n&2){let e=t.$implicit;Af(`value`,e),py(),Xf(e)}}function er(n,t){if(n&1){let e=gE();Qo$1(0,`label`,168)(1,`span`),GE(2,`Comparison Value`),nc(),Qo$1(3,`select`,170),jf(`change`,function(o){Sl(e);let r=mE(7);return Nl(r.updateSelectedCondition({value:o.target.value}))}),cE(4,Zo,2,2,`option`,16,aE),nc()()}if(n&2){mE();let e=KE(0),i=mE(3);py(3),Af(`value`,i.condition.value),py(),lE(e.enumValues)}}function tr(n,t){if(n&1){let e=gE();Qo$1(0,`label`,168)(1,`span`),GE(2,`Comparison Value`),nc(),Qo$1(3,`select`,170),jf(`change`,function(o){Sl(e);let r=mE(7);return Nl(r.updateSelectedCondition({value:o.target.value}))}),Qo$1(4,`option`,175),GE(5,`true`),nc(),Qo$1(6,`option`,176),GE(7,`false`),nc()()()}if(n&2){let e=mE(4);py(3),Af(`value`,e.condition.value||`true`)}}function ir(n,t){if(n&1){let e=gE();Qo$1(0,`label`,168)(1,`span`),GE(2,`Comparison Value`),nc(),Qo$1(3,`input`,177),jf(`input`,function(o){Sl(e);let r=mE(7);return Nl(r.updateSelectedCondition({value:o.target.value}))}),nc()()}if(n&2){mE();let e=KE(0),i=mE(3),o=mE(3);py(3),Af(`type`,o.fieldInputType(e?.type))(`value`,i.condition.value)}}function nr(n,t){if(n&1&&(sp(0),rE(1,Qo,6,0,`div`,168)(2,er,6,1,`label`,168)(3,tr,8,1,`label`,168)(4,ir,4,2,`label`,168)),n&2){let e=mE(3),i=YE(mE(3).selectedConditionField());py(),iE(i?.type===`enum`&&i?.enumValues?.length&&(e.condition.operator===`in`||e.condition.operator===`notIn`)?1:i?.type===`enum`&&i?.enumValues?.length?2:i?.type===`boolean`?3:4)}}function or(n,t){if(n&1){let e=gE();Qo$1(0,`div`,168)(1,`span`),GE(2,`Compare Against`),nc(),Qo$1(3,`div`,172)(4,`button`,128),jf(`click`,function(){Sl(e);let o=mE(5);return Nl(o.updateSelectedCondition({compareMode:`constant`}))}),GE(5,` Constant `),nc(),Qo$1(6,`button`,128),jf(`click`,function(){Sl(e);let o=mE(2),r=mE(3);return Nl(r.updateSelectedCondition({compareMode:`field`,compareFieldId:o.condition.compareFieldId||r.doc().fields[0]?.id}))}),GE(7,` Other Field `),nc()()(),rE(8,Yo,6,1,`label`,168)(9,nr,5,2)}if(n&2){let e=mE(2);py(4),Wf(`active`,(e.condition.compareMode??`constant`)===`constant`),py(2),Wf(`active`,e.condition.compareMode===`field`),py(2),iE(e.condition.compareMode===`field`?8:9)}}function rr(n,t){if(n&1){let e=gE();Qo$1(0,`label`,168)(1,`span`),GE(2,`Driving Field`),nc(),Qo$1(3,`select`,170),jf(`change`,function(o){Sl(e);let r=mE(4);return Nl(r.updateSelectedCondition({fieldId:o.target.value}))}),cE(4,Jo,2,3,`option`,16,Z),nc()(),Qo$1(6,`label`,168)(7,`span`),GE(8,`Operator`),nc(),Qo$1(9,`select`,170),jf(`change`,function(o){Sl(e);let r=mE(4);return Nl(r.updateSelectedCondition({operator:o.target.value}))}),cE(10,Go,2,2,`option`,16,yt),nc()(),rE(12,or,10,5),Qo$1(13,`div`,12)(14,`button`,171),jf(`click`,function(){Sl(e);let o=mE(),r=mE(3);return Nl(r.addBlock(`group`,{combinator:`AND`,connectFromId:o.id}))}),GE(15,` → + AND Group `),nc(),Qo$1(16,`button`,171),jf(`click`,function(){Sl(e);let o=mE(),r=mE(3);return Nl(r.addBlock(`group`,{combinator:`OR`,connectFromId:o.id}))}),GE(17,` → + OR Group `),nc(),Qo$1(18,`button`,171),jf(`click`,function(){Sl(e);let o=mE(),r=mE(3);return Nl(r.addBlock(`effect`,{effectType:`required`,connectFromId:o.id}))}),GE(19,` → + Effect `),nc()()}if(n&2){let e=mE(),i=mE(3);py(3),Af(`value`,e.condition.fieldId),py(),lE(i.doc().fields),py(5),Af(`value`,e.condition.operator),py(),lE(i.selectedConditionOperators()),py(2),iE(i.selectedConditionNeedsValue()?12:-1)}}function ar(n,t){if(n&1){let e=gE();Qo$1(0,`div`,168)(1,`span`),GE(2,`Logic Combinator`),nc(),Qo$1(3,`div`,178)(4,`button`,128),jf(`click`,function(){Sl(e);let o=mE(4);return Nl(o.updateSelectedGroup({combinator:`AND`}))}),GE(5,` AND (All) `),nc(),Qo$1(6,`button`,128),jf(`click`,function(){Sl(e);let o=mE(4);return Nl(o.updateSelectedGroup({combinator:`OR`}))}),GE(7,` OR (Any) `),nc()()(),Qo$1(8,`label`,155)(9,`input`,133),jf(`change`,function(o){Sl(e);let r=mE(4);return Nl(r.updateSelectedGroup({negate:o.target.checked}))}),nc(),Qo$1(10,`span`),GE(11,`Negate result (NOT group)`),nc()(),Qo$1(12,`label`,168)(13,`span`),GE(14,`Group Label`),nc(),Qo$1(15,`input`,179),jf(`input`,function(o){Sl(e);let r=mE(4);return Nl(r.updateSelectedGroup({label:o.target.value}))}),nc()(),Qo$1(16,`div`,12)(17,`button`,171),jf(`click`,function(){Sl(e);let o=mE(),r=mE(3);return Nl(r.addBlock(`condition`,{connectToId:o.id}))}),GE(18,` + Nest Condition `),nc(),Qo$1(19,`button`,171),jf(`click`,function(){Sl(e);let o=mE(),r=mE(3);return Nl(r.addBlock(`group`,{combinator:`OR`,connectToId:o.id}))}),GE(20,` + Nest Sub-Group `),nc(),Qo$1(21,`button`,171),jf(`click`,function(){Sl(e);let o=mE(),r=mE(3);return Nl(r.addBlock(`effect`,{effectType:`required`,connectFromId:o.id}))}),GE(22,` → + Effect `),nc()()}if(n&2){let e=mE();py(4),Wf(`active`,e.group.combinator===`AND`),py(2),Wf(`active`,e.group.combinator===`OR`),py(3),Af(`checked`,!!e.group.negate),py(6),Af(`value`,e.group.label||``)}}function lr(n,t){if(n&1){let e=gE();Qo$1(0,`label`,155)(1,`input`,133),jf(`change`,function(o){Sl(e);let r=mE(3),a=mE(3);return Nl(a.updateEffectNode(r.id,{onlyIfEmpty:o.target.checked}))}),nc(),Qo$1(2,`span`),GE(3,`Only if empty`),nc()()}if(n&2){let e=mE(3);py(),Af(`checked`,!!e.effect.onlyIfEmpty)}}function sr(n,t){if(n&1){let e=gE();Qo$1(0,`div`,181),rE(1,lr,4,1,`label`,155),Qo$1(2,`label`,155)(3,`input`,133),jf(`change`,function(o){Sl(e);let r=mE(2),a=mE(3);return Nl(a.updateEffectNode(r.id,{resetOnFalse:o.target.checked}))}),nc(),Qo$1(4,`span`),GE(5,`Reset when rule turns false`),nc()()()}if(n&2){let e=mE(2);py(),iE(e.effect.effectType===`setValue`?1:-1),py(2),Af(`checked`,!!e.effect.resetOnFalse)}}function dr(n,t){if(n&1){let e=gE();Qo$1(0,`label`,168)(1,`span`),GE(2),nc(),Qo$1(3,`input`,187),jf(`input`,function(o){Sl(e);let r=mE(2),a=mE(3);return Nl(a.updateEffectNode(r.id,{setValue:o.target.value}))}),nc()()}if(n&2){let e=mE(2),i=mE(3).selectedEffectTargetField();py(2),ac(` `,e.effect.effectType===`pattern`?`Regex Pattern`:e.effect.effectType===`customError`?`Error Text`:i?.type===`date`||i?.type===`datetime`||i?.type===`time`?`Bound Value`:`Constraint Number`,` `),py(),Af(`type`,e.effect.effectType===`min`||e.effect.effectType===`max`?i?.type===`date`?`date`:i?.type===`datetime`?`datetime-local`:i?.type===`time`?`time`:`number`:`text`)(`value`,e.effect.setValue??``)}}function cr(n,t){if(n&1){let e=gE();Qo$1(0,`label`,168)(1,`span`),GE(2),nc(),Qo$1(3,`select`,170),jf(`change`,function(o){Sl(e);let r=mE(3),a=mE(3);return Nl(a.updateEffectNode(r.id,{setValue:o.target.value}))}),Qo$1(4,`option`,175),GE(5,`true`),nc(),Qo$1(6,`option`,176),GE(7,`false`),nc()()()}if(n&2){mE();let e=KE(0),i=mE(2);py(2),ac(`Value to Assign (`,e.label,`)`),py(),Af(`value`,i.effect.setValue||`true`)}}function ur(n,t){if(n&1&&(Qo$1(0,`option`,16),GE(1),nc()),n&2){let e=t.$implicit;Af(`value`,e),py(),Xf(e)}}function fr(n,t){if(n&1){let e=gE();Qo$1(0,`label`,168)(1,`span`),GE(2),nc(),Qo$1(3,`select`,170),jf(`change`,function(o){Sl(e);let r=mE(3),a=mE(3);return Nl(a.updateEffectNode(r.id,{setValue:o.target.value}))}),cE(4,ur,2,2,`option`,16,aE),nc()()}if(n&2){mE();let e=KE(0),i=mE(2);py(2),ac(`Value to Assign (`,e.label,`)`),py(),Af(`value`,i.effect.setValue||e.enumValues[0]),py(),lE(e.enumValues)}}function pr(n,t){if(n&1){let e=gE();Qo$1(0,`label`,168)(1,`span`),GE(2,`Value to Assign`),nc(),Qo$1(3,`input`,188),jf(`input`,function(o){Sl(e);let r=mE(3),a=mE(3);return Nl(a.updateEffectNode(r.id,{setValue:o.target.value}))}),nc()()}if(n&2){mE();let e=KE(0),i=mE(2),o=mE(3);py(3),Af(`type`,o.fieldInputType(e?.type))(`value`,i.effect.setValue??``)}}function mr(n,t){if(n&1&&(sp(0),rE(1,cr,8,2,`label`,168)(2,fr,6,2,`label`,168)(3,pr,4,2,`label`,168)),n&2){let e=YE(mE(5).selectedEffectTargetField());py(),iE(e?.type===`boolean`?1:e?.type===`enum`&&e?.enumValues?.length?2:3)}}function _r(n,t){if(n&1&&(Qo$1(0,`option`,16),GE(1),nc()),n&2){let e=t.$implicit;Af(`value`,e.id),py(),Xf(e.label)}}function gr(n,t){if(n&1){let e=gE();Qo$1(0,`div`,168)(1,`span`),GE(2,`Effect Applied to Target`),nc(),Qo$1(3,`div`,180)(4,`button`,128),jf(`click`,function(){Sl(e);let o=mE(),r=mE(3);return Nl(r.updateEffectNode(o.id,{effectType:`required`}))}),GE(5,`Required`),nc(),Qo$1(6,`button`,128),jf(`click`,function(){Sl(e);let o=mE(),r=mE(3);return Nl(r.updateEffectNode(o.id,{effectType:`disabled`}))}),GE(7,`Disabled`),nc(),Qo$1(8,`button`,128),jf(`click`,function(){Sl(e);let o=mE(),r=mE(3);return Nl(r.updateEffectNode(o.id,{effectType:`hidden`}))}),GE(9,`Hidden`),nc(),Qo$1(10,`button`,128),jf(`click`,function(){Sl(e);let o=mE(),r=mE(3);return Nl(r.updateEffectNode(o.id,{effectType:`setValue`}))}),GE(11,`Set Value`),nc(),Qo$1(12,`button`,128),jf(`click`,function(){Sl(e);let o=mE(),r=mE(3);return Nl(r.updateEffectNode(o.id,{effectType:`clearValue`}))}),GE(13,`Clear`),nc(),Qo$1(14,`button`,128),jf(`click`,function(){Sl(e);let o=mE(),r=mE(3);return Nl(r.updateEffectNode(o.id,{effectType:`min`}))}),GE(15,`Min`),nc(),Qo$1(16,`button`,128),jf(`click`,function(){Sl(e);let o=mE(),r=mE(3);return Nl(r.updateEffectNode(o.id,{effectType:`max`}))}),GE(17,`Max`),nc(),Qo$1(18,`button`,128),jf(`click`,function(){Sl(e);let o=mE(),r=mE(3);return Nl(r.updateEffectNode(o.id,{effectType:`pattern`}))}),GE(19,`Regex`),nc(),Qo$1(20,`button`,128),jf(`click`,function(){Sl(e);let o=mE(),r=mE(3);return Nl(r.updateEffectNode(o.id,{effectType:`customError`}))}),GE(21,`Error`),nc()()(),Qo$1(22,`div`,181)(23,`label`,155)(24,`input`,133),jf(`change`,function(o){Sl(e);let r=mE(),a=mE(3);return Nl(a.updateEffectNode(r.id,{enabled:o.target.checked}))}),nc(),Qo$1(25,`span`),GE(26,`Rule Enabled`),nc()(),Qo$1(27,`label`,13)(28,`span`),GE(29,`Priority`),nc(),Qo$1(30,`input`,182),jf(`input`,function(o){Sl(e);let r=mE(),a=mE(3);return Nl(a.updateEffectNode(r.id,{priority:+o.target.value||100}))}),nc()()(),rE(31,sr,6,2,`div`,181),rE(32,dr,4,3,`label`,168),rE(33,mr,4,2),Qo$1(34,`label`,168)(35,`span`),GE(36,`Validation / Helper Message`),nc(),Qo$1(37,`input`,183),jf(`input`,function(o){Sl(e);let r=mE(),a=mE(3);return Nl(a.updateEffectNode(r.id,{message:o.target.value}))}),nc()(),Qo$1(38,`div`,184)(39,`select`,185),jf(`change`,function(o){Sl(e);let r=mE(4);return Nl(r.quickTargetFieldId.set(o.target.value))}),cE(40,_r,2,2,`option`,16,Z),nc(),Qo$1(42,`button`,171),jf(`click`,function(){Sl(e);let o=mE(),r=mE(3);return Nl(r.addBlock(`target`,{fieldId:r.quickTargetFieldId(),connectFromId:o.id}))}),GE(43,` → + Target `),nc(),Qo$1(44,`button`,186),jf(`click`,function(){Sl(e);let o=mE(),r=mE(3);return Nl(r.cloneRule(o.id))}),GE(45,` Clone Rule `),nc()()}if(n&2){let e=mE(),i=mE(3);py(4),Wf(`active`,e.effect.effectType===`required`),py(2),Wf(`active`,e.effect.effectType===`disabled`),py(2),Wf(`active`,e.effect.effectType===`hidden`),py(2),Wf(`active`,e.effect.effectType===`setValue`),py(2),Wf(`active`,e.effect.effectType===`clearValue`),py(2),Wf(`active`,e.effect.effectType===`min`),py(2),Wf(`active`,e.effect.effectType===`max`),py(2),Wf(`active`,e.effect.effectType===`pattern`),py(2),Wf(`active`,e.effect.effectType===`customError`),py(4),Af(`checked`,e.effect.enabled!==!1),py(6),Af(`value`,e.effect.priority??100),py(),iE(e.effect.effectType===`setValue`||e.effect.effectType===`clearValue`?31:-1),py(),iE(e.effect.effectType===`min`||e.effect.effectType===`max`||e.effect.effectType===`pattern`||e.effect.effectType===`customError`?32:-1),py(),iE(e.effect.effectType===`setValue`?33:-1),py(4),Af(`value`,e.effect.message||``),py(2),Af(`value`,i.quickTargetFieldId()),py(),lE(i.doc().fields)}}function yr(n,t){if(n&1&&(Qo$1(0,`option`,16),GE(1),nc()),n&2){let e=t.$implicit;Af(`value`,e.id),py(),Xf(e.label)}}function vr(n,t){if(n&1){let e=gE();Qo$1(0,`label`,168)(1,`span`),GE(2,`Target Field`),nc(),Qo$1(3,`select`,170),jf(`change`,function(o){Sl(e);let r=mE(4);return Nl(r.updateSelectedTargetField(o.target.value))}),cE(4,yr,2,2,`option`,16,Z),nc()()}if(n&2){let e=mE(),i=mE(3);py(3),Af(`value`,e.target.fieldId),py(),lE(i.doc().fields)}}function br(n,t){if(n&1&&(Qo$1(0,`div`,163)(1,`div`,167)(2,`mat-icon`),GE(3),nc(),Qo$1(4,`span`),GE(5),nc()(),rE(6,rr,20,3)(7,ar,23,6)(8,gr,46,25)(9,vr,6,1,`label`,168),Qo$1(10,`div`,169)(11,`strong`),GE(12,`Plain-English Preview`),nc(),Qo$1(13,`p`),GE(14),nc()()()),n&2){let e=t,i=mE(3);py(3),Xf(i.nodeIcon(e)),py(2),Xf(i.nodeSummaryTitle(e)),py(),iE(e.kind===`condition`&&e.condition?6:e.kind===`group`&&e.group?7:e.kind===`effect`&&e.effect?8:e.kind===`target`&&e.target?9:-1),py(8),Xf(i.selectedNodePlainEnglish())}}function hr(n,t){if(n&1){let e=gE();Qo$1(0,`button`,189),jf(`click`,function(){let o=Sl(e).$implicit,r=mE(3);return Nl(r.focusNodeFromOutside(o.effectNodeId))}),Qo$1(1,`span`,140),GE(2),nc(),Qo$1(3,`span`),GE(4),nc()()}if(n&2){let e=t.$implicit;Wf(`active`,e.active)(`conflict`,e.hasConflict),py(),Wf(`on`,e.active),py(),Xf(e.active?`TRUE`:`FALSE`),py(2),Xf(e.sentence)}}function xr(n,t){n&1&&(Qo$1(0,`div`,166),GE(1,`Connect Condition/Group → Effect → Target blocks to generate plain-English rules.`),nc())}function Cr(n,t){if(n&1&&(rE(0,br,15,4,`div`,163),Qo$1(1,`div`,164)(2,`strong`),GE(3),nc(),cE(4,hr,5,8,`button`,165,Z,!1,xr,2,0,`div`,166),nc()),n&2){let e,i=mE(2);iE((e=i.selectedNode())?0:-1,e),py(3),ac(`All Rules in Plain English (`,i.ruleSummaries().length,`)`),py(),lE(i.ruleSummaries())}}function Er(n,t){if(n&1&&(Qo$1(0,`div`)(1,`strong`),GE(2),nc(),GE(3),nc()),n&2){let e=t.$implicit;py(2),ac(``,e.label,`:`),py(),ac(` `,e.errors.join(` · `))}}function Tr(n,t){if(n&1&&(Qo$1(0,`div`,191),cE(1,Er,4,2,`div`,null,Nn),nc()),n&2){let e=mE(3);py(),lE(e.liveValidationSummary().failingFields)}}function Sr(n,t){if(n&1){let e=gE();Qo$1(0,`span`,193)(1,`button`,196),jf(`click`,function(){let o=Sl(e).$implicit,r=mE(3);return Nl(r.applyScenario(o.values))}),GE(2),nc(),Qo$1(3,`button`,197),jf(`click`,function(){let o=Sl(e).$implicit,r=mE(3);return Nl(r.removeScenario(o.id))}),GE(4,`×`),nc()()}if(n&2){let e=t.$implicit;py(2),Xf(e.name),py(),kf(`aria-label`,`Delete `+e.name)}}function Vr(n,t){n&1&&(Qo$1(0,`em`,201),GE(1,`*`),nc())}function Nr(n,t){n&1&&(Qo$1(0,`span`,203),GE(1,`Required`),nc())}function Rr(n,t){n&1&&(Qo$1(0,`span`,204),GE(1,`Disabled`),nc())}function kr(n,t){n&1&&(Qo$1(0,`span`,205),GE(1,`Hidden`),nc())}function wr(n,t){n&1&&(Qo$1(0,`span`,203),GE(1,`Auto-Set`),nc())}function Ir(n,t){n&1&&(Qo$1(0,`span`,206),GE(1,`Conflict`),nc())}function Fr(n,t){n&1&&(Qo$1(0,`div`,207),GE(1,`Hidden by active rule (uncheck "Lock/Hide" above to inspect value)`),nc())}function Ar(n,t){if(n&1){let e=gE();Qo$1(0,`label`,155)(1,`input`,212),jf(`change`,function(o){Sl(e);let r=mE(2).$implicit,a=mE(3);return Nl(a.setTestValue(r,o.target.checked))}),nc(),Qo$1(2,`span`),GE(3),nc()()}if(n&2){mE();let e=KE(0),i=KE(1),o=mE().$implicit,r=mE(3);py(),Af(`id`,`vr-test-`+o.id)(`disabled`,i)(`checked`,!!(e?.hasValueOverride?e.assignedValue:r.doc().testValues[o.id])),py(2),Xf((e?.hasValueOverride?e.assignedValue:r.doc().testValues[o.id])?`Checked (true)`:`Unchecked (false)`)}}function Lr(n,t){if(n&1&&(Qo$1(0,`option`,16),GE(1),nc()),n&2){let e=t.$implicit;Af(`value`,e),py(),Xf(e)}}function Dr(n,t){if(n&1){let e=gE();Qo$1(0,`select`,213),jf(`change`,function(o){Sl(e);let r=mE(2).$implicit,a=mE(3);return Nl(a.setTestValue(r,o.target.value))}),Qo$1(1,`option`,214),GE(2,`-- Blank / Unset --`),nc(),cE(3,Lr,2,2,`option`,16,aE),nc()}if(n&2){mE();let e=KE(0),i=KE(1),o=mE().$implicit,r=mE(3);Af(`id`,`vr-test-`+o.id)(`disabled`,i)(`value`,e?.hasValueOverride?e.assignedValue:r.doc().testValues[o.id]??``),py(3),lE(o.enumValues)}}function $r(n,t){if(n&1){let e=gE();Qo$1(0,`input`,215),jf(`input`,function(o){Sl(e);let r=mE(2).$implicit,a=mE(3);return Nl(a.setTestValue(r,o.target.value))}),nc()}if(n&2){mE();let e=KE(0),i=KE(1),o=mE().$implicit,r=mE(3);Af(`id`,`vr-test-`+o.id)(`disabled`,i)(`type`,r.fieldInputType(o.type))(`value`,e?.hasValueOverride?e.assignedValue:r.doc().testValues[o.id]??``)(`placeholder`,e?.disabled?`Disabled by active rule`:e?.hidden?`Hidden by active rule`:`Enter test value…`)}}function Mr(n,t){if(n&1&&(Qo$1(0,`div`,210),GE(1),nc()),n&2){mE();let e=KE(0);py(),Xf(e.messages.join(` • `))}}function Or(n,t){if(n&1&&(Qo$1(0,`div`,211),GE(1),nc()),n&2){mE();let e=KE(0);py(),Xf(e.validationErrors.join(` • `))}}function qr(n,t){if(n&1&&(Qo$1(0,`div`,211),GE(1),nc()),n&2){mE();let e=KE(0);py(),Xf(e.conflictDetail)}}function Pr(n,t){if(n&1&&(sp(0)(1),Qo$1(2,`div`,199)(3,`div`,200)(4,`label`),GE(5),rE(6,Vr,2,0,`em`,201),nc(),Qo$1(7,`div`,202),rE(8,Nr,2,0,`span`,203),rE(9,Rr,2,0,`span`,204),rE(10,kr,2,0,`span`,205),rE(11,wr,2,0,`span`,203),rE(12,Ir,2,0,`span`,206),nc()(),rE(13,Fr,2,0,`div`,207)(14,Ar,4,4,`label`,155)(15,Dr,5,3,`select`,208)(16,$r,1,5,`input`,209),rE(17,Mr,2,1,`div`,210),rE(18,Or,2,1,`div`,211),rE(19,qr,2,1,`div`,211),nc()),n&2){let e=mE().$implicit,i=mE(3),o=YE(i.evalResult().fieldStates[e.id]);py(),YE(i.realFormMode()&&!!o?.disabled);let r=i.realFormMode()&&!!o?.hidden;py(),Wf(`is-req`,o?.required)(`is-dis`,o?.disabled)(`is-hid`,o?.hidden)(`is-conflict`,o?.conflict),py(2),kf(`for`,`vr-test-`+e.id),py(),ac(` `,e.label),py(),iE(o?.required?6:-1),py(2),iE(o?.required?8:-1),py(),iE(o?.disabled?9:-1),py(),iE(o?.hidden?10:-1),py(),iE(o?.hasValueOverride?11:-1),py(),iE(o?.conflict?12:-1),py(),iE(r?13:e.type===`boolean`?14:e.type===`enum`&&e.enumValues?.length?15:16),py(4),iE(o?.messages?.length?17:-1),py(),iE(o?.validationErrors?.length?18:-1),py(),iE(o?.conflictDetail?19:-1)}}function Br(n,t){if(n&1&&rE(0,Pr,20,22,`div`,198),n&2){let e=t.$implicit,i=mE(3);iE(i.isArrayWildcardField(e.id)?-1:0)}}function Ur(n,t){n&1&&(Qo$1(0,`em`,201),GE(1,`*`),nc())}function jr(n,t){n&1&&GE(0,` (disabled) `)}function Hr(n,t){if(n&1&&(Qo$1(0,`span`,211),GE(1),nc()),n&2){mE();let e=KE(0);py(),Xf(e.validationErrors.join(` • `))}}function Wr(n,t){if(n&1){let e=gE();sp(0),Qo$1(1,`div`,168)(2,`span`),GE(3),rE(4,Ur,2,0,`em`,201),rE(5,jr,1,0),nc(),Qo$1(6,`input`,217),jf(`input`,function(o){let r=Sl(e).$implicit;mE();let a=KE(0),c=mE().$implicit,s=mE(3);return Nl(s.updateArrayTestCell(c.arrayKey,a,r,o.target.value))}),nc(),rE(7,Hr,2,1,`span`,211),nc()}if(n&2){let e=t.$implicit,i=mE().$implicit,o=KE(1),r=mE(4),a=YE(o?.[e.field.id]);py(3),ac(` `,e.field.label),py(),iE(a?.required?4:-1),py(),iE(a?.disabled?5:-1),py(),Af(`type`,e.field.type===`number`||e.field.type===`integer`?`number`:`text`)(`disabled`,r.realFormMode()&&!!a?.disabled)(`value`,i[e.itemPath]??``),py(),iE(a?.validationErrors?.length?7:-1)}}function Kr(n,t){if(n&1){let e=gE();sp(0)(1),Qo$1(2,`div`,216)(3,`div`,181)(4,`span`),GE(5),nc(),Qo$1(6,`button`,129),jf(`click`,function(){Sl(e);let o=KE(0),r=mE().$implicit,a=mE(3);return Nl(a.removeArrayTestRow(r.arrayKey,o))}),GE(7,`Remove`),nc()(),cE(8,Wr,8,8,`div`,168,Rn),nc()}if(n&2){let e=t.$index,i=mE().$implicit,o=mE(3),r=YE(e);py(),YE(o.evalResult().arrayRowStates?.[i.arrayKey]?.[r]),py(4),ac(`Row #`,r+1),py(3),lE(i.cols)}}function Jr(n,t){n&1&&(Qo$1(0,`div`,166),GE(1,`Click "+ Add Row" to simulate FormArray items interactively.`),nc())}function Gr(n,t){if(n&1){let e=gE();Qo$1(0,`div`,195)(1,`div`,190)(2,`strong`),GE(3),nc(),Qo$1(4,`button`,171),jf(`click`,function(){let o=Sl(e).$implicit,r=mE(3);return Nl(r.addArrayTestRow(o.arrayKey))}),GE(5,`+ Add Row`),nc()(),cE(6,Kr,10,3,`div`,216,sE,!1,Jr,2,0,`div`,166),nc()}if(n&2){let e=t.$implicit,i=mE(3).getArrayTestRows(e.arrayKey);py(3),ep(`FormArray: `,e.arrayKey,` (`,i.length,` rows)`),py(3),lE(i)}}function zr(n,t){if(n&1){let e=gE();Qo$1(0,`div`,190)(1,`span`,140),GE(2),nc(),Qo$1(3,`span`),GE(4),nc(),Qo$1(5,`label`,155)(6,`input`,133),jf(`change`,function(o){Sl(e);let r=mE(2);return Nl(r.realFormMode.set(o.target.checked))}),nc(),Qo$1(7,`span`),GE(8,`Lock/Hide`),nc()(),Qo$1(9,`button`,171),jf(`click`,function(){Sl(e);let o=mE(2);return Nl(o.resetTestValues())}),GE(10,`Reset`),nc()(),rE(11,Tr,3,0,`div`,191),Qo$1(12,`div`,12)(13,`input`,192),jf(`input`,function(o){Sl(e);let r=mE(2);return Nl(r.newScenarioName.set(o.target.value))}),nc(),Qo$1(14,`button`,171),jf(`click`,function(){Sl(e);let o=mE(2);return Nl(o.saveCurrentScenario())}),GE(15,`+ Save Case`),nc(),cE(16,Sr,5,2,`span`,193,Z),nc(),Qo$1(18,`div`,194),cE(19,Br,1,1,null,null,Z),cE(21,Gr,9,3,`div`,195,Vn),nc()}if(n&2){let e=mE(2);py(),Wf(`on`,e.liveValidationSummary().valid)(`err`,!e.liveValidationSummary().valid),py(),ac(` `,e.liveValidationSummary().valid?`FORM VALID`:e.liveValidationSummary().totalErrors+` ERROR(S)`,` `),py(2),ac(`Active: `,e.evalResult().activeEffectCount),py(2),Af(`checked`,e.realFormMode()),py(5),iE(e.liveValidationSummary().valid?-1:11),py(2),Af(`value`,e.newScenarioName()),py(3),lE(e.savedScenarios()),py(3),lE(e.doc().fields),py(2),lE(e.arrayFieldGroups())}}function Yr(n,t){if(n&1&&(Qo$1(0,`div`)(1,`span`,224),GE(2),nc(),Qo$1(3,`div`,225)(4,`strong`),GE(5),nc(),Qo$1(6,`span`),GE(7),nc()()()),n&2){let e=t.$implicit;RE(`vr-diff-item sev-`+e.severity),py(2),Xf(e.severity.toUpperCase()),py(3),Xf(e.title),py(2),Xf(e.detail)}}function Xr(n,t){if(n&1&&(Qo$1(0,`div`,166),GE(1),nc()),n&2){let e=mE(3);py(),ac(`Matches baseline "`,e.versionDiff().baseName,`" with 0 breaking changes.`)}}function Qr(n,t){if(n&1){let e=gE();Qo$1(0,`button`,171),jf(`click`,function(){Sl(e);let o=mE().$implicit,r=mE(3);return Nl(r.focusNodeFromOutside(o.nodeIds[0]))}),GE(1,` Jump to Block `),nc()}}function Zr(n,t){if(n&1&&(Qo$1(0,`div`)(1,`div`,226)(2,`span`,224),GE(3),nc(),Qo$1(4,`strong`),GE(5),nc()(),Qo$1(6,`p`),GE(7),nc(),rE(8,Qr,2,0,`button`,227),nc()),n&2){let e=t.$implicit;RE(`vr-diag-card sev-`+e.severity),py(3),Xf(e.severity.toUpperCase()),py(2),Xf(e.title),py(2),Xf(e.detail),py(),iE(e.nodeIds.length>0?8:-1)}}function ea(n,t){n&1&&(Qo$1(0,`div`,166),GE(1,`No conflicts, circular dependencies, or unwired blocks found.`),nc())}function ta(n,t){if(n&1){let e=gE();Qo$1(0,`div`,218)(1,`div`,181)(2,`strong`),GE(3,`Version Diff vs Baseline`),nc(),Qo$1(4,`span`,166),GE(5),nc()(),Qo$1(6,`div`,12)(7,`button`,219),jf(`click`,function(){Sl(e);let o=mE(2);return Nl(o.captureBaseline())}),GE(8,` Set Baseline `),nc(),Qo$1(9,`button`,220),jf(`click`,function(){Sl(e);let o=mE(2);return Nl(o.openIoDrawer(`import-baseline`))}),GE(10,` Load v1 JSON `),nc(),Qo$1(11,`button`,221),jf(`click`,function(){Sl(e);let o=mE(2);return Nl(o.openVersionDiffInContractDiff())}),GE(12,` Contract Diff `),nc()(),cE(13,Yr,8,5,`div`,222,Z,!1,Xr,2,1,`div`,166),nc(),Qo$1(16,`div`,223),cE(17,Zr,9,6,`div`,222,Z,!1,ea,2,0,`div`,166),nc()}if(n&2){let e=mE(2);py(5),ep(` `,e.versionDiff().breakingCount,` breaking · `,e.versionDiff().items.length,` total `),py(8),lE(e.versionDiff().items),py(4),lE(e.diagnostics())}}function ia(n,t){if(n&1){let e=gE();Qo$1(0,`mat-card`,34)(1,`div`,160)(2,`div`,161)(3,`button`,29),jf(`click`,function(){Sl(e);let o=mE();return Nl(o.rightTab.set(`inspector`))}),GE(4,` Inspector `),nc(),Qo$1(5,`button`,29),jf(`click`,function(){Sl(e);let o=mE();return Nl(o.rightTab.set(`test`))}),GE(6,` Live Test `),nc(),Qo$1(7,`button`,29),jf(`click`,function(){Sl(e);let o=mE();return Nl(o.rightTab.set(`diagnostics`))}),GE(8),nc()()(),Qo$1(9,`div`,162),rE(10,Cr,7,3)(11,zr,23,9)(12,ta,20,4),nc()()}if(n&2){let e=mE();py(3),Wf(`active`,e.rightTab()===`inspector`),kf(`aria-selected`,e.rightTab()===`inspector`),py(2),Wf(`active`,e.rightTab()===`test`),kf(`aria-selected`,e.rightTab()===`test`),py(2),Wf(`active`,e.rightTab()===`diagnostics`),kf(`aria-selected`,e.rightTab()===`diagnostics`),py(),ac(` Audit (`,e.errorOrWarningCount(),`) `),py(2),iE(e.rightTab()===`inspector`?10:e.rightTab()===`test`?11:12)}}var ki=class n{toolActions=w(Gt);handoff=w(ts);ctxMenu=w(f);destroyRef=w(le$1);fieldPanel;_canvasViewport;set canvasViewport(t){this.wheelCleanup?.(),this.wheelCleanup=null,this._canvasViewport=t;let e=t?.nativeElement;if(e){let i=o=>this.wheelCtrl.handleWheel(o,e,this.vpState);e.addEventListener(`wheel`,i,{passive:!1}),this.wheelCleanup=()=>e.removeEventListener(`wheel`,i)}}presets=Oe;nodeWidth=me;doc=$n$1(this.cloneDoc(Oe[0].doc));selectedPresetId=$n$1(Oe[0].id);selectedNodeId=$n$1(`g_and`);selectedFieldId=$n$1(`accountType`);wiringFromNodeId=$n$1(null);pointerPos=$n$1(null);centerView=$n$1(`canvas`);serverTarget=$n$1(`typescript`);csharpStyle=$n$1(`validatable`);rightTab=$n$1(`inspector`);fieldsCollapsed=$n$1(!1);inspectorCollapsed=$n$1(!1);isFullscreen=$n$1(!1);allowCycleEdges=$n$1(!1);sqlDialect=$n$1(`sqlserver`);sqlMode=$n$1(`full`);serviceClassName=$n$1(`DynamicValidationRuleService`);includePresetInService=$n$1(!0);copyNote=$n$1(``);quickTargetFieldId=$n$1(``);quickRuleOpen=$n$1(!1);quickEnglishText=$n$1(``);quickSourceFieldId=$n$1(``);quickOperator=$n$1(`equals`);quickValue=$n$1(``);quickCompareMode=$n$1(`constant`);quickCompareFieldId=$n$1(``);quickEffectType=$n$1(`required`);quickSetValue=$n$1(``);quickRuleError=$n$1(``);realFormMode=$n$1(!0);savedScenarios=DI(()=>this.doc().scenarios??[]);newScenarioName=$n$1(``);baselineDoc=$n$1(this.cloneDoc(Oe[0].doc));tableSearch=$n$1(``);tableFilter=$n$1(`all`);ioDrawer=$n$1(`none`);importText=$n$1(``);importError=$n$1(``);wireFeedback=$n$1(``);history=new r(50);canUndo=$n$1(!1);canRedo=$n$1(!1);vpState=de$1();zoom=this.vpState.zoom;panX=this.vpState.panX;panY=this.vpState.panY;wheelMode=this.vpState.wheelMode;wheelLabel=DI(()=>pe(this.wheelMode()));wheelTooltip=DI(()=>he$1(this.wheelMode()));wheelCtrl=new P;wheelCleanup=null;dragNodeState=null;panCanvasState=null;seq=200;evalResult=DI(()=>Ee(this.doc()));diagnostics=DI(()=>mi(this.doc(),this.evalResult()));versionDiff=DI(()=>bi(this.baselineDoc(),this.doc()));ruleSummaries=DI(()=>Te(this.doc(),this.evalResult()));tableRows=DI(()=>_i(this.doc(),this.evalResult(),this.diagnostics()));filteredTableRows=DI(()=>{let t=this.tableSearch().trim().toLowerCase(),e=this.tableFilter();return this.tableRows().filter(i=>e===`active`&&(!i.enabled||!i.active)||e===`muted`&&i.enabled||e===`warnings`&&i.warningCount===0?!1:t?i.conditionText.toLowerCase().includes(t)||i.targetFieldLabel.toLowerCase().includes(t)||i.targetFieldId.toLowerCase().includes(t)||i.effectType.toLowerCase().includes(t)||i.effectValue.toLowerCase().includes(t)||i.message.toLowerCase().includes(t):!0)});liveValidationSummary=DI(()=>{let t=this.evalResult(),e=[],i=new Map(this.doc().fields.map(r=>[r.id,r])),o=0;for(let[r,a]of Object.entries(t.fieldStates))a.validationErrors.length>0&&!ce(r)&&(o+=a.validationErrors.length,e.push({fieldId:r,label:i.get(r)?.label??r,errors:a.validationErrors}));if(t.arrayRowStates)for(let[r,a]of Object.entries(t.arrayRowStates))a.forEach((c,s)=>{for(let[u,g]of Object.entries(c))g.validationErrors.length>0&&(o+=g.validationErrors.length,e.push({fieldId:`${r}[${s}]`,label:`${i.get(u)?.label??u} #${s+1}`,errors:g.validationErrors}))});return{valid:o===0,totalErrors:o,failingFields:e}});arrayFieldGroups=DI(()=>{let t=/* @__PURE__ */ new Map;for(let e of this.doc().fields){let i=ce(e.id);if(!i)continue;let o=t.get(i.arrayKey)??[];o.push({field:e,itemPath:i.itemPath}),t.set(i.arrayKey,o)}return Array.from(t.entries()).map(([e,i])=>({arrayKey:e,cols:i}))});selectedChainIds=DI(()=>{let t=this.selectedNodeId(),e=this.doc(),i=/* @__PURE__ */ new Set,o=/* @__PURE__ */ new Set;if(!t||!e.nodes.some(c=>c.id===t))return{nodes:i,edges:o};i.add(t);let r=[t];for(;r.length>0;){let c=r.shift();for(let s of e.edges)s.toNodeId===c&&(o.add(s.id),i.has(s.fromNodeId)||(i.add(s.fromNodeId),r.push(s.fromNodeId)))}let a=[t];for(;a.length>0;){let c=a.shift();for(let s of e.edges)s.fromNodeId===c&&(o.add(s.id),i.has(s.toNodeId)||(i.add(s.toNodeId),a.push(s.toNodeId)))}return{nodes:i,edges:o}});activeConditionCount=DI(()=>{let t=this.evalResult().nodeStates;return this.doc().nodes.filter(e=>e.kind===`condition`&&t[e.id]?.active).length});totalConditionCount=DI(()=>this.doc().nodes.filter(t=>t.kind===`condition`).length);errorOrWarningCount=DI(()=>this.diagnostics().filter(t=>t.severity===`error`||t.severity===`warning`).length);diagnosticNodeIds=DI(()=>{let t=/* @__PURE__ */ new Set;for(let e of this.diagnostics())if(e.severity===`error`||e.severity===`warning`)for(let i of e.nodeIds)t.add(i);return t});selectedNode=DI(()=>{let t=this.selectedNodeId();return this.doc().nodes.find(e=>e.id===t)??this.doc().nodes[0]??null});selectedNodePlainEnglish=DI(()=>{let t=this.selectedNode();return t?_e(t.id,this.doc()):``});selectedConditionField=DI(()=>{let t=this.selectedNode();if(!(!t||t.kind!==`condition`||!t.condition))return this.doc().fields.find(e=>e.id===t.condition.fieldId)});selectedConditionOperators=DI(()=>Re(this.selectedConditionField()));selectedConditionNeedsValue=DI(()=>{let t=this.selectedNode();return!t||t.kind!==`condition`||!t.condition?!0:$e(t.condition.operator)});quickSourceField=DI(()=>{let t=this.quickSourceFieldId()||this.doc().fields[0]?.id;return this.doc().fields.find(e=>e.id===t)});quickSourceOperators=DI(()=>Re(this.quickSourceField()));quickNeedsValue=DI(()=>$e(this.quickOperator()));selectedEffectTargetField=DI(()=>{let t=this.selectedNode();if(!t||t.kind!==`effect`)return;let e=this.doc(),i=e.edges.find(a=>a.fromNodeId===t.id),r=(i?e.nodes.find(a=>a.id===i.toNodeId&&a.kind===`target`):void 0)?.target?.fieldId;return r?e.fields.find(a=>a.id===r):void 0});exportedJson=DI(()=>de(this.doc()));generatedSqlScript=DI(()=>Ti(this.doc(),{dialect:this.sqlDialect(),mode:this.sqlMode(),ruleSetKey:Se(this.doc().name)}));generatedAngularService=DI(()=>Si(this.doc(),{serviceName:this.serviceClassName(),includePresetRules:this.includePresetInService()}));generatedServerOrSpecCode=DI(()=>{let t=this.serverTarget();return t===`spec`?Ri(this.doc(),this.savedScenarios()):Ni(this.doc(),{target:t,csharpStyle:this.csharpStyle()})});stageBounds=DI(()=>x(this.doc().nodes,me,{minWidth:1180,minHeight:540,padX:80,padY:180}));renderedWires=DI(()=>{let t=this.doc(),e=this.evalResult().nodeStates,i=this.diagnosticNodeIds(),o=new Map(t.nodes.map(a=>[a.id,a])),r=[];for(let a of t.edges){let c=o.get(a.fromNodeId),s=o.get(a.toNodeId);if(!c||!s)continue;let u=c.x+me,g=c.y+Ze,v=s.x,_=s.y+Ze,y=N(u,g,v,_),V=!!e[c.id]?.active,x=!!(e[c.id]?.inCycle||e[s.id]?.inCycle)||i.has(c.id)&&i.has(s.id),T=c.kind===`effect`&&c.effect?.enabled===!1||s.kind===`effect`&&s.effect?.enabled===!1,S=this.selectedChainIds().edges;r.push({id:a.id,path:y.path,midX:y.midX,midY:y.midY,active:V&&!x&&!T,error:x,muted:T,chainHit:S.has(a.id)})}return r});previewWirePath=DI(()=>{let t=this.wiringFromNodeId(),e=this.pointerPos();if(!t||!e)return``;let i=this.doc().nodes.find(o=>o.id===t);return i?N(i.x+me,i.y+Ze,e.x,e.y).path:``});ngOnInit(){this.toolActions.register(this.destroyRef,()=>[{id:`vr-auto-layout`,label:`Auto-Layout Validation Graph`,icon:`auto_awesome_mosaic`,category:`Validation Rule Designer`,run:()=>this.autoLayout()},{id:`vr-fit-view`,label:`Fit Graph to Viewport`,icon:`fit_screen`,category:`Validation Rule Designer`,run:()=>this.fitToView()},{id:`vr-sql-view`,label:`Open DB Schema & Dynamic SQL`,icon:`storage`,category:`Validation Rule Designer`,run:()=>this.centerView.set(`sql`)},{id:`vr-angular-service`,label:`Open Generic Angular Service (.ts)`,icon:`code`,category:`Validation Rule Designer`,run:()=>this.centerView.set(`angular`)}]);let t=this.handoff.consume(`validation-rules`);if(t!==null&&t.trim()){let e=!1;try{let i=ge(t);this.doc.set(i),this.baselineDoc.set(this.cloneDoc(i)),this.selectedNodeId.set(i.nodes[0]?.id??``),e=!0}catch{try{let i=Ke(t);i.fields.length>0&&(this.doc.update(o=>l(k({},o),{fields:i.fields})),this.selectedFieldId.set(i.fields[0].id),e=!0)}catch{}}if(!e){let i=np(`validation-rules`);if(i)try{let o=ge(i);this.doc.set(o),this.baselineDoc.set(this.cloneDoc(o)),this.selectedNodeId.set(o.nodes[0]?.id??``)}catch{}}}else{let e=np(`validation-rules`);if(e)try{let i=ge(e);this.doc.set(i),this.baselineDoc.set(this.cloneDoc(i)),this.selectedNodeId.set(i.nodes[0]?.id??``)}catch{}}if(this.quickTargetFieldId()||this.quickTargetFieldId.set(this.doc().fields[0]?.id??``),typeof window<`u`){let e=o=>this.handleWindowPointerMove(o),i=()=>this.handleWindowPointerUp();window.addEventListener(`pointermove`,e),window.addEventListener(`pointerup`,i),this.destroyRef.onDestroy(()=>{window.removeEventListener(`pointermove`,e),window.removeEventListener(`pointerup`,i),this.wheelCleanup?.(),this.ctxMenu.close()})}}ngAfterViewInit(){typeof requestAnimationFrame<`u`&&requestAnimationFrame(()=>this.fitToView())}onKeyDown(t){let e=t.target;if(!(e&&(e.tagName===`INPUT`||e.tagName===`TEXTAREA`||e.tagName===`SELECT`||e.isContentEditable))){if((t.ctrlKey||t.metaKey)&&t.key.toLowerCase()===`z`&&!t.shiftKey)t.preventDefault(),this.undo();else if((t.ctrlKey||t.metaKey)&&(t.key.toLowerCase()===`y`||t.key.toLowerCase()===`z`&&t.shiftKey))t.preventDefault(),this.redo();else if(t.key.toLowerCase()===`f`)t.preventDefault(),this.toggleFullscreen();else if(t.key===`Escape`)this.ctxMenu.close(),this.wiringFromNodeId()?this.wiringFromNodeId.set(null):this.isFullscreen()&&this.isFullscreen.set(!1);else if((t.key===`Delete`||t.key===`Backspace`)&&this.centerView()===`canvas`){let i=this.selectedNode();i&&(t.preventDefault(),this.removeNode(i.id))}else if(t.shiftKey&&t.key===`F10`){let i=this.selectedNode();if(i){t.preventDefault();let o=new MouseEvent(`contextmenu`,{clientX:420,clientY:280,bubbles:!0});this.openNodeContextMenu(o,i)}}}}loadPreset(t){let e=this.presets.find(o=>o.id===t)??this.presets[0];this.selectedPresetId.set(e.id);let i=this.cloneDoc(e.doc);this.baselineDoc.set(this.cloneDoc(e.doc)),this.commitDoc(i),this.selectedNodeId.set(e.doc.nodes[0]?.id??``),this.wiringFromNodeId.set(null),this.centerView.set(`canvas`),setTimeout(()=>this.fitToView(),0)}updateRuleSetName(t){let e=this.doc();this.doc.set(l(k({},e),{name:t})),this.persistDoc(l(k({},e),{name:t}))}toggleFullscreen(){this.isFullscreen.set(!this.isFullscreen()),setTimeout(()=>this.fitToView(),30)}fitToView(){let t=this._canvasViewport?.nativeElement,e=this.doc().nodes;if(!t||e.length===0){this.resetView();return}let i=t.clientWidth,o=t.clientHeight;if(i<=40||o<=40)return;let r=1/0,a=1/0,c=-1/0,s=-1/0;for(let _ of e)_.x<r&&(r=_.x),_.y<a&&(a=_.y),_.x+me>c&&(c=_.x+me),_.y+118>s&&(s=_.y+118);let u=Math.max(200,c-r+40),g=Math.max(180,s-a+40),v=Y(Math.min(1,Math.min(i/u,o/g)),.25,1.25);this.zoom.set(v),this.panX.set(Math.round((i-u*v)/2-(r-20)*v)),this.panY.set(Math.round(Math.max(12,(o-g*v)/2-(a-20)*v)))}undo(){let t=this.history.undo(this.doc());t&&(this.doc.set(t),this.syncHistoryFlags(),this.persistDoc(t))}redo(){let t=this.history.redo(this.doc());t&&(this.doc.set(t),this.syncHistoryFlags(),this.persistDoc(t))}autoLayout(){let t=gi(this.doc());this.commitDoc(t),setTimeout(()=>this.fitToView(),0)}addField(t){let e=this.doc();if(e.fields.some(o=>o.id===t.id))return;let i=l(k({},e),{fields:[...e.fields,t],testValues:l(k({},e.testValues),{[t.id]:t.defaultValue??``})});this.commitDoc(i),this.selectedFieldId.set(t.id),this.quickTargetFieldId.set(t.id)}updateField(t){let e=this.doc(),i=e.fields.map(a=>a.id===t.id?t:a),o=e.testValues[t.id],r=o;t.type===`enum`&&t.enumValues?.length&&!t.enumValues.includes(String(o??``))?r=t.enumValues[0]:t.type===`boolean`&&typeof o!=`boolean`&&(r=!!t.defaultValue),this.commitDoc(l(k({},e),{fields:i,testValues:l(k({},e.testValues),{[t.id]:r})}))}removeField(t){let e=this.doc();if(e.fields.length<=1)return;let i=e.fields.filter(c=>c.id!==t),o=new Set(e.nodes.filter(c=>c.kind===`condition`&&c.condition?.fieldId===t||c.kind===`target`&&c.target?.fieldId===t).map(c=>c.id)),r=k({},e.testValues);delete r[t];let a=l(k({},e),{fields:i,nodes:e.nodes.filter(c=>!o.has(c.id)),edges:e.edges.filter(c=>!o.has(c.fromNodeId)&&!o.has(c.toNodeId)),testValues:r});this.commitDoc(a)}addBlock(t,e){let i=this.doc(),o=this.selectedNode(),r=`vr_${++this.seq}`,a=e?.fieldId??this.selectedFieldId()??i.fields[0]?.id??`field`,c=i.fields.find(T=>T.id===a),s=e?.connectFromId?i.nodes.find(T=>T.id===e.connectFromId):e?.connectToId?i.nodes.find(T=>T.id===e.connectToId):o,u=t===`condition`?20:t===`group`?268:t===`effect`?516:764,g=typeof e?.x==`number`?Math.max(10,Math.round(e.x/10)*10):e?.connectFromId&&s?s.x+248:e?.connectToId&&s?Math.max(20,s.x-248):u+i.nodes.filter(T=>T.kind===t).length%2*24,v=i.nodes.filter(T=>T.kind===t).length,_=typeof e?.y==`number`?Math.max(10,Math.round(e.y/10)*10):(e?.connectFromId||e?.connectToId)&&s?Math.max(20,s.y+v%3*56):20+v*138,y=k(k(k(k({id:r,kind:t,x:g,y:_},t===`condition`?{condition:{fieldId:a,operator:c?.type===`boolean`?`isTrue`:c?.type===`number`||c?.type===`integer`?`gte`:`equals`,value:c?.enumValues?.[0]??(c?.type===`number`||c?.type===`integer`?`100`:``)}}:{}),t===`group`?{group:{combinator:e?.combinator??`AND`,negate:!!e?.negate,label:`${e?.negate?`NOT `:``}${e?.combinator??`AND`} Group`}}:{}),t===`effect`?{effect:l(k({effectType:e?.effectType??`required`},e?.effectType===`setValue`?{setValue:`true`}:{}),{message:``})}:{}),t===`target`?{target:{fieldId:a}}:{}),V=[...i.edges],k$7=[...i.nodes,y],x=e?.connectFromId??o?.id;x&&Me(k$7,V,x,r,this.allowCycleEdges()).ok?V.push({id:`ve_${++this.seq}`,fromNodeId:x,toNodeId:r}):e?.connectToId&&Me(k$7,V,r,e.connectToId,this.allowCycleEdges()).ok&&V.push({id:`ve_${++this.seq}`,fromNodeId:r,toNodeId:e.connectToId}),this.commitDoc(l(k({},i),{nodes:k$7,edges:V})),this.selectedNodeId.set(r),this.rightTab.set(`inspector`),this.centerView.set(`canvas`)}removeNode(t,e){e?.stopPropagation();let i=this.doc(),o=l(k({},i),{nodes:i.nodes.filter(r=>r.id!==t),edges:i.edges.filter(r=>r.fromNodeId!==t&&r.toNodeId!==t)});this.commitDoc(o),this.selectedNodeId()===t&&this.selectedNodeId.set(o.nodes[0]?.id??``),this.wiringFromNodeId()===t&&this.wiringFromNodeId.set(null)}removeEdge(t,e){e?.stopPropagation();let i=this.doc();this.commitDoc(l(k({},i),{edges:i.edges.filter(o=>o.id!==t)}))}startWiring(t,e){if(e.stopPropagation(),this.wireFeedback.set(``),this.wiringFromNodeId()===t){this.wiringFromNodeId.set(null);return}this.wiringFromNodeId.set(t)}completeWiring(t,e){e.stopPropagation();let i=this.wiringFromNodeId();if(this.wiringFromNodeId.set(null),!i)return;let o=this.doc(),r=o.nodes.find(u=>u.id===i),a=o.nodes.find(u=>u.id===t);if(r&&a&&(r.kind===`condition`||r.kind===`group`)&&a.kind===`target`){let u=`vr_${++this.seq}`,g=Math.round((r.x+a.x)/2),v=Math.round((r.y+a.y)/2),_={id:u,kind:`effect`,x:Math.max(20,g),y:Math.max(20,v),effect:{effectType:`required`,message:``}},y=l(k({},o),{nodes:[...o.nodes,_],edges:[...o.edges,{id:`ve_${++this.seq}`,fromNodeId:i,toNodeId:u},{id:`ve_${++this.seq}`,fromNodeId:u,toNodeId:t}]});this.commitDoc(y),this.selectedNodeId.set(u),this.rightTab.set(`inspector`),this.wireFeedback.set(`Auto-inserted a Required effect block between Condition and Target.`);return}let c=Me(o.nodes,o.edges,i,t,this.allowCycleEdges());if(!c.ok){this.wireFeedback.set(c.reason??`Incompatible block ports.`);return}this.wireFeedback.set(``);let s=l(k({},o),{edges:[...o.edges,{id:`ve_${++this.seq}`,fromNodeId:i,toNodeId:t}]});this.commitDoc(s),this.selectedNodeId.set(t)}canAcceptWire(t){let e=this.wiringFromNodeId();return e?Me(this.doc().nodes,this.doc().edges,e,t.id,this.allowCycleEdges()).ok:!1}onNodePointerDown(t,e){e.target?.closest(`button`)||(e.stopPropagation(),this.selectedNodeId.set(t.id),this.dragNodeState={nodeId:t.id,startX:e.clientX,startY:e.clientY,origX:t.x,origY:t.y,moved:!1,origDoc:this.cloneDoc(this.doc())})}startCanvasPan(t){let e=t.target;e?.closest(`.vr-node`)||e?.closest(`button`)||(this.panCanvasState={startX:t.clientX,startY:t.clientY,origPanX:this.panX(),origPanY:this.panY()})}onCanvasClick(){this.wiringFromNodeId()&&this.wiringFromNodeId.set(null),this.wireFeedback.set(``)}updateSelectedCondition(t){let e=this.selectedNode();!e||e.kind!==`condition`||!e.condition||this.updateConditionNodeById(e.id,t)}updateConditionNodeById(t,e){let i=this.doc(),o=i.nodes.map(r=>{if(r.id!==t||r.kind!==`condition`||!r.condition)return r;let a=k(k({},r.condition),e);if(e.fieldId&&!e.operator){let c=i.fields.find(u=>u.id===e.fieldId),s=Re(c).map(u=>u.value);s.includes(a.operator)||(a.operator=s[0]??`equals`),c?.enumValues?.length&&!e.value&&(a.value=c.enumValues[0])}return l(k({},r),{condition:a})});this.commitDoc(l(k({},i),{nodes:o}))}updateTargetNodeById(t,e){let i=this.doc(),o=i.nodes.map(r=>r.id===t&&r.kind===`target`?l(k({},r),{target:{fieldId:e}}):r);this.commitDoc(l(k({},i),{nodes:o}))}toggleQuickRuleBar(){let t=!this.quickRuleOpen();if(this.quickRuleOpen.set(t),this.quickRuleError.set(``),t){let e=this.doc().fields,i=e[0],o=e[1]??e[0];!this.quickSourceFieldId()&&i&&(this.quickSourceFieldId.set(i.id),this.onQuickSourceFieldChange(i.id)),!this.quickTargetFieldId()&&o&&this.quickTargetFieldId.set(o.id)}}onQuickSourceFieldChange(t){this.quickSourceFieldId.set(t);let e=this.doc().fields.find(o=>o.id===t),i=Re(e);i.some(o=>o.value===this.quickOperator())||this.quickOperator.set(i[0]?.value??`equals`),e?.enumValues?.length?this.quickValue.set(e.enumValues[0]):e?.type===`boolean`&&this.quickValue.set(``)}addQuickRule(){let t=this.doc().fields,e=this.quickSourceFieldId()||t[0]?.id,i=this.quickTargetFieldId()||t[1]?.id||t[0]?.id;if(!e||!i){this.quickRuleError.set(`Add at least one Schema Field first.`);return}this.quickRuleError.set(``);let o=mt(this.doc(),{sourceFieldId:e,operator:this.quickOperator(),value:this.quickValue(),compareMode:this.quickCompareMode(),compareFieldId:this.quickCompareFieldId()||t[1]?.id||t[0]?.id,effectType:this.quickEffectType(),setValue:this.quickSetValue(),targetFieldId:i},()=>`vr_${++this.seq}`);this.commitDoc(o.doc),this.selectedNodeId.set(o.ids.effectId),this.flashCopyNote(`Added & wired rule!`),setTimeout(()=>this.fitToView(),0)}buildFromEnglishSentence(){let t=yi(this.quickEnglishText(),this.doc().fields);if(!t.ok||!t.spec){this.quickRuleError.set(t.error??`Could not parse rule sentence.`);return}this.quickRuleError.set(``),this.quickSourceFieldId.set(t.spec.sourceFieldId),this.quickOperator.set(t.spec.operator),this.quickValue.set(t.spec.value),this.quickEffectType.set(t.spec.effectType),this.quickSetValue.set(t.spec.setValue??``),this.quickTargetFieldId.set(t.spec.targetFieldId);let e=mt(this.doc(),t.spec,()=>`vr_${++this.seq}`);this.commitDoc(e.doc),this.selectedNodeId.set(e.ids.effectId),this.quickEnglishText.set(``),this.flashCopyNote(`Rule created from plain English!`),setTimeout(()=>this.fitToView(),0)}cloneRule(t){let e=vi(this.doc(),t,()=>`vr_${++this.seq}`);this.commitDoc(e.doc),e.clonedEffectId&&this.selectedNodeId.set(e.clonedEffectId),this.flashCopyNote(`Duplicated rule chain.`)}getOperatorsForFieldId(t){return Re(t?this.doc().fields.find(i=>i.id===t):void 0)}fieldInputType(t){return t===`number`||t===`integer`||t===`decimal`?`number`:t===`date`?`date`:t===`datetime`?`datetime-local`:t===`time`?`time`:`text`}getFieldById(t){return t?this.doc().fields.find(e=>e.id===t):void 0}operatorNeedsValueFor(t){return t?$e(t):!0}saveCurrentScenario(){let t=this.doc(),e=t.scenarios??[],i=this.newScenarioName().trim()||`Scenario ${e.length+1}`,o={id:`sc_${++this.seq}`,name:i,values:JSON.parse(JSON.stringify(t.testValues))};this.commitDoc(l(k({},t),{scenarios:[...e,o]})),this.newScenarioName.set(``)}applyScenario(t){let e=this.doc(),i=l(k({},e),{testValues:JSON.parse(JSON.stringify(t))});this.doc.set(i),this.persistDoc(i)}removeScenario(t){let e=this.doc(),i=(e.scenarios??[]).filter(o=>o.id!==t);this.commitDoc(l(k({},e),{scenarios:i}))}toggleEffectMuted(t,e){e?.stopPropagation();let i=this.doc().nodes.find(o=>o.id===t&&o.kind===`effect`);i?.effect&&this.updateEffectNode(t,{enabled:i.effect.enabled===!1})}setAllEffectsEnabled(t){let e=this.doc(),i=e.nodes.map(o=>o.kind===`effect`&&o.effect?l(k({},o),{effect:l(k({},o.effect),{enabled:t})}):o);this.commitDoc(l(k({},e),{nodes:i})),this.flashCopyNote(t?`Enabled all rules.`:`Muted all rules.`)}jumpToBlock(t){if(!t)return;this.selectedNodeId.set(t),this.centerView.set(`canvas`);let e=this._canvasViewport?.nativeElement,i=this.doc().nodes.find(o=>o.id===t);if(e&&i){let o=this.zoom();this.panX.set(Math.round(e.clientWidth/2-(i.x+me/2)*o)),this.panY.set(Math.round(e.clientHeight/2-(i.y+52)*o))}}isArrayWildcardField(t){return!!ce(t)}getArrayTestRows(t){let e=this.doc().testValues[t];return Array.isArray(e)?e:[]}addArrayTestRow(t){let e=this.arrayFieldGroups().find(c=>c.arrayKey===t),i={};for(let c of e?.cols??[])i[c.itemPath]=c.field.defaultValue??``;let o=this.doc(),r=this.getArrayTestRows(t),a=l(k({},o),{testValues:l(k({},o.testValues),{[t]:[...r,i]})});this.doc.set(a),this.persistDoc(a)}updateArrayTestCell(t,e,i,o){let r=i.field,a=o;r.type===`number`||r.type===`integer`||r.type===`decimal`?a=o===``?``:Number.isFinite(Number(o))?Number(o):o:r.type===`boolean`&&(a=!!o);let c=this.doc(),u=this.getArrayTestRows(t).map((v,_)=>_===e?l(k({},v),{[i.itemPath]:a}):v),g=l(k({},c),{testValues:l(k({},c.testValues),{[t]:u})});this.doc.set(g),this.persistDoc(g)}removeArrayTestRow(t,e){let i=this.doc(),o=this.getArrayTestRows(t).filter((a,c)=>c!==e),r=l(k({},i),{testValues:l(k({},i.testValues),{[t]:o})});this.doc.set(r),this.persistDoc(r)}captureBaseline(){this.baselineDoc.set(this.cloneDoc(this.doc())),this.flashCopyNote(`Baseline snapshot updated.`)}openVersionDiffInContractDiff(){this.handoff.send(`contract-diff`,de(this.baselineDoc()),{v2:de(this.doc())})}toggleEnumChoiceInCondition(t){let e=this.selectedNode();if(!e||e.kind!==`condition`||!e.condition)return;let i=e.condition.value.split(`,`).map(a=>a.trim()).filter(Boolean),r=i.some(a=>a.toLowerCase()===t.toLowerCase())?i.filter(a=>a.toLowerCase()!==t.toLowerCase()):[...i,t];this.updateSelectedCondition({value:r.join(`, `)})}isEnumChoiceSelected(t){let e=this.selectedNode();return!e||e.kind!==`condition`||!e.condition?!1:e.condition.value.split(`,`).map(i=>i.trim().toLowerCase()).includes(t.toLowerCase())}updateSelectedGroup(t){let e=this.selectedNode();if(!e||e.kind!==`group`||!e.group)return;let i=this.doc(),o=i.nodes.map(r=>r.id===e.id&&r.group?l(k({},r),{group:k(k({},r.group),t)}):r);this.commitDoc(l(k({},i),{nodes:o}))}updateEffectNode(t,e){let i=this.doc(),o=i.nodes.map(r=>{if(r.id!==t||!r.effect)return r;let a=k(k({},r.effect),e);return e.effectType===`setValue`&&a.setValue===void 0&&(a.setValue=`true`),l(k({},r),{effect:a})});this.commitDoc(l(k({},i),{nodes:o}))}updateSelectedTargetField(t){let e=this.selectedNode();if(!e||e.kind!==`target`)return;let i=this.doc(),o=i.nodes.map(r=>r.id===e.id?l(k({},r),{target:{fieldId:t}}):r);this.commitDoc(l(k({},i),{nodes:o}))}setTestValue(t,e){let i=e;if(t.type===`number`||t.type===`integer`||t.type===`decimal`)if(e===``||e===null)i=``;else{let a=Number(e);i=Number.isFinite(a)?a:e}else t.type===`boolean`&&(i=!!e);let o=this.doc(),r=l(k({},o),{testValues:l(k({},o.testValues),{[t.id]:i})});this.doc.set(r),this.persistDoc(r)}resetTestValues(){let t=this.doc(),e=l(k({},t),{testValues:te(t.fields)});this.doc.set(e),this.persistDoc(e)}adjustZoom(t){let e=this._canvasViewport?.nativeElement.getBoundingClientRect(),i=e?e.width/2:360,o=e?e.height/2:240;H(this.vpState,i,o,this.zoom()+t)}resetView(){this.zoom.set(1),this.panX.set(0),this.panY.set(0)}cycleWheelMode(){this.wheelMode.set(fe(this.wheelMode()))}openIoDrawer(t){if(this.importError.set(``),this.ioDrawer()===t){this.ioDrawer.set(`none`);return}t===`import-rules`?this.importText.set(this.exportedJson()):t===`import-baseline`?this.importText.set(de(this.baselineDoc())):t===`import-fields`&&this.importText.set(JSON.stringify({planTier:`enterprise`,country:`DE`,seats:25,annualBilling:!0,vatNumber:``},null,2)),this.ioDrawer.set(t)}applyRulesJsonImport(){let t=gt(this.importText());if(!t.ok||!t.doc){this.importError.set(t.error??`Invalid Validation Rules JSON`);return}this.commitDoc(t.doc),this.selectedNodeId.set(t.doc.nodes[0]?.id??``),this.ioDrawer.set(`none`),this.importError.set(``),this.flashCopyNote(`Imported rule set cleanly`),setTimeout(()=>this.fitToView(),0)}applyBaselineImport(){let t=gt(this.importText());if(!t.ok||!t.doc){this.importError.set(t.error??`Invalid baseline Validation Rules JSON`);return}this.baselineDoc.set(t.doc),this.ioDrawer.set(`none`),this.importError.set(``),this.inspectorCollapsed.set(!1),this.rightTab.set(`diagnostics`),this.flashCopyNote(`Baseline v1 loaded for comparison`)}applyFieldsJsonImport(){try{let{fields:t,testValues:e,sourceKind:i}=Ke(this.importText()),o=this.doc(),r=new Set(t.map(y=>y.id)),a=/* @__PURE__ */ new Set;for(let y of o.nodes)y.kind===`condition`&&y.condition?.fieldId&&a.add(y.condition.fieldId),y.kind===`condition`&&y.condition?.compareMode===`field`&&y.condition.compareFieldId&&a.add(y.condition.compareFieldId),y.kind===`target`&&y.target?.fieldId&&a.add(y.target.fieldId);let c=a.size>0&&Array.from(a).every(y=>r.has(y)),s=c?o.nodes:[],u=c?o.edges:[],g=c?o.scenarios:[],v=k({},e);if(c)for(let y of t)y.id in o.testValues&&!(y.id in v)&&(v[y.id]=o.testValues[y.id]);this.commitDoc(l(k({},o),{fields:t,nodes:s,edges:u,scenarios:g,testValues:v})),c||(this.selectedNodeId.set(``),this.wiringFromNodeId.set(null),this.resetView()),this.selectedFieldId.set(t[0]?.id??null),this.quickTargetFieldId.set(t[0]?.id??``),this.ioDrawer.set(`none`),this.importError.set(``);let _={"sql-ddl":`SQL column(s)`,"json-schema":`JSON Schema field(s)`,json:`JSON field(s)`,typescript:`TypeScript field(s)`,csharp:`C# property field(s)`,java:`Java field(s)`,go:`Go struct field(s)`,python:`Python model field(s)`,graphql:`GraphQL field(s)`,prisma:`Prisma field(s)`,zod:`Zod schema field(s)`,openapi:`OpenAPI field(s)`,yaml:`YAML field(s)`,csv:`CSV column(s)`,"field-list":`field(s)`};this.flashCopyNote(c?`Loaded ${t.length} ${_[i]??`schema field(s)`}`:`Loaded ${t.length} ${_[i]??`schema field(s)`} (canvas cleared for new schema)`)}catch(t){this.importError.set(t instanceof Error?t.message:`Could not parse TypeScript, C#, Java, SQL DDL, JSON/JSON Schema, YAML, GraphQL, Zod, or CSV fields.`)}}async copyRulesJson(){await d(this.exportedJson()),this.flashCopyNote(`Rules JSON copied`)}downloadRulesJson(){r$1(`${Se(this.doc().name)}.rules.json`,this.exportedJson(),`application/json;charset=utf-8`)}async copySqlScript(){await d(this.generatedSqlScript()),this.flashCopyNote(`SQL script copied`)}downloadSqlScript(){let t=this.sqlMode()===`sp`?`.sp`:``;r$1(`${Se(this.doc().name)}.${this.sqlDialect()}${t}.sql`,this.generatedSqlScript(),`text/plain;charset=utf-8`)}async copyAngularService(){await d(this.generatedAngularService()),this.flashCopyNote(`Angular service copied`)}downloadAngularService(){r$1(`dynamic-validation-rule.service.ts`,this.generatedAngularService(),`text/typescript;charset=utf-8`)}async copyServerOrSpecCode(){await d(this.generatedServerOrSpecCode()),this.flashCopyNote(`Generated validator / spec copied`)}downloadServerOrSpecCode(){let t=this.serverTarget(),e=Se(this.doc().name),i=t===`csharp`?`${e}.validator.cs`:t===`spec`?`${e}.rules.spec.ts`:`${e}.server-validator.ts`;r$1(i,this.generatedServerOrSpecCode(),`text/plain;charset=utf-8`)}focusNodeFromOutside(t){this.selectedNodeId.set(t),this.centerView.set(`canvas`),this.rightTab.set(`inspector`)}duplicateNode(t){let e=this.doc(),i=e.nodes.find(r=>r.id===t);if(!i)return;let o=JSON.parse(JSON.stringify(i));o.id=`vr_${++this.seq}`,o.x=i.x+30,o.y=i.y+42,this.commitDoc(l(k({},e),{nodes:[...e.nodes,o]})),this.selectedNodeId.set(o.id),this.rightTab.set(`inspector`)}disconnectNodeEdges(t){let e=this.doc(),i=e.edges.filter(o=>o.fromNodeId!==t&&o.toNodeId!==t);i.length!==e.edges.length&&this.commitDoc(l(k({},e),{edges:i}))}openCanvasContextMenu(t){let e=t.target;if(e?.closest(`.vr-node`)||e?.closest(`.vr-edge-del`))return;let i=this.clientToStagePoint(t),o=this.doc().fields,r=o.map(c=>({label:`${c.label} (${c.type})`,icon:`filter_alt`,action:()=>this.addBlock(`condition`,{fieldId:c.id,x:i.x,y:i.y})})),a=o.map(c=>({label:c.label,icon:`gps_fixed`,action:()=>this.addBlock(`target`,{fieldId:c.id,x:i.x,y:i.y})}));this.ctxMenu.open(t,{title:`Validation Rule Canvas`,items:[{label:`Add Condition Block Here`,icon:`filter_alt`,children:r},{label:`Add Logic Group Here`,icon:`join_inner`,children:[{label:`AND Group (All must match)`,icon:`join_inner`,action:()=>this.addBlock(`group`,{combinator:`AND`,x:i.x,y:i.y})},{label:`OR Group (Any matches)`,icon:`alt_route`,action:()=>this.addBlock(`group`,{combinator:`OR`,x:i.x,y:i.y})},{label:`NOT Group (Negated AND)`,icon:`block`,action:()=>this.addBlock(`group`,{combinator:`AND`,negate:!0,x:i.x,y:i.y})}]},{label:`Add Effect Block Here`,icon:`bolt`,children:[{label:`Set Required`,icon:`star`,action:()=>this.addBlock(`effect`,{effectType:`required`,x:i.x,y:i.y})},{label:`Set Disabled`,icon:`block`,action:()=>this.addBlock(`effect`,{effectType:`disabled`,x:i.x,y:i.y})},{label:`Set Hidden`,icon:`visibility_off`,action:()=>this.addBlock(`effect`,{effectType:`hidden`,x:i.x,y:i.y})},{label:`Set Field Value`,icon:`edit_note`,action:()=>this.addBlock(`effect`,{effectType:`setValue`,x:i.x,y:i.y})},{label:`Clear Field Value`,icon:`backspace`,action:()=>this.addBlock(`effect`,{effectType:`clearValue`,x:i.x,y:i.y})}]},{label:`Add Target Field Here`,icon:`gps_fixed`,children:a},{kind:`separator`},{label:`Auto Layout Graph`,icon:`auto_awesome_mosaic`,action:()=>this.autoLayout()},{label:`Fit Graph to View`,icon:`fit_screen`,action:()=>this.fitToView()},{label:`Undo`,icon:`undo`,shortcut:`Ctrl+Z`,disabled:!this.canUndo(),action:()=>this.undo()},{label:`Redo`,icon:`redo`,shortcut:`Ctrl+Y`,disabled:!this.canRedo(),action:()=>this.redo()},{kind:`separator`},{label:`Open Rules Table View`,icon:`table_rows`,action:()=>this.centerView.set(`table`)},{label:`Open SQL Schema & Upsert Query`,icon:`storage`,action:()=>this.centerView.set(`sql`)},{label:`Open Angular Service (.ts)`,icon:`code`,action:()=>this.centerView.set(`angular`)},{label:`Open Live Test Simulator`,icon:`play_circle`,action:()=>{this.inspectorCollapsed.set(!1),this.rightTab.set(`test`)}},{kind:`separator`},{label:`Copy SQL Upsert Script`,icon:`content_copy`,action:()=>{this.copySqlScript()}},{label:`Copy Get Rule Stored Proc (API)`,icon:`storage`,action:()=>{this.sqlMode.set(`sp`),this.copySqlScript()}},{label:`Copy Angular Service (.ts)`,icon:`content_copy`,action:()=>{this.copyAngularService()}}]})}openNodeContextMenu(t,e){t.stopPropagation(),this.selectedNodeId.set(e.id);let i=this.doc().fields,o=this.doc().edges.filter(a=>a.fromNodeId===e.id||a.toNodeId===e.id).length,r=[];e.kind===`condition`&&e.condition?r.push({label:`Switch Driving Field`,icon:`swap_horiz`,children:i.map(a=>({label:`${a.label} (${a.type})`,checked:a.id===e.condition?.fieldId,action:()=>this.updateSelectedCondition({fieldId:a.id})}))},{label:`Wire into Next Step`,icon:`arrow_forward`,children:[{label:`→ + AND Group`,icon:`join_inner`,action:()=>this.addBlock(`group`,{combinator:`AND`,connectFromId:e.id})},{label:`→ + OR Group`,icon:`alt_route`,action:()=>this.addBlock(`group`,{combinator:`OR`,connectFromId:e.id})},{label:`→ + Required Effect`,icon:`star`,action:()=>this.addBlock(`effect`,{effectType:`required`,connectFromId:e.id})},{label:`→ + Disabled Effect`,icon:`block`,action:()=>this.addBlock(`effect`,{effectType:`disabled`,connectFromId:e.id})},{label:`→ + Hidden Effect`,icon:`visibility_off`,action:()=>this.addBlock(`effect`,{effectType:`hidden`,connectFromId:e.id})}]}):e.kind===`group`&&e.group?r.push({label:`Combine with AND (All)`,icon:`join_inner`,checked:e.group.combinator===`AND`,action:()=>this.updateSelectedGroup({combinator:`AND`})},{label:`Combine with OR (Any)`,icon:`alt_route`,checked:e.group.combinator===`OR`,action:()=>this.updateSelectedGroup({combinator:`OR`})},{label:`Negate Result (NOT)`,icon:`block`,checked:!!e.group.negate,action:()=>this.updateSelectedGroup({negate:!e.group.negate})},{kind:`separator`},{label:`+ Nest Condition into Group`,icon:`filter_alt`,action:()=>this.addBlock(`condition`,{connectToId:e.id})},{label:`+ Nest Sub-Group into Group`,icon:`alt_route`,action:()=>this.addBlock(`group`,{combinator:`OR`,connectToId:e.id})},{label:`→ + Connect Effect Block`,icon:`star`,action:()=>this.addBlock(`effect`,{effectType:`required`,connectFromId:e.id})}):e.kind===`effect`&&e.effect?r.push({label:e.effect.enabled===!1?`Unmute Rule`:`Mute Rule (Keep Wired)`,icon:e.effect.enabled===!1?`volume_up`:`volume_off`,action:()=>this.toggleEffectMuted(e.id)},{kind:`separator`},{label:`Effect: Required`,icon:`star`,checked:e.effect.effectType===`required`,action:()=>this.updateEffectNode(e.id,{effectType:`required`})},{label:`Effect: Disabled`,icon:`block`,checked:e.effect.effectType===`disabled`,action:()=>this.updateEffectNode(e.id,{effectType:`disabled`})},{label:`Effect: Hidden`,icon:`visibility_off`,checked:e.effect.effectType===`hidden`,action:()=>this.updateEffectNode(e.id,{effectType:`hidden`})},{label:`Effect: Set Value`,icon:`edit_note`,checked:e.effect.effectType===`setValue`,action:()=>this.updateEffectNode(e.id,{effectType:`setValue`})},{label:`Effect: Clear Value`,icon:`backspace`,checked:e.effect.effectType===`clearValue`,action:()=>this.updateEffectNode(e.id,{effectType:`clearValue`})},{label:`Effect: Min Value`,icon:`vertical_align_bottom`,checked:e.effect.effectType===`min`,action:()=>this.updateEffectNode(e.id,{effectType:`min`})},{label:`Effect: Max Value`,icon:`vertical_align_top`,checked:e.effect.effectType===`max`,action:()=>this.updateEffectNode(e.id,{effectType:`max`})},{label:`Effect: Regex Pattern`,icon:`regular_expression`,checked:e.effect.effectType===`pattern`,action:()=>this.updateEffectNode(e.id,{effectType:`pattern`})},{label:`Effect: Custom Error`,icon:`error_outline`,checked:e.effect.effectType===`customError`,action:()=>this.updateEffectNode(e.id,{effectType:`customError`})},{label:`→ Connect Target Field`,icon:`gps_fixed`,children:i.map(a=>({label:a.label,icon:`gps_fixed`,action:()=>this.addBlock(`target`,{fieldId:a.id,connectFromId:e.id})}))}):e.kind===`target`&&e.target&&r.push({label:`Change Target Field`,icon:`swap_horiz`,children:i.map(a=>({label:a.label,checked:a.id===e.target?.fieldId,action:()=>this.updateSelectedTargetField(a.id)}))},{label:`+ Add Incoming Effect`,icon:`star`,action:()=>this.addBlock(`effect`,{effectType:`required`,connectToId:e.id})}),r.push({kind:`separator`}),e.kind!==`target`&&r.push({label:`Start Wire from Output Port`,icon:`cable`,action:()=>this.wiringFromNodeId.set(e.id)}),this.wiringFromNodeId()&&e.kind!==`condition`&&this.wiringFromNodeId()!==e.id&&r.push({label:`Complete Active Wire into Input`,icon:`link`,action:()=>this.completeWiring(e.id,t)}),r.push({label:`Duplicate Block`,icon:`content_copy`,action:()=>this.duplicateNode(e.id)},{label:`Inspect in Sidebar`,icon:`tune`,action:()=>{this.inspectorCollapsed.set(!1),this.rightTab.set(`inspector`)}},{label:`Disconnect All Wires`,icon:`link_off`,disabled:o===0,disabledReason:`Block has no connected wires`,action:()=>this.disconnectNodeEdges(e.id)},{kind:`separator`},{label:`Delete Block`,icon:`delete_outline`,shortcut:`Del`,danger:!0,action:()=>this.removeNode(e.id)}),this.ctxMenu.open(t,{title:this.nodeSummaryTitle(e),items:r})}openEdgeContextMenu(t,e){t.stopPropagation();let i=this.doc().edges.find(o=>o.id===e);i&&this.ctxMenu.open(t,{title:`Rule Connection Wire`,items:[{label:`Inspect Source Block`,icon:`west`,action:()=>this.focusNodeFromOutside(i.fromNodeId)},{label:`Inspect Target Block`,icon:`east`,action:()=>this.focusNodeFromOutside(i.toNodeId)},{kind:`separator`},{label:`Disconnect Wire`,icon:`link_off`,danger:!0,action:()=>this.removeEdge(e)}]})}openFieldContextMenu(t){let{event:e,field:i}=t;this.selectedFieldId.set(i.id),this.ctxMenu.open(e,{title:`${i.label} (${i.type})`,items:[{label:`Edit Field Properties (${i.label})`,icon:`edit`,action:()=>{this.fieldsCollapsed.set(!1),this.fieldPanel?.startEditField(i)}},{label:`+ Add Condition on ${i.label}`,icon:`filter_alt`,action:()=>this.addBlock(`condition`,{fieldId:i.id})},{label:`+ Add Target for ${i.label}`,icon:`gps_fixed`,action:()=>this.addBlock(`target`,{fieldId:i.id})},{label:`Edit Value in Live Test`,icon:`play_circle`,action:()=>{this.inspectorCollapsed.set(!1),this.rightTab.set(`test`)}},{kind:`separator`},{label:`Remove Field from Schema`,icon:`delete_outline`,danger:!0,disabled:this.doc().fields.length<=1,disabledReason:`Keep at least 1 field in schema`,action:()=>this.removeField(i.id)}]})}clientToStagePoint(t){let e=this._canvasViewport?.nativeElement;if(!e)return{x:180,y:120};let i=e.getBoundingClientRect();return{x:(t.clientX-i.left-this.panX())/this.zoom(),y:(t.clientY-i.top-this.panY())/this.zoom()}}fieldLabel(t){return this.doc().fields.find(e=>e.id===t)?.label??t}nodeSummaryTitle(t){if(t.kind===`condition`)return this.fieldLabel(t.condition?.fieldId??``);if(t.kind===`group`)return`${t.group?.negate?`NOT `:``}${t.group?.combinator??`AND`} Group`;if(t.kind===`effect`){let e=t.effect?.effectType??`required`;return e===`setValue`?`Set Value (${t.effect?.setValue??``})`:e===`clearValue`?`Clear Value`:e===`min`||e===`max`||e===`pattern`?`${e.toUpperCase()} (${t.effect?.setValue??``})`:e===`customError`?`Custom Error`:`Set ${e.charAt(0).toUpperCase()+e.slice(1)}`}return`Target: ${this.fieldLabel(t.target?.fieldId??``)}`}nodeSubtitle(t){if(t.kind===`condition`&&t.condition){if(!$e(t.condition.operator))return t.condition.operator;let e=t.condition.compareMode===`field`&&t.condition.compareFieldId?this.fieldLabel(t.condition.compareFieldId):t.condition.value||`""`;return`${t.condition.operator} ${e}`}return t.kind===`group`?t.group?.label?.trim()||`Combine incoming conditions`:t.kind===`effect`?t.effect?.message?.trim()||(t.effect?.enabled===!1?`Rule is muted`:`Apply UI & validation rule`):t.target?.fieldId??``}nodeIcon(t){return t.kind===`condition`?`filter_alt`:t.kind===`group`?t.group?.combinator===`OR`?`alt_route`:`join_inner`:t.kind===`effect`?t.effect?.enabled===!1?`volume_off`:t.effect?.effectType===`disabled`?`block`:t.effect?.effectType===`hidden`?`visibility_off`:t.effect?.effectType===`setValue`?`edit_note`:t.effect?.effectType===`clearValue`?`backspace`:t.effect?.effectType===`min`||t.effect?.effectType===`max`?`straighten`:t.effect?.effectType===`pattern`?`code`:t.effect?.effectType===`customError`?`error_outline`:`star`:`gps_fixed`}flashCopyNote(t){this.copyNote.set(t),setTimeout(()=>this.copyNote.set(``),2200)}handleWindowPointerMove(t){let e=this.zoom();if(this.dragNodeState){let i=(t.clientX-this.dragNodeState.startX)/e,o=(t.clientY-this.dragNodeState.startY)/e,r=Math.max(10,Math.round((this.dragNodeState.origX+i)/10)*10),a=Math.max(10,Math.round((this.dragNodeState.origY+o)/10)*10);(r!==this.dragNodeState.origX||a!==this.dragNodeState.origY)&&(this.dragNodeState.moved=!0);let c=this.dragNodeState.nodeId;this.doc.update(s=>l(k({},s),{nodes:s.nodes.map(u=>u.id===c?l(k({},u),{x:r,y:a}):u)}))}else if(this.panCanvasState){let i=t.clientX-this.panCanvasState.startX,o=t.clientY-this.panCanvasState.startY;this.panX.set(Math.round(this.panCanvasState.origPanX+i)),this.panY.set(Math.round(this.panCanvasState.origPanY+o))}else if(this.wiringFromNodeId()&&this._canvasViewport?.nativeElement){let i=this._canvasViewport.nativeElement.getBoundingClientRect();this.pointerPos.set({x:(t.clientX-i.left-this.panX())/e,y:(t.clientY-i.top-this.panY())/e})}}handleWindowPointerUp(){this.dragNodeState&&(this.dragNodeState.moved&&(this.history.push(this.dragNodeState.origDoc),this.syncHistoryFlags()),this.dragNodeState=null,this.persistDoc(this.doc())),this.panCanvasState=null}commitDoc(t){this.history.push(this.cloneDoc(this.doc())),this.doc.set(t),this.syncHistoryFlags(),this.persistDoc(t)}syncHistoryFlags(){this.canUndo.set(this.history.canUndo),this.canRedo.set(this.history.canRedo)}persistDoc(t){tp(`validation-rules`,de(t))}cloneDoc(t){return JSON.parse(JSON.stringify(t))}static ɵfac=function(e){return new(e||n)};static ɵcmp=Lv({type:n,selectors:[[`app-validation-rules`]],viewQuery:function(e,i){if(e&1&&Bf(Tn,5)(Sn,5),e&2){let o;DE(o=wE())&&(i.fieldPanel=o.first),DE(o=wE())&&(i.canvasViewport=o.first)}},hostBindings:function(e,i){e&1&&jf(`keydown`,function(r){return i.onKeyDown(r)},km)},decls:98,vars:48,consts:[[`fieldPanel`,``],[`canvasViewport`,``],[`toolPath`,`validation-rules`,3,`hasOptions`],[`shellHeaderActions`,``,1,`dt-header-actions`],[`type`,`button`,`aria-label`,`Undo`,`title`,`Undo (Ctrl+Z)`,1,`dt-btn-secondary`,3,`click`,`disabled`],[`type`,`button`,`aria-label`,`Redo`,`title`,`Redo (Ctrl+Y)`,1,`dt-btn-secondary`,3,`click`,`disabled`],[`type`,`button`,`title`,`Auto-arrange Condition → Group → Effect → Target blocks`,1,`dt-btn-secondary`,3,`click`],[`type`,`button`,`title`,`Generate DB tables and dynamic INSERT/UPDATE SQL from this rule graph`,1,`dt-btn-secondary`,3,`click`],[`type`,`button`,`title`,`Copy or download generic Angular validation rule service (.ts)`,1,`dt-btn-primary`,3,`click`],[1,`vr-shell`],[1,`vr-top-card`],[1,`vr-row`,`between`,`vr-top-pad`],[1,`vr-row`],[1,`vr-inline-field`],[`type`,`text`,`placeholder`,`Rule set name`,`aria-label`,`Rule set name`,1,`vr-name-input`,3,`input`,`value`],[`aria-label`,`Load validation preset`,1,`vr-preset-select`,3,`change`,`value`],[3,`value`],[`role`,`status`,1,`vr-copy-badge`],[`type`,`button`,`title`,`Import fields from TypeScript, C#, Java, SQL DDL, JSON, JSON Schema, OpenAPI, YAML, GraphQL, Prisma, Zod, or CSV`,1,`pill-btn`,3,`click`],[`type`,`button`,`title`,`Import Validation Rules JSON`,1,`pill-btn`,3,`click`],[`type`,`button`,`title`,`View, copy, or download Validation Rules JSON`,1,`pill-btn`,3,`click`],[`type`,`button`,1,`pill-btn`,3,`click`,`title`],[1,`vr-io-drawer`],[1,`vr-workspace`],[1,`vr-fields-card`],[1,`vr-center-card`],[1,`dt-panel-header`,`vr-center-head`],[`type`,`button`,`aria-label`,`Show Fields panel`,`title`,`Show Schema Fields panel`,1,`vr-mini-btn`],[`role`,`tablist`,`aria-label`,`Rule designer views`,1,`seg-group`],[`type`,`button`,`role`,`tab`,1,`seg-btn`,3,`click`],[1,`vr-row`,`push-right`],[`type`,`button`,`title`,`Inspect conflicts & cycle warnings`,1,`pill-btn`,`vr-warn-pill`,3,`click`],[`type`,`button`,1,`vr-mini-btn`,3,`click`,`title`],[1,`vr-codegen-pane`],[1,`vr-right-card`],[1,`dt-panel-header`,`vr-io-head`],[1,`dt-panel-title`],[`type`,`button`,1,`dt-btn-primary`],[`type`,`button`,1,`dt-btn-secondary`,3,`click`],[1,`vr-io-body`],[`language`,`json`,`height`,`190px`,`ariaLabel`,`Exported validation rules JSON`,3,`value`,`readOnly`],[`type`,`button`,1,`dt-btn-primary`,3,`click`],[`height`,`190px`,`ariaLabel`,`Import schema or rules editor`,3,`valueChange`,`value`,`language`],[`role`,`alert`,1,`vr-error-bar`],[1,`dt-panel-header`,`vr-panel-head`],[`type`,`button`,`aria-label`,`Hide Fields panel`,`title`,`Collapse Fields panel for wider canvas`,1,`vr-mini-btn`,3,`click`],[3,`fieldSelected`,`addConditionForField`,`addTargetForField`,`createField`,`updateField`,`removeField`,`fieldContextMenu`,`fields`,`fieldStates`,`selectedFieldId`],[`type`,`button`,`aria-label`,`Show Fields panel`,`title`,`Show Schema Fields panel`,1,`vr-mini-btn`,3,`click`],[`type`,`button`,1,`seg-btn`,3,`click`,`title`],[`type`,`button`,`aria-label`,`Zoom out`,`title`,`Zoom out`,1,`vr-mini-btn`,3,`click`],[1,`vr-zoom-pct`],[`type`,`button`,`aria-label`,`Zoom in`,`title`,`Zoom in`,1,`vr-mini-btn`,3,`click`],[`type`,`button`,`aria-label`,`Fit graph to view`,`title`,`Fit entire graph in view`,1,`vr-mini-btn`,3,`click`],[`type`,`button`,`aria-label`,`Reset zoom and pan`,`title`,`Reset zoom & pan (100%)`,1,`vr-mini-btn`,3,`click`],[`aria-label`,`One-click quick rule builder`,1,`vr-quick-drawer`],[`type`,`text`,`placeholder`,`Plain English: e.g. "billingCountry is required when accountType is current"`,`aria-label`,`Plain English quick rule`,1,`vr-ctrl`,`vr-quick-english-input`,3,`input`,`keydown.enter`,`value`],[1,`vr-q-word`],[`aria-label`,`Quick rule driving field`,1,`vr-ctrl`,3,`change`,`value`],[`aria-label`,`Quick rule operator`,1,`vr-ctrl`,3,`change`,`value`],[`aria-label`,`Quick rule target field`,1,`vr-ctrl`,3,`change`,`value`],[`aria-label`,`Quick rule effect`,1,`vr-ctrl`,3,`change`,`value`],[`value`,`required`],[`value`,`disabled`],[`value`,`hidden`],[`value`,`setValue`],[`value`,`clearValue`],[`value`,`min`],[`value`,`max`],[`value`,`pattern`],[`value`,`customError`],[`type`,`text`,`aria-label`,`Quick rule effect argument`,1,`vr-inline-input`,3,`value`,`placeholder`],[`aria-label`,`Quick rule comparison target mode`,1,`vr-ctrl`,3,`change`,`value`],[`value`,`constant`],[`value`,`field`],[`aria-label`,`Quick rule right-hand comparison field`,1,`vr-ctrl`,3,`value`],[`aria-label`,`Quick rule comparison value`,1,`vr-ctrl`,3,`value`],[`type`,`text`,`placeholder`,`Value`,`aria-label`,`Quick rule comparison value`,1,`vr-ctrl`,`vr-inline-input`,3,`value`],[`aria-label`,`Quick rule right-hand comparison field`,1,`vr-ctrl`,3,`change`,`value`],[`aria-label`,`Quick rule comparison value`,1,`vr-ctrl`,3,`change`,`value`],[`type`,`text`,`placeholder`,`Value`,`aria-label`,`Quick rule comparison value`,1,`vr-ctrl`,`vr-inline-input`,3,`input`,`value`],[`type`,`text`,`aria-label`,`Quick rule effect argument`,1,`vr-inline-input`,3,`input`,`value`,`placeholder`],[`aria-label`,`Add rule blocks`,1,`vr-canvas-palette`],[`type`,`button`,`title`,`Open 1-click Quick Rule & Plain English rule builder`,1,`vr-add-chip`,`quick`,3,`click`],[`type`,`button`,`title`,`Add a driving Condition block`,1,`vr-add-chip`,`cond`,3,`click`],[`type`,`button`,`title`,`Add nested AND group`,1,`vr-add-chip`,`grp`,3,`click`],[`type`,`button`,`title`,`Add nested OR group`,1,`vr-add-chip`,`grp`,3,`click`],[`type`,`button`,`title`,`Add Required effect`,1,`vr-add-chip`,`eff`,3,`click`],[`type`,`button`,`title`,`Add Disabled effect`,1,`vr-add-chip`,`eff`,3,`click`],[`type`,`button`,`title`,`Add Hidden effect`,1,`vr-add-chip`,`eff`,3,`click`],[`type`,`button`,`title`,`Add Set Value effect`,1,`vr-add-chip`,`eff`,3,`click`],[`type`,`button`,`title`,`Add Clear Value effect`,1,`vr-add-chip`,`eff`,3,`click`],[`type`,`button`,`title`,`Add Target Field block`,1,`vr-add-chip`,`tgt`,3,`click`],[`aria-label`,`Jump to rule block on canvas`,`title`,`Jump directly to any block on canvas`,1,`vr-jump-select`,3,`value`],[1,`vr-canvas-tip`],[`role`,`status`,1,`vr-wire-alert`],[1,`vr-canvas-viewport`,`graph-viewport`,3,`pointerdown`,`contextmenu`,`click`],[1,`vr-canvas-stage`],[1,`vr-svg-layer`],[1,`vr-wire`,3,`active`,`error`,`muted`,`chain-hit`],[1,`vr-wire`,`preview`],[`type`,`button`,`aria-label`,`Disconnect rule wire`,`title`,`Disconnect wire (Right-click for wire options)`,1,`vr-edge-del`,3,`left`,`top`],[3,`class`,`selected`,`chain-hit`,`state-true`,`state-false`,`state-error`,`state-muted`,`wire-ready`,`left`,`top`,`width`],[1,`vr-diag-card`,`vr-canvas-empty`],[`aria-label`,`Jump to rule block on canvas`,`title`,`Jump directly to any block on canvas`,1,`vr-jump-select`,3,`change`,`value`],[1,`vr-wire`,3,`contextmenu`,`click`],[`type`,`button`,`aria-label`,`Disconnect rule wire`,`title`,`Disconnect wire (Right-click for wire options)`,1,`vr-edge-del`,3,`contextmenu`,`click`],[3,`pointerdown`,`contextmenu`,`click`],[1,`vr-node-head`],[1,`vr-node-ico`],[1,`vr-node-title`],[1,`vr-state-badge`],[`type`,`button`,`aria-label`,`Delete rule block`,`title`,`Delete block`,1,`vr-node-del`,3,`click`],[1,`vr-node-sub-row`],[1,`vr-node-sub`],[`type`,`button`,1,`vr-node-prio-chip`,3,`muted`,`title`],[1,`vr-node-ports`],[`type`,`button`,`title`,`Input port (click after selecting upstream output)`,1,`vr-port`,`in`,3,`ready`],[1,`vr-kind-pill`],[`type`,`button`,`title`,`Output port (click to wire downstream)`,1,`vr-port`,`out`,3,`wiring`],[`type`,`button`,1,`vr-node-prio-chip`,3,`click`,`title`],[`type`,`button`,`title`,`Input port (click after selecting upstream output)`,1,`vr-port`,`in`,3,`click`],[1,`vr-port-dot`],[`type`,`button`,`title`,`Output port (click to wire downstream)`,1,`vr-port`,`out`,3,`click`],[1,`vr-diag-card`,`vr-canvas-empty`,3,`pointerdown`],[1,`vr-table-toolbar`],[`type`,`button`,1,`vr-add-chip`,`quick`,3,`click`],[`type`,`search`,`placeholder`,`Filter rules, fields, messages…`,`aria-label`,`Filter rules table`,1,`vr-inline-input`,3,`input`,`value`],[`role`,`tablist`,`aria-label`,`Filter rules by status`,1,`seg-group`],[`type`,`button`,1,`seg-btn`,3,`click`],[`type`,`button`,1,`vr-table-btn`,3,`click`],[1,`vr-table-wrap`],[1,`vr-table`],[3,`row-active`,`row-warn`],[`type`,`checkbox`,3,`change`,`checked`],[1,`vr-table-cond`],[1,`vr-table-warn`],[1,`vr-ctrl`,`vr-inline-select`,3,`change`,`value`],[`type`,`text`,1,`vr-inline-input`,`vr-tbl-val`,3,`value`,`placeholder`],[`type`,`text`,`placeholder`,`Reason / message…`,1,`vr-inline-input`,`vr-tbl-msg`,3,`input`,`value`],[`type`,`number`,1,`vr-prio-input`,3,`input`,`value`],[1,`vr-live-pill`],[`type`,`button`,`title`,`Duplicate this rule chain`,1,`vr-table-btn`,3,`click`],[`type`,`button`,`title`,`Remove this rule effect`,1,`vr-table-btn`,3,`click`],[1,`vr-ctrl`,`vr-inline-select`,3,`value`],[`type`,`text`,1,`vr-ctrl`,`vr-inline-input`,3,`value`],[`type`,`text`,1,`vr-ctrl`,`vr-inline-input`,3,`input`,`value`],[`type`,`text`,1,`vr-inline-input`,`vr-tbl-val`,3,`input`,`value`,`placeholder`],[`colspan`,`7`,1,`vr-empty-td`],[1,`vr-codegen-bar`],[`role`,`radiogroup`,`aria-label`,`SQL dialect`,1,`seg-group`],[`role`,`radiogroup`,`aria-label`,`SQL script scope`,1,`seg-group`],[`type`,`button`,`title`,`Stored procedure / function to fetch 1, multiple, or all rule sets in an API endpoint`,1,`seg-btn`,3,`click`],[1,`vr-codegen-editor`],[`language`,`sql`,`height`,`clamp(280px, calc(100dvh - 420px), 520px)`,`ariaLabel`,`Generated SQL schema and dynamic upsert queries`,3,`value`,`readOnly`],[`type`,`text`,`placeholder`,`DynamicValidationRuleService`,`aria-label`,`Angular service class name`,1,`vr-name-input`,3,`input`,`value`],[1,`vr-check-row`],[`language`,`typescript`,`height`,`clamp(280px, calc(100dvh - 420px), 520px)`,`ariaLabel`,`Generated generic Angular validation rule service`,3,`value`,`readOnly`],[`role`,`radiogroup`,`aria-label`,`Server validator or unit test export target`,1,`seg-group`],[`role`,`radiogroup`,`aria-label`,`C# validator style`,1,`seg-group`],[`height`,`clamp(280px, calc(100dvh - 420px), 520px)`,`ariaLabel`,`Generated backend validator or unit test suite`,3,`value`,`readOnly`,`language`],[1,`dt-panel-header`,`vr-right-head`],[`role`,`tablist`,`aria-label`,`Rule inspector tabs`,1,`seg-group`],[1,`vr-right-body`],[1,`vr-inspector-box`],[1,`vr-rules-english-list`],[`type`,`button`,1,`vr-english-item`,3,`active`,`conflict`],[1,`vr-muted-note`],[1,`vr-inspector-title`],[1,`vr-field-ctrl`],[1,`vr-english-box`],[1,`vr-ctrl`,3,`change`,`value`],[`type`,`button`,1,`pill-btn`,3,`click`],[`role`,`radiogroup`,`aria-label`,`Condition comparison target mode`,1,`seg-group`],[`type`,`button`,1,`vr-choice-chip`,3,`active`],[`type`,`button`,1,`vr-choice-chip`,3,`click`],[`value`,`true`],[`value`,`false`],[1,`vr-ctrl`,3,`input`,`type`,`value`],[`role`,`radiogroup`,`aria-label`,`Group combinator`,1,`seg-group`],[`type`,`text`,`placeholder`,`Optional group description`,1,`vr-ctrl`,3,`input`,`value`],[`role`,`radiogroup`,`aria-label`,`Effect type`,1,`seg-group`,`vr-wrap-seg`],[1,`vr-row`,`between`],[`type`,`number`,1,`vr-ctrl`,`vr-prio-input`,3,`input`,`value`],[`type`,`text`,`placeholder`,`Reason shown when rule fires…`,1,`vr-ctrl`,3,`input`,`value`],[1,`vr-row`,`vr-quick-target-row`],[`aria-label`,`Target field to connect`,1,`vr-ctrl`,3,`change`,`value`],[`type`,`button`,`title`,`Clone this entire rule chain`,1,`pill-btn`,3,`click`],[`placeholder`,`Constraint value…`,1,`vr-ctrl`,3,`input`,`type`,`value`],[`placeholder`,`Value assigned when rule fires…`,1,`vr-ctrl`,3,`input`,`type`,`value`],[`type`,`button`,1,`vr-english-item`,3,`click`],[1,`vr-row`,`between`,`vr-muted-meta`],[`role`,`status`,1,`vr-test-summary-errs`],[`type`,`text`,`placeholder`,`Save test case name…`,`aria-label`,`Test scenario name`,1,`vr-ctrl`,`vr-inline-input`,3,`input`,`value`],[1,`vr-scenario-chip`],[1,`vr-test-fields`],[1,`vr-array-test-box`],[`type`,`button`,1,`vr-scenario-apply`,3,`click`],[`type`,`button`,1,`vr-scenario-del`,3,`click`],[1,`vr-test-card`,3,`is-req`,`is-dis`,`is-hid`,`is-conflict`],[1,`vr-test-card`],[1,`vr-row`,`between`,`vr-test-top`],[1,`vr-req-star`],[1,`vr-test-chips`],[1,`vr-chip`,`req`],[1,`vr-chip`,`dis`],[1,`vr-chip`,`hid`],[1,`vr-chip`,`conflict`],[1,`vr-hidden-notice`],[1,`vr-ctrl`,3,`id`,`disabled`,`value`],[1,`vr-ctrl`,3,`id`,`disabled`,`type`,`value`,`placeholder`],[1,`vr-test-msg`],[1,`vr-test-conflict`],[`type`,`checkbox`,3,`change`,`id`,`disabled`,`checked`],[1,`vr-ctrl`,3,`change`,`id`,`disabled`,`value`],[`value`,``],[1,`vr-ctrl`,3,`input`,`id`,`disabled`,`type`,`value`,`placeholder`],[1,`vr-array-row-card`],[1,`vr-ctrl`,3,`input`,`type`,`disabled`,`value`],[1,`vr-version-diff-box`],[`type`,`button`,`title`,`Save current rules as the comparison baseline`,1,`pill-btn`,3,`click`],[`type`,`button`,`title`,`Paste older v1 rule JSON to compare`,1,`pill-btn`,3,`click`],[`type`,`button`,`title`,`Open baseline & current rule set side-by-side in Contract Diff`,1,`pill-btn`,3,`click`],[3,`class`],[1,`vr-diag-list`],[1,`vr-diag-badge`],[1,`vr-diff-copy`],[1,`vr-diag-head`],[`type`,`button`,1,`pill-btn`]],template:function(e,i){e&1&&(Qo$1(0,`app-tool-shell`,2)(1,`div`,3)(2,`button`,4),jf(`click`,function(){return i.undo()}),Qo$1(3,`mat-icon`),GE(4,`undo`),nc(),Qo$1(5,`span`),GE(6,`Undo`),nc()(),Qo$1(7,`button`,5),jf(`click`,function(){return i.redo()}),Qo$1(8,`mat-icon`),GE(9,`redo`),nc(),Qo$1(10,`span`),GE(11,`Redo`),nc()(),Qo$1(12,`button`,6),jf(`click`,function(){return i.autoLayout()}),Qo$1(13,`mat-icon`),GE(14,`auto_awesome_mosaic`),nc(),Qo$1(15,`span`),GE(16,`Auto Layout`),nc()(),Qo$1(17,`button`,7),jf(`click`,function(){return i.centerView.set(`sql`)}),Qo$1(18,`mat-icon`),GE(19,`storage`),nc(),Qo$1(20,`span`),GE(21,`SQL DB Query`),nc()(),Qo$1(22,`button`,8),jf(`click`,function(){return i.centerView.set(`angular`)}),Qo$1(23,`mat-icon`),GE(24,`code`),nc(),Qo$1(25,`span`),GE(26,`Angular Service`),nc()()(),Qo$1(27,`div`,9)(28,`mat-card`,10)(29,`div`,11)(30,`div`,12)(31,`label`,13)(32,`span`),GE(33,`Rule Set`),nc(),Qo$1(34,`input`,14),jf(`input`,function(r){return i.updateRuleSetName(r.target.value)}),nc()(),Qo$1(35,`label`,13)(36,`span`),GE(37,`Preset`),nc(),Qo$1(38,`select`,15),jf(`change`,function(r){return i.loadPreset(r.target.value)}),cE(39,kn,2,2,`option`,16,Z),nc()()(),Qo$1(41,`div`,12),rE(42,wn,2,1,`span`,17),Qo$1(43,`button`,18),jf(`click`,function(){return i.openIoDrawer(`import-fields`)}),Qo$1(44,`mat-icon`),GE(45,`schema`),nc(),Qo$1(46,`span`),GE(47,`Import Fields`),nc()(),Qo$1(48,`button`,19),jf(`click`,function(){return i.openIoDrawer(`import-rules`)}),Qo$1(49,`mat-icon`),GE(50,`upload_file`),nc(),Qo$1(51,`span`),GE(52,`Import JSON`),nc()(),Qo$1(53,`button`,20),jf(`click`,function(){return i.openIoDrawer(`export-rules`)}),Qo$1(54,`mat-icon`),GE(55,`download`),nc(),Qo$1(56,`span`),GE(57,`Export JSON`),nc()(),Qo$1(58,`button`,21),jf(`click`,function(){return i.toggleFullscreen()}),Qo$1(59,`mat-icon`),GE(60),nc(),Qo$1(61,`span`),GE(62),nc()()()(),rE(63,Un,17,3,`div`,22),nc(),Qo$1(64,`div`,23),rE(65,jn,9,4,`mat-card`,24),Qo$1(66,`mat-card`,25)(67,`div`,26)(68,`div`,12),rE(69,Hn,3,0,`button`,27),Qo$1(70,`div`,28)(71,`button`,29),jf(`click`,function(){return i.centerView.set(`canvas`)}),GE(72,` Canvas `),nc(),Qo$1(73,`button`,29),jf(`click`,function(){return i.centerView.set(`table`)}),GE(74),nc(),Qo$1(75,`button`,29),jf(`click`,function(){return i.centerView.set(`sql`)}),GE(76,` SQL DB `),nc(),Qo$1(77,`button`,29),jf(`click`,function(){return i.centerView.set(`angular`)}),GE(78,` Angular `),nc(),Qo$1(79,`button`,29),jf(`click`,function(){return i.centerView.set(`server`)}),GE(80,` Server & Tests `),nc()()(),Qo$1(81,`div`,30),rE(82,Wn,16,3),Qo$1(83,`button`,31),jf(`click`,function(){return i.inspectorCollapsed.set(!1),i.rightTab.set(`diagnostics`)}),Qo$1(84,`mat-icon`),GE(85),nc(),Qo$1(86,`span`),GE(87),nc()(),Qo$1(88,`button`,32),jf(`click`,function(){return i.inspectorCollapsed.set(!i.inspectorCollapsed())}),Qo$1(89,`mat-icon`),GE(90,`view_sidebar`),nc()()()(),rE(91,oo,1,1),rE(92,Vo,41,20)(93,Uo,43,14)(94,jo,31,16,`div`,33)(95,Ho,23,4,`div`,33)(96,Ko,23,10,`div`,33),nc(),rE(97,ia,13,11,`mat-card`,34),nc()()()),e&2&&(Af(`hasOptions`,!1),py(2),Af(`disabled`,!i.canUndo()),py(5),Af(`disabled`,!i.canRedo()),py(20),Wf(`fullscreen`,i.isFullscreen()),py(7),Af(`value`,i.doc().name),py(4),Af(`value`,i.selectedPresetId()),py(),lE(i.presets),py(3),iE(i.copyNote()?42:-1),py(16),Af(`title`,i.isFullscreen()?`Exit Full Screen (Esc or F)`:`Expand Designer Full Screen (F)`),py(2),Xf(i.isFullscreen()?`fullscreen_exit`:`fullscreen`),py(2),Xf(i.isFullscreen()?`Exit Full Screen`:`Full Screen`),py(),iE(i.ioDrawer()!==`none`?63:-1),py(),Wf(`fields-collapsed`,i.fieldsCollapsed())(`inspector-collapsed`,i.inspectorCollapsed()),py(),iE(i.fieldsCollapsed()?-1:65),py(),Wf(`codegen-active`,i.centerView()===`sql`||i.centerView()===`angular`||i.centerView()===`server`),py(3),iE(i.fieldsCollapsed()?69:-1),py(2),Wf(`active`,i.centerView()===`canvas`),kf(`aria-selected`,i.centerView()===`canvas`),py(2),Wf(`active`,i.centerView()===`table`),kf(`aria-selected`,i.centerView()===`table`),py(),ac(` Table (`,i.tableRows().length,`) `),py(),Wf(`active`,i.centerView()===`sql`),kf(`aria-selected`,i.centerView()===`sql`),py(2),Wf(`active`,i.centerView()===`angular`),kf(`aria-selected`,i.centerView()===`angular`),py(2),Wf(`active`,i.centerView()===`server`),kf(`aria-selected`,i.centerView()===`server`),py(3),iE(i.centerView()===`canvas`?82:-1),py(),Wf(`has-warn`,i.errorOrWarningCount()>0),py(2),Xf(i.errorOrWarningCount()>0?`warning_amber`:`check_circle`),py(2),ac(``,i.errorOrWarningCount(),` Audit`),py(),Wf(`active`,!i.inspectorCollapsed()),Af(`title`,i.inspectorCollapsed()?`Show Inspector & Live Test`:`Hide Inspector panel`),kf(`aria-label`,i.inspectorCollapsed()?`Show Inspector panel`:`Hide Inspector panel`),py(3),iE(i.centerView()===`canvas`||i.centerView()===`table`?91:-1),py(),iE(i.centerView()===`canvas`?92:i.centerView()===`table`?93:i.centerView()===`sql`?94:i.centerView()===`angular`?95:96),py(5),iE(i.inspectorCollapsed()?-1:97))},dependencies:[_,I$1,Ue,Ge$1,B,tt,V],styles:[`app-validation-rules{display:block}app-validation-rules .push-right{margin-left:auto}.vr-shell{display:flex;flex-direction:column;gap:10px;font-size:var(--%NS%dt-font-xs)}.vr-shell button,.vr-shell input,.vr-shell select{font-family:var(--%NS%dt-font);font-size:var(--%NS%dt-font-xs)}.vr-shell.fullscreen{position:fixed;inset:0;z-index:900;width:100vw;height:100dvh;padding:10px 14px;box-sizing:border-box;background:var(--%NS%dt-bg);overflow:hidden}.vr-top-card{padding:8px 12px}.vr-row{display:flex;align-items:center;flex-wrap:wrap;gap:6px;min-width:0}.vr-row.between{justify-content:space-between}.vr-row.vr-top-pad{gap:10px}.vr-ctrl,.vr-inline-field input,.vr-inline-field select{min-height:28px;padding:3px 8px;border-radius:var(--%NS%dt-radius-sm);border:1px solid var(--%NS%dt-border);background:var(--%NS%dt-surface);color:var(--%NS%dt-text)}.vr-inline-field{display:inline-flex;align-items:center;gap:6px;font-weight:700;color:var(--%NS%dt-text-muted)}.vr-inline-field input,.vr-inline-field select{min-height:30px;padding:4px 10px;border-radius:var(--%NS%dt-radius-pill);background:var(--%NS%dt-surface-2)}.vr-name-input{min-width:170px}.vr-codegen-bar .vr-name-input{width:clamp(200px,26ch,290px);min-width:0;max-width:100%}.vr-preset-select{min-width:190px}.vr-copy-badge{padding:3px 10px;border-radius:var(--%NS%dt-radius-pill);border:1px solid var(--%NS%dt-success-border);background:var(--%NS%dt-success-bg);color:var(--%NS%dt-success);font-weight:700}.vr-io-drawer{margin-top:8px;border-top:1px solid var(--%NS%dt-border);padding-top:8px}.vr-io-body,.vr-rules-english-list,.vr-test-fields,.vr-diag-list,.vr-field-ctrl,.vr-diff-copy,.vr-array-test-box{display:flex;flex-direction:column;gap:7px;min-width:0}.vr-inspector-box,.vr-version-diff-box,.vr-test-card,.vr-diag-card,.vr-array-row-card,.vr-english-item{display:flex;flex-direction:column;gap:7px;min-width:0;padding:9px 10px;border-radius:var(--%NS%dt-radius-md);border:1px solid var(--%NS%dt-border);background:var(--%NS%dt-surface-2)}.vr-canvas-empty{position:absolute;inset:0;margin:auto;width:fit-content;height:fit-content;max-width:340px;border-style:dashed;text-align:center;z-index:2}.vr-array-row-card{padding:8px;border-radius:var(--%NS%dt-radius-sm);background:var(--%NS%dt-surface);gap:6px}.vr-array-test-box{padding:9px 10px;border-radius:var(--%NS%dt-radius-md);border:1px dashed var(--%NS%dt-accent-border);background:var(--%NS%dt-surface-header);gap:8px}.vr-error-bar,.vr-test-summary-errs{display:flex;flex-direction:column;gap:3px;padding:7px 9px;border-radius:var(--%NS%dt-radius-sm);border:1px solid var(--%NS%dt-error-border);background:var(--%NS%dt-error-bg);color:var(--%NS%dt-error);font-weight:600}.vr-workspace{--%NS%vr-l: 236px;--%NS%vr-r: 316px;display:grid;grid-template-columns:var(--%NS%vr-l) minmax(0,1fr) var(--%NS%vr-r);gap:10px;align-items:stretch}.vr-workspace.fields-collapsed{grid-template-columns:minmax(0,1fr) var(--%NS%vr-r)}.vr-workspace.inspector-collapsed{grid-template-columns:var(--%NS%vr-l) minmax(0,1fr)}.vr-workspace.fields-collapsed.inspector-collapsed{grid-template-columns:minmax(0,1fr)}.fullscreen .vr-workspace{flex:1;min-height:0}@media(max-width:1420px){.vr-workspace{--%NS%vr-l: 212px;--%NS%vr-r: 288px}}@media(max-width:1120px){.vr-workspace{grid-template-columns:var(--%NS%vr-l) minmax(0,1fr)}.vr-workspace.fields-collapsed{grid-template-columns:minmax(0,1fr)}}@media(max-width:820px){.vr-workspace{grid-template-columns:minmax(0,1fr)!important}}.vr-fields-card,.vr-center-card,.vr-right-card{display:flex;flex-direction:column;min-width:0;height:clamp(560px,100dvh - 210px,840px)}.vr-fields-card.codegen-active,.vr-center-card.codegen-active,.vr-right-card.codegen-active{height:auto;min-height:clamp(560px,100dvh - 210px,840px)}.fullscreen .vr-fields-card,.fullscreen .vr-center-card,.fullscreen .vr-right-card{height:100%;min-height:0}@media(max-width:820px){.vr-fields-card,.vr-center-card,.vr-right-card{height:auto;max-height:none}}.vr-panel-head,.vr-center-head,.vr-right-head,.vr-io-head{flex:none;height:auto;min-height:44px;justify-content:space-between;gap:8px}.vr-center-head:before,.vr-right-head:before{display:none}.vr-mini-btn,.vr-edge-del,.vr-node-del{display:inline-flex;align-items:center;justify-content:center;padding:0;cursor:pointer}.vr-mini-btn{width:28px;height:28px;overflow:hidden;border-radius:var(--%NS%dt-radius-xs);border:1px solid var(--%NS%dt-border);background:var(--%NS%dt-surface-2);color:var(--%NS%dt-text);cursor:pointer}.vr-mini-btn.active{border-color:var(--%NS%dt-accent);background:var(--%NS%dt-accent-soft);color:var(--%NS%dt-accent-text)}.vr-mini-btn mat-icon{font-size:16px;width:16px;height:16px}.vr-zoom-pct{min-width:40px;text-align:center;font-weight:700;color:var(--%NS%dt-text-muted)}.vr-warn-pill.has-warn{border-color:var(--%NS%dt-warning-border);background:var(--%NS%dt-warning-bg);color:var(--%NS%dt-warning)}.vr-canvas-palette,.vr-table-toolbar,.vr-codegen-bar{flex:none;display:flex;align-items:center;flex-wrap:wrap;gap:6px;padding:7px 10px;border-bottom:1px solid var(--%NS%dt-border);background:var(--%NS%dt-surface)}.vr-add-chip,.vr-table-btn,.vr-port,.vr-choice-chip{display:inline-flex;align-items:center;gap:4px;min-height:26px;padding:2px 10px;border-radius:var(--%NS%dt-radius-pill);border:1px solid var(--%NS%dt-border);background:var(--%NS%dt-surface-2);color:var(--%NS%dt-text);font-weight:600;cursor:pointer}.vr-add-chip mat-icon,.vr-table-btn mat-icon{font-size:14px;width:14px;height:14px}.vr-add-chip.quick,.vr-table-btn.quick{border-color:var(--%NS%dt-accent);background:var(--%NS%dt-accent-soft);color:var(--%NS%dt-accent-text);font-weight:700}.vr-add-chip.quick.active,.vr-table-btn.quick.active{background:var(--%NS%dt-accent);color:var(--%NS%dt-surface)}.vr-add-chip.cond:hover,.vr-add-chip:hover,.vr-table-btn.cond:hover,.vr-table-btn:hover{border-color:var(--%NS%dt-accent);background:var(--%NS%dt-accent-soft);color:var(--%NS%dt-accent-text)}.vr-add-chip.grp:hover,.vr-table-btn.grp:hover{border-color:var(--%NS%dt-border-strong);background:var(--%NS%dt-surface-header)}.vr-add-chip.eff:hover,.vr-table-btn.eff:hover{border-color:var(--%NS%dt-warning-border);background:var(--%NS%dt-warning-bg);color:var(--%NS%dt-warning)}.vr-add-chip.tgt:hover,.vr-table-btn.tgt:hover{border-color:var(--%NS%dt-success-border);background:var(--%NS%dt-success-bg);color:var(--%NS%dt-success)}.vr-jump-select{max-width:175px;min-height:26px;border-radius:var(--%NS%dt-radius-pill);background:var(--%NS%dt-surface-2)}.vr-canvas-tip{margin-left:auto;color:var(--%NS%dt-text-muted)}.vr-io-body{padding-top:8px}.vr-field-ctrl{gap:4px;font-weight:600;color:var(--%NS%dt-text-muted)}.vr-wire-alert mat-icon,.vr-inspector-title mat-icon{font-size:16px;width:16px;height:16px}.vr-wire-alert{display:flex;align-items:center;gap:6px;padding:6px 12px;background:var(--%NS%dt-warning-bg);border-bottom:1px solid var(--%NS%dt-warning-border);color:var(--%NS%dt-warning);font-weight:600}.vr-canvas-viewport{position:relative;flex:1 1 0%;min-height:280px;overflow:hidden;cursor:grab;-webkit-user-select:none;user-select:none;touch-action:none;background-color:var(--%NS%dt-surface-2);background-image:radial-gradient(var(--%NS%dt-border-strong) 1px,transparent 1px);background-size:20px 20px}.vr-canvas-viewport:active{cursor:grabbing}.vr-canvas-stage{position:relative;transform-origin:0 0;will-change:transform}.vr-svg-layer{position:absolute;inset:0;pointer-events:none;overflow:visible}.vr-wire{fill:none;stroke:var(--%NS%dt-border-strong);stroke-width:2.5px;pointer-events:stroke;cursor:pointer}.vr-wire.active{stroke:var(--%NS%dt-success);stroke-width:3px}.vr-wire.error{stroke:var(--%NS%dt-error);stroke-dasharray:5 3}.vr-wire.muted{stroke:var(--%NS%dt-border-strong);stroke-dasharray:4 4;opacity:.45}.vr-wire.chain-hit{stroke:var(--%NS%dt-accent);stroke-width:3.5px;opacity:1}.vr-wire.preview{stroke:var(--%NS%dt-accent);stroke-dasharray:6 4;pointer-events:none}.vr-wire:hover{stroke:var(--%NS%dt-error);stroke-width:3.5px}.vr-edge-del,.vr-node-del{width:20px;height:20px;color:var(--%NS%dt-text-muted)}.vr-edge-del mat-icon,.vr-node-del mat-icon{font-size:13px;width:13px;height:13px}.vr-edge-del:hover,.vr-node-del:hover{border-color:var(--%NS%dt-error-border);background:var(--%NS%dt-error-bg);color:var(--%NS%dt-error)}.vr-edge-del{position:absolute;border-radius:var(--%NS%dt-radius-pill);border:1px solid var(--%NS%dt-border-strong);background:var(--%NS%dt-surface);opacity:.8}.vr-edge-del:hover{opacity:1}.vr-node-del{border:0;border-radius:var(--%NS%dt-radius-xs);background:transparent}.vr-node{position:absolute;border-radius:var(--%NS%dt-radius-md);border:1px solid var(--%NS%dt-border-strong);background:var(--%NS%dt-surface);color:var(--%NS%dt-text);box-shadow:var(--%NS%dt-shadow-card);cursor:grab}.vr-node.kind-condition{border-left:4px solid var(--%NS%dt-accent)}.vr-node.kind-group{border-left:4px solid var(--%NS%dt-diagram-uq-fg)}.vr-node.kind-effect{border-left:4px solid var(--%NS%dt-warning)}.vr-node.kind-target{border-left:4px solid var(--%NS%dt-success)}.vr-node:active{cursor:grabbing}.vr-node.selected{border-color:var(--%NS%dt-accent);box-shadow:0 0 0 2px var(--%NS%dt-focus-ring)}.vr-node.chain-hit{border-color:var(--%NS%dt-accent-border);box-shadow:0 0 0 1px var(--%NS%dt-accent)}.vr-node.state-true{border-top:3px solid var(--%NS%dt-success)}.vr-node.state-false{border-top:3px solid var(--%NS%dt-border-strong)}.vr-node.state-error{border-top:3px solid var(--%NS%dt-error)}.vr-node.state-muted{opacity:.58;border-style:dashed}.vr-node.wire-ready{border-color:var(--%NS%dt-accent)}.vr-node-head,.vr-node-sub-row,.vr-node-ports,.vr-inspector-title,.vr-diag-head{display:flex;align-items:center;gap:6px}.vr-node-head{gap:5px;padding:7px 8px;background:var(--%NS%dt-surface-header);border-bottom:1px solid var(--%NS%dt-border);border-radius:var(--%NS%dt-radius-md) var(--%NS%dt-radius-md) 0 0}.vr-node-ico{font-size:15px;width:15px;height:15px;color:var(--%NS%dt-accent-text);flex:none}.vr-node-title,.vr-node-sub{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.vr-node-title{font-weight:700}.vr-state-badge,.vr-live-pill,.vr-chip,.vr-diag-badge{display:inline-flex;align-items:center;padding:1px 7px;border-radius:var(--%NS%dt-radius-pill);font-weight:700;border:1px solid var(--%NS%dt-border);background:var(--%NS%dt-surface-2);color:var(--%NS%dt-text-muted);flex:none}.vr-state-badge.true,.vr-live-pill.on{border-color:var(--%NS%dt-success-border);background:var(--%NS%dt-success-bg);color:var(--%NS%dt-success)}.vr-live-pill.err{border-color:var(--%NS%dt-error-border);background:var(--%NS%dt-error-bg);color:var(--%NS%dt-error)}.vr-state-badge.muted{border-style:dashed;background:var(--%NS%dt-surface)}.vr-port{gap:5px;padding:2px 8px}.vr-port.ready,.vr-port.wiring{border-color:var(--%NS%dt-accent);background:var(--%NS%dt-accent-soft);color:var(--%NS%dt-accent-text)}.vr-port-dot{width:8px;height:8px;border-radius:var(--%NS%dt-radius-pill);background:var(--%NS%dt-accent)}.vr-codegen-pane{flex:1;min-height:0;display:flex;flex-direction:column}.vr-codegen-editor{flex:1;min-height:280px;overflow:hidden;padding:8px 10px;box-sizing:border-box}.vr-right-body{flex:1;min-height:0;overflow-y:auto;padding:var(--%NS%dt-space-3);display:flex;flex-direction:column;gap:12px}.vr-inspector-title{font-size:var(--%NS%dt-font-sm);font-weight:700}.vr-inspector-title mat-icon{color:var(--%NS%dt-accent-text)}.vr-quick-target-row select{flex:1;min-width:0}.vr-node-sub-row{justify-content:space-between;padding:6px 8px 2px 9px}.vr-node-sub{font-family:var(--%NS%dt-code-font);color:var(--%NS%dt-text-muted)}.vr-node-prio-chip{flex:none;padding:1px 6px;border-radius:var(--%NS%dt-radius-pill);border:1px solid var(--%NS%dt-border);background:var(--%NS%dt-surface-2);color:var(--%NS%dt-text-muted);font-family:var(--%NS%dt-code-font);font-weight:700;cursor:pointer}.vr-node-prio-chip.muted{text-decoration:line-through;border-style:dashed}.vr-node-prio-chip:hover{border-color:var(--%NS%dt-accent);color:var(--%NS%dt-accent-text)}.vr-node-ports{justify-content:space-between;padding:6px 8px 8px;gap:8px}.vr-kind-pill,.vr-muted-note,.vr-muted-meta,.vr-q-word{color:var(--%NS%dt-text-muted)}.vr-kind-pill,.vr-q-word{font-weight:600}.vr-choice-chip{background:var(--%NS%dt-surface)}.vr-choice-chip.active{border-color:var(--%NS%dt-accent);background:var(--%NS%dt-accent-soft);color:var(--%NS%dt-accent-text)}.vr-check-row{display:inline-flex;align-items:center;gap:8px;cursor:pointer}
`],encapsulation:2})};export{ki as ValidationRulesTool};