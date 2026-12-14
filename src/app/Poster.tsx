import { useState } from 'react'
import { posterUrl } from '../lib/tmdb'
import { Icon } from './Icon'

export function Poster({ path }: { path: string | null }) {
  const [failedPath, setFailedPath] = useState<string | null>(null)
  const url = posterUrl(path)
  return <span className="poster" aria-hidden="true">
    {url && failedPath !== url
      ? <img src={url} alt="" loading="lazy" onError={() => setFailedPath(url)} />
      : <Icon name="film" size={19} />}
  </span>
}
