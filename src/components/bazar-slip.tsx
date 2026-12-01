import styles from "./bazar-slip.module.css";
import { slipHandFont, slipLetterFont, slipPrintFont } from "./slip-fonts";

import type { DayTotals, RoomDayRow } from "@/lib/calc";
import {
  formatBengaliNumericDate,
  toBengaliDigits,
  type DateKey,
} from "@/lib/dates";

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

/** A taka figure as it would be written in by hand: no symbol, no commas. */
function money(amount: number): string {
  const sign = amount < 0 ? "−" : "";
  return `${sign}${bn(Math.abs(Math.round(amount)))}`;
}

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

/** Something written in on the form, in pen. */
function Hand({
  children,
  red = false,
  className = "",
}: {
  children: React.ReactNode;
  red?: boolean;
  className?: string;
}) {
  return (
    <span className={`${styles.hand} ${red ? styles.redPen : ""} ${className}`}>
      {children}
    </span>
  );
}

/** A room's meal count written in, its guests added in red pen: "২+১G". */
function MealCell({ members, guests }: { members: number; guests: number }) {
  return (
    <td className={styles.mealCell}>
      <Hand className={members === 0 && guests === 0 ? styles.zero : ""}>
        {bn(members)}
      </Hand>
      {guests > 0 ? (
        <Hand red>
          +{bn(guests)}
          <span className={`${styles.guestLetter} ${slipLetterFont.className}`}>G</span>
        </Hand>
      ) : null}
    </td>
  );
}

function MoneyRow({
  label,
  count,
  rate,
  amount,
  red = false,
}: {
  label: string;
  count?: number;
  rate?: number;
  amount: number | string;
  red?: boolean;
}) {
  return (
    <tr>
      <td className={styles.moneyLabel}>{label}</td>
      <td className={styles.moneyFormula}>
        {count !== undefined ? <Hand red={red}>{bn(count)}</Hand> : null}
        {rate !== undefined ? <span className={styles.rate}> ×{bn(rate)}</span> : null}
      </td>
      <td className={styles.moneyAmount}>
        <Hand red={red}>{typeof amount === "number" ? money(amount) : amount}</Hand>
      </td>
    </tr>
  );
}

/**
 * The daily bazar slip, drawn like the mess's printed paper form and filled in
 * as if by pen: the form's own text is in a print face, every figure in a hand
 * face (guests and deductions in red pen). The room grid is on the left and
 * the money box on the right. It is narrow and tall so the exported image fits
 * a phone screen, so the hostel header and the menu box are left off.
 */
export function BazarSlip({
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
  const showSehri = ramadanMode && totals.sehriCount > 0;
  const rate = totals.rateCard;
  // মোট is one number per meal: members and guests together.
  const nightTotal =
    totals.nightCount + rooms.reduce((total, room) => total + nightGuests(room), 0);
  const noonTotal =
    totals.noonCount + rooms.reduce((total, room) => total + noonGuests(room), 0);
  const extraTotal = totals.extraItems
    .filter((item) => item.category !== "MANAGER_FEE")
    .reduce((total, item) => total + item.amount, 0);

  return (
    <div
      className={`${styles.slip} ${slipPrintFont.className}`}
      style={
        {
          "--slip-hand": slipHandFont.style.fontFamily,
        } as React.CSSProperties
      }
      lang="bn"
    >
      <div className={styles.metaRow}>
        <span>
          তারিখ:{" "}
          <span className={styles.blank}>
            <Hand>{formatBengaliNumericDate(date)}</Hand>
          </span>
        </span>
        <span>
          বাজারকারী রুম নং:{" "}
          <span className={styles.blank}>
            <Hand>{dutyRoomNumbers.map((room) => bn(room)).join(" + ")}</Hand>
            {khalaDidShopping ? (
              <Hand red>{dutyRoomNumbers.length > 0 ? " · " : ""}খালা</Hand>
            ) : null}
          </span>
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
              <tr key={room.roomId}>
                <td className={styles.roomNo}>{bn(room.roomNumber)}</td>
                <MealCell members={room.nightCount} guests={nightGuests(room)} />
                <MealCell members={room.noonCount} guests={noonGuests(room)} />
              </tr>
            ))}
            <tr className={styles.totalRow}>
              <td className={styles.roomNo}>মোট</td>
              <td className={styles.mealCell}>
                <Hand>{bn(nightTotal)}</Hand>
              </td>
              <td className={styles.mealCell}>
                <Hand>{bn(noonTotal)}</Hand>
              </td>
            </tr>
          </tbody>
        </table>

        <table className={styles.moneyTable}>
          <tbody>
            <MoneyRow
              label="ফুল মিল"
              count={totals.fullCount}
              rate={rate?.fullMealRate ?? 0}
              amount={totals.fullAmount}
            />
            <MoneyRow
              label="হাফ মিল"
              count={totals.halfCount}
              rate={rate?.halfMealRate ?? 0}
              amount={totals.halfAmount}
            />
            <MoneyRow
              label="গেস্ট ফুল মিল"
              count={totals.guestFullCount}
              rate={rate?.guestFullRate ?? 0}
              amount={totals.guestFullAmount}
            />
            <MoneyRow
              label="গেস্ট হাফ"
              count={totals.guestHalfCount}
              rate={rate?.guestHalfRate ?? 0}
              amount={totals.guestHalfAmount}
            />
            {totals.guestDeductionAmount > 0 ? (
              <MoneyRow
                label="অতিথির খাবারে ৫ টাকা"
                count={totals.guestFullCount + totals.guestHalfCount}
                rate={5}
                amount={-totals.guestDeductionAmount}
                red
              />
            ) : null}
            {showSehri ? (
              <MoneyRow
                label="সেহরি"
                count={totals.sehriCount}
                rate={rate?.sehriRate ?? 0}
                amount={totals.sehriAmount}
              />
            ) : null}
            <MoneyRow label="অতিরিক্ত" amount={`+${money(extraTotal)}`} />
            {totals.managerFeeAmount > 0 ? (
              <MoneyRow
                label="ম্যানেজার ফি"
                amount={-totals.managerFeeAmount}
                red
              />
            ) : null}
            {totals.deductionAmount > 0 ? (
              <MoneyRow
                label={`বাদ${deductionReason ? ` (${deductionReason})` : ""}`}
                amount={-totals.deductionAmount}
                red
              />
            ) : null}
            <tr className={`${styles.sumRow} ${styles.keyRow}`}>
              <td className={styles.moneyLabel} colSpan={2}>
                মোট টাকা =
              </td>
              <td className={styles.moneyAmount}>
                <Hand>{money(totals.totalBudget)}</Hand>
              </td>
            </tr>
            <tr className={styles.gapRow}>
              <td colSpan={3} />
            </tr>
            <tr className={styles.keyRow}>
              <td className={styles.moneyLabel} colSpan={2}>
                বাজার খরচ =
              </td>
              <td className={styles.moneyAmount}>
                <Hand>{money(actualExpense)}</Hand>
              </td>
            </tr>
            <tr className={styles.keyRow}>
              <td className={styles.moneyLabel} colSpan={2}>
                প্রদত্ত টাকা =
              </td>
              <td className={styles.moneyAmount}>
                <Hand>{money(advanceGiven)}</Hand>
              </td>
            </tr>
            <tr className={styles.keyRow}>
              <td className={styles.moneyLabel} colSpan={2}>
                ফেরত টাকা =
              </td>
              <td className={styles.moneyAmount}>
                <Hand red={changeReturned < 0}>{money(changeReturned)}</Hand>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}
