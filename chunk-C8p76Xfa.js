var B=`[ApiController]
[Route("api/[controller]")]
public class OrdersController : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<IReadOnlyList<OrderDto>>> GetAllAsync(CancellationToken ct)
        => Ok();

    [HttpGet("{id:int}")]
    public async Task<ActionResult<OrderDto>> GetByIdAsync(int id, CancellationToken ct)
        => Ok();

    [HttpPost]
    public async Task<ActionResult<OrderDto>> CreateAsync([FromBody] CreateOrderRequest request, CancellationToken ct)
        => Created("", null);

    [HttpPut("{id:int}")]
    public async Task<IActionResult> UpdateAsync(int id, [FromBody] UpdateOrderRequest request, CancellationToken ct)
        => NoContent();

    [HttpDelete("{id:int}")]
    public async Task<IActionResult> DeleteAsync(int id, CancellationToken ct)
        => NoContent();
}`;function G(w){let s=w.trim();if(!s)throw new Error(`Paste a C# [ApiController] class first.`);let b=/class\s+([A-Za-z_]\w*)/.exec(s),$=(b?b[1]:`ItemsController`).replace(/Controller$/i,``)||`Items`,C=$.replace(/([a-z])([A-Z])/g,`$1-$2`).toLowerCase(),f=/\[Route\("([^"]+)"\)\]/.exec(s),O=`'/${(f?f[1]:`api/${C}`).replace(`[controller]`,C).replace(/^\/+|\/+$/g,``)}'`,r=s.replace(/\r\n?/g,`
`).split(`
`),a=[],g=/* @__PURE__ */ new Set,k=/* @__PURE__ */ new Set([`string`,`number`,`boolean`,`void`,`unknown`,`any`,`IActionResult`,`ActionResult`,`CancellationToken`]),p=o=>{let t=o.replace(/^Task<(.+)>$/,`$1`).replace(/^ActionResult<(.+)>$/,`$1`).replace(/^I?ActionResult$/,`void`).trim(),n=/^(?:IReadOnlyList|IReadOnlyCollection|List|IEnumerable)<(.+)>$/.exec(t);return n?`${p(n[1])}[]`:t===`void`?`void`:/^(int|long|decimal|double|float)$/i.test(t)?`number`:/^bool$/i.test(t)?`boolean`:/^(string|Guid|DateTime|DateTimeOffset)$/i.test(t)?`string`:(k.has(t)||g.add(t),t)};for(let o=0;o<r.length;o++){let t=/\[Http(Get|Post|Put|Patch|Delete)(?:\("([^"]*)"\))?\]/i.exec(r[o]);if(!t)continue;let n=t[1].toLowerCase(),l=(t[2]??``).replace(/\{([A-Za-z_]\w*)(?::[^}]+)?\}/g,"${$1}"),u=``;for(let e=o+1;e<Math.min(o+5,r.length);e++)if(/\bpublic\b/.test(r[e])){u=r[e];break}if(!u)continue;let i=/public\s+(?:async\s+)?([^\s]+\s+)?([A-Za-z_]\w*)\s*\(([^)]*)\)/.exec(u);if(!i)continue;let I=(i[1]||`void`).trim(),A=i[2].replace(/Async$/,``),v=A.charAt(0).toLowerCase()+A.slice(1),y=p(I),H=i[3].split(`,`).map(e=>e.trim()).filter(e=>e&&!/CancellationToken/i.test(e)),R=[],d=null;for(let e of H){let P=/\[FromBody\]/i.test(e),c=e.replace(/\[[^\]]+\]\s*/g,``).trim().split(/\s+/);if(c.length<2)continue;let m=c[c.length-1],L=p(c.slice(0,-1).join(` `).replace(`?`,``));R.push(`${m}: ${L}`),(P||!d&&(n===`post`||n===`put`||n===`patch`)&&!l.includes("${"+m+`}`))&&(d=m)}let T=l?`\`\${this.baseUrl}/${l}\``:`this.baseUrl`,D=n===`post`||n===`put`||n===`patch`?`${T}, ${d??`{}`}`:T;a.push(`  ${v}(${R.join(`, `)}): Observable<${y}> {`,`    return this.http.${n}<${y}>(${D});`,`  }`,``)}if(!a.length)throw new Error(`No [HttpGet]/[HttpPost]/[HttpPut]/[HttpDelete] endpoints found in the C# controller.`);let h=Array.from(g).map(o=>`export interface ${o} {
  id?: number | string;
  // Add DTO fields here or convert full DTO via C# \u2194 TS DTO
}`);return[`import { HttpClient } from '@angular/common/http';`,`import { inject, Injectable } from '@angular/core';`,`import { Observable } from 'rxjs';`,``,...h.length?[...h,``]:[],`@Injectable({ providedIn: 'root' })`,`export class ${$}Service {`,`  private readonly http = inject(HttpClient);`,`  private readonly baseUrl = ${O};`,``,...a.slice(0,-1),`}`].join(`
`)}export{G as n,B as t};