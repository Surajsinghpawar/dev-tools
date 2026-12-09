export interface HttpStatusEntry {
  code: number;
  name: string;
  dotnetConst: string;
  family: '1xx' | '2xx' | '3xx' | '4xx' | '5xx';
  description: string;
}

export interface HttpHeaderEntry {
  header: string;
  direction: 'Request' | 'Response' | 'Both';
  example: string;
  purpose: string;
}

export const HTTP_STATUS_CODES: readonly HttpStatusEntry[] = [
  { code: 200, name: 'OK', dotnetConst: 'StatusCodes.Status200OK', family: '2xx', description: 'Standard success response for GET, PUT, or synchronous POST actions.' },
  { code: 201, name: 'Created', dotnetConst: 'StatusCodes.Status201Created', family: '2xx', description: 'Resource created; include a Location header pointing to the new URI.' },
  { code: 202, name: 'Accepted', dotnetConst: 'StatusCodes.Status202Accepted', family: '2xx', description: 'Async background job accepted for processing.' },
  { code: 204, name: 'No Content', dotnetConst: 'StatusCodes.Status204NoContent', family: '2xx', description: 'Success with empty body; idiomatic for DELETE and PUT updates.' },
  { code: 301, name: 'Moved Permanently', dotnetConst: 'StatusCodes.Status301MovedPermanently', family: '3xx', description: 'Permanent URL redirect (cached by browsers and crawlers).' },
  { code: 304, name: 'Not Modified', dotnetConst: 'StatusCodes.Status304NotModified', family: '3xx', description: 'Cached representation matches ETag / Last-Modified; no body sent.' },
  { code: 400, name: 'Bad Request', dotnetConst: 'StatusCodes.Status400BadRequest', family: '4xx', description: 'Malformed syntax or validation failure (prefer RFC 9457 ProblemDetails).' },
  { code: 401, name: 'Unauthorized', dotnetConst: 'StatusCodes.Status401Unauthorized', family: '4xx', description: 'Missing or invalid authentication credentials (unauthenticated).' },
  { code: 403, name: 'Forbidden', dotnetConst: 'StatusCodes.Status403Forbidden', family: '4xx', description: 'Authenticated caller lacks authorization/scope for this resource.' },
  { code: 404, name: 'Not Found', dotnetConst: 'StatusCodes.Status404NotFound', family: '4xx', description: 'Target resource or route does not exist.' },
  { code: 409, name: 'Conflict', dotnetConst: 'StatusCodes.Status409Conflict', family: '4xx', description: 'Optimistic concurrency / unique key / state transition conflict.' },
  { code: 415, name: 'Unsupported Media Type', dotnetConst: 'StatusCodes.Status415UnsupportedMediaType', family: '4xx', description: 'Content-Type header not supported by endpoint.' },
  { code: 422, name: 'Unprocessable Entity', dotnetConst: 'StatusCodes.Status422UnprocessableEntity', family: '4xx', description: 'Structurally valid JSON that fails semantic domain rules.' },
  { code: 429, name: 'Too Many Requests', dotnetConst: 'StatusCodes.Status429TooManyRequests', family: '4xx', description: 'Rate limit exceeded; pair with Retry-After header.' },
  { code: 500, name: 'Internal Server Error', dotnetConst: 'StatusCodes.Status500InternalServerError', family: '5xx', description: 'Unhandled server exception.' },
  { code: 502, name: 'Bad Gateway', dotnetConst: 'StatusCodes.Status502BadGateway', family: '5xx', description: 'Upstream dependency or proxy returned an invalid response.' },
  { code: 503, name: 'Service Unavailable', dotnetConst: 'StatusCodes.Status503ServiceUnavailable', family: '5xx', description: 'Service overloaded or undergoing maintenance; check health probes.' },
  { code: 504, name: 'Gateway Timeout', dotnetConst: 'StatusCodes.Status504GatewayTimeout', family: '5xx', description: 'Upstream service timed out before responding.' },
];

export const HTTP_HEADERS_REF: readonly HttpHeaderEntry[] = [
  { header: 'Authorization', direction: 'Request', example: 'Bearer eyJhbGciOi...', purpose: 'Carries JWT / OAuth2 bearer tokens or Basic credentials.' },
  { header: 'Cache-Control', direction: 'Both', example: 'public, max-age=3600, stale-while-revalidate=60', purpose: 'Controls browser and CDN caching behavior.' },
  { header: 'Content-Type', direction: 'Both', example: 'application/json; charset=utf-8', purpose: 'Declares payload MIME media type.' },
  { header: 'ETag', direction: 'Response', example: '"v1-84c92a"', purpose: 'Opaque version validator used with If-None-Match / If-Match concurrency.' },
  { header: 'Idempotency-Key', direction: 'Request', example: '550e8400-e29b-41d4-a716-446655440000', purpose: 'Prevents duplicate payment or POST side effects on retries.' },
  { header: 'Strict-Transport-Security', direction: 'Response', example: 'max-age=31536000; includeSubDomains', purpose: 'Enforces HTTPS (HSTS).' },
  { header: 'Content-Security-Policy', direction: 'Response', example: "default-src 'self'", purpose: 'Mitigates XSS by restricting script/connect origins.' },
  { header: 'Access-Control-Allow-Origin', direction: 'Response', example: 'https://app.example.com', purpose: 'CORS permission header returned to browser preflight/fetch.' },
];
