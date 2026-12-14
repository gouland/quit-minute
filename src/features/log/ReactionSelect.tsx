import type { Reaction } from '../../types'

export function ReactionSelect({ reaction, label, onChange }: {
  reaction?: Reaction
  label: string
  onChange: (reaction: Reaction | undefined) => void
}) {
  return <select className="reaction-select" aria-label={label} value={reaction ?? ''} onChange={(event) => {
    const value = event.target.value
    onChange(value === 'liked' || value === 'disliked' ? value : undefined)
  }}>
    <option value="">No reaction</option>
    <option value="liked">Liked it</option>
    <option value="disliked">Not for me</option>
  </select>
}
