import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  CalendarDays,
  Compass,
  HeartOff,
  MapPin,
  UserRound,
} from 'lucide-react'
import {
  getMyFavorites,
  removeTripFavorite,
  type FavoriteTrip,
} from '../services/api'

function formatDate(value: string) {
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(value))
}

export default function FavoritesPage() {
  const [favorites, setFavorites] = useState<FavoriteTrip[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [removingId, setRemovingId] = useState<string | null>(null)

  useEffect(() => {
    let active = true

    async function load() {
      try {
        const response = await getMyFavorites()
        if (active) setFavorites(response.data)
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : 'Unable to load your favorite trips.'
          )
        }
      } finally {
        if (active) setLoading(false)
      }
    }

    void load()

    return () => {
      active = false
    }
  }, [])

  async function handleRemove(tripId: string) {
    if (removingId) return

    setRemovingId(tripId)
    setError('')

    try {
      await removeTripFavorite(tripId)
      setFavorites((current) =>
        current.filter((favorite) => favorite.trip.id !== tripId)
      )
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to remove this trip from favorites.'
      )
    } finally {
      setRemovingId(null)
    }
  }

  return (
    <main className="min-h-screen bg-slate-50 px-5 py-12">
      <div className="mx-auto max-w-7xl">
        <div className="mb-10">
          <p className="text-sm font-bold uppercase tracking-[0.2em] text-teal-700">
            Your Saved Adventures
          </p>
          <h1 className="mt-3 text-4xl font-extrabold text-slate-900">
            Favorite Trips
          </h1>
          <p className="mt-3 text-slate-500">
            Keep the trips you love in one place and return to them whenever
            you are ready to plan.
          </p>
        </div>

        {error && (
          <div className="mb-6 rounded-xl border border-red-200 bg-red-50 p-4 text-red-700">
            {error}
          </div>
        )}

        {loading ? (
          <div className="rounded-2xl bg-white p-14 text-center text-slate-500">
            Loading your favorite trips...
          </div>
        ) : favorites.length === 0 ? (
          <div className="rounded-3xl border border-slate-200 bg-white px-6 py-16 text-center">
            <HeartOff size={36} className="mx-auto text-teal-700" />
            <h2 className="mt-5 text-xl font-bold text-slate-900">
              No favorite trips yet
            </h2>
            <p className="mt-2 text-slate-500">
              Open a published trip and save it to favorites to see it here.
            </p>
            <Link
              to="/trips"
              className="mt-6 inline-flex items-center gap-2 rounded-xl bg-teal-700 px-5 py-3 font-semibold text-white hover:bg-teal-800"
            >
              Explore Trips <ArrowRight size={18} />
            </Link>
          </div>
        ) : (
          <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
            {favorites.map((favorite) => (
              <article
                key={favorite.id}
                className="flex flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm transition hover:shadow-lg"
              >
                <div className="relative h-48 bg-slate-200">
                  {favorite.trip.coverUrl ? (
                    <img
                      src={favorite.trip.coverUrl}
                      alt={favorite.trip.title}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center text-slate-400">
                      <Compass size={45} />
                    </div>
                  )}
                </div>

                <div className="flex flex-1 flex-col p-6">
                  <p className="text-xs font-bold uppercase tracking-wide text-teal-700">
                    {favorite.trip.category}
                  </p>
                  <h2 className="mt-2 text-xl font-extrabold text-slate-900">
                    {favorite.trip.title}
                  </h2>

                  <p className="mt-3 flex items-center gap-2 text-sm text-slate-500">
                    <MapPin size={16} />
                    {favorite.trip.destination.name},{' '}
                    {favorite.trip.destination.country}
                  </p>

                  <p className="mt-2 flex items-center gap-2 text-sm text-slate-500">
                    <CalendarDays size={16} />
                    {formatDate(favorite.trip.startDate)} –{' '}
                    {formatDate(favorite.trip.endDate)}
                  </p>

                  <p className="mt-2 flex items-center gap-2 text-sm text-slate-500">
                    <UserRound size={16} />
                    {favorite.trip.organizer.firstName}{' '}
                    {favorite.trip.organizer.lastName}
                  </p>

                  <div className="mt-auto flex flex-col gap-3 pt-6 sm:flex-row">
                    <Link
                      to={`/trips/${favorite.trip.id}`}
                      className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-teal-700 px-4 py-3 text-sm font-semibold text-white transition hover:bg-teal-800"
                    >
                      View Trip <ArrowRight size={17} />
                    </Link>

                    <button
                      type="button"
                      onClick={() => void handleRemove(favorite.trip.id)}
                      disabled={removingId === favorite.trip.id}
                      className="inline-flex items-center justify-center gap-2 rounded-xl border border-rose-200 px-4 py-3 text-sm font-semibold text-rose-700 transition hover:bg-rose-50 disabled:opacity-50"
                    >
                      <HeartOff size={17} />
                      {removingId === favorite.trip.id
                        ? 'Removing...'
                        : 'Remove'}
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </main>
  )
}
