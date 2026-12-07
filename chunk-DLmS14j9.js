function y(e,n=!1){return`${n?`N`:``}'${e.replace(/'/g,`''`)}'`}function A(e,n){let l=e.trim();return n===`mysql`?`\`${l.replace(/`/g,"``")}\``:n===`tsql`?`[${l.replace(/\]/g,`]]`)}]`:`"${l.replace(/"/g,`""`)}"`}function T(e,n){return e==null?`NULL`:typeof e==`boolean`?n===`tsql`||n===`sqlite`?e?`1`:`0`:e?`TRUE`:`FALSE`:typeof e==`number`?Number.isFinite(e)?String(e):`NULL`:y(typeof e==`object`?JSON.stringify(e):String(e))}function O(e){let n=e.trim();if(!n)return[];if(n.startsWith(`[`)&&n.endsWith(`]`))try{let l=JSON.parse(n);if(Array.isArray(l))return l.map(a=>a==null?``:String(a)).filter(Boolean)}catch{}return n.split(/[\r\n,;\t]+/).map(l=>l.trim().replace(/^(['"`])(.*)\1$/,`$2`).trim()).filter(Boolean)}function x(e,n){let l=O(e);if(!l.length)return{sql:``,totalParsed:0,uniqueCount:0,duplicatesRemoved:0,chunkCount:0};let a=n.deduplicate?Array.from(new Set(l)):l,t=l.length-a.length,i=n.valueMode===`number`||n.valueMode===`auto`&&a.every(o=>/^-?(0|[1-9]\d*)(\.\d+)?$/.test(o)),r=n.unicodePrefix===!0,d=a.map(o=>{if(n.valueMode===`number`){let f=Number(o);if(!Number.isFinite(f))throw new Error(`"${o}" is not a valid number (switch Value Type to Text or Auto)`);return String(f)}return i?o:y(o,r)});if(n.outputMode===`values`){let o=d.map(h=>`(${h})`),f=n.valuesAlias?.trim()??``,m=n.columnName?.trim()??``,p=f?f.includes(`(`)||!m?f:`${f}(${m})`:``;return{sql:p?n.multiline?`(
  VALUES
    ${o.join(`,
    `)}
) AS ${p}`:`(VALUES ${o.join(`, `)}) AS ${p}`:n.multiline?`VALUES
  ${o.join(`,
  `)}`:`VALUES ${o.join(`, `)}`,totalParsed:l.length,uniqueCount:a.length,duplicatesRemoved:t,chunkCount:1}}let E=n.outputMode===`not-in`?`NOT IN`:`IN`,c=n.columnName?.trim(),u=n.chunkSize&&n.chunkSize>0?n.chunkSize:0;if(u>0&&d.length>u){let o=[];for(let m=0;m<d.length;m+=u){let p=d.slice(m,m+u),S=n.multiline?`
  ${p.join(`,
  `)}
`:p.join(`, `),h=`${c?`${c} `:``}${E} (${S})`;o.push(h)}let f=n.outputMode===`not-in`?`
AND `:`
OR `;return{sql:`(
  ${o.join(f).replace(/\n/g,`
  `)}
)`,totalParsed:l.length,uniqueCount:a.length,duplicatesRemoved:t,chunkCount:o.length}}let s=n.multiline?`
  ${d.join(`,
  `)}
`:d.join(`, `);return{sql:`${c?`${c} `:``}${E} (${s})`,totalParsed:l.length,uniqueCount:a.length,duplicatesRemoved:t,chunkCount:1}}function C(e){return e.replace(/([a-z0-9])([A-Z])/g,`$1_$2`).replace(/[\s-]+/g,`_`).toLowerCase()}var j=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;var q=/^\d{4}-\d{2}-\d{2}([ T]\d{2}:\d{2}:\d{2}(\.\d+)?(Z|[+-]\d{2}:?\d{2})?)?$/;function R(e,n){let l=e.filter(a=>a!=null);if(!l.length)return`TEXT`;if(l.every(a=>typeof a==`boolean`))return n===`tsql`?`BIT`:n===`mysql`?`TINYINT(1)`:n===`sqlite`?`INTEGER`:`BOOLEAN`;if(l.every(a=>typeof a==`number`&&Number.isFinite(a))){if(l.every(t=>Number.isInteger(t))){let t=l.every(i=>i>=-2147483648&&i<=2147483647);return n===`sqlite`?`INTEGER`:t?`INT`:`BIGINT`}return n===`postgres`?`DOUBLE PRECISION`:n===`sqlite`?`REAL`:`DECIMAL(18, 4)`}if(l.some(a=>typeof a==`object`))return n===`postgres`?`JSONB`:n===`mysql`?`JSON`:n===`tsql`?`NVARCHAR(MAX)`:`TEXT`;if(l.every(a=>typeof a==`string`)){let a=l;if(a.every(r=>j.test(r)))return n===`postgres`?`UUID`:n===`tsql`?`UNIQUEIDENTIFIER`:`CHAR(36)`;if(a.every(r=>q.test(r)))return n===`postgres`?`TIMESTAMPTZ`:n===`tsql`?`DATETIME2`:n===`mysql`?`DATETIME`:`TEXT`;let t=Math.max(...a.map(r=>r.length));if(t>255)return n===`tsql`?`NVARCHAR(MAX)`:`TEXT`;let i=t<=50?100:255;return n===`tsql`?`NVARCHAR(${i})`:n===`sqlite`?`TEXT`:`VARCHAR(${i})`}return`TEXT`}function U(e,n){let l=JSON.parse(e),t=(Array.isArray(l)?l:[l]).filter(o=>o!==null&&typeof o==`object`&&!Array.isArray(o));if(!t.length)throw new Error(`JSON must be an object or non-empty array of objects`);let i=/* @__PURE__ */ new Set;for(let o of t)for(let f of Object.keys(o))i.add(f);let r=Array.from(i);if(!r.length)throw new Error(`Objects have no columns to generate SQL from`);let d=n.tableName.trim()||`my_table`,E=A(d,n.dialect),c=r.map(o=>n.snakeCaseColumns?C(o):o),u=c.map(o=>A(o,n.dialect)),s=[];if(n.mode===`ddl`||n.mode===`both`){let o=r.map((f,m)=>{let p=t.map($=>$[f]),S=p.some($=>$==null),h=R(p,n.dialect);return`  ${u[m]} ${h}${S?``:` NOT NULL`}`});if(n.ifNotExists)if(n.dialect===`tsql`){let f=d.replace(/'/g,`''`);s.push(`IF OBJECT_ID(N'${f}', N'U') IS NULL
CREATE TABLE ${E} (
${o.join(`,
`)}
);`)}else s.push(`CREATE TABLE IF NOT EXISTS ${E} (
${o.join(`,
`)}
);`);else s.push(`CREATE TABLE ${E} (
${o.join(`,
`)}
);`)}if(n.mode===`insert`||n.mode===`both`)if(n.batchInsert){let o=t.map(f=>`  (${r.map(m=>T(f[m],n.dialect)).join(`, `)})`);s.push(`INSERT INTO ${E} (${u.join(`, `)})
VALUES
${o.join(`,
`)};`)}else{let o=t.map(f=>{let m=r.map(p=>T(f[p],n.dialect)).join(`, `);return`INSERT INTO ${E} (${u.join(`, `)}) VALUES (${m});`});s.push(o.join(`
`))}let g=()=>{let o=n.whereKey?.trim();if(!o)return{rawKey:r[0],sqlCol:c[0]};let f=r.indexOf(o);if(f!==-1)return{rawKey:r[f],sqlCol:c[f]};let m=c.indexOf(o);return m!==-1?{rawKey:r[m],sqlCol:c[m]}:{rawKey:o,sqlCol:n.snakeCaseColumns?C(o):o}};if(n.mode===`update`){let{rawKey:o,sqlCol:f}=g(),m=A(f,n.dialect),p=r.map((h,$)=>({rawCol:h,sqlCol:c[$]})).filter(h=>h.rawCol!==o);if(!p.length)throw new Error(`Need at least one non-key column to generate UPDATE statements`);let S=t.map(h=>{let $=p.map(I=>`${A(I.sqlCol,n.dialect)} = ${T(h[I.rawCol],n.dialect)}`).join(`, `),N=T(h[o],n.dialect),b=h[o]===null||h[o]===void 0?`${m} IS NULL`:`${m} = ${N}`;return`UPDATE ${E} SET ${$} WHERE ${b};`});s.push(S.join(`
`))}if(n.mode===`upsert`){let{rawKey:o,sqlCol:f}=g(),m=A(f,n.dialect),p=r.map((S,h)=>({rawCol:S,sqlCol:c[h],quoted:u[h]})).filter(S=>S.rawCol!==o);if(n.dialect===`tsql`){let S=t.map(N=>`    (${r.map(b=>T(N[b],n.dialect)).join(`, `)})`),h=p.length?`
WHEN MATCHED THEN
  UPDATE SET ${p.map(N=>`target.${N.quoted} = source.${N.quoted}`).join(`, `)}`:``,$=`
WHEN NOT MATCHED THEN
  INSERT (${u.join(`, `)})
  VALUES (${u.map(N=>`source.${N}`).join(`, `)});`;s.push(`MERGE INTO ${E} AS target
USING (
  VALUES
${S.join(`,
`)}
) AS source (${u.join(`, `)})
ON target.${m} = source.${m}${h}${$}`)}else{let S=n.batchInsert?`VALUES
${t.map($=>`  (${r.map(N=>T($[N],n.dialect)).join(`, `)})`).join(`,
`)}`:``,h=$=>{let N=$.length>1?S:`VALUES (${r.map(I=>T($[0][I],n.dialect)).join(`, `)})`;if(n.dialect===`mysql`){let I=(p.length?p:[{quoted:m}]).map(w=>`${w.quoted} = VALUES(${w.quoted})`).join(`, `);return`INSERT INTO ${E} (${u.join(`, `)})
${N}
ON DUPLICATE KEY UPDATE
  ${I};`}let b=p.length?`DO UPDATE SET
  ${p.map(I=>`${I.quoted} = EXCLUDED.${I.quoted}`).join(`, `)}`:`DO NOTHING`;return`INSERT INTO ${E} (${u.join(`, `)})
${N}
ON CONFLICT (${m}) ${b};`};n.batchInsert?s.push(h(t)):s.push(t.map($=>h([$])).join(`

`))}}if(n.mode===`delete`){let{rawKey:o,sqlCol:f}=g(),m=A(f,n.dialect);if(n.batchInsert&&t.length>1){let p=t.map($=>$[o]).filter($=>$!=null).map($=>T($,n.dialect)),S=t.some($=>$[o]===null||$[o]===void 0),h=[];p.length&&h.push(`${m} IN (${p.join(`, `)})`),S&&h.push(`${m} IS NULL`),s.push(`DELETE FROM ${E} WHERE ${h.join(` OR `)};`)}else{let p=t.map(S=>{let h=T(S[o],n.dialect),$=S[o]===null||S[o]===void 0?`${m} IS NULL`:`${m} = ${h}`;return`DELETE FROM ${E} WHERE ${$};`});s.push(p.join(`
`))}}return s.join(`

`)}function k(e){let n=[],l=/* @__PURE__ */ new Set,a=0;for(let t=0;t<e.length;t++){let i=e[t];if(i===`-`&&e[t+1]===`-`){let r=e.indexOf(`
`,t);t=r===-1?e.length:r;continue}if(i===`/`&&e[t+1]===`*`){let r=e.indexOf(`*/`,t+2);t=r===-1?e.length:r+1;continue}if(i===`'`||i===`"`||i==="`"){let r=i;for(t++;t<e.length;){if(e[t]===r&&e[t+1]===r){t+=2;continue}if(e[t]===r)break;t++}continue}if(i===`?`&&e[t+1]!==`?`){a++;let r=String(a);l.has(r)||(l.add(r),n.push(r));continue}if((i===`@`||i===`$`||i===`:`&&e[t+1]!==`:`)&&/[A-Za-z0-9_]/.test(e[t+1]??``)){let r=t+1;for(;r<e.length&&/[A-Za-z0-9_]/.test(e[r]);)r++;let d=e.slice(t,r);l.has(d)||(l.add(d),n.push(d)),t=r-1}}return n}function L(e){let n=e.trim();if(!n)return{named:{},positional:[]};if(n.startsWith(`{`)||n.startsWith(`[`)){let t=JSON.parse(n);if(Array.isArray(t)){let i={};return t.forEach((r,d)=>{i[String(d+1)]=r,i[`$${d+1}`]=r}),{named:i,positional:t}}if(t&&typeof t==`object`){let i={};for(let[r,d]of Object.entries(t))i[r]=d,!r.startsWith(`@`)&&!r.startsWith(`:`)&&!r.startsWith(`$`)?(i[`@${r}`]=d,i[`:${r}`]=d,i[`$${r}`]=d):i[r.slice(1)]=d;return{named:i,positional:Object.values(t)}}}let l={},a=[];for(let t of n.split(/\r?\n/)){let i=t.trim();if(!i||i.startsWith(`#`)||i.startsWith(`--`))continue;let r=i.indexOf(`=`),d=i.indexOf(`:`),E=r!==-1?r:d;if(E===-1)continue;let c=i.slice(0,E).trim(),u=i.slice(E+1).trim().replace(/,$/,``),s=u;u===`null`||u===`NULL`?s=null:u===`true`||u===`TRUE`?s=!0:u===`false`||u===`FALSE`?s=!1:/^-?(0|[1-9]\d*)(\.\d+)?$/.test(u)?s=Number(u):(u.startsWith(`"`)&&u.endsWith(`"`)||u.startsWith(`'`)&&u.endsWith(`'`))&&(s=u.slice(1,-1)),l[c]=s;let g=c.replace(/^[@:$]/,``);l[g]=s,l[`@${g}`]=s,l[`:${g}`]=s,l[`$${g}`]=s,a.push(s)}return{named:l,positional:a}}function D(e,n,l=`postgres`){let{named:a,positional:t}=L(n),i=``,r=0,d=0,E=/* @__PURE__ */ new Set;for(let c=0;c<e.length;c++){let u=e[c];if(u===`-`&&e[c+1]===`-`){let s=e.indexOf(`
`,c);s===-1&&(s=e.length),i+=e.slice(c,s),c=s-1;continue}if(u===`/`&&e[c+1]===`*`){let s=e.indexOf(`*/`,c+2);s=s===-1?e.length:s+2,i+=e.slice(c,s),c=s-1;continue}if(u===`'`||u===`"`||u==="`"){let s=u,g=c+1;for(;g<e.length;){if(e[g]===s&&e[g+1]===s){g+=2;continue}if(e[g]===s){g++;break}g++}i+=e.slice(c,g),c=g-1;continue}if(u===`?`&&e[c+1]!==`?`){let s=String(r+1);r<t.length?(i+=T(t[r],l),d++):Object.hasOwn(a,s)?(i+=T(a[s],l),d++):(i+=`?`,E.add(`? (#${r+1})`)),r++;continue}if((u===`@`||u===`$`||u===`:`&&e[c+1]!==`:`)&&/[A-Za-z0-9_]/.test(e[c+1]??``)){let s=c+1;for(;s<e.length&&/[A-Za-z0-9_]/.test(e[s]);)s++;let g=e.slice(c,s),o=g.slice(1);if(Object.hasOwn(a,g))i+=T(a[g],l),d++;else if(Object.hasOwn(a,o))i+=T(a[o],l),d++;else if(u===`$`&&/^\d+$/.test(o)){let f=Number(o)-1;f>=0&&f<t.length?(i+=T(t[f],l),d++):(i+=g,E.add(g))}else i+=g,E.add(g);c=s-1;continue}i+=u}return{boundSql:i,boundCount:d,missing:Array.from(E)}}export{x as a,k as i,L as n,U as r,D as t};