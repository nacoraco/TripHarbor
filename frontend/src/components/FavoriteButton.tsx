import { useEffect, useState } from 'react'
import { Heart } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import {
  addTripFavorite,
  getTripFavoriteStatus,
  removeTripFavorite,
} from '../services/api'

interface FavoriteButtonProps {
  tripId: string
}

export default function FavoriteButton({ tripId }: FavoriteButtonProps) {
  const { user } = useAuth()
  const userId = user?.id
  const isAllowed = Boolean(user && user.role !== 'ADMIN')
  const [favorited, setFavorited] = useState(false)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!isAllowed) return

    let active = true

    getTripFavoriteStatus(tripId)
      .then((response) => {
        if (active) setFavorited(response.data.favorited)
      })
      .catch((err: unknown) => {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : 'Unable to load favorite status.'
          )
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [tripId, userId, isAllowed])

  if (!isAllowed || !user) {
    return null
  }

  async function handleToggle() {
    if (saving) return

    setSaving(true)
    setError('')

    try {
      if (favorited) {
        await removeTripFavorite(tripId)
        setFavorited(false)
      } else {
        await addTripFavorite(tripId)
        setFavorited(true)
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to update favorites.'
      )
    } finally {
      setSaving(false)
    }
  }

  return (
    <div>
      <button
        type="button"
        onClick={() => void handleToggle()}
        disabled={loading || saving}
        aria-pressed={favorited}
        aria-label={
          favorited ? 'Remove trip from favorites' : 'Save trip to favorites'
        }
        className={`flex w-full items-center justify-center gap-2 rounded-xl border px-5 py-3 text-sm font-semibold transition disabled:opacity-50 ${
          favorited
            ? 'border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100'
            : 'border-slate-200 text-slate-700 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700'
        }`}
      >
        <Heart size={18} fill={favorited ? 'currentColor' : 'none'} />
        {loading
          ? 'Loading...'
          : favorited
            ? 'Saved to Favorites'
            : 'Save to Favorites'}
      </button>

      {error && (
        <p
          role="alert"
          className="mt-3 rounded-xl bg-red-50 p-3 text-sm text-red-700"
        >
          {error}
        </p>
      )}
    </div>
  )
}
