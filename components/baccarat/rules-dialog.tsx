'use client'

import { useEffect } from 'react'
import { X } from 'lucide-react'
import { ALL_BETS, CHIPS, TABLES, formatMoney } from '@/lib/baccarat'

export function RulesDialog({ onClose }: { onClose: () => void }) {
  useEffect(() => {
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [onClose])

  return (
    <div
      className="bc-dialogBackdrop"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <div className="bc-dialog" role="dialog" aria-modal="true" aria-labelledby="bc-rules-title">
        <header className="bc-dialogHead">
          <div>
            <h2 id="bc-rules-title" className="bc-dialogTitle">
              Luật chơi &amp; tỷ lệ trả thưởng
            </h2>
            <p className="bc-dialogSub">Baccarat 6 bộ bài · 4 bàn chơi song song · tiền ảo</p>
          </div>
          <button type="button" className="bc-iconBtn bc-iconBtnPlain bc-dialogClose" aria-label="Đóng" onClick={onClose}>
            <X size={16} aria-hidden="true" />
          </button>
        </header>

        <div className="bc-dialogBody">
          <div className="bc-rules">
            <section>
              <h3>Cách tính điểm</h3>
              <p>
                Lá A tính 1 điểm, lá 2–9 tính số điểm tương ứng, lá 10, J, Q, K tính 0 điểm. Tổng điểm chỉ lấy hàng đơn
                vị (ví dụ 7 + 8 = 15 → 5 điểm). Cửa nào điểm cao hơn thì thắng; bằng nhau là Hòa.
              </p>
            </section>

            <section>
              <h3>Luật lá thứ ba</h3>
              <ul>
                <li>Thắng tự nhiên: nếu một cửa đạt 8 hoặc 9 điểm với 2 lá đầu tiên, ván bài dừng ngay.</li>
                <li>Nhà con rút thêm khi tổng 2 lá từ 0–5 điểm và dừng lại ở 6–7 điểm.</li>
                <li>Nhà cái rút thêm theo bảng quy định, phụ thuộc vào lá thứ ba (nếu có) của Nhà con.</li>
              </ul>
            </section>

            <section>
              <h3>Tỷ lệ trả thưởng</h3>
              <table className="bc-rulesTable">
                <thead>
                  <tr>
                    <th scope="col">Cửa</th>
                    <th scope="col">Tỷ lệ</th>
                    <th scope="col">Điều kiện thắng</th>
                  </tr>
                </thead>
                <tbody>
                  {ALL_BETS.map((spot) => (
                    <tr key={spot.type}>
                      <th scope="row">{spot.label}</th>
                      <td>{spot.odds}</td>
                      <td>{spot.description}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>

            <section>
              <h3>Bốn bàn chơi, số dư riêng</h3>
              <ul>
                <li>
                  Bàn 1 đến bàn 4 chạy song song theo thời gian thực. Chọn bàn ở thanh phía trên bàn chơi để chuyển sang
                  xem và cược ở bàn đó.
                </li>
                <li>
                  Mỗi bàn có số dư riêng (khởi điểm {formatMoney(TABLES[0].initialBalance)} đồng), bộ bài riêng, phiếu
                  cược nhanh riêng và lịch sử cầu riêng — cược ở bàn này không ảnh hưởng đến số dư bàn khác.
                </li>
              </ul>
              <ul className="bc-tableLimits">
                {TABLES.map((table) => (
                  <li key={table.id}>
                    <span>
                      Bàn {table.index} · {table.city} ({table.roomCode})
                    </span>
                    <b>Hạn mức mỗi cửa: {formatMoney(table.maxBet)} đồng</b>
                  </li>
                ))}
              </ul>
            </section>

            <section>
              <h3>Quy định bàn chơi</h3>
              <ul>
                <li>Mỗi ván có 20 giây đặt cược; hết giờ hệ thống tự chia bài. Bạn có thể bấm “Đặt cược” để chốt sớm.</li>
                <li>
                  Mệnh giá chip: {CHIPS.map((chip) => formatMoney(chip.value)).join(', ')} đồng. Hạn mức tối đa mỗi cửa
                  trong một ván tính theo từng bàn như bảng trên.
                </li>
                <li>Khi kết quả Hòa, cược Nhà con và Nhà cái được hoàn trả.</li>
                <li>Đây là bàn chơi mô phỏng bằng tiền ảo, không dùng tiền thật và không quy đổi ra tiền thật.</li>
              </ul>
            </section>
          </div>
        </div>

        <footer className="bc-dialogFoot">
          <button type="button" className="bc-btn bc-btnPrimary" autoFocus onClick={onClose}>
            Đã hiểu
          </button>
        </footer>
      </div>
    </div>
  )
}
