"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { listMovements, type StockMovement } from "@/lib/movements";
import { listProducts, type CatalogProduct } from "@/lib/products";
import { Icon } from "@/components/ui/icon";

type InventorySummary = {
  totalProducts: number;
  stockValue: number;
  incoming: number;
  outgoing: number;
  lowStock: number;
  outOfStock: number;
};

type InventoryContextValue = {
  products: CatalogProduct[];
  summary: InventorySummary;
  loading: boolean;
  error: string;
  reload: () => void;
  addProduct: () => void;
};

const InventoryContext = createContext<InventoryContextValue | null>(null);

export function InventoryProvider({ children }: { children: ReactNode }) {
  const [products, setProducts] = useState<CatalogProduct[]>([]);
  const [movements, setMovements] = useState<StockMovement[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [revision, setRevision] = useState(0);
  const [showConfirmation, setShowConfirmation] = useState(false);

  useEffect(() => {
    const controller = new AbortController();

    async function loadInventory() {
      try {
        const [productResult, movementResult] = await Promise.all([
          listProducts(controller.signal),
          listMovements(controller.signal),
        ]);
        if (!controller.signal.aborted) {
          setProducts(productResult);
          setMovements(movementResult);
          setError("");
        }
      } catch (cause) {
        if (!controller.signal.aborted) {
          setError(cause instanceof TypeError
            ? "Não foi possível conectar ao servidor. Verifique se a API e o banco de dados estão ativos."
            : cause instanceof Error
              ? cause.message
              : "Não foi possível carregar os dados do estoque.");
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    void loadInventory();
    return () => controller.abort();
  }, [revision]);

  const summary = {
    totalProducts: products.length,
    stockValue: products.reduce((total, product) => total + product.unitCost * product.quantity, 0),
    incoming: movements.filter((movement) => movement.type === "entrada").length,
    outgoing: movements.filter((movement) => movement.type === "saida").length,
    lowStock: products.filter((product) => product.quantity > 0 && product.quantity <= (product.minimumStock ?? 0)).length,
    outOfStock: products.filter((product) => product.quantity === 0).length,
  };

  function reload() {
    setLoading(true);
    setError("");
    setRevision((value) => value + 1);
  }

  function addProduct() {
    setShowConfirmation(true);
    reload();
  }

  return (
    <InventoryContext.Provider value={{ products, summary, loading, error, reload, addProduct }}>
      {children}
      {showConfirmation && (
        <div className="toast" role="status">
          <Icon name="check" />
          <p>Produto salvo no banco de dados.</p>
          <button type="button" className="icon-button" onClick={() => setShowConfirmation(false)} aria-label="Fechar confirmação">
            <Icon name="close" />
          </button>
        </div>
      )}
    </InventoryContext.Provider>
  );
}

export function useInventory() {
  const context = useContext(InventoryContext);

  if (!context) {
    throw new Error("useInventory deve ser usado dentro de InventoryProvider.");
  }

  return context;
}
