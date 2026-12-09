function c(f,n=`,`){let s=f.replace(/\r\n?/g,`
`),i=[],r=[],t=``,o=!1;for(let l=0;l<s.length;l++){let e=s[l];o?e===`"`?s[l+1]===`"`?(t+=`"`,l++):o=!1:t+=e:e===`"`?o=!0:e===n?(r.push(t),t=``):e===`
`?(r.push(t),i.push(r),r=[],t=``):t+=e}for(r.push(t),i.push(r);i.length>0&&i[i.length-1].length===1&&i[i.length-1][0]===``;)i.pop();return i}function p(f){let s=f.replace(/\r\n?/g,`
`).split(`
`).filter(e=>e.trim().length>0).slice(0,3).join(`
`),i=[`,`,`	`,`;`,`|`],r={",":0,"	":0,";":0,"|":0},t=!1;for(let e=0;e<s.length;e++){let u=s[e];if(u===`"`){if(t&&s[e+1]===`"`){e++;continue}t=!t;continue}!t&&(u===`,`||u===`	`||u===`;`||u===`|`)&&r[u]++}let o=`,`,l=0;for(let e of i)r[e]>l&&(o=e,l=r[e]);return o}function g(f){let n=f.trim();if(n===``||n===`null`||n===`NULL`)return null;if(/^(?:true|false)$/i.test(n))return n.toLowerCase()===`true`;if(/^-?(?:0|[1-9]\d*)(?:\.\d+)?$/.test(n)){let s=Number(n);if(Number.isFinite(s))return s}return n}export{g as n,p as r,c as t};