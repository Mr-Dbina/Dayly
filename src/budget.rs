//! The daily-amount math. All money is whole cents.
use chrono::{Datelike, Months, NaiveDate};
use serde::Serialize;

#[derive(Debug, Serialize, PartialEq)]
pub struct Summary {
    pub days_in_month: i64,
    /// Days still to cover, counting today. 0 once the month is over.
    pub days_left: i64,
    /// Income minus plan items minus cushion: the pool that is divided per day.
    pub amount_left: i64,
    pub spent: i64,
    pub remaining: i64,
    /// What the pool gives per day before any spending.
    pub plan_per_day: i64,
    /// Today's allowance, recalculated from what is really left this morning.
    pub per_day: i64,
    /// Today's allowance minus today's spending. Negative means over.
    pub left_today: i64,
}

/// `month` is the first day of the month. `spending` holds (date, cents) inside that month.
pub fn summarize(month: NaiveDate, today: NaiveDate, amount_left: i64, spending: &[(NaiveDate, i64)]) -> Summary {
    let next = month + Months::new(1);
    let days_in_month = (next - month).num_days();
    let days_left = if today >= next {
        0
    } else if today < month {
        days_in_month
    } else {
        days_in_month - i64::from(today.day0())
    };
    let spent: i64 = spending.iter().map(|s| s.1).sum();
    let spent_today: i64 = spending.iter().filter(|s| s.0 == today).map(|s| s.1).sum();
    let remaining = amount_left - spent;
    let per_day = if days_left == 0 { 0 } else { (remaining + spent_today).max(0) / days_left };
    Summary {
        days_in_month,
        days_left,
        amount_left,
        spent,
        remaining,
        plan_per_day: amount_left.max(0) / days_in_month,
        per_day,
        left_today: per_day - spent_today,
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn d(y: i32, m: u32, day: u32) -> NaiveDate {
        NaiveDate::from_ymd_opt(y, m, day).unwrap()
    }

    #[test]
    fn uses_the_real_month_length() {
        for (y, m, days, cents) in [(2026, 11, 30, 14233), (2026, 12, 31, 13774), (2026, 2, 28, 15250), (2028, 2, 29, 14724)] {
            let s = summarize(d(y, m, 1), d(y, m, 1), 427_000, &[]);
            assert_eq!((s.days_in_month, s.per_day), (days, cents));
        }
    }

    #[test]
    fn recalculates_from_what_is_left() {
        let nov = d(2026, 11, 1);
        let s = summarize(nov, d(2026, 11, 14), 427_000, &[(d(2026, 11, 3), 180_500)]);
        assert_eq!((s.days_left, s.remaining, s.per_day), (17, 246_500, 14_500));
    }

    #[test]
    fn spending_today_lowers_today_but_not_the_allowance() {
        let nov = d(2026, 11, 1);
        let s = summarize(nov, d(2026, 11, 14), 427_000, &[(d(2026, 11, 3), 180_500), (d(2026, 11, 14), 20_000)]);
        assert_eq!((s.per_day, s.left_today), (14_500, -5_500));
    }

    #[test]
    fn last_day_past_future_and_overspent() {
        let nov = d(2026, 11, 1);
        assert_eq!(summarize(nov, d(2026, 11, 30), 5_000, &[]).per_day, 5_000);
        assert_eq!(summarize(nov, d(2026, 12, 1), 5_000, &[]).days_left, 0);
        assert_eq!(summarize(nov, d(2026, 10, 31), 3_000, &[]).per_day, 100);
        let over = summarize(nov, d(2026, 11, 14), 1_000, &[(d(2026, 11, 2), 3_000)]);
        assert_eq!((over.per_day, over.remaining), (0, -2_000));
    }
}
