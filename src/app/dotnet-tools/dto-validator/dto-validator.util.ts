export type DtoValidatorTarget = 'fluent-validation' | 'data-annotations';

export interface ParsedCSharpProp {
  name: string;
  type: string;
  nullable: boolean;
  attrs: string[];
}

export const SAMPLE_DTO_VALIDATOR_INPUT = `public class RegisterCustomerRequest
{
    [Required]
    [StringLength(100, MinimumLength = 2)]
    public string FullName { get; set; } = string.Empty;

    [Required]
    [EmailAddress]
    public string Email { get; set; } = string.Empty;

    [Range(18, 120)]
    public int Age { get; set; }

    [Phone]
    public string? PhoneNumber { get; set; }

    [Url]
    public string? Website { get; set; }
}`;

export function parseCSharpDtoForValidation(source: string): { className: string; props: ParsedCSharpProp[] } {
  const clsM = /\b(?:class|record)\s+([A-Za-z_]\w*)/.exec(source);
  const className = clsM ? clsM[1] : 'RequestDto';
  const lines = source.replace(/\r\n?/g, '\n').split('\n');
  const props: ParsedCSharpProp[] = [];
  let pendingAttrs: string[] = [];

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (line.startsWith('[') && line.endsWith(']')) {
      pendingAttrs.push(line.slice(1, -1));
      continue;
    }
    const pm = /^public\s+(?:required\s+)?([A-Za-z0-9_<>\[\]?,.\s]+?)\s+([A-Za-z_]\w*)\s*\{/.exec(line);
    if (pm) {
      const rawType = pm[1].trim();
      props.push({
        name: pm[2],
        type: rawType,
        nullable: rawType.endsWith('?'),
        attrs: pendingAttrs,
      });
      pendingAttrs = [];
    } else if (line && !line.startsWith('//')) {
      pendingAttrs = [];
    }
  }
  if (!props.length) {
    throw new Error('No C# public properties found. Paste a C# class or record with `{ get; set; }`.');
  }
  return { className, props };
}

export function generateDtoValidationCode(source: string, target: DtoValidatorTarget): string {
  const { className, props } = parseCSharpDtoForValidation(source);

  if (target === 'data-annotations') {
    const lines = [
      'using System.ComponentModel.DataAnnotations;',
      '',
      `public class ${className}`,
      '{',
    ];
    for (const p of props) {
      const lower = p.name.toLowerCase();
      const baseType = p.type.replace('?', '').toLowerCase();
      if (!p.nullable) lines.push('    [Required]');
      if (lower.includes('email')) lines.push('    [EmailAddress]');
      else if (lower.includes('phone')) lines.push('    [Phone]');
      else if (lower.includes('url') || lower.includes('website')) lines.push('    [Url]');
      else if (baseType === 'string') lines.push('    [StringLength(120, MinimumLength = 2)]');
      else if (/^(int|long|decimal|double|float)$/.test(baseType) && lower !== 'id') {
        lines.push('    [Range(0, 1000000)]');
      }
      lines.push(`    public ${p.type} ${p.name} { get; set; }`, '');
    }
    if (lines[lines.length - 1] === '') lines.pop();
    lines.push('}');
    return lines.join('\n');
  }

  const rules: string[] = [];
  for (const p of props) {
    const attrJoined = p.attrs.join(' ');
    const lower = p.name.toLowerCase();
    const baseType = p.type.replace('?', '').toLowerCase();
    const chain: string[] = [`        RuleFor(x => x.${p.name})`];
    const hasRequired = /\bRequired\b/.test(attrJoined) || (!p.nullable && baseType === 'string');
    if (hasRequired) chain.push('            .NotEmpty()');
    else if (!p.nullable && /^(int|long|decimal)$/.test(baseType) && !/Range/.test(attrJoined)) {
      chain.push('            .GreaterThan(0)');
    }

    const strLen = /StringLength\s*\(\s*(\d+)(?:[^)]*MinimumLength\s*=\s*(\d+))?/.exec(attrJoined);
    if (strLen) {
      if (strLen[2]) chain.push(`            .MinimumLength(${strLen[2]})`);
      chain.push(`            .MaximumLength(${strLen[1]})`);
    } else {
      const maxL = /MaxLength\s*\(\s*(\d+)/.exec(attrJoined);
      if (maxL) chain.push(`            .MaximumLength(${maxL[1]})`);
      const minL = /MinLength\s*\(\s*(\d+)/.exec(attrJoined);
      if (minL) chain.push(`            .MinimumLength(${minL[1]})`);
    }

    if (/\bEmailAddress\b/.test(attrJoined) || lower.includes('email')) chain.push('            .EmailAddress()');
    if (/\bPhone\b/.test(attrJoined) || lower.includes('phone')) {
      chain.push("            .Matches(@\"^[+]?[-\\d\\s().]{7,20}$\").When(x => !string.IsNullOrWhiteSpace(x." + p.name + "))");
    }
    if (/\bUrl\b/.test(attrJoined) || lower.includes('url') || lower.includes('website')) {
      chain.push("            .Must(uri => Uri.TryCreate(uri, UriKind.Absolute, out _)).When(x => !string.IsNullOrWhiteSpace(x." + p.name + "))");
    }
    const rng = /Range\s*\(\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)/.exec(attrJoined);
    if (rng) chain.push(`            .InclusiveBetween(${rng[1]}, ${rng[2]})`);

    const pat = /RegularExpression\s*\(\s*@?"([^"]+)"/.exec(attrJoined);
    if (pat) chain.push(`            .Matches(${JSON.stringify(pat[1])})`);

    if (chain.length > 1) {
      rules.push(chain.join('\n') + ';');
    }
  }

  return [
    'using FluentValidation;',
    '',
    `public sealed class ${className}Validator : AbstractValidator<${className}>`,
    '{',
    `    public ${className}Validator()`,
    '    {',
    ...rules,
    '    }',
    '}',
  ].join('\n');
}
