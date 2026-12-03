"use client";

import clsx from "clsx";
import { useRef, useState } from "react";
import { Avatar, Button, CoverImage, InlineError } from "@/components/ui";
import { ALLOWED_TYPES, UPLOAD_LIMITS, useUpload, type UploadKind } from "./api";
import styles from "./ImageUpload.module.scss";

interface Props {
  kind: UploadKind;
  targetId?: string;
  currentUrl: string | null | undefined;
  label: string;
  /** "cover" = wide preview, "square" = logo/service, "avatar" = round person photo */
  shape?: "cover" | "square" | "avatar";
  name?: string;
}

/** Image picker with client-side checks (UX only) and upload through the API. */
export function ImageUpload({ kind, targetId, currentUrl, label, shape = "square", name = "" }: Props) {
  const input = useRef<HTMLInputElement>(null);
  const upload = useUpload(kind, targetId);
  const [localError, setLocalError] = useState<string | null>(null);
  const maxMb = UPLOAD_LIMITS[kind];
  const url = upload.data?.url ?? currentUrl;

  const onFile = (file: File | undefined) => {
    setLocalError(null);
    if (!file) return;
    if (!ALLOWED_TYPES.includes(file.type)) return setLocalError("Подходят только JPG, PNG или WebP.");
    if (file.size > maxMb * 1024 * 1024) return setLocalError(`Файл больше ${maxMb} МБ.`);
    upload.mutate(file);
  };

  return (
    <div className={styles.wrap}>
      <div className={clsx(styles.preview, styles[shape])}>
        {shape === "avatar" ? <Avatar name={name || label} src={url} size={64} /> : <CoverImage src={url} alt={label} sizes="240px" />}
      </div>
      <div className={styles.side}>
        <p className={styles.label}>{label}</p>
        <p className={styles.hint}>JPG, PNG или WebP, до {maxMb} МБ</p>
        <input
          ref={input}
          type="file"
          accept={ALLOWED_TYPES.join(",")}
          className="sr-only"
          onChange={(e) => {
            onFile(e.target.files?.[0]);
            e.target.value = "";
          }}
          aria-label={label}
        />
        <Button variant="secondary" size="sm" iconLeft="upload" loading={upload.isPending} onClick={() => input.current?.click()}>
          {url ? "Заменить" : "Загрузить"}
        </Button>
        {localError ? <p className={styles.error}>{localError}</p> : <InlineError error={upload.error} />}
      </div>
    </div>
  );
}
