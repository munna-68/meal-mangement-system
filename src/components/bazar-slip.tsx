import styles from "./bazar-slip.module.css";

import type { DayTotals, RoomDayRow } from "@/lib/calc";
import {
  formatBengaliNumericDate,
  toBengaliDigits,
  type DateKey,
} from "@/lib/dates";
import { formatTakaBengali } from "@/lib/money";

export interface BazarSlipProps {
  hostelName: string;
  address: string;
  date: DateKey;
  dutyRoomNumbers: string[];
  khalaDidShopping: boolean;
  rooms: RoomDayRow[];
  totals: DayTotals;
  deductionReason: string | null;
  advanceGiven: number;
  actualExpense: number;
  changeReturned: number;
  ramadanMode: boolean;
}

const bn = toBengaliDigits;

/** Guests eating at night: full guests plus half-night guests. */
function nightGuests(
  row: Pick<RoomDayRow, "guestFullCount" | "guestHalfCount" | "guestHalfDayCount">,
) {
  return row.guestFullCount + row.guestHalfCount - row.guestHalfDayCount;
}

/** Guests eating at noon: full guests plus half-day guests. */
function noonGuests(row: Pick<RoomDayRow, "guestFullCount" | "guestHalfDayCount">) {
  return row.guestFullCount + row.guestHalfDayCount;
}

/** A meal count with the guests noted in red pen, e.g. "১+২G". */
function MealCell({ members, guests }: { members: number; guests: number }) {
  return (
    <td className={styles.mealCount}>
      {bn(members)}
      {guests > 0 ? (
        <span className={styles.guestMark}>+{bn(guests)}G</span>
      ) : null}
    </td>
  );
}

/**
 * The daily bazar slip, laid out to match the mess's paper form: the room grid
 * on the left (রাত / দুপুর per room, guests noted as "২+১") and the money box on
 * the right. There is deliberately no menu section.
 */
export function BazarSlip({
  hostelName,
  address,
  date,
  dutyRoomNumbers,
  khalaDidShopping,
  rooms,
  totals,
  deductionReason,
  advanceGiven,
  actualExpense,
  changeReturned,
  ramadanMode,
}: BazarSlipProps) {
  const dutyLabel =
    dutyRoomNumbers.length > 0
      ? dutyRoomNumbers.map((room) => `রুম ${bn(room)}`).join(" + ")
      : "নির্ধারিত হয়নি";

  const showSehri = ramadanMode && totals.sehriCount > 0;
  const rate = totals.rateCard;
  const grandNightGuests = rooms.reduce(
    (total, room) => total + nightGuests(room),
    0,
  );
  const grandNoonGuests = rooms.reduce(
    (total, room) => total + noonGuests(room),
    0,
  );

  return (
    <div className={styles.slip} lang="bn">
      <div className={styles.header}>
        <div className={styles.hostel}>{hostelName}</div>
        <div className={styles.address}>{address}</div>
        <div className={styles.title}>মিলের হিসাব</div>
      </div>

      <div className={styles.metaRow}>
        <span>
          তারিখ:{" "}
          <span className={styles.metaStrong}>
            {formatBengaliNumericDate(date)}
          </span>
        </span>
        <span>
          বাজারকারী রুম নং:{" "}
          <span className={styles.metaStrong}>{dutyLabel}</span>
        </span>
      </div>

      <div className={styles.body}>
        <table className={styles.roomTable}>
          <thead>
            <tr>
              <th>রুম নং</th>
              <th>রাত</th>
              <th>দুপুর</th>
            </tr>
          </thead>
          <tbody>
            {rooms.map((room) => (
              <tr key={room.roomId} className={styles.roomRow}>
                <td className={styles.roomNo}>{bn(room.roomNumber)}</td>
                <MealCell members={room.nightCount} guests={nightGuests(room)} />
                <MealCell members={room.noonCount} guests={noonGuests(room)} />
              </tr>
            ))}
            <tr className={styles.filler} aria-hidden>
              <td />
              <td />
              <td />
            </tr>
            <tr className={styles.grandTotal}>
              <td>মোট</td>
              <MealCell members={totals.nightCount} guests={grandNightGuests} />
              <MealCell members={totals.noonCount} guests={grandNoonGuests} />
            </tr>
          </tbody>
        </table>

        <div className={styles.moneyCol}>
          <div className={styles.moneyBox}>
            <div className={styles.moneyRow}>
              <span className={styles.moneyLabel}>ফুল মিল</span>
              <span className={styles.moneyFormula}>
                {bn(totals.fullCount)} × {bn(rate?.fullMealRate ?? 0)} =
              </span>
              <span className={styles.moneyAmount}>
                {formatTakaBengali(totals.fullAmount)}
              </span>
            </div>

            <div className={styles.moneyRow}>
              <span className={styles.moneyLabel}>হাফ মিল</span>
              <span className={styles.moneyFormula}>
                {bn(totals.halfCount)} × {bn(rate?.halfMealRate ?? 0)} =
              </span>
              <span className={styles.moneyAmount}>
                {formatTakaBengali(totals.halfAmount)}
              </span>
            </div>

            <div className={styles.moneyRow}>
              <span className={styles.moneyLabel}>গেস্ট ফুল মিল</span>
              <span className={styles.moneyFormula}>
                {bn(totals.guestFullCount)} × {bn(rate?.guestFullRate ?? 0)} =
              </span>
              <span className={styles.moneyAmount}>
                {formatTakaBengali(totals.guestFullAmount)}
              </span>
            </div>

            <div className={styles.moneyRow}>
              <span className={styles.moneyLabel}>গেস্ট হাফ</span>
              <span className={styles.moneyFormula}>
                {bn(totals.guestHalfCount)} × {bn(rate?.guestHalfRate ?? 0)} =
              </span>
              <span className={styles.moneyAmount}>
                {formatTakaBengali(totals.guestHalfAmount)}
              </span>
            </div>

            {totals.guestDeductionAmount > 0 ? (
              <div className={`${styles.moneyRow} ${styles.deductionRow}`}>
                <span className={styles.moneyLabel}>
                  অতিথির খাবারে
                  <br />
                  ৫ টাকা
                </span>
                <span className={styles.moneyFormula}>
                  {bn(totals.guestFullCount + totals.guestHalfCount)} × {bn(5)} =
                </span>
                <span className={styles.moneyAmount}>
                  −{formatTakaBengali(totals.guestDeductionAmount)}
                </span>
              </div>
            ) : null}

            {showSehri ? (
              <div className={styles.moneyRow}>
                <span className={styles.moneyLabel}>সেহরি</span>
                <span className={styles.moneyFormula}>
                  {bn(totals.sehriCount)} × {bn(rate?.sehriRate ?? 0)} =
                </span>
                <span className={styles.moneyAmount}>
                  {formatTakaBengali(totals.sehriAmount)}
                </span>
              </div>
            ) : null}

            <div className={styles.moneyDivider} />

            {totals.extraItems.filter((i) => i.category !== "MANAGER_FEE").length > 0 ? (
              totals.extraItems
                .filter((i) => i.category !== "MANAGER_FEE")
                .map((item) => (
                  <div className={styles.moneyRow} key={item.id}>
                    <span className={styles.moneyLabel}>
                      {item.category === "RECURRING_DAILY"
                        ? "দৈনিক অতিরিক্ত"
                        : item.label}
                    </span>
                    <span className={styles.moneyFormula} />
                    <span className={styles.moneyAmount}>
                      +{formatTakaBengali(item.amount)}
                    </span>
                  </div>
                ))
            ) : (
              <div className={styles.moneyRow}>
                <span className={styles.moneyLabel}>অতিরিক্ত</span>
                <span className={styles.moneyFormula} />
                <span className={styles.moneyAmount}>
                  +{formatTakaBengali(0)}
                </span>
              </div>
            )}

            {totals.managerFeeAmount > 0 ? (
              <div className={`${styles.moneyRow} ${styles.deductionRow}`}>
                <span className={styles.moneyLabel}>ম্যানেজার ফি</span>
                <span className={styles.moneyFormula} />
                <span className={styles.moneyAmount}>
                  −{formatTakaBengali(totals.managerFeeAmount)}
                </span>
              </div>
            ) : null}

            {totals.deductionAmount > 0 ? (
              <div className={`${styles.moneyRow} ${styles.deductionRow}`}>
                <span className={styles.moneyLabel}>
                  বাদ
                  {deductionReason ? ` — ${deductionReason}` : ""}
                </span>
                <span className={styles.moneyFormula} />
                <span className={styles.moneyAmount}>
                  −{formatTakaBengali(totals.deductionAmount)}
                </span>
              </div>
            ) : null}

            <div className={`${styles.moneyRow} ${styles.moneyTotal}`}>
              <span className={styles.moneyLabel}>মোট টাকা =</span>
              <span className={styles.moneyFormula} />
              <span className={styles.moneyAmount}>
                {formatTakaBengali(totals.totalBudget)}
              </span>
            </div>
          </div>

          <div className={styles.cashBox}>
            <div className={styles.moneyRow}>
              <span className={styles.moneyLabel}>লক্ষ্য বাজেট</span>
              <span className={styles.moneyAmount}>
                {formatTakaBengali(actualExpense)}
              </span>
            </div>

            <div className={styles.moneyRow}>
              <span className={styles.moneyLabel}>প্রদত্ত টাকা</span>
              <span className={styles.moneyAmount}>
                {formatTakaBengali(advanceGiven)}
              </span>
            </div>

            <div className={styles.moneyRow}>
              <span className={styles.moneyLabel}>ফেরত টাকা</span>
              <span className={styles.moneyAmount}>
                {formatTakaBengali(changeReturned)}
              </span>
            </div>
          </div>
        </div>
      </div>

      {khalaDidShopping ? (
        <div className={styles.footerNote}>
          <span className={styles.khalaNote}>খালা বাজার করেছে।</span>
        </div>
      ) : null}

      <div className={styles.footerNote}>
        বাজেট নির্ধারিত রেট অনুযায়ী — প্রকৃত খরচ আলাদাভাবে হিসাব করা হয়।
      </div>
    </div>
  );
}
