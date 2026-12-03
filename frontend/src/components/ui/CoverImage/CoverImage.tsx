import clsx from "clsx";
import Image from "next/image";
import { Icon } from "../Icon/Icon";
import styles from "./CoverImage.module.scss";

interface CoverImageProps {
  src: string | null | undefined;
  alt?: string;
  sizes: string;
  priority?: boolean;
  className?: string;
}

/**
 * Fills its (positioned) parent. Local assets go through next/image optimisation;
 * remote URLs (Supabase Storage etc.) are rendered as-is. Missing → branded placeholder.
 */
export function CoverImage({ src, alt = "", sizes, priority, className }: CoverImageProps) {
  if (!src) {
    return (
      <span className={clsx(styles.placeholder, className)} aria-hidden="true">
        <Icon name="image" size={28} />
      </span>
    );
  }
  return <Image src={src} alt={alt} fill sizes={sizes} priority={priority} unoptimized={!src.startsWith("/")} className={clsx(styles.image, className)} />;
}
