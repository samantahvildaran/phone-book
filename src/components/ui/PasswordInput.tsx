import { useState, type ComponentProps } from "react";
import { Eye, EyeOff } from "lucide-react";
import TextInput from "./TextInput";

type PasswordInputProps = Omit<
  ComponentProps<typeof TextInput>,
  "type" | "leftIcon"
>;

export default function PasswordInput(props: PasswordInputProps) {
  const [visible, setVisible] = useState(false);

  return (
    <TextInput
      {...props}
      type={visible ? "text" : "password"}
      leftIcon={
        <button
          type="button"
          onClick={() => setVisible((current) => !current)}
          className="pointer-events-auto rounded-lg p-1 text-gray-400 transition hover:text-gray-600 dark:text-gray-500 dark:hover:text-gray-300"
          aria-label={visible ? "مخفی کردن رمز عبور" : "نمایش رمز عبور"}
        >
          {visible ? <Eye size={18} /> : <EyeOff size={18} />}
        </button>
      }
    />
  );
}
