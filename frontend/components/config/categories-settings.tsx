"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { createCategory, deleteCategory, listCategoryRecords, updateCategory, type Category } from "@/lib/categories";
import styles from "./categories.module.css";

export function CategoriesSettings() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [name, setName] = useState("");
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [editingName, setEditingName] = useState("");
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState("");
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    async function load() {
      try {
        const result = await listCategoryRecords(controller.signal);
        if (!controller.signal.aborted) {
          setCategories(result);
          setLoadError("");
        }
      } catch (cause) {
        if (!controller.signal.aborted) {
          setLoadError(cause instanceof Error ? cause.message : "Não foi possível carregar as categorias.");
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    void load();
    return () => controller.abort();
  }, [revision]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;

    const categoryName = name.trim();
    setError("");
    setFeedback("");

    if (!categoryName) {
      setError("Informe o nome da categoria.");
      return;
    }
    if (categories.some((category) => category.name.toLocaleLowerCase("pt-BR") === categoryName.toLocaleLowerCase("pt-BR"))) {
      setError("Essa categoria já existe.");
      return;
    }

    setSaving(true);
    try {
      const created = await createCategory(categoryName);
      setRevision((value) => value + 1);
      setName("");
      setFeedback(`Categoria “${created}” criada.`);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Não foi possível criar a categoria.");
    } finally {
      setSaving(false);
    }
  }

  async function handleUpdate(category: Category) {
    const updatedName = editingName.trim();
    setError("");
    setFeedback("");

    if (!updatedName) {
      setError("Informe o nome da categoria.");
      return;
    }

    if (categories.some((item) =>
      item.id !== category.id &&
      item.name.toLocaleLowerCase("pt-BR") === updatedName.toLocaleLowerCase("pt-BR")
    )) {
      setError("Essa categoria já existe.");
      return;
    }

    setSaving(true);
    try {
      const updated = await updateCategory(category.id, updatedName);
      setCategories((current) => current
        .map((item) => item.id === category.id ? { id: category.id, name: updated } : item)
        .sort((a, b) => a.name.localeCompare(b.name, "pt-BR")));
      setEditingCategory(null);
      setEditingName("");
      setFeedback(`Categoria “${updated}” atualizada.`);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Não foi possível atualizar a categoria.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(category: Category) {
    if (!window.confirm(`Excluir a categoria “${category.name}”? Os produtos dessa categoria ficarão sem categoria.`)) {
      return;
    }

    setSaving(true);
    setError("");
    setFeedback("");
    try {
      await deleteCategory(category.id);
      setCategories((current) => current.filter((item) => item.id !== category.id));
      setFeedback(`Categoria “${category.name}” excluída.`);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Não foi possível excluir a categoria.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <section id="categories-settings" className={`detail-card ${styles.card}`} aria-labelledby="categories-title">
      <div className={styles.heading}>
        <span className={styles.icon}><Icon name="box" /></span>
        <div>
          <h2 id="categories-title">Categorias de produtos</h2>
          <p>Crie categorias para organizar os produtos do estoque.</p>
        </div>
      </div>

      <form className={styles.form} onSubmit={handleSubmit}>
        <label className={styles.field} htmlFor="new-category">
          <span>Nome da categoria</span>
          <input
            id="new-category"
            type="text"
            value={name}
            maxLength={80}
            autoComplete="off"
            placeholder="Ex.: Camisetas"
            onChange={(event) => {
              setName(event.target.value);
              setError("");
              setFeedback("");
            }}
          />
        </label>
        <Button type="submit" disabled={loading || saving}>
          <Icon name="plus" />
          {saving ? "Criando..." : "Criar categoria"}
        </Button>
      </form>

      {error && <p className={styles.error} role="alert">{error}</p>}
      {feedback && <p className={styles.feedback} role="status">{feedback}</p>}
      {loadError ? (
        <div className={styles.loadError} role="alert">
          <p>{loadError}</p>
          <Button variant="secondary" onClick={() => {
            setLoading(true);
            setLoadError("");
            setRevision((value) => value + 1);
          }}>Tentar novamente</Button>
        </div>
      ) : loading ? (
        <p className={styles.status} role="status">Carregando categorias...</p>
      ) : categories.length ? (
        <ul className={styles.list} aria-label="Categorias cadastradas">
          {categories.map((category) => (
            <li key={category.id}>
              {editingCategory?.id === category.id ? (
                <div className={styles.editRow}>
                  <input
                    aria-label={`Novo nome para ${category.name}`}
                    value={editingName}
                    maxLength={80}
                    onChange={(event) => setEditingName(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter") void handleUpdate(category);
                      if (event.key === "Escape") {
                        setEditingCategory(null);
                        setEditingName("");
                      }
                    }}
                  />
                  <Button type="button" disabled={saving} onClick={() => void handleUpdate(category)}>
                    <Icon name="check" />
                  </Button>
                  <Button
                    type="button"
                    variant="secondary"
                    disabled={saving}
                    onClick={() => {
                      setEditingCategory(null);
                      setEditingName("");
                    }}
                  >
                    <Icon name="close" />
                  </Button>
                </div>
              ) : (
                <>
                  <span className={styles.categoryName}>{category.name}</span>
                  <div className={styles.categoryActions}>
                    <button
                      type="button"
                      aria-label={`Editar categoria ${category.name}`}
                      title="Editar"
                      disabled={saving}
                      onClick={() => {
                        setEditingCategory(category);
                        setEditingName(category.name);
                        setError("");
                        setFeedback("");
                      }}
                    >
                      <Icon name="edit" />
                    </button>
                    <button
                      type="button"
                      aria-label={`Excluir categoria ${category.name}`}
                      title="Excluir"
                      disabled={saving}
                      onClick={() => void handleDelete(category)}
                    >
                      <Icon name="trash" />
                    </button>
                  </div>
                </>
              )}
            </li>
          ))}
        </ul>
      ) : (
        <p className={styles.status}>Nenhuma categoria cadastrada.</p>
      )}
    </section>
  );
}
