import{t as E$1}from"./chunk-BYWcM_xj.js";import{a as se$1}from"./chunk-BPkBqRbv.js";import{d as st}from"./chunk-DLEnM0SB.js";import{n as k}from"./chunk-DEdeyUi3.js";import{n as v,t as O}from"./chunk-D4h8co-S.js";import{Cn as k$1,wn as l}from"./main-OJUMCTUD.js";var W={breaking:0,warn:1,safe:2,info:3};function f(e){return typeof e==`object`&&e!==null&&!Array.isArray(e)}function J(e){let n=e.trim();if(!n)return{ok:!1,error:`Input is empty.`};try{return{ok:!0,value:JSON.parse(n)}}catch{try{let t=E$1(n);return{ok:!0,value:JSON.parse(t)}}catch(t){return{ok:!1,error:t instanceof Error?t.message:`Unable to parse input as JSON or YAML.`}}}}function Q(e){return/\bCREATE\s+(?:TABLE|UNIQUE\s+INDEX|INDEX|VIEW|SCHEMA)\b|\bALTER\s+TABLE\b/i.test(e)}function X(e){return f(e)?(typeof e.openapi==`string`||typeof e.swagger==`string`)&&(f(e.paths)||f(e.components)):!1}function Z(e){return f(e)?!!(typeof e.$schema==`string`||f(e.properties)||f(e.$defs)||f(e.definitions)||Array.isArray(e.allOf)||Array.isArray(e.oneOf)||Array.isArray(e.anyOf)||typeof e.type==`string`&&[`object`,`array`,`string`,`number`,`integer`,`boolean`].includes(e.type)&&(`required`in e||`items`in e||`enum`in e||`additionalProperties`in e)):!1}function le(e,n){let t=e.trim(),s=n.trim(),r=J(t),o=J(s);return r.ok&&X(r.value)||o.ok&&X(o.value)?`openapi`:r.ok&&Z(r.value)||o.ok&&Z(o.value)?`json-schema`:Q(t)||Q(s)?`sql-ddl`:r.ok||o.ok?`json-sample`:`json-schema`}function ae(e,n,t=/* @__PURE__ */ new Set){if(!n.startsWith(`#/`)||t.has(n))return;t.add(n);let s=n.slice(2).split(`/`).map(o=>o.replace(/~1/g,`/`).replace(/~0/g,`~`)),r=e;for(let o of s){if(!f(r))return;r=r[o]}if(f(r)&&typeof r.$ref==`string`){let o=ae(e,r.$ref,t);if(f(o))return l(k$1(k$1({},o),r),{$ref:void 0})}return r}function q(e,n,t=0){if(t>8||!f(e))return{};let s=k$1({},e);if(typeof e.$ref==`string`){let r=ae(n,e.$ref);f(r)&&(s=k$1(k$1({},q(r,n,t+1)),e),delete s.$ref)}if(Array.isArray(s.allOf)&&s.allOf.length>0){let r=f(s.properties)?k$1({},s.properties):{},o=new Set(Array.isArray(s.required)?s.required.map(String):[]),l=s.type;for(let c of s.allOf){let a=q(c,n,t+1);if(f(a.properties)&&Object.assign(r,a.properties),Array.isArray(a.required))for(let u of a.required)o.add(String(u));!l&&a.type&&(l=a.type)}Object.keys(r).length>0&&(s.properties=r),o.size>0&&(s.required=Array.from(o)),l&&!s.type&&(s.type=l)}return s}function x(e,n){let t=/* @__PURE__ */ new Set,s=e.nullable===!0,r=e.type;if(typeof r==`string`)r===`null`?s=!0:t.add(r);else if(Array.isArray(r))for(let o of r)o===`null`?s=!0:typeof o==`string`&&t.add(o);for(let o of[`oneOf`,`anyOf`]){let l=e[o];if(Array.isArray(l))for(let c of l){let u=x(q(c,n),n);for(let m of u.types)t.add(m);u.nullable&&(s=!0)}}return t.size===0&&(f(e.properties)?t.add(`object`):e.items&&t.add(`array`)),{types:Array.from(t).sort(),nullable:s}}function ee(e){let n=e.types.length>0?e.types.join(` | `):`any`;return e.nullable?`${n} | null`:n}function de(e,n){return e.length===1&&n.length===1&&e[0]===`integer`&&n[0]===`number`?!0:e.length>0&&n.length>e.length&&e.every(t=>n.includes(t))}function ue(e,n){return e.length===1&&n.length===1&&e[0]===`number`&&n[0]===`integer`?!0:n.length>0&&e.length>n.length&&n.every(t=>e.includes(t))}function E(e,n,t,s,r,o,l,c=0){if(c>12)return;let a=q(e,t),u=q(n,s),m=o===`request`?`request`:o===`response`?`response`:`property`,b=x(a,t),O=x(u,s),k=ee(b),w=ee(O);if(b.types.join(`,`)!==O.types.join(`,`)){let p=de(b.types,O.types),d=ue(b.types,O.types),v=`breaking`,A=`Type changed (${k} -> ${w})`,L=`Keep ${k} or support a versioned transition field.`;o===`request`&&p?(v=`safe`,A=`Accepted input type widened (${k} -> ${w})`,L=`No action needed for existing callers.`):o===`response`&&p?(v=`breaking`,A=`Response type widened (${k} -> ${w})`,L=`Consumers expecting strict types may fail deserialization.`):d&&(v=o===`response`?`warn`:`breaking`,A=`Type narrowed (${k} -> ${w})`),l.push({id:`type-${r}-${l.length}`,severity:v,scope:m,path:r,title:A,detail:`Schema type at ${r} changed from "${k}" to "${w}".`,before:k,after:w,remediation:L})}if(b.nullable!==O.nullable){let p=!b.nullable&&O.nullable,d=o===`request`?p?`safe`:`breaking`:p?`breaking`:`safe`;l.push({id:`null-${r}-${l.length}`,severity:d,scope:m,path:r,title:p?`Field became nullable`:`Field became non-nullable`,detail:p?`${r} can now be null in v2.`:`${r} no longer permits null in v2.`,before:b.nullable?`nullable`:`non-null`,after:O.nullable?`nullable`:`non-null`,remediation:d===`breaking`?p?`Ensure consumers guard against null values before reading.`:`Provide a non-null default before callers send null.`:void 0})}if(a.format!==u.format&&(a.format||u.format)){let p=u.format&&!a.format?o===`response`?`info`:`breaking`:`warn`;l.push({id:`format-${r}-${l.length}`,severity:p,scope:m,path:r,title:`Format constraint changed`,detail:`Format shifted from "${String(a.format??`none`)}" to "${String(u.format??`none`)}".`,before:String(a.format??`none`),after:String(u.format??`none`)})}a.pattern!==u.pattern&&(a.pattern||u.pattern)&&l.push({id:`pattern-${r}-${l.length}`,severity:u.pattern?`breaking`:`safe`,scope:m,path:r,title:u.pattern?`Regex pattern tightened/changed`:`Regex pattern removed`,detail:`Validation pattern at ${r} changed.`,before:String(a.pattern??`none`),after:String(u.pattern??`none`)});for(let p of[`minLength`,`minimum`,`minItems`]){let d=typeof a[p]==`number`?a[p]:void 0,v=typeof u[p]==`number`?u[p]:void 0;if(d!==v&&(d!==void 0||v!==void 0)){let A=v!==void 0&&(d===void 0||v>d);l.push({id:`min-${p}-${r}-${l.length}`,severity:A?o===`response`?`info`:`breaking`:o===`response`?`warn`:`safe`,scope:m,path:r,title:`${p} ${A?`increased (stricter)`:`relaxed`}`,detail:`${p} at ${r} changed from ${d??`unset`} to ${v??`unset`}.`,before:String(d??`unset`),after:String(v??`unset`)})}}for(let p of[`maxLength`,`maximum`,`maxItems`]){let d=typeof a[p]==`number`?a[p]:void 0,v=typeof u[p]==`number`?u[p]:void 0;if(d!==v&&(d!==void 0||v!==void 0)){let A=v!==void 0&&(d===void 0||v<d);l.push({id:`max-${p}-${r}-${l.length}`,severity:A?`breaking`:`safe`,scope:m,path:r,title:`${p} ${A?`decreased (stricter)`:`increased`}`,detail:`${p} at ${r} changed from ${d??`unset`} to ${v??`unset`}.`,before:String(d??`unset`),after:String(v??`unset`),remediation:A?`Verify existing producers/consumers do not exceed the new cap.`:void 0})}}let g=Array.isArray(a.enum)?a.enum.map(p=>JSON.stringify(p)):[],i=Array.isArray(u.enum)?u.enum.map(p=>JSON.stringify(p)):[];if(g.length>0||i.length>0){let p=g.filter(v=>!i.includes(v)),d=i.filter(v=>!g.includes(v));g.length>0&&i.length===0?l.push({id:`enum-remall-${r}-${l.length}`,severity:o===`request`?`safe`:`warn`,scope:m,path:r,title:`Enum constraint removed`,detail:`${r} is no longer restricted to [${g.join(`, `)}].`,before:g.join(`, `),after:`unconstrained`}):g.length===0&&i.length>0?l.push({id:`enum-addall-${r}-${l.length}`,severity:o===`response`?`info`:`breaking`,scope:m,path:r,title:`Enum constraint introduced`,detail:`${r} now restricts values to [${i.join(`, `)}].`,before:`unconstrained`,after:i.join(`, `)}):(p.length>0&&l.push({id:`enum-del-${r}-${l.length}`,severity:o===`response`?`info`:`breaking`,scope:m,path:r,title:`Enum value(s) removed: ${p.join(`, `)}`,detail:`Removed allowed values from ${r}.`,before:g.join(`, `),after:i.join(`, `),remediation:`Keep legacy enum values mapped during deprecation period.`}),d.length>0&&l.push({id:`enum-add-${r}-${l.length}`,severity:o===`request`?`safe`:`warn`,scope:m,path:r,title:`Enum value(s) added: ${d.join(`, `)}`,detail:`Added enum members to ${r}. Exhaustive client switches may hit default fallback.`,before:g.join(`, `),after:i.join(`, `)}))}let h=f(a.properties)?a.properties:{},$=f(u.properties)?u.properties:{},C=new Set(Array.isArray(a.required)?a.required.map(String):[]),j=new Set(Array.isArray(u.required)?u.required.map(String):[]),S=Array.from(/* @__PURE__ */ new Set([...Object.keys(h),...Object.keys($)])).sort();for(let p of S){let d=`${r}.${p}`,v=p in h,A=p in $;if(v&&!A)l.push({id:`prop-del-${d}-${l.length}`,severity:`breaking`,scope:m,path:d,title:`Property removed: ${p}`,detail:`${d} existed in v1 (${C.has(p)?`required`:`optional`}) and was removed in v2.`,before:C.has(p)?`required`:`optional`,after:`removed`,remediation:`Mark ${p} deprecated in v1 first or continue populating it for backward compatibility.`});else if(!v&&A){let L=j.has(p),R=o===`response`?`safe`:L?`breaking`:`safe`;l.push({id:`prop-add-${d}-${l.length}`,severity:R,scope:m,path:d,title:`Property added: ${p}${L?` (required)`:``}`,detail:L?`New required property ${d} added in v2.`:`New optional property ${d} added in v2.`,before:`absent`,after:L?`required`:`optional`,remediation:R===`breaking`?`Make ${p} optional with a server-side default for v1 clients.`:void 0})}else{let L=C.has(p),R=j.has(p);if(L!==R){let M=!L&&R,H=o===`request`?M?`breaking`:`safe`:o===`response`?M?`safe`:`breaking`:M?`breaking`:`warn`;l.push({id:`req-${d}-${l.length}`,severity:H,scope:m,path:d,title:M?`Property became required: ${p}`:`Property became optional: ${p}`,detail:M?`${d} changed from optional to required.`:`${d} changed from required to optional.`,before:L?`required`:`optional`,after:R?`required`:`optional`,remediation:H===`breaking`?M?`Provide a fallback default for callers omitting ${p}.`:`Ensure downstream consumers null-check ${p}.`:void 0})}E(h[p],$[p],t,s,d,o,l,c+1)}}a.items&&u.items&&E(a.items,u.items,t,s,`${r}[]`,o,l,c+1)}var pe=[`get`,`post`,`put`,`patch`,`delete`,`head`,`options`];function ce(e){return e.replace(/\{[^}]+\}/g,`{}`)}function V(e){let n=/* @__PURE__ */ new Map,t=f(e.paths)?e.paths:{};for(let[s,r]of Object.entries(t))if(f(r))for(let o of pe){let l=r[o];if(!f(l))continue;let c=o.toUpperCase(),a=ce(s);n.set(`${c} ${a}`,{method:c,rawPath:s,normPath:a,operation:l})}return n}function te(e,n){let t=/* @__PURE__ */ new Map,s=Array.isArray(e.parameters)?e.parameters:[];for(let r of s){let o=q(r,n),l=String(o.name??``),c=String(o.in??`query`);l&&t.set(`${c}:${l}`,o)}return t}function F(e,n){let t=q(e.requestBody,n),s=f(t.content)?t.content:{},r=(f(s[`application/json`])?s[`application/json`]:void 0)??Object.values(s).find(f);if(f(r)&&f(r.schema))return r.schema}function ne(e,n){let t=/* @__PURE__ */ new Map,s=f(e.responses)?e.responses:{};for(let[r,o]of Object.entries(s)){let l=q(o,n),c=f(l.content)?l.content:{},a=(f(c[`application/json`])?c[`application/json`]:void 0)??Object.values(c).find(f);t.set(r,f(a)&&f(a.schema)?a.schema:void 0)}return t}function me(e,n,t){let s=V(e),r=V(n),o=Array.from(/* @__PURE__ */ new Set([...s.keys(),...r.keys()])).sort();for(let a of o){let u=s.get(a),m=r.get(a);if(u&&!m){t.push({id:`ep-del-${a}-${t.length}`,severity:`breaking`,scope:`endpoint`,path:`${u.method} ${u.rawPath}`,title:`Endpoint removed: ${u.method} ${u.rawPath}`,detail:`Operation ${u.method} ${u.rawPath} is missing in v2.`,before:`present`,after:`removed`,remediation:`Preserve a compatibility route or return 301/410 sunset headers first.`});continue}if(!u&&m){t.push({id:`ep-add-${a}-${t.length}`,severity:`safe`,scope:`endpoint`,path:`${m.method} ${m.rawPath}`,title:`Endpoint added: ${m.method} ${m.rawPath}`,detail:`New operation ${m.method} ${m.rawPath} introduced in v2.`,before:`absent`,after:`present`});continue}if(!u||!m)continue;let b=`${m.method} ${m.rawPath}`;!u.operation.deprecated&&m.operation.deprecated===!0&&t.push({id:`ep-dep-${a}-${t.length}`,severity:`warn`,scope:`endpoint`,path:b,title:`Endpoint marked deprecated`,detail:`${b} was flagged deprecated in v2.`,before:`active`,after:`deprecated`});let O=te(u.operation,e),k=te(m.operation,n);for(let[i,h]of O.entries()){let $=k.get(i),C=`${b} [${i}]`;if(!$)t.push({id:`param-del-${C}-${t.length}`,severity:`warn`,scope:`parameter`,path:C,title:`Parameter removed: ${String(h.name)}`,detail:`Parameter ${i} was removed in v2.`,before:h.required?`required`:`optional`,after:`removed`});else{let j=!!h.required,S=!!$.required;!j&&S?t.push({id:`param-req-${C}-${t.length}`,severity:`breaking`,scope:`parameter`,path:C,title:`Parameter became required: ${String($.name)}`,detail:`${i} changed from optional to required.`,before:`optional`,after:`required`}):j&&!S&&t.push({id:`param-opt-${C}-${t.length}`,severity:`safe`,scope:`parameter`,path:C,title:`Parameter became optional: ${String($.name)}`,detail:`${i} changed from required to optional.`,before:`required`,after:`optional`}),f(h.schema)&&f($.schema)&&E(h.schema,$.schema,e,n,C,`request`,t)}}for(let[i,h]of k.entries())if(!O.has(i)){let $=!!h.required;t.push({id:`param-add-${b}-${i}-${t.length}`,severity:$?`breaking`:`safe`,scope:`parameter`,path:`${b} [${i}]`,title:`Parameter added: ${String(h.name)}${$?` (required)`:``}`,detail:`New ${$?`required`:`optional`} parameter ${i} added in v2.`,before:`absent`,after:$?`required`:`optional`})}let w=F(u.operation,e),y=F(m.operation,n);if(w&&y)E(w,y,e,n,`${b} requestBody`,`request`,t);else if(!w&&y){let i=q(m.operation.requestBody,n);t.push({id:`rb-add-${b}-${t.length}`,severity:i.required===!0?`breaking`:`warn`,scope:`request`,path:`${b} requestBody`,title:`Request body added`,detail:`v2 expects a requestBody payload${i.required===!0?` (required)`:``}.`})}else w&&!y&&t.push({id:`rb-del-${b}-${t.length}`,severity:`breaking`,scope:`request`,path:`${b} requestBody`,title:`Request body removed`,detail:`v2 dropped the v1 requestBody definition.`});let N=ne(u.operation,e),g=ne(m.operation,n);for(let[i,h]of N.entries()){if(!g.has(i)){t.push({id:`resp-del-${b}-${i}-${t.length}`,severity:i.startsWith(`2`)?`breaking`:`info`,scope:`response`,path:`${b} [${i}]`,title:`Response status ${i} removed`,detail:`Response code ${i} removed in v2.`,before:i,after:`removed`});continue}let $=g.get(i);h&&$&&E(h,$,e,n,`${b} [${i}]`,`response`,t)}for(let i of g.keys())N.has(i)||t.push({id:`resp-add-${b}-${i}-${t.length}`,severity:i.startsWith(`2`)?`safe`:`info`,scope:`response`,path:`${b} [${i}]`,title:`Response status ${i} added`,detail:`New response status ${i} documented in v2.`})}let l=f(e.components)&&f(e.components.schemas)?Object.keys(e.components.schemas).length:0,c=f(n.components)&&f(n.components.schemas)?Object.keys(n.components.schemas).length:0;return{v1Summary:`${s.size} endpoint(s), ${l} component schema(s)`,v2Summary:`${r.size} endpoint(s), ${c} component schema(s)`}}function re(e){return(e.schema?`${e.schema}.${e.name}`:e.name).toLowerCase()}function oe(e){if(!e)return;let n=Number(e.split(`,`)[0].trim());return Number.isFinite(n)?n:void 0}function K(e){let n=e.trim().toUpperCase();return[`INT`,`INTEGER`,`INT4`,`SMALLINT`,`TINYINT`].includes(n)?`INT`:[`BIGINT`,`INT8`].includes(n)?`BIGINT`:[`VARCHAR`,`NVARCHAR`,`TEXT`,`CHAR`,`NCHAR`,`CHARACTER VARYING`].includes(n)?`STRING`:[`DECIMAL`,`NUMERIC`,`FLOAT`,`REAL`,`DOUBLE`,`DOUBLE PRECISION`,`MONEY`].includes(n)?`DECIMAL`:[`BIT`,`BOOLEAN`,`BOOL`].includes(n)?`BOOL`:[`DATETIME`,`DATETIME2`,`TIMESTAMP`,`TIMESTAMPTZ`,`DATE`].includes(n)?`DATETIME`:[`UUID`,`UNIQUEIDENTIFIER`].includes(n)?`UUID`:n}function I(e){let n=e.nullable&&!e.primaryKey?`NULL`:`NOT NULL`;return`${e.type}${e.length?`(${e.length})`:``} ${n}`}function fe(e,n,t){let s=new Map(e.tables.map(c=>[re(c),c])),r=new Map(n.tables.map(c=>[re(c),c]));for(let[c,a]of s.entries()){let u=r.get(c),m=a.schema?`${a.schema}.${a.name}`:a.name;if(!u){t.push({id:`tbl-del-${c}-${t.length}`,severity:`breaking`,scope:`table`,path:m,title:`Table dropped: ${m}`,detail:`Table ${m} (${a.columns.length} columns) removed in v2.`,before:`${a.columns.length} columns`,after:`dropped`,remediation:`Provide a compatibility view or archive data before executing DROP TABLE.`});continue}let b=new Map(a.columns.map(y=>[y.name.toLowerCase(),y])),O=new Map(u.columns.map(y=>[y.name.toLowerCase(),y]));for(let[y,N]of b.entries()){let g=O.get(y),i=`${m}.${N.name}`;if(!g){t.push({id:`col-del-${i}-${t.length}`,severity:`breaking`,scope:`column`,path:i,title:`Column dropped: ${i}`,detail:`Column ${N.name} (${I(N)}) removed in v2.`,before:I(N),after:`dropped`,remediation:`Stop reading/writing this column in application code before deploying the DROP COLUMN migration.`});continue}let h=K(N.type),$=K(g.type),C=oe(N.length),j=oe(g.length);if(h!==$){let d=h===`INT`&&$===`BIGINT`;t.push({id:`col-type-${i}-${t.length}`,severity:d?`warn`:`breaking`,scope:`column`,path:i,title:`Column type changed: ${N.type} -> ${g.type}`,detail:`${i} type family changed from ${N.type} to ${g.type}.`,before:I(N),after:I(g),remediation:d?`Verify downstream ORM mappings accommodate 64-bit integers.`:`Backfill with explicit CAST/USING expression or migrate via shadow column.`})}else if(C!==void 0&&j!==void 0&&C!==j){let d=j<C;t.push({id:`col-len-${i}-${t.length}`,severity:d?`breaking`:`safe`,scope:`column`,path:i,title:d?`Column length narrowed (${C} -> ${j})`:`Column length widened (${C} -> ${j})`,detail:`${i} length updated from (${C}) to (${j}).`,before:I(N),after:I(g),remediation:d?`Truncate or reject oversized existing rows before shrinking column width.`:void 0})}let S=N.nullable&&!N.primaryKey,p=g.nullable&&!g.primaryKey;if(S!==p){let d=S&&!p;t.push({id:`col-null-${i}-${t.length}`,severity:d?`breaking`:`warn`,scope:`constraint`,path:i,title:d?`Nullability tightened (NULL -> NOT NULL)`:`Nullability relaxed (NOT NULL -> NULL)`,detail:d?`${i} became NOT NULL${g.defaultValue?` (default: ${g.defaultValue})`:` without DEFAULT`}.`:`${i} became nullable; readers expecting non-null values should guard against NULL.`,before:S?`NULL`:`NOT NULL`,after:p?`NULL`:`NOT NULL`,remediation:d?`Backfill existing NULL rows before applying NOT NULL.`:`Update DTOs and projections to mark this property nullable.`})}N.unique!==g.unique&&t.push({id:`col-uq-${i}-${t.length}`,severity:g.unique?`warn`:`info`,scope:`constraint`,path:i,title:g.unique?`UNIQUE constraint added`:`UNIQUE constraint dropped`,detail:g.unique?`${i} now enforces uniqueness; duplicate legacy data will fail migration.`:`${i} no longer enforces uniqueness.`})}for(let[y,N]of O.entries())if(!b.has(y)){let g=`${m}.${N.name}`,i=!N.nullable||N.primaryKey,h=!!N.defaultValue,$=i&&!h?`breaking`:i?`warn`:`safe`;t.push({id:`col-add-${g}-${t.length}`,severity:$,scope:`column`,path:g,title:`Column added: ${g} (${I(N)})`,detail:$===`breaking`?`New NOT NULL column ${g} added without DEFAULT; older inserts and non-empty tables will fail.`:`New column ${g} added (${h?`default ${N.defaultValue}`:`nullable`}).`,before:`absent`,after:I(N),remediation:$===`breaking`?`Add a DEFAULT constraint or deploy as NULLable first, backfill, then alter to NOT NULL.`:void 0})}let k=new Set(a.indexes.map(y=>y.columns.join(`,`).toLowerCase())),w=new Set(u.indexes.map(y=>y.columns.join(`,`).toLowerCase()));for(let y of a.indexes)w.has(y.columns.join(`,`).toLowerCase())||t.push({id:`idx-del-${m}-${y.name}-${t.length}`,severity:`warn`,scope:`index`,path:`${m}.${y.name}`,title:`Index dropped: ${y.name}`,detail:`Index on (${y.columns.join(`, `)}) removed; monitor query latency.`});for(let y of u.indexes)k.has(y.columns.join(`,`).toLowerCase())||t.push({id:`idx-add-${m}-${y.name}-${t.length}`,severity:y.unique?`warn`:`safe`,scope:`index`,path:`${m}.${y.name}`,title:`${y.unique?`Unique index`:`Index`} added: ${y.name}`,detail:`New index on (${y.columns.join(`, `)}) added.`})}for(let[c,a]of r.entries())if(!s.has(c)){let u=a.schema?`${a.schema}.${a.name}`:a.name;t.push({id:`tbl-add-${c}-${t.length}`,severity:`safe`,scope:`table`,path:u,title:`Table added: ${u}`,detail:`New table ${u} (${a.columns.length} columns) added in v2.`,before:`absent`,after:`${a.columns.length} columns`})}let o=new Set(e.relations.map(c=>`${c.fromTableId}->${c.toTableId}:${c.fromColumnId}->${c.toColumnId}`)),l=new Set(n.relations.map(c=>`${c.fromTableId}->${c.toTableId}:${c.fromColumnId}->${c.toColumnId}`));if(e.relations.length!==n.relations.length||o.size!==l.size){let c=n.relations.length-e.relations.length;c!==0&&t.push({id:`fk-delta-${t.length}`,severity:c>0?`warn`:`breaking`,scope:`constraint`,path:`FOREIGN KEYS`,title:c>0?`Added ${c} foreign key relationship(s)`:`Removed ${Math.abs(c)} foreign key relationship(s)`,detail:`Schema relation count changed from ${e.relations.length} to ${n.relations.length}.`,before:`${e.relations.length} FK(s)`,after:`${n.relations.length} FK(s)`})}}function ge(e){return e.breaking>0?`MAJOR`:e.safe>0||e.warn>0?`MINOR`:e.info>0?`PATCH`:`NONE`}function ye(e,n){let s=e.trim().replace(/^v/i,``).match(/^(\d+)\.(\d+)\.(\d+)/);if(!s)return n===`MAJOR`?`2.0.0`:n===`MINOR`?`1.1.0`:`1.0.1`;let r=Number(s[1]),o=Number(s[2]),l=Number(s[3]);return n===`MAJOR`?(r+=1,o=0,l=0):n===`MINOR`?(o+=1,l=0):n===`PATCH`&&(l+=1),`${r}.${o}.${l}`}function P(e,n,t=0){if(t>5)return null;let s=q(e,n);if(Array.isArray(s.enum)&&s.enum.length>0)return s.enum[0];if(`example`in s)return s.example;let{types:r}=x(s,n),o=r[0]??`string`;if(o===`object`){let l={},c=f(s.properties)?s.properties:{};for(let[a,u]of Object.entries(c))l[a]=P(u,n,t+1);return l}return o===`array`?[P(s.items,n,t+1)]:o===`integer`?1:o===`number`?1.5:o===`boolean`?!0:s.format===`date-time`?`2026-01-01T00:00:00Z`:s.format===`uuid`?`00000000-0000-4000-8000-000000000000`:`value`}function ie(e){let n={};for(let t of e.tables){let s={};for(let r of t.columns){let o=K(r.type);s[r.name]=o===`INT`||o===`BIGINT`?1:o===`DECIMAL`?10.5:o===`BOOL`?!0:`sample`}n[t.name]=s}return n}function se(e,n){if(e===`json-sample`)return{payload:n??{},rootName:`ContractPayload`};if(e===`json-schema`){let t=P(n,n),s=f(n)&&typeof n.title==`string`&&n.title.replace(/[^A-Za-z0-9]/g,``)||`ContractModel`;return{payload:f(t)?t:{value:t},rootName:s}}if(e===`openapi`&&f(n)){let t=f(n.components)&&f(n.components.schemas)?n.components.schemas:{},s=Object.keys(t)[0];if(s)return{payload:P(t[s],n),rootName:s.replace(/[^A-Za-z0-9]/g,``)||`ApiContract`};let r=V(n),o=Array.from(r.values())[0];if(o){let l=F(o.operation,n);if(l)return{payload:P(l,n),rootName:`RequestContract`}}return{payload:{},rootName:`ApiContract`}}return{payload:{},rootName:`ContractRecord`}}function be(e,n,t,s,r,o,l,c,a,u){let m=`-- No database DDL differences detected.`;if(e===`sql-ddl`&&s&&r){let d=se$1(s,r,o);m=d.hasChanges?d.alterSql:`-- Schemas are structurally identical (${o}).`}else{let d=l.filter(v=>v.severity===`breaking`);m=[`-- Contract Migration Notes (${c} -> ${a}, ${u})`,`-- Format: ${e.toUpperCase()} (target dialect: ${o.toUpperCase()})`,...d.map(v=>`-- [BREAKING] ${v.path}: ${v.title}`),d.length===0?`-- All contract updates are backward-compatible.`:`-- Review breaking transitions above before running DB migrations.`].join(`
`)}let b=e===`sql-ddl`&&s?{payload:ie(s),rootName:`SchemaContract`}:se(e,n),O$1=e===`sql-ddl`&&r?{payload:ie(r),rootName:`SchemaContract`}:se(e,t),k=O(b.payload,`${b.rootName}V1`),w=O(O$1.payload,`${O$1.rootName}V2`),y=l.filter(d=>d.severity===`breaking`||d.severity===`safe`).slice(0,8),N=[`// Auto-generated Contract Migration Adapter (${c} -> ${a})`,k,``,w,``,`export function migrate${b.rootName}V1ToV2(v1: ${b.rootName}V1): ${O$1.rootName}V2 {`,`  return {`,`    ...(v1 as unknown as ${O$1.rootName}V2),`,...y.map(d=>`    // [${d.severity.toUpperCase()}] ${d.path}: ${d.title}`),`  };`,`}`].join(`
`),g=v(O$1.payload,`${O$1.rootName}V2`,`ContractMigrations`,{useRecord:!0}),i=[`// Auto-generated C# v2 Contract DTO (${a})`,g,``,`// Breaking / migration checklist (${l.filter(d=>d.severity===`breaking`).length} breaking change(s)):`,...l.slice(0,10).map(d=>`// - [${d.severity.toUpperCase()}] ${d.path}: ${d.title}`)].join(`
`),h=l.filter(d=>d.severity===`breaking`),$=l.filter(d=>d.severity===`warn`),C=l.filter(d=>d.severity===`safe`),j=l.filter(d=>d.severity===`info`),S=[`# Contract Release ${a} (${u})`,``,`- **Previous Version:** ${c}`,`- **Detected Contract Format:** ${e}`,`- **Summary:** ${h.length} Breaking, ${$.length} Warning, ${C.length} Additive/Safe, ${j.length} Info`,``],p=(d,v)=>{if(v.length!==0){S.push(`## ${d}`,``);for(let A of v)S.push(`- **${A.path}** \u2014 ${A.title}`),(A.before!==void 0||A.after!==void 0)&&S.push(`  - Before: \`${A.before??`—`}\` -> After: \`${A.after??`—`}\``),A.remediation&&S.push(`  - Migration: ${A.remediation}`);S.push(``)}};return p(`Breaking Changes (MAJOR)`,h),p(`Warnings & Behavioral Shifts`,$),p(`New Features & Safe Additions (MINOR)`,C),p(`Informational Notes`,j),l.length===0&&S.push(`No contract differences detected between v1 and v2.`,``),{sqlAlter:m,tsAdapter:N,csharpDto:i,changelogMarkdown:S.join(`
`).trim()}}function Se(e){let n=e.mode??`auto`,t=(e.baseVersion??`1.0.0`).trim()||`1.0.0`,s=e.dialect??`postgres`,r=n===`auto`?le(e.v1,e.v2):n,o=[],l=`—`,c=`—`,a=null,u=null,m=null,b=null,O;if(r===`sql-ddl`)try{m=st(e.v1),b=st(e.v2),l=`${m.tables.length} table(s), ${m.tables.reduce((i,h)=>i+h.columns.length,0)} column(s)`,c=`${b.tables.length} table(s), ${b.tables.reduce((i,h)=>i+h.columns.length,0)} column(s)`,m.tables.length===0&&b.tables.length===0?O=`No CREATE TABLE statements were recognized in v1 or v2.`:fe(m,b,o)}catch(i){O=i instanceof Error?i.message:`Failed to parse SQL DDL.`}else{let i=J(e.v1),h=J(e.v2);if(!i.ok)O=`v1 parse error: ${i.error}`;else if(!h.ok)O=`v2 parse error: ${h.error}`;else if(a=i.value,u=h.value,r===`openapi`)if(!f(a)||!f(u))O=`OpenAPI contracts must be JSON or YAML objects.`;else{let $=me(a,u,o);l=$.v1Summary,c=$.v2Summary}else if(r===`json-sample`){let $=k(a,`Root`),C=k(u,`Root`);E($,C,$,C,`$`,`bidirectional`,o),l=Array.isArray(a)?`JSON array (${a.length} item(s))`:`JSON ${typeof a}`,c=Array.isArray(u)?`JSON array (${u.length} item(s))`:`JSON ${typeof u}`}else{E(a,u,a,u,`$`,`bidirectional`,o);let $=f(a)&&f(a.properties)?Object.keys(a.properties).length:0,C=f(u)&&f(u.properties)?Object.keys(u.properties).length:0;l=`JSON Schema (${$} top-level props)`,c=`JSON Schema (${C} top-level props)`}}o.sort((i,h)=>W[i.severity]-W[h.severity]);let k$2={breaking:o.filter(i=>i.severity===`breaking`).length,warn:o.filter(i=>i.severity===`warn`).length,safe:o.filter(i=>i.severity===`safe`).length,info:o.filter(i=>i.severity===`info`).length,total:o.length},w=ge(k$2),y=ye(t,w),N=be(r,a,u,m,b,s,o,t,y,w),g=[];return k$2.breaking>0?(g.push(`Bump version to ${y} (MAJOR) or introduce backward-compatible adapters.`),g.push(`Notify downstream API/DB consumers and publish deprecation timeline before cutover.`)):k$2.safe>0||k$2.warn>0?g.push(`Safe to release as ${y} (MINOR) \u2014 existing consumers stay compatible.`):g.push(`No structural breaking changes found.`),r===`sql-ddl`&&g.push(`Verify generated ${s.toUpperCase()} ALTER script against a staging snapshot before applying.`),k$2.warn>0&&g.push(`Review enum/nullability/index warnings for exhaustive client switches and query latency.`),{detectedFormat:r,baseVersion:t,recommendedBump:w,recommendedVersion:y,counts:k$2,changes:o,migrations:N,v1Summary:l,v2Summary:c,parseError:O,checklist:g}}var je=[{id:`openapi-checkout`,label:`OpenAPI Checkout v1 -> v2`,format:`openapi`,baseVersion:`1.4.2`,dialect:`postgres`,description:`REST API upgrade with a breaking field removal, required header/property addition, and new timeline route.`,v1:`{
  "openapi": "3.0.3",
  "info": { "title": "Checkout API", "version": "1.4.2" },
  "paths": {
    "/orders": {
      "post": {
        "parameters": [
          { "name": "X-Currency", "in": "query", "required": false, "schema": { "type": "string", "enum": ["USD", "EUR"] } }
        ],
        "requestBody": {
          "required": true,
          "content": {
            "application/json": {
              "schema": { "$ref": "#/components/schemas/CreateOrderRequest" }
            }
          }
        },
        "responses": {
          "201": {
            "description": "Created",
            "content": {
              "application/json": {
                "schema": { "$ref": "#/components/schemas/OrderResponse" }
              }
            }
          }
        }
      }
    },
    "/orders/{id}/legacy-receipt": {
      "get": {
        "responses": { "200": { "description": "Legacy HTML receipt" } }
      }
    }
  },
  "components": {
    "schemas": {
      "CreateOrderRequest": {
        "type": "object",
        "required": ["customerId", "totalCents"],
        "properties": {
          "customerId": { "type": "string", "format": "uuid" },
          "totalCents": { "type": "integer", "minimum": 1 },
          "couponCode": { "type": "string", "maxLength": 32 }
        }
      },
      "OrderResponse": {
        "type": "object",
        "required": ["id", "status", "totalCents"],
        "properties": {
          "id": { "type": "string" },
          "status": { "type": "string", "enum": ["PENDING", "PAID", "FAILED"] },
          "totalCents": { "type": "integer" },
          "legacyCode": { "type": "string" }
        }
      }
    }
  }
}`,v2:`{
  "openapi": "3.0.3",
  "info": { "title": "Checkout API", "version": "2.0.0" },
  "paths": {
    "/orders": {
      "post": {
        "parameters": [
          { "name": "X-Currency", "in": "query", "required": true, "schema": { "type": "string", "enum": ["USD", "EUR", "GBP"] } }
        ],
        "requestBody": {
          "required": true,
          "content": {
            "application/json": {
              "schema": { "$ref": "#/components/schemas/CreateOrderRequest" }
            }
          }
        },
        "responses": {
          "201": {
            "description": "Created",
            "content": {
              "application/json": {
                "schema": { "$ref": "#/components/schemas/OrderResponse" }
              }
            }
          }
        }
      }
    },
    "/orders/{id}/timeline": {
      "get": {
        "responses": { "200": { "description": "Fulfillment timeline" } }
      }
    }
  },
  "components": {
    "schemas": {
      "CreateOrderRequest": {
        "type": "object",
        "required": ["customerId", "totalCents", "idempotencyKey"],
        "properties": {
          "customerId": { "type": "string", "format": "uuid" },
          "idempotencyKey": { "type": "string" },
          "totalCents": { "type": "integer", "minimum": 100 },
          "couponCode": { "type": "string", "maxLength": 16 }
        }
      },
      "OrderResponse": {
        "type": "object",
        "required": ["id", "status", "totalCents"],
        "properties": {
          "id": { "type": "string" },
          "status": { "type": "string", "enum": ["PENDING", "PAID", "REFUNDED"] },
          "totalCents": { "type": "integer" },
          "receiptUrl": { "type": "string" }
        }
      }
    }
  }
}`},{id:`sql-orders`,label:`SQL DDL Orders v1 -> v2`,format:`sql-ddl`,baseVersion:`2.1.0`,dialect:`postgres`,description:`PostgreSQL DDL migration showing dropped column, NULL -> NOT NULL tightening, narrowed VARCHAR, and new audit table.`,v1:`CREATE TABLE orders (
  id BIGINT PRIMARY KEY,
  customer_email VARCHAR(255) NULL,
  legacy_ref VARCHAR(64) NULL,
  status VARCHAR(32) NOT NULL DEFAULT 'pending',
  total_cents INT NOT NULL
);`,v2:`CREATE TABLE orders (
  id BIGINT PRIMARY KEY,
  customer_email VARCHAR(120) NOT NULL,
  status VARCHAR(32) NOT NULL DEFAULT 'pending',
  total_cents BIGINT NOT NULL,
  risk_score INT NULL
);

CREATE TABLE order_audit_events (
  id BIGINT PRIMARY KEY,
  order_id BIGINT NOT NULL,
  event_type VARCHAR(64) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);`},{id:`json-schema-customer`,label:`JSON Schema Customer v1 -> v2`,format:`json-schema`,baseVersion:`1.0.0`,dialect:`tsql`,description:`Event contract evolution with enum change, numeric constraint tightening, and optional metadata block.`,v1:`{
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "title": "CustomerProfile",
  "type": "object",
  "required": ["id", "email", "tier"],
  "properties": {
    "id": { "type": "string" },
    "email": { "type": "string" },
    "tier": { "type": "string", "enum": ["free", "pro", "enterprise"] },
    "creditLimit": { "type": "number", "maximum": 50000 }
  }
}`,v2:`{
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "title": "CustomerProfile",
  "type": "object",
  "required": ["id", "email", "tier"],
  "properties": {
    "id": { "type": "string" },
    "email": { "type": "string", "format": "email" },
    "tier": { "type": "string", "enum": ["free", "pro", "scale"] },
    "creditLimit": { "type": "number", "maximum": 25000 },
    "preferences": {
      "type": "object",
      "properties": {
        "marketingOptIn": { "type": "boolean" }
      }
    }
  }
}`}];export{ye as a,le as i,ge as n,je as r,Se as t};