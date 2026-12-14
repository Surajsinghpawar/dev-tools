var w=`# Dev Tools Release Notes

Inspect **client-side** utilities for *Angular*, \`.NET\`, and \`SQL Server\`.

> Every tool runs 100% locally in your browser.

- Multi-dialect SQL formatting & linting
- Offline **RS256** & **TOTP** verification
- Export clean HTML or [Open Docs](https://angular.dev)

\`\`\`sql
SELECT TOP (10) Id, Email FROM dbo.Users ORDER BY CreatedAt DESC;
\`\`\`

| Feature | Status | Notes |
| --- | --- | --- |
| SQL Dialect | Ready | 8 databases |
| Dark Theme | Ready | WCAG AA contrast |`;function f(i){let e=i.trim();return/^(?:https?:\/\/|mailto:|#)/i.test(e)?e:`#`}function u(i){let e=[],n=/(`[^`]+`|\*\*[^*]+\*\*|\*[^*]+\*|\[[^\]]+\]\([^)]+\))/g,t=0,r;for(;(r=n.exec(i))!==null;){r.index>t&&e.push({kind:`text`,text:i.slice(t,r.index)});let s=r[0];if(s.startsWith("`"))e.push({kind:`code`,text:s.slice(1,-1)});else if(s.startsWith(`**`))e.push({kind:`bold`,text:s.slice(2,-2)});else if(s.startsWith(`*`))e.push({kind:`italic`,text:s.slice(1,-1)});else{let l=/^\[([^\]]+)\]\(([^)]+)\)$/.exec(s);l&&e.push({kind:`link`,text:l[1],href:f(l[2])})}t=n.lastIndex}return t<i.length&&e.push({kind:`text`,text:i.slice(t)}),e}function $(i){let e=i.replace(/\r\n?/g,`
`).split(`
`),n=[],t=0;for(;t<e.length;){let r=e[t];if(!r.trim()){t++;continue}let s=/^```(\w*)/.exec(r.trim());if(s){let a=s[1]||`text`,c=[];for(t++;t<e.length&&!e[t].trim().startsWith("```");)c.push(e[t++]);t<e.length&&t++,n.push({kind:`code`,lang:a,code:c.join(`
`)});continue}if(/^[-*_]{3,}\s*$/.test(r.trim())){n.push({kind:`hr`}),t++;continue}let l=/^(#{1,6})\s+(.+)$/.exec(r.trim());if(l){n.push({kind:`heading`,level:l[1].length,spans:u(l[2])}),t++;continue}if(r.trim().startsWith(`>`)){let a=[];for(;t<e.length&&e[t].trim().startsWith(`>`);)a.push(e[t].trim().replace(/^>\s?/,``)),t++;n.push({kind:`quote`,spans:u(a.join(` `))});continue}if(r.includes(`|`)&&t+1<e.length&&/^\s*\|?[\s:-]+\|/.test(e[t+1])){let a=p=>p.trim().replace(/^\||\|$/g,``).split(`|`).map(x=>x.trim()),c=a(r);t+=2;let d=[];for(;t<e.length&&e[t].includes(`|`)&&e[t].trim();)d.push(a(e[t++]));n.push({kind:`table`,headers:c,rows:d});continue}let m=/^[-*+]\s+(.+)$/.exec(r.trim()),g=/^\d+\.\s+(.+)$/.exec(r.trim());if(m||g){let a=!!g,c=[];for(;t<e.length;){let d=e[t].trim(),p=a?/^\d+\.\s+(.+)$/.exec(d):/^[-*+]\s+(.+)$/.exec(d);if(!p)break;c.push(u(p[1])),t++}n.push({kind:`list`,ordered:a,items:c});continue}let k=[];for(;t<e.length&&e[t].trim()&&!/^(?:#{1,6}\s|>|```|[-*+]\s|\d+\.\s|[-*_]{3,}\s*$)/.test(e[t].trim());)k.push(e[t++].trim());n.push({kind:`paragraph`,spans:u(k.join(` `))})}return n}function o(i){return i.replace(/&/g,`&amp;`).replace(/</g,`&lt;`).replace(/>/g,`&gt;`).replace(/"/g,`&quot;`)}function h(i){return i.map(e=>{switch(e.kind){case`bold`:return`<strong>${o(e.text)}</strong>`;case`italic`:return`<em>${o(e.text)}</em>`;case`code`:return`<code>${o(e.text)}</code>`;case`link`:return`<a href="${o(e.href)}" target="_blank" rel="noopener noreferrer">${o(e.text)}</a>`;default:return o(e.text)}}).join(``)}function M(i){return $(i).map(e=>{switch(e.kind){case`heading`:return`<h${e.level}>${h(e.spans)}</h${e.level}>`;case`paragraph`:return`<p>${h(e.spans)}</p>`;case`quote`:return`<blockquote>${h(e.spans)}</blockquote>`;case`hr`:return`<hr />`;case`code`:return`<pre><code class="language-${o(e.lang)}">${o(e.code)}</code></pre>`;case`list`:{let n=e.ordered?`ol`:`ul`;return`<${n}>
${e.items.map(t=>`  <li>${h(t)}</li>`).join(`
`)}
</${n}>`}case`table`:return`<table>
<thead><tr>${e.headers.map(n=>`<th>${o(n)}</th>`).join(``)}</tr></thead>
<tbody>${e.rows.map(n=>`<tr>${n.map(t=>`<td>${o(t)}</td>`).join(``)}</tr>`).join(``)}</tbody>
</table>`}}).join(`
`)}export{M as n,w as r,$ as t};