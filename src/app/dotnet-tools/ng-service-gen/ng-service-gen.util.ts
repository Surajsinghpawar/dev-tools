export const SAMPLE_CSHARP_CONTROLLER = `[ApiController]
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
}`;

export function generateAngularServiceFromCSharp(source: string): string {
  const trimmed = source.trim();
  if (!trimmed) throw new Error('Paste a C# [ApiController] class first.');

  const clsM = /class\s+([A-Za-z_]\w*)/.exec(trimmed);
  const rawCtrl = clsM ? clsM[1] : 'ItemsController';
  const baseCtrl = rawCtrl.replace(/Controller$/i, '') || 'Items';
  const ctrlKebab = baseCtrl.replace(/([a-z])([A-Z])/g, '$1-$2').toLowerCase();
  const routeM = /\[Route\("([^"]+)"\)\]/.exec(trimmed);
  const rawRoute = (routeM ? routeM[1] : `api/${ctrlKebab}`).replace('[controller]', ctrlKebab).replace(/^\/+|\/+$/g, '');
  const baseUrl = `'/${rawRoute}'`;

  const lines = trimmed.replace(/\r\n?/g, '\n').split('\n');
  const methods: string[] = [];
  const referencedModels = new Set<string>();
  const builtInTs = new Set(['string', 'number', 'boolean', 'void', 'unknown', 'any', 'IActionResult', 'ActionResult', 'CancellationToken']);

  const mapCsRet = (raw: string): string => {
    const unwrap = raw
      .replace(/^Task<(.+)>$/, '$1')
      .replace(/^ActionResult<(.+)>$/, '$1')
      .replace(/^I?ActionResult$/, 'void')
      .trim();
    const listM = /^(?:IReadOnlyList|IReadOnlyCollection|List|IEnumerable)<(.+)>$/.exec(unwrap);
    if (listM) {
      const inner = mapCsRet(listM[1]);
      return `${inner}[]`;
    }
    if (unwrap === 'void') return 'void';
    if (/^(int|long|decimal|double|float)$/i.test(unwrap)) return 'number';
    if (/^bool$/i.test(unwrap)) return 'boolean';
    if (/^(string|Guid|DateTime|DateTimeOffset)$/i.test(unwrap)) return 'string';
    if (!builtInTs.has(unwrap)) referencedModels.add(unwrap);
    return unwrap;
  };

  for (let i = 0; i < lines.length; i++) {
    const attrM = /\[Http(Get|Post|Put|Patch|Delete)(?:\("([^"]*)"\))?\]/i.exec(lines[i]);
    if (!attrM) continue;
    const httpVerb = attrM[1].toLowerCase();
    const subRoute = (attrM[2] ?? '').replace(/\{([A-Za-z_]\w*)(?::[^}]+)?\}/g, '${$1}');

    let sigLine = '';
    for (let j = i + 1; j < Math.min(i + 5, lines.length); j++) {
      if (/\bpublic\b/.test(lines[j])) {
        sigLine = lines[j];
        break;
      }
    }
    if (!sigLine) continue;

    const sigM = /public\s+(?:async\s+)?([^\s]+\s+)?([A-Za-z_]\w*)\s*\(([^)]*)\)/.exec(sigLine);
    if (!sigM) continue;
    const rawRet = (sigM[1] || 'void').trim();
    const rawName = sigM[2].replace(/Async$/, '');
    const methodName = rawName.charAt(0).toLowerCase() + rawName.slice(1);
    const tsRet = mapCsRet(rawRet);

    const rawParams = sigM[3]
      .split(',')
      .map(s => s.trim())
      .filter(p => p && !/CancellationToken/i.test(p));

    const tsParams: string[] = [];
    let bodyVar: string | null = null;
    for (const p of rawParams) {
      const hasBody = /\[FromBody\]/i.test(p);
      const cleaned = p.replace(/\[[^\]]+\]\s*/g, '').trim();
      const parts = cleaned.split(/\s+/);
      if (parts.length < 2) continue;
      const pName = parts[parts.length - 1];
      const pTypeRaw = parts.slice(0, -1).join(' ').replace('?', '');
      const tsType = mapCsRet(pTypeRaw);
      tsParams.push(`${pName}: ${tsType}`);
      if (hasBody || (!bodyVar && (httpVerb === 'post' || httpVerb === 'put' || httpVerb === 'patch') && !subRoute.includes('${' + pName + '}'))) {
        bodyVar = pName;
      }
    }

    const urlExpr = subRoute ? `\`\${this.baseUrl}/${subRoute}\`` : 'this.baseUrl';
    const callArgs = (httpVerb === 'post' || httpVerb === 'put' || httpVerb === 'patch')
      ? `${urlExpr}, ${bodyVar ?? '{}'}`
      : urlExpr;

    methods.push(
      `  ${methodName}(${tsParams.join(', ')}): Observable<${tsRet}> {`,
      `    return this.http.${httpVerb}<${tsRet}>(${callArgs});`,
      `  }`,
      ''
    );
  }

  if (!methods.length) {
    throw new Error('No [HttpGet]/[HttpPost]/[HttpPut]/[HttpDelete] endpoints found in the C# controller.');
  }

  const modelsBlock = Array.from(referencedModels).map(m =>
    `export interface ${m} {\n  id?: number | string;\n  // Add DTO fields here or convert full DTO via C# ↔ TS DTO\n}`
  );

  return [
    "import { HttpClient } from '@angular/common/http';",
    "import { inject, Injectable } from '@angular/core';",
    "import { Observable } from 'rxjs';",
    '',
    ...(modelsBlock.length ? [...modelsBlock, ''] : []),
    "@Injectable({ providedIn: 'root' })",
    `export class ${baseCtrl}Service {`,
    '  private readonly http = inject(HttpClient);',
    `  private readonly baseUrl = ${baseUrl};`,
    '',
    ...methods.slice(0, -1),
    '}',
  ].join('\n');
}
