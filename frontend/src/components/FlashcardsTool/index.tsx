import React, { useEffect, useState } from "react";

import styles from "./styles.module.css";
import type { FlashcardItem } from "../../types/FlashcardItem";
import type { FontMode } from "../../types/FontMode";
import { clearDraft, loadDraft, saveDraft } from "../../utils/draftStorage";
import { ImagePickerField } from "../ImagePickerField";
import { A4Sheet } from "../A4Sheet";

const THEMES: Record<string, FlashcardItem[]> = {
  "Alfabeto e Vogais": [
    { id: "1", icon: "🐝", word: "Abelha" },
    { id: "2", icon: "🐘", word: "Elefante" },
    { id: "3", icon: "🏝️", word: "Ilha" },
    { id: "4", icon: "🐑", word: "Ovelha" },
    { id: "5", icon: "🍇", word: "Uva" },
    { id: "6", icon: "🐶", word: "Cachorro" },
  ],
  Animais: [
    { id: "1", icon: "🦁", word: "Leão" },
    { id: "2", icon: "🐸", word: "Sapo" },
    { id: "3", icon: "🐢", word: "Tartaruga" },
    { id: "4", icon: "🦉", word: "Coruja" },
    { id: "5", icon: "🐠", word: "Peixe" },
    { id: "6", icon: "🐴", word: "Cavalo" },
  ],
  "Rotina Escolar": [
    { id: "1", icon: "🍎", word: "Hora do Lanche" },
    { id: "2", icon: "🧼", word: "Higiene e Mãos" },
    { id: "3", icon: "📖", word: "Roda de História" },
    { id: "4", icon: "🎨", word: "Arte e Pintura" },
    { id: "5", icon: "💤", word: "Descanso" },
    { id: "6", icon: "🎒", word: "Hora da Saída" },
  ],
};

interface FlashcardsDraft {
  theme: string;
  fontMode: FontMode;
  cards: FlashcardItem[];
  newWord: string;
  newIcon: string;
  newImageUrl: string;
  cardFileNames?: Record<string, string>;
}

const DRAFT_KEY = "flashcards";
const DEFAULT_THEME = "Alfabeto e Vogais";
const DEFAULT_FONT_MODE: FontMode = "bastao";
const DEFAULT_NEW_ICON = "";
const VALID_FONTS: FontMode[] = ["bastao", "imprensa", "cursiva"];
const CARDS_PER_PAGE = 10;

function isValidFlashcardArray(value: unknown): value is FlashcardItem[] {
  return (
    Array.isArray(value) &&
    value.every(
      (item) =>
        item &&
        typeof item === "object" &&
        typeof (item as FlashcardItem).id === "string" &&
        typeof (item as FlashcardItem).icon === "string" &&
        typeof (item as FlashcardItem).word === "string" &&
        ((item as FlashcardItem).imageUrl === undefined ||
          typeof (item as FlashcardItem).imageUrl === "string"),
    )
  );
}

export const FlashcardsTool: React.FC = () => {
  const [initialDraft] = useState(() => loadDraft<FlashcardsDraft>(DRAFT_KEY));

  const initialTheme =
    typeof initialDraft?.theme === "string" &&
    Object.prototype.hasOwnProperty.call(THEMES, initialDraft.theme)
      ? initialDraft.theme
      : DEFAULT_THEME;

  const [theme, setTheme] = useState<string>(initialTheme);
  const [fontMode, setFontMode] = useState<FontMode>(
    initialDraft?.fontMode && VALID_FONTS.includes(initialDraft.fontMode)
      ? initialDraft.fontMode
      : DEFAULT_FONT_MODE,
  );
  const [cards, setCards] = useState<FlashcardItem[]>(() =>
    isValidFlashcardArray(initialDraft?.cards)
      ? initialDraft.cards
      : THEMES[initialTheme],
  );
  const [newWord, setNewWord] = useState(
    typeof initialDraft?.newWord === "string" ? initialDraft.newWord : "",
  );
  const [newIcon, setNewIcon] = useState(
    typeof initialDraft?.newIcon === "string"
      ? initialDraft.newIcon
      : DEFAULT_NEW_ICON,
  );
  const [newImageUrl, setNewImageUrl] = useState(
    typeof initialDraft?.newImageUrl === "string"
      ? initialDraft.newImageUrl
      : "",
  );
  const [cardFileNames, setCardFileNames] = useState<Record<string, string>>(
    () =>
      initialDraft?.cardFileNames &&
      typeof initialDraft.cardFileNames === "object"
        ? initialDraft.cardFileNames
        : {},
  );
  const [pendingFileName, setPendingFileName] = useState<string>("");
  const [formError, setFormError] = useState<string | null>(null);
  const [resetCounter, setResetCounter] = useState(0);

  useEffect(() => {
    saveDraft<FlashcardsDraft>(DRAFT_KEY, {
      theme,
      fontMode,
      cards,
      newWord,
      newIcon,
      newImageUrl,
      cardFileNames,
    });
  }, [theme, fontMode, cards, newWord, newIcon, newImageUrl, cardFileNames]);

  function handleThemeChange(nextTheme: string) {
    setTheme(nextTheme);
    setCards(THEMES[nextTheme] ?? []);
    setCardFileNames({});
    setPendingFileName("");
    setFormError(null);
    setResetCounter((prev) => prev + 1);
  }

  function handleAddFormFileCapture(e: React.ChangeEvent<HTMLFormElement>) {
    const target = e.target as unknown as HTMLInputElement;
    if (
      target instanceof HTMLInputElement &&
      target.type === "file" &&
      target.files?.[0]
    ) {
      setPendingFileName(target.files[0].name);
    }
  }

  function handleAddCard(e: React.FormEvent) {
    e.preventDefault();

    const trimmedWord = newWord.trim();
    const trimmedIcon = newIcon.trim();
    const trimmedImage = newImageUrl.trim();

    if (!trimmedWord && !trimmedIcon && !trimmedImage) {
      setFormError(
        "Preencha a palavra ou rótulo e escolha um emoji ou uma imagem antes de adicionar o cartão.",
      );
      return;
    }

    if (!trimmedWord) {
      setFormError(
        "Informe uma palavra ou rótulo antes de adicionar o cartão.",
      );
      return;
    }

    if (!trimmedIcon && !trimmedImage) {
      setFormError(
        "Escolha um emoji ou uma imagem personalizada antes de adicionar o cartão.",
      );
      return;
    }

    const cardId = String(Date.now());
    setFormError(null);
    setCards((prev) => [
      ...prev,
      {
        id: cardId,
        icon: trimmedIcon || "📌",
        imageUrl: trimmedImage || undefined,
        word: trimmedWord,
      },
    ]);

    if (trimmedImage && pendingFileName) {
      setCardFileNames((prev) => ({ ...prev, [cardId]: pendingFileName }));
    }

    setNewWord("");
    setNewIcon("");
    setNewImageUrl("");
    setPendingFileName("");
    setResetCounter((prev) => prev + 1);
  }

  function handleUpdateCardImage(cardId: string, url: string) {
    setCards((prev) =>
      prev.map((card) =>
        card.id === cardId ? { ...card, imageUrl: url || undefined } : card,
      ),
    );
  }

  function handleRemoveCard(cardId: string) {
    setCards((prev) => prev.filter((card) => card.id !== cardId));
    setCardFileNames((prev) => {
      const next = { ...prev };
      delete next[cardId];
      return next;
    });
  }

  function handleReset() {
    clearDraft(DRAFT_KEY);
    setTheme(DEFAULT_THEME);
    setFontMode(DEFAULT_FONT_MODE);
    setCards(THEMES[DEFAULT_THEME]);
    setNewWord("");
    setNewIcon(DEFAULT_NEW_ICON);
    setNewImageUrl("");
    setCardFileNames({});
    setPendingFileName("");
    setFormError(null);
    setResetCounter((prev) => prev + 1);
  }

  const missingWordError = Boolean(formError) && !newWord.trim();
  const missingVisualError =
    Boolean(formError) && !newIcon.trim() && !newImageUrl.trim();

  // Divide os cartões em páginas de até 6 unidades (2 colunas x 3 linhas)
  const pages: FlashcardItem[][] = [];
  for (let i = 0; i < cards.length; i += CARDS_PER_PAGE) {
    pages.push(cards.slice(i, i + CARDS_PER_PAGE));
  }
  if (pages.length === 0) {
    pages.push([]);
  }

  return (
    <div className={styles.wrapper}>
      <div className="sidebar">
        <h3>Cartões Visuais</h3>

        <div className="field">
          <label>Tema pré-definido</label>
          <select
            value={theme}
            onChange={(e) => handleThemeChange(e.target.value)}
          >
            {Object.keys(THEMES).map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </div>

        <div className="field">
          <label>Estilo de fonte</label>
          <select
            value={fontMode}
            onChange={(e) => setFontMode(e.target.value as FontMode)}
          >
            <option value="bastao">Bastão Maiúscula (Educação Infantil)</option>
            <option value="imprensa">Imprensa Padrão</option>
            <option value="cursiva">Cursiva</option>
          </select>
        </div>

        <form
          onSubmit={handleAddCard}
          onChange={handleAddFormFileCapture}
          className={styles.addForm}
          noValidate
        >
          <strong className={styles.sectionHeading}>
            Adicionar novo cartão
          </strong>

          <div className="field">
            <label htmlFor="new-card-word">Palavra ou rótulo</label>
            <input
              id="new-card-word"
              placeholder="Ex.: Banana"
              value={newWord}
              aria-invalid={missingWordError}
              style={
                missingWordError
                  ? { borderColor: "var(--accent-danger)" }
                  : undefined
              }
              onChange={(e) => {
                setNewWord(e.target.value);
                if (formError) setFormError(null);
              }}
            />
          </div>

          <div className="field">
            <label htmlFor="new-card-emoji">Emoji (caso não use imagem)</label>
            <input
              id="new-card-emoji"
              className={styles.emojiInput}
              placeholder="Ex.: ⭐"
              value={newIcon}
              aria-invalid={missingVisualError}
              style={
                missingVisualError
                  ? { borderColor: "var(--accent-danger)" }
                  : undefined
              }
              onChange={(e) => {
                setNewIcon(e.target.value);
                if (formError) setFormError(null);
              }}
            />
          </div>

          <ImagePickerField
            key={`new-card-picker-${resetCounter}`}
            label="Imagem personalizada (caso não use emoji)"
            value={newImageUrl}
            onChange={(nextUrl) => {
              setNewImageUrl(nextUrl);
              if (!nextUrl.trim()) {
                setPendingFileName("");
              }
              if (formError) setFormError(null);
            }}
          />

          {formError && (
            <div
              role="alert"
              style={{
                color: "var(--text-danger)",
                fontSize: "0.75rem",
                fontWeight: 600,
                marginBottom: "0.5rem",
              }}
            >
              {formError}
            </div>
          )}

          <button
            type="submit"
            className={`btn btn-primary ${styles.fullWidthBtn}`}
          >
            + Adicionar Cartão
          </button>
        </form>

        <div className={styles.cardsManager}>
          <strong className={styles.sectionHeading}>
            Trocar imagem dos cartões atuais
          </strong>
          {cards.map((card) => (
            <div key={card.id} className={styles.cardEditorItem}>
              <div className={styles.cardEditorHeader}>
                <strong>{card.word}</strong>
                <button
                  type="button"
                  className={`btn ${styles.deleteBtn}`}
                  onClick={() => handleRemoveCard(card.id)}
                >
                  Excluir
                </button>
              </div>
              {cardFileNames[card.id] && (
                <div
                  style={{
                    fontSize: "0.75rem",
                    color: "var(--text-subtle)",
                    marginBottom: "0.375rem",
                    wordBreak: "break-all",
                  }}
                >
                  Arquivo atual: {cardFileNames[card.id]}
                </div>
              )}
              <input
                key={`card-file-${card.id}-${resetCounter}`}
                className={styles.fileInput}
                type="file"
                accept="image/*"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  setCardFileNames((prev) => ({
                    ...prev,
                    [card.id]: file.name,
                  }));
                  const reader = new FileReader();
                  reader.onload = () => {
                    if (typeof reader.result === "string") {
                      handleUpdateCardImage(card.id, reader.result);
                    }
                  };
                  reader.readAsDataURL(file);
                }}
              />
            </div>
          ))}
        </div>
        <div className={styles.buttonContainer}>
          <button
            type="button"
            className="btn btn-primary"
            onClick={handleReset}
          >
            Restaurar padrão
          </button>
        </div>
      </div>

      <div className="preview-area">
        {pages.map((pageCards, pageIdx) => (
          <A4Sheet
            key={pageIdx}
            pageNumber={pageIdx + 1}
            className={styles.flashcardsSheet}
          >
            <h2 className={styles.sheetHeading}>
              Cartões Pedagógicos — {theme}
            </h2>
            <div className={`cut-grid ${styles.flashcardsGrid}`}>
              {pageCards.map((card) => (
                <div
                  key={card.id}
                  className={`cut-cell ${styles.flashcardCell}`}
                >
                  {card.imageUrl ? (
                    <img
                      src={card.imageUrl}
                      alt={card.word}
                      className={styles.cardImage}
                    />
                  ) : (
                    <div className={styles.cardIcon}>{card.icon}</div>
                  )}
                  <div className={`font-${fontMode} ${styles.cardWord}`}>
                    {card.word}
                  </div>
                </div>
              ))}
            </div>
          </A4Sheet>
        ))}
      </div>
    </div>
  );
};
