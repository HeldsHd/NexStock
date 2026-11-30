"use client";

import { useInventory } from "@/components/home/inventory-provider";
import { SummaryCard } from "@/components/home/summary-card";
import { Button } from "@/components/ui/button";
import { formatCurrency, formatNumber } from "@/lib/dashboard";

export function StockSummary() {
  const { summary, loading, error, reload } = useInventory();
  const displayNumber = (value: number) => loading || error ? "—" : formatNumber(value);

  return (
    <section className="stock-summary" aria-labelledby="stock-summary-title">
      <h2 id="stock-summary-title" className="section-title">Resumo do estoque</h2>
      {error && (
        <div role="alert">
          <p className="form-error">{error}</p>
          <Button variant="secondary" onClick={reload}>Tentar novamente</Button>
        </div>
      )}
      <div className="summary-grid">
        <SummaryCard label="Total de produtos" value={displayNumber(summary.totalProducts)} description="No catálogo" />
        <SummaryCard label="Valor em estoque" value={loading || error ? "—" : formatCurrency(summary.stockValue)} description="Custo total" />
        <SummaryCard label="Movimentações" value={displayNumber(summary.incoming + summary.outgoing)} description={`${displayNumber(summary.incoming)} entradas · ${displayNumber(summary.outgoing)} saídas`} />
        <SummaryCard label="Precisa repor" value={displayNumber(summary.lowStock + summary.outOfStock)} description={`${displayNumber(summary.lowStock)} baixos · ${displayNumber(summary.outOfStock)} esgotados`} warning />
      </div>
    </section>
  );
}
