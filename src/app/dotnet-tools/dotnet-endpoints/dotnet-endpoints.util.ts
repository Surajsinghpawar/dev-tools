import { parseCSharpDtoForValidation } from '../dto-validator/dto-validator.util';

export type DotnetApiStyle = 'minimal' | 'controller';

export const SAMPLE_ENDPOINT_DTO = `public class OrderDto
{
    public int Id { get; set; }
    public string CustomerEmail { get; set; } = string.Empty;
    public decimal TotalAmount { get; set; }
    public string Status { get; set; } = "Pending";
}`;

export function generateDotnetEndpoints(
  dtoSource: string,
  style: DotnetApiStyle,
  routePrefix = '/api/orders'
): string {
  const { className } = parseCSharpDtoForValidation(dtoSource);
  const entity = className.replace(/(?:Dto|Request|Model)$/i, '') || className;
  const plural = entity.endsWith('s') ? entity : `${entity}s`;
  const tag = plural;
  const prefix = '/' + routePrefix.trim().replace(/^\/+|\/+$/g, '');

  if (style === 'controller') {
    return [
      'using Microsoft.AspNetCore.Http;',
      'using Microsoft.AspNetCore.Mvc;',
      '',
      '[ApiController]',
      `[Route("${prefix.replace(/^\/+/, '')}")]`,
      `public class ${plural}Controller : ControllerBase`,
      '{',
      '    [HttpGet]',
      `    [ProducesResponseType(typeof(IReadOnlyList<${className}>), StatusCodes.Status200OK)]`,
      `    public async Task<ActionResult<IReadOnlyList<${className}>>> GetAllAsync(CancellationToken ct)`,
      '    {',
      `        return Ok(Array.Empty<${className}>());`,
      '    }',
      '',
      '    [HttpGet("{id:int}")]',
      `    [ProducesResponseType(typeof(${className}), StatusCodes.Status200OK)]`,
      '    [ProducesResponseType(StatusCodes.Status404NotFound)]',
      `    public async Task<ActionResult<${className}>> GetByIdAsync(int id, CancellationToken ct)`,
      '    {',
      '        return NotFound();',
      '    }',
      '',
      '    [HttpPost]',
      `    [ProducesResponseType(typeof(${className}), StatusCodes.Status201Created)]`,
      '    [ProducesResponseType(StatusCodes.Status400BadRequest)]',
      `    public async Task<ActionResult<${className}>> CreateAsync([FromBody] ${className} dto, CancellationToken ct)`,
      '    {',
      '        return CreatedAtAction(nameof(GetByIdAsync), new { id = 1 }, dto);',
      '    }',
      '',
      '    [HttpPut("{id:int}")]',
      '    [ProducesResponseType(StatusCodes.Status204NoContent)]',
      `    public async Task<IActionResult> UpdateAsync(int id, [FromBody] ${className} dto, CancellationToken ct)`,
      '    {',
      '        return NoContent();',
      '    }',
      '',
      '    [HttpDelete("{id:int}")]',
      '    [ProducesResponseType(StatusCodes.Status204NoContent)]',
      '    public async Task<IActionResult> DeleteAsync(int id, CancellationToken ct)',
      '    {',
      '        return NoContent();',
      '    }',
      '}',
    ].join('\n');
  }

  return [
    'using Microsoft.AspNetCore.Http.HttpResults;',
    '',
    `public static class ${entity}Endpoints`,
    '{',
    `    public static IEndpointRouteBuilder Map${plural}Endpoints(this IEndpointRouteBuilder app)`,
    '    {',
    `        var group = app.MapGroup("${prefix}").WithTags("${tag}").WithOpenApi();`,
    '',
    `        group.MapGet("/", async (CancellationToken ct) =>`,
    `            TypedResults.Ok(Array.Empty<${className}>()));`,
    '',
    `        group.MapGet("/{id:int}", async Task<Results<Ok<${className}>, NotFound>> (int id, CancellationToken ct) =>`,
    '            TypedResults.NotFound());',
    '',
    `        group.MapPost("/", async Task<Results<Created<${className}>, ValidationProblem>> (${className} dto, CancellationToken ct) =>`,
    `            TypedResults.Created($"${prefix}/1", dto));`,
    '',
    `        group.MapPut("/{id:int}", async Task<Results<NoContent, NotFound>> (int id, ${className} dto, CancellationToken ct) =>`,
    '            TypedResults.NoContent());',
    '',
    '        group.MapDelete("/{id:int}", async Task<Results<NoContent, NotFound>> (int id, CancellationToken ct) =>',
    '            TypedResults.NoContent());',
    '',
    '        return app;',
    '    }',
    '}',
  ].join('\n');
}
