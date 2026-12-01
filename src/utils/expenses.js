export function sumExpenses(items) {
  return items.reduce((cents, item) => cents + Math.round(Number(item.amount) * 100), 0) / 100
}

export function groupExpenses(items, keyOf) {
  const totals = new Map()
  for (const item of items) {
    const key = keyOf(item)
    totals.set(key, (totals.get(key) ?? 0) + Math.round(Number(item.amount) * 100))
  }
  return [...totals].map(([key, cents]) => ({ key, total: cents / 100 }))
}

export function expenseTotals(items, today) {
  const month = today.slice(0, 7)
  const year = today.slice(0, 4)
  return {
    all: sumExpenses(items),
    month: sumExpenses(items.filter((item) => item.expense_date.startsWith(month))),
    year: sumExpenses(items.filter((item) => item.expense_date.startsWith(year))),
  }
}
