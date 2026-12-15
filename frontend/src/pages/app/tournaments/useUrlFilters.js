import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router'
import { useDebouncedValue } from '../../../hooks/useDebouncedValue'

/**
 * Filters kept in the URL (same names as the API parameters), like the
 * fighters list: shareable, kept on reload. `update(changes)` writes them;
 * anything but the page goes back to page 1.
 *
 * `search` is the typed value; it reaches the URL once it settles (300 ms).
 */
export function useUrlFilters() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [search, setSearch] = useState(searchParams.get('search') ?? '')
  const debounced = useDebouncedValue(search.trim(), 300)

  function update(changes) {
    setSearchParams(
      (current) => {
        const next = new URLSearchParams(current)
        for (const [key, value] of Object.entries(changes)) {
          if (value === '' || value == null) next.delete(key)
          else next.set(key, String(value))
        }
        if (!('page' in changes)) next.delete('page')
        return next
      },
      { replace: true },
    )
  }

  const urlSearch = searchParams.get('search') ?? ''
  useEffect(() => {
    if (debounced !== urlSearch) update({ search: debounced })
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only when the typed value settles
  }, [debounced])

  const get = (key, fallback = '') => searchParams.get(key) ?? fallback
  const page = Number(searchParams.get('page') ?? 1) || 1

  return { searchParams, get, update, search, setSearch, urlSearch, page }
}
