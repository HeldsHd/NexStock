"use client";

import { useInventory } from "@/components/home/inventory-provider";
import { formatNumber } from "@/lib/dashboard";

export function MovementsCard() {
  const { summary, loading, error } = useInventory();
  const total = summary.incoming + summary.outgoing;
  const movements = [
    { label: "entradas", value: summary.incoming, className: "movement-fill--incoming" },
    { label: "saídas", value: summary.outgoing, className: "movement-fill--outgoing" },
  ];
  const unavailable = loading || Boolean(error);

  return (
    <section className="detail-card movements-card" id="movimentacoes" aria-labelledby="movements-title" tabIndex={-1}>
      <h2 id="movements-title" className="section-title">Movimentações</h2>
      <div className="movement-chart">
        {movements.map((movement) => (
          <div className="movement-row" key={movement.label}>
            <p>{unavailable ? "—" : formatNumber(movement.value)} {movement.label}</p>
            <div className="movement-track" role="meter" aria-label={movement.label} aria-valuemin={0} aria-valuemax={Math.max(total, 1)} aria-valuenow={unavailable ? 0 : movement.value} aria-valuetext={unavailable ? "Dados indisponíveis" : `${movement.value} ${movement.label} de ${total} movimentações`}>
              <span className={`movement-fill ${movement.className}`} style={{ width: `${total ? movement.value / total * 100 : 0}%` }} />
            </div>
          </div>
        ))}
      </div>
      <p className="movement-total"><strong>{unavailable ? "—" : formatNumber(total)}</strong> Movimentações</p>
    </section>
  );
}
