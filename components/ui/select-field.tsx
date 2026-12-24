import { useId } from "react";
import { cx } from ".";

export function SelectField({ label, name, value, all, options, className }: {
  label: string; name: string; value?: string; all?: string; options: [string, string][]; className?: string;
}) {
  const id = useId();
  return (
    <div className={cx("min-w-36 flex-1 sm:flex-none", className)}>
      <label htmlFor={id} className="label">{label}</label>
      <select id={id} name={name} defaultValue={value ?? ""} className="input">
        {all && <option value="">{all}</option>}
        {options.map(([v, text]) => <option key={v} value={v}>{text}</option>)}
      </select>
    </div>
  );
}
