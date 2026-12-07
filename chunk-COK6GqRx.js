function b(t){let n=t.replace(/^[\["`]|[\]"`]$/g,``).replace(/([a-z])([A-Z])/g,`$1 $2`).replace(/[^A-Za-z0-9]+/g,` `).trim().split(/\s+/).map((a,e)=>e===0?a.charAt(0).toLowerCase()+a.slice(1):a.charAt(0).toUpperCase()+a.slice(1)).join(``);return/^\d/.test(n)?`_${n}`:n||`field`}function N(t){let n=b(t).replace(/^_/,``);return n.charAt(0).toUpperCase()+n.slice(1)||`Entity`}function L(t){let n=[],a=``,e=0,r=!1,s=``;for(let o=0;o<t.length;o++){let i=t[o];if(r){a+=i,i===s&&t[o-1]!==`\\`&&(r=!1);continue}if(i===`'`||i===`"`||i==="`"){r=!0,s=i,a+=i;continue}if(i===`(`)e++;else if(i===`)`)e=Math.max(0,e-1);else if(i===`,`&&e===0){n.push(a.trim()),a=``;continue}a+=i}return a.trim()&&n.push(a.trim()),n}function I(t,n,a,e,r){if(n==null)return`Object`;if(typeof n==`boolean`)return`Boolean`;if(typeof n==`number`)return Number.isInteger(n)?Math.abs(n)>2147483647||/(?:^|_)id$/i.test(t)?`Long`:`Integer`:/(price|amount|total|balance|salary|rate|tax|cost)/i.test(t)?(e.add(`import java.math.BigDecimal;`),`BigDecimal`):`Double`;if(typeof n==`string`)return/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(n)?(e.add(`import java.util.UUID;`),`UUID`):/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:?\d{2})$/.test(n)?(e.add(`import java.time.Instant;`),`Instant`):/^\d{4}-\d{2}-\d{2}$/.test(n)?(e.add(`import java.time.LocalDate;`),`LocalDate`):`String`;if(Array.isArray(n)){if(e.add(`import java.util.List;`),!n.length)return`List<Object>`;return`List<${I(N(t.replace(/s$/,``)||`Item`),n[0],a,e,r)}>`}if(typeof n==`object`){let s=N(t);return a.push(A(n,s,a,e,r)),s}return`Object`}function h(t,n,a,e){let r=[];if(e){t.isPrimaryKey&&(a.add(`import jakarta.persistence.Id;`),a.add(`import jakarta.persistence.GeneratedValue;`),a.add(`import jakarta.persistence.GenerationType;`),r.push(`@Id`),r.push(t.type===`UUID`?`@GeneratedValue(strategy = GenerationType.UUID)`:`@GeneratedValue(strategy = GenerationType.IDENTITY)`));let s=[];t.originalName!==t.fieldName&&s.push(`name = "${t.originalName}"`),!t.nullable&&!t.isPrimaryKey&&s.push(`nullable = false`),t.maxLength&&s.push(`length = ${t.maxLength}`),s.length&&(a.add(`import jakarta.persistence.Column;`),r.push(`@Column(${s.join(`, `)})`))}return n.includeJackson&&t.originalName!==t.fieldName&&(a.add(`import com.fasterxml.jackson.annotation.JsonProperty;`),r.push(`@JsonProperty("${t.originalName}")`)),n.includeValidation&&!t.nullable&&!t.isPrimaryKey&&(t.type===`String`?(a.add(`import jakarta.validation.constraints.NotBlank;`),r.push(`@NotBlank`)):(a.add(`import jakarta.validation.constraints.NotNull;`),r.push(`@NotNull`)),t.maxLength&&(a.add(`import jakarta.validation.constraints.Size;`),r.push(`@Size(max = ${t.maxLength})`))),r}function E(t,n,a,e,r,s){let o=r.style===`jpa`&&s,i=[];if(r.style===`lombok`?(e.add(`import lombok.AllArgsConstructor;`),e.add(`import lombok.Builder;`),e.add(`import lombok.Data;`),e.add(`import lombok.NoArgsConstructor;`),i.push(`@Data`,`@Builder`,`@NoArgsConstructor`,`@AllArgsConstructor`)):o&&(e.add(`import jakarta.persistence.Entity;`),e.add(`import jakarta.persistence.Table;`),i.push(`@Entity`,`@Table(name = "${n||t.toLowerCase()}")`)),r.style===`record`&&!o){let c=a.map(l=>{let p=h(l,r,e,!1).join(` `);return`        ${p?p+` `:``}${l.type} ${l.fieldName}`});return`${i.join(`
`)}${i.length?`
`:``}public record ${t}(
${c.join(`,
`)}
) {}`}let u=a.map(c=>{let p=h(c,r,e,o).map(m=>`    ${m}`).join(`
`),d=`    private ${c.type} ${c.fieldName};`;return p?`${p}
${d}`:d});if(r.style===`jpa`&&!i.includes(`@Data`)){let c=a.map(l=>{let p=l.fieldName.charAt(0).toUpperCase()+l.fieldName.slice(1);return`    public ${l.type} get${p}() { return ${l.fieldName}; }
    public void set${p}(${l.type} ${l.fieldName}) { this.${l.fieldName} = ${l.fieldName}; }`});return`${i.join(`
`)}
public class ${t} {
${u.join(`

`)}

${c.join(`

`)}
}`}return`${i.join(`
`)}
public class ${t} {
${u.join(`

`)}
}`}function A(t,n,a,e,r,s=!1){return E(n,null,Object.entries(t).map(([i,u])=>({originalName:i,fieldName:b(i),type:I(i,u,a,e,r),nullable:u===null,isPrimaryKey:s&&/^id$/i.test(i)})),e,r,s)}function C(t,n){let a=t.toUpperCase(),e=a.replace(/\(.*\)/,``).trim(),r=/\((\d+)\)/.exec(a),s=r?Number(r[1]):void 0;return e===`BIGINT`||e===`BIGSERIAL`||e===`INT8`?{type:`Long`}:e===`INT`||e===`INTEGER`||e===`SERIAL`||e===`SMALLINT`||e===`TINYINT`?{type:`Integer`}:e===`DECIMAL`||e===`NUMERIC`||e===`MONEY`?(n.add(`import java.math.BigDecimal;`),{type:`BigDecimal`}):e===`FLOAT`||e===`REAL`||e===`DOUBLE`?{type:`Double`}:e===`BIT`||e===`BOOLEAN`||e===`BOOL`?{type:`Boolean`}:e===`UUID`||e===`UNIQUEIDENTIFIER`?(n.add(`import java.util.UUID;`),{type:`UUID`}):e===`DATE`?(n.add(`import java.time.LocalDate;`),{type:`LocalDate`}):e===`TIMESTAMP`||e===`TIMESTAMPTZ`||e===`DATETIMEOFFSET`?(n.add(`import java.time.Instant;`),{type:`Instant`}):e===`DATETIME`||e===`DATETIME2`?(n.add(`import java.time.LocalDateTime;`),{type:`LocalDateTime`}):{type:`String`,maxLength:s}}function D(t,n){let a=/CREATE\s+TABLE\s+(?:IF\s+NOT\s+EXISTS\s+)?([^\s(]+)\s*\(([\s\S]*)\)/i.exec(t);if(!a)throw new Error(`Could not find CREATE TABLE (...) statement.`);let e=a[1].split(`.`).pop().replace(/^[\["`]|[\]"`]$/g,``),r=n.className.trim()||N(e),s=a[2],o=L(s),i=/* @__PURE__ */ new Set,u=[],c=/* @__PURE__ */ new Set;for(let d of o){let m=/^(?:CONSTRAINT\s+\S+\s+)?PRIMARY\s+KEY\s*\(([^)]+)\)/i.exec(d);if(m){m[1].split(`,`).forEach(j=>i.add(j.replace(/^[\s\["`]|[\s\]"`]$/g,``).toLowerCase()));continue}if(/^(?:CONSTRAINT|FOREIGN\s+KEY|UNIQUE|INDEX|KEY|CHECK)\b/i.test(d))continue;let g=/^([`"\[]?[A-Za-z_][A-Za-z0-9_]*[`"\]]?)\s+([A-Za-z0-9_]+(?:\s*\([^)]*\))?)(.*)$/i.exec(d);if(!g)continue;let f=g[1].replace(/^[\["`]|[\]"`]$/g,``),T=g[3].toUpperCase(),$=C(g[2],c),y=/\bPRIMARY\s+KEY\b/.test(T)||i.has(f.toLowerCase());y&&i.add(f.toLowerCase()),u.push({originalName:f,fieldName:b(f),type:$.type,maxLength:$.maxLength,nullable:!y&&!/\bNOT\s+NULL\b/.test(T),isPrimaryKey:y})}for(let d of u)i.has(d.originalName.toLowerCase())&&(d.isPrimaryKey=!0);if(!u.length)throw new Error(`No table columns found inside CREATE TABLE (...).`);let l=E(r,e,u,c,n,!0),p=c.size?Array.from(c).sort().join(`
`)+`

`:``;return`package ${n.packageName.trim()||`com.example.entity`};

${p}${l}`}function S(t,n,a){if(!t.trim())return``;if(n===`ddl`)return D(t,a);let e=JSON.parse(t),r=Array.isArray(e)?e[0]:e;if(!r||typeof r!=`object`||Array.isArray(r))throw new Error(`JSON input must be an object or array of objects.`);let s=/* @__PURE__ */ new Set,o=[],u=A(r,a.className.trim()||`OrderDto`,o,s,a,!0),c=s.size?Array.from(s).sort().join(`
`)+`

`:``,l=o.length?`

`+o.join(`

`):``;return`package ${a.packageName.trim()||`com.example.model`};

${c}${u}${l}`}export{S as t};