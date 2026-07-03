/**
 * XLSForm evaluation engine.
 * Handles relevance conditions, calculations, and constraint validation.
 */
import type { FormItem } from '@/types/form';

/**
 * Evaluate a relevance expression against current form data.
 * Supports simplified ODK-style expressions.
 */
export function isRelevant(relevantExpr: string, data: Record<string, unknown>): boolean {
  if (!relevantExpr) return true;

  try {
    // Replace ${fieldname} references with actual values
    let expr = relevantExpr;
    const refs = expr.match(/\$\{([^}]+)\}/g) || [];
    for (const ref of refs) {
      const fieldName = ref.slice(2, -1); // Remove ${ and }
      const value = getFieldValue(data, fieldName);
      // Replace with proper JS value
      if (typeof value === 'string') {
        expr = expr.replace(ref, `"${value}"`);
      } else if (typeof value === 'number') {
        expr = expr.replace(ref, String(value));
      } else if (typeof value === 'boolean') {
        expr = expr.replace(ref, String(value));
      } else if (value === undefined || value === null || value === '') {
        expr = expr.replace(ref, '""');
      } else {
        expr = expr.replace(ref, `"${String(value)}"`);
      }
    }

    // Handle ODK functions
    expr = expr.replace(/selected\s*\(\s*([^,]+),\s*"([^"]+)"\s*\)/g, (_, field, choice) => {
      const val = eval(field); // Already replaced ${refs}
      if (Array.isArray(val)) return String(val.includes(choice));
      return String(val === choice);
    });

    // Handle position(..) - repeat index
    expr = expr.replace(/position\(\.\.\)/g, '1');

    // Handle count() - count of repeat instances
    expr = expr.replace(/count\(\$\{([^}]+)\}\)/g, (_, repeatName) => {
      const val = getFieldValue(data, repeatName);
      if (Array.isArray(val)) return String(val.length);
      return '0';
    });

    // Safe evaluation
    expr = expr.replace(/=/g, '===').replace(/!===/g, '!==');
    expr = expr.replace(/\band\b/g, '&&').replace(/\bor\b/g, '||');
    expr = expr.replace(/\bdiv\b/g, '/');

    // eslint-disable-next-line no-new-func
    return new Function('return ' + expr)();
  } catch {
    // If expression fails to evaluate, default to visible
    return true;
  }
}

/**
 * Get a field value from nested data (supports repeat paths).
 */
export function getFieldValue(
  data: Record<string, unknown>,
  fieldName: string
): unknown {
  // Direct access
  if (fieldName in data) return data[fieldName];

  // Try nested in repeats
  for (const key of Object.keys(data)) {
    const val = data[key];
    if (Array.isArray(val)) {
      for (const instance of val) {
        if (instance && typeof instance === 'object' && fieldName in instance) {
          return (instance as Record<string, unknown>)[fieldName];
        }
        // Check nested groups within repeat
        if (instance && typeof instance === 'object') {
          for (const subKey of Object.keys(instance)) {
            const subVal = (instance as Record<string, unknown>)[subKey];
            if (subVal && typeof subVal === 'object' && fieldName in (subVal as Record<string, unknown>)) {
              return (subVal as Record<string, unknown>)[fieldName];
            }
          }
        }
      }
    }
  }

  return '';
}

/**
 * Evaluate a calculation expression.
 */
export function evaluateCalculation(
  calcExpr: string,
  data: Record<string, unknown>
): unknown {
  if (!calcExpr) return '';

  try {
    let expr = calcExpr;

    // Replace ${fieldname}
    const refs = expr.match(/\$\{([^}]+)\}/g) || [];
    for (const ref of refs) {
      const fieldName = ref.slice(2, -1);
      const value = getFieldValue(data, fieldName);
      if (typeof value === 'string') {
        expr = expr.replace(ref, `"${value}"`);
      } else if (typeof value === 'number') {
        expr = expr.replace(ref, String(value));
      } else if (value === undefined || value === null || value === '') {
        expr = expr.replace(ref, '0');
      } else {
        expr = expr.replace(ref, `"${String(value)}"`);
      }
    }

    // Handle if(condition, trueVal, falseVal)
    expr = expr.replace(/if\s*\(([^,]+),\s*([^,]+),\s*([^)]+)\)/g, (_, cond, tVal, fVal) => {
      return `(${cond.trim()} ? ${tVal.trim()} : ${fVal.trim()})`;
    });

    // Handle count()
    expr = expr.replace(/count\(([^)]+)\)/g, (_, arg) => {
      try {
        // eslint-disable-next-line no-new-func
        const val = new Function('return ' + arg)();
        return String(Array.isArray(val) ? val.length : 0);
      } catch {
        return '0';
      }
    });

    // Handle position()
    expr = expr.replace(/position\(\.\.\)/g, '1');

    expr = expr.replace(/\bdiv\b/g, '/');

    // eslint-disable-next-line no-new-func
    const result = new Function('return ' + expr)();
    return result;
  } catch {
    return '';
  }
}

/**
 * Check if an item should be visible based on its relevance expression
 * and parent conditions.
 */
export function shouldShowItem(
  item: FormItem,
  data: Record<string, unknown>,
  parentRelevant = true
): boolean {
  if (!parentRelevant) return false;

  if (item.kind === 'question' || item.kind === 'repeat') {
    if (item.relevant) {
      return isRelevant(item.relevant, data);
    }
  }
  return true;
}

/**
 * Run calculations on all form items and update data.
 */
export function runCalculations(
  items: FormItem[],
  data: Record<string, unknown>
): Record<string, unknown> {
  const newData = { ...data };

  function processItem(item: FormItem) {
    if (item.kind === 'question' && item.calculation) {
      const value = evaluateCalculation(item.calculation, newData);
      newData[item.name] = value;
    } else if (item.kind === 'group') {
      item.items.forEach(processItem);
    } else if (item.kind === 'repeat') {
      const instances = newData[item.name];
      if (Array.isArray(instances)) {
        instances.forEach((inst, idx) => {
          item.items.forEach(subItem => {
            if (subItem.kind === 'question' && subItem.calculation) {
              let calcExpr = subItem.calculation;
              calcExpr = calcExpr.replace(/position\(\.\.\)/g, String(idx + 1));
              // Replace repeat field refs
              const refs = calcExpr.match(/\$\{([^}]+)\}/g) || [];
              let jsExpr = calcExpr;
              for (const ref of refs) {
                const fn = ref.slice(2, -1);
                if (fn in (inst as Record<string, unknown>)) {
                  const v = (inst as Record<string, unknown>)[fn];
                  jsExpr = jsExpr.replace(ref, typeof v === 'string' ? `"${v}"` : String(v));
                }
              }
              try {
                jsExpr = jsExpr.replace(/\bdiv\b/g, '/');
                // eslint-disable-next-line no-new-func
                const val = new Function('return ' + jsExpr)();
                (inst as Record<string, unknown>)[subItem.name] = val;
              } catch {
                // skip
              }
            }
          });
        });
      }
    }
  }

  items.forEach(processItem);
  return newData;
}

/**
 * Get all question names from the form structure (for data initialization).
 */
export function getAllQuestionNames(items: FormItem[]): string[] {
  const names: string[] = [];

  function traverse(item: FormItem) {
    if (item.kind === 'question') {
      names.push(item.name);
    } else if (item.kind === 'group') {
      item.items.forEach(traverse);
    } else if (item.kind === 'repeat') {
      names.push(item.name); // The repeat array itself
      item.items.forEach(traverse);
    }
  }

  items.forEach(traverse);
  return names;
}

/**
 * Initialize empty form data with defaults.
 */
export function initializeFormData(items: FormItem[]): Record<string, unknown> {
  const data: Record<string, unknown> = {};

  function initItem(item: FormItem) {
    if (item.kind === 'question') {
      if (item.calculation) {
        // Calculated fields start empty
        data[item.name] = '';
      } else if (item.type === 'integer') {
        data[item.name] = '';
      } else if (item.type === 'decimal') {
        data[item.name] = '';
      } else if (item.type === 'select_multiple') {
        data[item.name] = [];
      } else if (item.type === 'geopoint') {
        data[item.name] = null;
      } else if (item.type === 'image') {
        data[item.name] = null;
      } else if (item.type === 'start' || item.type === 'end') {
        data[item.name] = new Date().toISOString();
      } else if (item.type === 'today') {
        data[item.name] = new Date().toISOString().split('T')[0];
      } else {
        data[item.name] = '';
      }
    } else if (item.kind === 'group') {
      item.items.forEach(initItem);
    } else if (item.kind === 'repeat') {
      data[item.name] = [];
    }
  }

  items.forEach(initItem);
  return data;
}

/**
 * Validate a constraint expression.
 */
export function validateConstraint(
  constraintExpr: string,
  value: unknown,
  data: Record<string, unknown>
): boolean {
  if (!constraintExpr) return true;
  try {
    let expr = constraintExpr;
    expr = expr.replace(/\./g, String(value));
    const refs = expr.match(/\$\{([^}]+)\}/g) || [];
    for (const ref of refs) {
      const fieldName = ref.slice(2, -1);
      const v = getFieldValue(data, fieldName);
      expr = expr.replace(ref, typeof v === 'string' ? `"${v}"` : String(v));
    }
    expr = expr.replace(/>/g, '>').replace(/</g, '<');
    // eslint-disable-next-line no-new-func
    return new Function('return ' + expr)();
  } catch {
    return true;
  }
}

/**
 * Generate a UUID for survey instance.
 */
export function generateInstanceId(): string {
  return 'uuid:' + crypto.randomUUID();
}

/**
 * Parse max-pixels from parameters string.
 */
export function parseImageParams(params: string): { maxPixels?: number; maxWidth?: number } {
  const result: { maxPixels?: number; maxWidth?: number } = {};
  if (params.includes('max-pixels=')) {
    const match = params.match(/max-pixels=(\d+)/);
    if (match) result.maxPixels = parseInt(match[1], 10);
  }
  return result;
}
