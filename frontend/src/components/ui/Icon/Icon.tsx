import type { CSSProperties } from "react";
import { extraIcons } from "./extra-icons";
import { figmaIcons } from "./icon-data";

const icons = { ...figmaIcons, ...extraIcons };

export type IconName = keyof typeof icons;

interface IconProps {
  name: IconName;
  size?: number;
  className?: string;
  style?: CSSProperties;
  label?: string;
}

export function Icon({ name, size, className, style, label }: IconProps) {
  const icon = icons[name];
  const native = Number(icon.viewBox.split(" ")[2]);
  const px = size ?? native;

  return (
    <svg
      width={px}
      height={px}
      viewBox={icon.viewBox}
      fill="none"
      className={className}
      style={{ flexShrink: 0, ...style }}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      dangerouslySetInnerHTML={{ __html: icon.body }}
    />
  );
}
