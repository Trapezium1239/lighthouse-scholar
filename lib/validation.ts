/**
 * Lightweight schema validation – native TypeScript, no external dependencies.
 *
 * Provides `safeParse`-style validation that returns structured error messages
 * without exposing internal details. Each schema is a plain object with:
 *   - .parse(value)   → validates and returns the cleaned value
 *   - .safeParse(value) → returns { success: boolean, data: T | null, error: string | null }
 *
 * All validation errors are generic ("Invalid value") – the full error object
 * is logged server-side only. Callers should present user-friendly messages.
 */

/** Base schema interface */
interface SchemaBase<T> {
  parse(value: unknown): T;
  safeParse(value: unknown): {
    success: boolean;
    data: T | null;
    error: string | null;
  };
}

/**
 * String schema with optional constraints.
 * - minLength: minimum character count
 * - maxLength: maximum character count
 * - pattern: regex pattern the value must match
 * - enum: allowed values
 */
function stringSchema(
  opts: { minLength?: number; maxLength?: number; pattern?: string; enum?: string[] } = {}
): SchemaBase<string> {
  function isValid(v: unknown): v is string {
    if (typeof v !== "string") return false;
    if (opts.minLength !== undefined && v.length < opts.minLength) return false;
    if (opts.maxLength !== undefined && v.length > opts.maxLength) return false;
    if (opts.pattern && !new RegExp(opts.pattern).test(v)) return false;
    if (opts.enum && !opts.enum.includes(v)) return false;
    return true;
  }

  return {
    parse(value: unknown): string {
      if (!isValid(value)) {
        throw new Error("Invalid value");
      }
      return value;
    },
    safeParse(value: unknown) {
      if (!isValid(value)) {
        return { success: false, data: null, error: "Invalid value" };
      }
      return { success: true, data: value, error: null };
    },
  };
}

/**
 * Number schema with optional constraints.
 * - min: minimum value
 * - max: maximum value
 * - integer: must be whole number
 */
function numberSchema(
  opts: { min?: number; max?: number; integer?: boolean } = {}
): SchemaBase<number> {
  function isValid(v: unknown): v is number {
    if (typeof v !== "number") return false;
    if (!Number.isFinite(v)) return false;
    if (opts.integer && !Number.isInteger(v)) return false;
    if (opts.min !== undefined && v < opts.min) return false;
    if (opts.max !== undefined && v > opts.max) return false;
    return true;
  }

  return {
    parse(value: unknown): number {
      if (!isValid(value)) {
        throw new Error("Invalid value");
      }
      return Number(value);
    },
    safeParse(value: unknown) {
      if (!isValid(value)) {
        return { success: false, data: null, error: "Invalid value" };
      }
      return { success: true, data: Number(value), error: null };
    },
  };
}

/**
 * Boolean schema.
 */
function booleanSchema(): SchemaBase<boolean> {
  return {
    parse(value: unknown): boolean {
      if (typeof value !== "boolean") {
        throw new Error("Invalid value");
      }
      return value;
    },
    safeParse(value: unknown) {
      if (typeof value !== "boolean") {
        return { success: false, data: null, error: "Invalid value" };
      }
      return { success: true, data: value, error: null };
    },
  };
}

/**
 * Enum schema with a union of allowed literal values.
 */
function enumSchema<T extends string>(values: T[]): SchemaBase<T> {
  return {
    parse(value: unknown): T {
      if (!values.includes(value)) {
        throw new Error("Invalid value");
      }
      return value;
    },
    safeParse(value: unknown) {
      if (!values.includes(value)) {
        return { success: false, data: null, error: "Invalid value" };
      }
      return { success: true, data: value as T, error: null };
    },
  };
}

/**
 * Object schema with shape validation.
 * Properties are optional by default; required must be explicitly set.
 */
function objectSchema<
  T extends { [k: string]: unknown },
  S extends { [K in keyof T]?: SchemaBase<T[K]> }
>(shape: S): SchemaBase<T> {
  return {
    parse(value: unknown): T {
      if (typeof value !== "object" || value === null || Array.isArray(value)) {
        throw new Error("Invalid value");
      }
      const result: any = {};
      for (const [key, schema] of Object.entries(shape)) {
        if (schema !== undefined) {
          const parsed = schema.parse(value[key]);
          result[key] = parsed;
        } else {
          // Optional field – if present, validate; if absent, undefined
          if (value[key] !== undefined && value[key] !== null) {
            result[key] = schema.parse(value[key]);
          } else {
            result[key] = undefined;
          }
        }
      }
      return result as T;
    },
    safeParse(value: unknown) {
      if (typeof value !== "object" || value === null || Array.isArray(value)) {
        return { success: false, data: null, error: "Invalid value" };
      }
      const result: any = {};
      for (const [key, schema] of Object.entries(shape)) {
        if (schema !== undefined) {
          const parsed = schema.safeParse(value[key]);
          if (!parsed.success) {
            return { success: false, data: null, error: "Invalid value" };
          }
          result[key] = parsed.data;
        } else {
          if (value[key] !== undefined && value[key] !== null) {
            const p = schema.safeParse(value[key]);
            result[key] = p.data;
          } else {
            result[key] = undefined;
          }
        }
      }
      return { success: true, data: result as T, error: null };
    },
  };
}

/** Pre-validated email schema */
export const emailSchema = stringSchema({
  minLength: 5,
  maxLength: 254,
  pattern: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
});

/** Pre-validated positive number schema */
export const positiveNumberSchema = numberSchema({ min: 0.01, integer: false });

/** Pre-validated non-negative number schema */
export const nonNegativeNumberSchema = numberSchema({ min: 0, integer: false });

/** Pre-validated WPM (words per minute) schema */
export const wpmSchema = numberSchema({ min: 0, max: 999, integer: true });

/** Pre-validated 11-digit phone number schema */
export const phone11Schema = stringSchema({
  pattern: "^\\d{11}$",
});

/** Pre-validated date schema (ISO string) */
export const dateSchema = stringSchema({
  pattern: "^\\d{4}-\\d{2}-\\d{2}$",
});

/** Course config schema excerpt */
export const courseConfigSnippetSchema = objectSchema({
  totalMax: nonNegativeNumberSchema,
  fees: objectSchema({}).optional(),
});

/** Score values schema */
export const scoreValuesSchema = objectSchema({
  correct: nonNegativeNumberSchema,
  total: nonNegativeNumberSchema.optional(),
});

/** Export a validation helper that returns structured 400 errors */
export function validateBody<T extends object>(
  schema: SchemaBase<T>,
  body: unknown
): { ok: true; data: T } | { ok: false; error: string; status: number } {
  const result = schema.safeParse(body);
  if (result.success) {
    return { ok: true, data: result.data };
  }
  return { ok: false, error: result.error || "Invalid request body", status: 400 };
}