import { useEffect, useState } from 'react'
import { Pencil, Plus, Trash2, Wallet } from 'lucide-react'
import {
  createTripExpense,
  deleteTripExpense,
  getTripExpenses,
  updateTripExpense,
  type TripExpense,
  type TripExpenseTotals,
} from '../services/api'

interface TripExpensesProps {
  tripId: string
  canManage: boolean
}

function formatMoney(amount: number, currency: string) {
  try {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency,
      minimumFractionDigits: 2,
    }).format(amount)
  } catch {
    return `${amount.toFixed(2)} ${currency}`
  }
}

export default function TripExpenses({
  tripId,
  canManage,
}: TripExpensesProps) {
  const [expenses, setExpenses] = useState<TripExpense[]>([])
  const [totals, setTotals] = useState<TripExpenseTotals[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [description, setDescription] = useState('')
  const [amount, setAmount] = useState('')
  const [currency, setCurrency] = useState('EUR')
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    let active = true

    getTripExpenses(tripId)
      .then((response) => {
        if (active) {
          setExpenses(response.data.expenses)
          setTotals(response.data.totals)
        }
      })
      .catch((err: unknown) => {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : 'Unable to load estimated costs.'
          )
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [tripId, reloadKey])

  function resetForm() {
    setEditingId(null)
    setDescription('')
    setAmount('')
    setCurrency('EUR')
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (saving) return

    const parsedAmount = Number(amount)

    if (!description.trim()) {
      setError('Description is required.')
      return
    }

    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      setError('Amount must be a positive number.')
      return
    }

    if (!/^[A-Za-z]{3}$/.test(currency.trim())) {
      setError('Currency must be a 3-letter code.')
      return
    }

    setSaving(true)
    setError('')

    try {
      const payload = {
        description: description.trim(),
        amount: parsedAmount,
        currency: currency.trim().toUpperCase(),
      }

      if (editingId) {
        await updateTripExpense(tripId, editingId, payload)
      } else {
        await createTripExpense(tripId, payload)
      }

      resetForm()
      setReloadKey((value) => value + 1)
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to save the expense.'
      )
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete(expense: TripExpense) {
    if (saving) return

    setSaving(true)
    setError('')

    try {
      await deleteTripExpense(tripId, expense.id)
      setReloadKey((value) => value + 1)
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to remove the expense.'
      )
    } finally {
      setSaving(false)
    }
  }

  function handleEdit(expense: TripExpense) {
    setEditingId(expense.id)
    setDescription(expense.description)
    setAmount(String(expense.amount))
    setCurrency(expense.currency)
  }

  return (
    <section className="rounded-3xl border border-slate-200 bg-white p-7 shadow-sm sm:p-9">
      <div className="flex items-center gap-3">
        <Wallet size={23} className="text-teal-700" />
        <h2 className="text-2xl font-extrabold text-slate-900">
          Estimated Costs
        </h2>
      </div>

      <p className="mt-3 text-sm text-slate-500">
        These are estimates only. No online payment is processed.
      </p>

      {error && (
        <p
          role="alert"
          className="mt-5 rounded-xl bg-red-50 p-4 text-sm text-red-700"
        >
          {error}
        </p>
      )}

      {loading ? (
        <p className="mt-7 text-sm text-slate-500">
          Loading estimated costs...
        </p>
      ) : (
        <>
          {totals.length > 0 && (
            <div className="mt-6 flex flex-wrap gap-3">
              {totals.map((total) => (
                <div
                  key={total.currency}
                  className="rounded-2xl bg-teal-50 px-4 py-3 text-teal-800"
                >
                  <p className="text-xs font-semibold uppercase tracking-wide text-teal-700">
                    {total.currency} total
                  </p>
                  <p className="mt-1 text-lg font-extrabold">
                    {formatMoney(total.total, total.currency)}
                  </p>
                </div>
              ))}
            </div>
          )}

          {expenses.length === 0 ? (
            <p className="mt-7 rounded-2xl bg-slate-50 p-6 text-sm text-slate-500">
              No estimated costs yet.
              {canManage
                ? ' Add the first cost item below.'
                : ' The organizer has not added any costs.'}
            </p>
          ) : (
            <ul className="mt-7 space-y-3">
              {expenses.map((expense) => (
                <li
                  key={expense.id}
                  className="flex flex-col gap-3 rounded-2xl border border-slate-100 bg-slate-50 p-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div>
                    <p className="font-semibold text-slate-900">
                      {expense.description}
                    </p>
                    <p className="mt-1 text-sm text-slate-500">
                      {formatMoney(expense.amount, expense.currency)}
                    </p>
                  </div>

                  {canManage && (
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => handleEdit(expense)}
                        aria-label={`Edit ${expense.description}`}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                      >
                        <Pencil size={14} />
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDelete(expense)}
                        disabled={saving}
                        aria-label={`Remove ${expense.description}`}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-white px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-50 disabled:opacity-50"
                      >
                        <Trash2 size={14} />
                        Remove
                      </button>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}

          {canManage && (
            <form
              onSubmit={(event) => void handleSubmit(event)}
              className="mt-7 rounded-2xl border border-teal-100 bg-teal-50/50 p-5"
            >
              <div className="grid gap-4 sm:grid-cols-[1fr_140px_110px]">
                <label className="block text-sm font-semibold text-slate-700">
                  Description
                  <input
                    value={description}
                    onChange={(event) => setDescription(event.target.value)}
                    maxLength={120}
                    className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-normal outline-none focus:border-teal-600"
                    placeholder="Bus tickets"
                  />
                </label>

                <label className="block text-sm font-semibold text-slate-700">
                  Amount
                  <input
                    type="number"
                    min="0.01"
                    step="0.01"
                    value={amount}
                    onChange={(event) => setAmount(event.target.value)}
                    className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-normal outline-none focus:border-teal-600"
                    placeholder="120.00"
                  />
                </label>

                <label className="block text-sm font-semibold text-slate-700">
                  Currency
                  <input
                    value={currency}
                    onChange={(event) => setCurrency(event.target.value)}
                    maxLength={3}
                    className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-normal uppercase outline-none focus:border-teal-600"
                    placeholder="EUR"
                  />
                </label>
              </div>

              <div className="mt-4 flex flex-wrap gap-3">
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 rounded-xl bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-50"
                >
                  <Plus size={16} />
                  {saving
                    ? 'Saving...'
                    : editingId
                      ? 'Save Changes'
                      : 'Add Cost Item'}
                </button>

                {editingId && (
                  <button
                    type="button"
                    onClick={resetForm}
                    className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-100"
                  >
                    Cancel
                  </button>
                )}
              </div>
            </form>
          )}
        </>
      )}
    </section>
  )
}
