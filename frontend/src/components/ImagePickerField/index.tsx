import React, { useEffect, useState } from "react";
import styles from "./styles.module.css";

interface ImagePickerFieldProps {
  label?: string;
  value: string;
  onChange: (imageUrl: string) => void;
}

export const ImagePickerField: React.FC<ImagePickerFieldProps> = ({
  label = "Escolher imagem (PC, celular ou link da web)",
  value,
  onChange,
}) => {
  const [urlInput, setUrlInput] = useState(() =>
    value.startsWith("http://") || value.startsWith("https://") ? value : "",
  );
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    if (!value) {
      setUrlInput("");
      return;
    }

    if (value.startsWith("http://") || value.startsWith("https://")) {
      setUrlInput(value);
    }
  }, [value]);

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setErrorMsg("Selecione um arquivo de imagem válido (PNG, JPG, WEBP).");
      return;
    }

    setErrorMsg("");
    setUrlInput("");

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        onChange(reader.result);
      }
    };
    reader.readAsDataURL(file);
  }

  function handleApplyUrl() {
    const trimmed = urlInput.trim();
    if (!trimmed) {
      setErrorMsg("Informe uma URL de imagem válida (https://...).");
      return;
    }

    setErrorMsg("");
    onChange(trimmed);
  }

  function handleRemove() {
    setErrorMsg("");
    setUrlInput("");
    onChange("");
  }

  return (
    <div className="field">
      <label>{label}</label>

      <input
        type="file"
        accept="image/*"
        onChange={handleFileChange}
        aria-label="Selecionar imagem do dispositivo"
        className={styles.fileInput}
      />

      <div className={styles.urlRow}>
        <input
          type="url"
          placeholder="Ou cole a URL da imagem (https://...)"
          value={urlInput}
          onChange={(e) => setUrlInput(e.target.value)}
          className={styles.urlInput}
        />
        <button type="button" className="btn" onClick={handleApplyUrl}>
          Usar link
        </button>
      </div>

      {value && (
        <div className={styles.previewCard}>
          <img src={value} alt="Prévia selecionada" className={styles.thumb} />
          <span className={styles.statusLabel}>Imagem carregada</span>
          <button
            type="button"
            className={`btn ${styles.removeBtn}`}
            onClick={handleRemove}
          >
            Remover
          </button>
        </div>
      )}

      {errorMsg && <span className={styles.errorText}>{errorMsg}</span>}
    </div>
  );
};
