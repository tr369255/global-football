"use client";
import {
  BUY_FEATURE_COST, FREE_SPINS_FOR_BUY, MAX_FREE_MULTIPLIER, PAY_SYMBOLS, PAYTABLE,
  RETRIGGER_SCATTERS, RETRIGGER_SPINS, SCATTER_PAY,
} from "@/lib/lucky-cat/slot-engine";
import { SYMBOL_NAMES } from "./SlotSymbol";
import SlotTile from "./SlotTile";
import { formatCoins } from "./SlotReel";

export type BannerKind = "featureIntro" | "featureEnd" | "bigWin" | "bought" | "retrigger";
export interface Banner {
  kind: BannerKind;
  title: string;
  sub?: string;
  value?: number;
  spins?: number;
}

export function BannerOverlay({ banner }: { banner: Banner | null }) {
  if (!banner) return null;
  return (
    <div className="banner-layer" role="status">
      <div className={`banner-card banner-${banner.kind}`}>
        <div className="banner-title">{banner.title}</div>
        {banner.value !== undefined && <div className="banner-value">{formatCoins(banner.value)} xu</div>}
        {banner.spins !== undefined && <div className="banner-spins">{banner.spins} LƯỢT MIỄN PHÍ</div>}
        {banner.sub && <div className="banner-sub">{banner.sub}</div>}
      </div>
    </div>
  );
}

function PaytableSection() {
  return (
    <div className="paytable">
      <h3>LUẬT CHƠI</h3>
      <ul className="rules">
        <li>5 cột × 3 hàng, <b>243 ways</b>: thắng khi biểu tượng (hoặc WILD) xuất hiện liên tiếp từ cột 1 trở sang phải.</li>
        <li><b>WILD</b> thay thế mọi biểu tượng trả thưởng (trừ Rương) và tự trả thưởng theo dòng WILD.</li>
        <li><b>Rương kho báu</b> (Scatter): 3+ rương trả thưởng và mở vòng quay miễn phí (3: 10, 4: 12, 5+: 15 lượt).</li>
        <li>Trong vòng quay miễn phí, mỗi lượt thắng tăng hệ số ×1 (tối đa ×{MAX_FREE_MULTIPLIER}). {RETRIGGER_SCATTERS}+ rương cộng thêm {RETRIGGER_SPINS} lượt.</li>
        <li><b>Mua tính năng</b>: trả {BUY_FEATURE_COST}× cược để nhận {FREE_SPINS_FOR_BUY} lượt quay miễn phí.</li>
      </ul>

      <h3>BẢNG TRẢ THƯỞNG <span className="pay-note">(× cược cho mỗi ways)</span></h3>
      <div className="pay-grid">
        {PAY_SYMBOLS.map((symbol) => {
          const pay = PAYTABLE[symbol];
          return (
            <div key={symbol} className="pay-row">
              <div className="pay-icon"><SlotTile symbol={symbol} /></div>
              <div className="pay-name">{SYMBOL_NAMES[symbol]}{symbol === "wild" ? " (Wild)" : ""}</div>
              <div className="pay-values">3: {pay[0]}× · 4: {pay[1]}× · 5: {pay[2]}×</div>
            </div>
          );
        })}
        <div className="pay-row">
          <div className="pay-icon"><SlotTile symbol="chest" /></div>
          <div className="pay-name">{SYMBOL_NAMES.chest} (Scatter)</div>
          <div className="pay-values">3: {SCATTER_PAY[3]}× · 4: {SCATTER_PAY[4]}× · 5: {SCATTER_PAY[5]}×</div>
        </div>
      </div>
    </div>
  );
}

export function MenuModal({ open, muted, onClose, onToggleMute, onTopUp }: {
  open: boolean;
  muted: boolean;
  onClose: () => void;
  onToggleMute: () => void;
  onTopUp: () => void;
}) {
  if (!open) return null;
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-panel" role="dialog" aria-modal="true" aria-label="Menu" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <h2>MENU</h2>
          <button type="button" className="modal-close" onClick={onClose} aria-label="Đóng">✕</button>
        </div>
        <div className="modal-actions">
          <button type="button" className="menu-action" onClick={onToggleMute}>{muted ? "🔇 Bật âm thanh" : "🔊 Tắt âm thanh"}</button>
          <button type="button" className="menu-action" onClick={onTopUp}>＋ Nạp thêm 5.000 xu</button>
        </div>
        <PaytableSection />
      </div>
    </div>
  );
}
