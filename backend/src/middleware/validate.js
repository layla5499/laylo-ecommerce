import { ApiError } from '../utils/ApiError.js';

/**
 * Validates and replaces req.body / req.query / req.params with parsed Zod output.
 * Usage: validate({ body: schema, query: schema })
 */
export const validate = (schemas) => (req, _res, next) => {
  for (const key of ['params', 'query', 'body']) {
    if (!schemas[key]) continue;
    const result = schemas[key].safeParse(req[key] ?? {});
    if (!result.success) {
      const details = result.error.issues.map((i) => ({ field: i.path.join('.'), message: i.message }));
      throw ApiError.badRequest(details[0]?.message ? `${details[0].field ? details[0].field + ': ' : ''}${details[0].message}` : 'Validation failed', details);
    }
    // Express 5 makes req.query a getter, so redefine it rather than assign
    Object.defineProperty(req, key, { value: result.data, writable: true, configurable: true, enumerable: true });
  }
  next();
};
