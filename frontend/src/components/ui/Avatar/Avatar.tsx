import clsx from "clsx";
import Image from "next/image";
import styles from "./Avatar.module.scss";

interface AvatarProps {
  name: string;
  src?: string | null;
  size?: number;
  /** "circle" for people, "rounded" for businesses */
  shape?: "circle" | "rounded";
  className?: string;
}

function initials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
}

export function Avatar({ name, src, size = 40, shape = "circle", className }: AvatarProps) {
  return (
    <span
      className={clsx(styles.avatar, styles[shape], className)}
      style={{ width: size, height: size, fontSize: Math.round(size * 0.36) }}
    >
      {src ? (
        <Image src={src} alt={name} fill sizes={`${size * 2}px`} className={styles.image} />
      ) : (
        <span aria-label={name}>{initials(name)}</span>
      )}
    </span>
  );
}
