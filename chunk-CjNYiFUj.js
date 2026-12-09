var b=`public class RegisterCustomerRequest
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
}`;function m(o){let l=/\b(?:class|record)\s+([A-Za-z_]\w*)/.exec(o),r=l?l[1]:`RequestDto`,u=o.replace(/\r\n?/g,`
`).split(`
`),a=[],e=[];for(let s of u){let t=s.trim();if(t.startsWith(`[`)&&t.endsWith(`]`)){e.push(t.slice(1,-1));continue}let i=/^public\s+(?:required\s+)?([A-Za-z0-9_<>\[\]?,.\s]+?)\s+([A-Za-z_]\w*)\s*\{/.exec(t);if(i){let n=i[1].trim();a.push({name:i[2],type:n,nullable:n.endsWith(`?`),attrs:e}),e=[]}else t&&!t.startsWith(`//`)&&(e=[])}if(!a.length)throw new Error("No C# public properties found. Paste a C# class or record with `{ get; set; }`.");return{className:r,props:a}}function x(o,l){let{className:r,props:u}=m(o);if(l===`data-annotations`){let e=[`using System.ComponentModel.DataAnnotations;`,``,`public class ${r}`,`{`];for(let s of u){let t=s.name.toLowerCase(),i=s.type.replace(`?`,``).toLowerCase();s.nullable||e.push(`    [Required]`),t.includes(`email`)?e.push(`    [EmailAddress]`):t.includes(`phone`)?e.push(`    [Phone]`):t.includes(`url`)||t.includes(`website`)?e.push(`    [Url]`):i===`string`?e.push(`    [StringLength(120, MinimumLength = 2)]`):/^(int|long|decimal|double|float)$/.test(i)&&t!==`id`&&e.push(`    [Range(0, 1000000)]`),e.push(`    public ${s.type} ${s.name} { get; set; }`,``)}return e[e.length-1]===``&&e.pop(),e.push(`}`),e.join(`
`)}let a=[];for(let e of u){let s=e.attrs.join(` `),t=e.name.toLowerCase(),i=e.type.replace(`?`,``).toLowerCase(),n=[`        RuleFor(x => x.${e.name})`];/\bRequired\b/.test(s)||!e.nullable&&i===`string`?n.push(`            .NotEmpty()`):!e.nullable&&/^(int|long|decimal)$/.test(i)&&!/Range/.test(s)&&n.push(`            .GreaterThan(0)`);let p=/StringLength\s*\(\s*(\d+)(?:[^)]*MinimumLength\s*=\s*(\d+))?/.exec(s);if(p)p[2]&&n.push(`            .MinimumLength(${p[2]})`),n.push(`            .MaximumLength(${p[1]})`);else{let h=/MaxLength\s*\(\s*(\d+)/.exec(s);h&&n.push(`            .MaximumLength(${h[1]})`);let d=/MinLength\s*\(\s*(\d+)/.exec(s);d&&n.push(`            .MinimumLength(${d[1]})`)}(/\bEmailAddress\b/.test(s)||t.includes(`email`))&&n.push(`            .EmailAddress()`),(/\bPhone\b/.test(s)||t.includes(`phone`))&&n.push(`            .Matches(@"^[+]?[-\\d\\s().]{7,20}$").When(x => !string.IsNullOrWhiteSpace(x.`+e.name+`))`),(/\bUrl\b/.test(s)||t.includes(`url`)||t.includes(`website`))&&n.push(`            .Must(uri => Uri.TryCreate(uri, UriKind.Absolute, out _)).When(x => !string.IsNullOrWhiteSpace(x.`+e.name+`))`);let c=/Range\s*\(\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)/.exec(s);c&&n.push(`            .InclusiveBetween(${c[1]}, ${c[2]})`);let g=/RegularExpression\s*\(\s*@?"([^"]+)"/.exec(s);g&&n.push(`            .Matches(${JSON.stringify(g[1])})`),n.length>1&&a.push(n.join(`
`)+`;`)}return[`using FluentValidation;`,``,`public sealed class ${r}Validator : AbstractValidator<${r}>`,`{`,`    public ${r}Validator()`,`    {`,...a,`    }`,`}`].join(`
`)}export{m as n,x as r,b as t};