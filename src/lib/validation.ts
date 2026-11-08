export type ValidationErrors<T extends Record<string, any>> = Partial<
  Record<keyof T, string>
>;

export type Validator<TValue, TValues extends Record<string, any>> = (
  value: TValue,
  values: TValues,
) => string | null;

export function required(message = "این فیلد الزامی است.") {
  return (value: any) => {
    if (value === null || value === undefined) return message;
    if (typeof value === "string" && value.trim() === "") return message;
    if (Array.isArray(value) && value.length === 0) return message;
    return null;
  };
}

export function maxLength(max: number, message?: string) {
  return (value: any) => {
    if (!value) return null;

    return String(value).length > max
      ? message || `حداکثر ${max} کاراکتر مجاز است.`
      : null;
  };
}

export function minLength(min: number, message?: string) {
  return (value: any) => {
    if (!value) return null;

    return String(value).length < min
      ? message || `حداقل ${min} کاراکتر وارد کنید.`
      : null;
  };
}

export function mobile(
  message = "شماره همراه باید ۱۰ رقم و با 9 (یا ۱۱ رقم و با 09) شروع شود.",
) {
  return (value: any) => {
    if (!value) return null;

    return /^[0-9۰-۹٠-٩+\-()\s]+$/.test(String(value).trim()) ? null : message;
  };
}

export function email(message = "فرمت ایمیل معتبر نیست.") {
  return (value: any) => {
    if (!value) return null;

    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(value).trim())
      ? null
      : message;
  };
}

export function numeric(message = "مقدار باید عددی باشد.") {
  return (value: any) => {
    if (!value) return null;

    return /^-?\d+(\.\d+)?$/.test(String(value).trim()) ? null : message;
  };
}

export function validateFields<TValues extends Record<string, any>>(
  values: TValues,
  schema: Partial<{
    [K in keyof TValues]: Validator<TValues[K], TValues>[];
  }>,
): ValidationErrors<TValues> {
  const errors: ValidationErrors<TValues> = {};

  for (const key of Object.keys(schema) as Array<keyof TValues>) {
    const validators = schema[key] || [];

    for (const validator of validators) {
      const error = validator(values[key], values);

      if (error) {
        errors[key] = error;
        break;
      }
    }
  }

  return errors;
}

export function hasErrors(errors: Record<string, any>) {
  return Object.values(errors).some(Boolean);
}
