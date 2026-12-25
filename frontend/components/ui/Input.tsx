import type {
  InputHTMLAttributes,
  SelectHTMLAttributes,
  TextareaHTMLAttributes,
} from "react";

const baseInput =
  "w-full rounded-[10px] border border-outline bg-surface-secondary text-ink placeholder:text-ink-secondary/80 text-[14px] transition-colors focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary disabled:opacity-50";

export function Field({
  label,
  htmlFor,
  hint,
  error,
  required,
  children,
  className = "",
}: {
  label?: string;
  htmlFor?: string;
  hint?: string;
  error?: string;
  required?: boolean;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={`flex flex-col gap-1.5 ${className}`}>
      {label && (
        <label
          htmlFor={htmlFor}
          className="text-[12px] font-medium text-ink-secondary flex items-center gap-1"
        >
          {label}
          {required && <span className="text-status-rejected">*</span>}
        </label>
      )}
      {children}
      {error && (
        <p className="text-[12px] text-status-rejected" role="alert">
          {error}
        </p>
      )}
      {!error && hint && (
        <p className="text-[11px] text-ink-secondary">{hint}</p>
      )}
    </div>
  );
}

export function Input({
  className = "",
  ...rest
}: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={`${baseInput} h-11 px-3 ${className}`} {...rest} />;
}

export function Select({
  className = "",
  children,
  ...rest
}: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select className={`${baseInput} h-11 px-3 cursor-pointer ${className}`} {...rest}>
      {children}
    </select>
  );
}

export function Textarea({
  className = "",
  rows = 4,
  ...rest
}: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      rows={rows}
      className={`${baseInput} p-3 resize-y ${className}`}
      {...rest}
    />
  );
}
