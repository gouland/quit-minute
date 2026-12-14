import type { Genre, Movie, Series, WatchLog } from '../types'

const genres: Record<string, Genre> = {
  drama: { id: 18, name: 'Drama' },
  comedy: { id: 35, name: 'Comedy' },
  thriller: { id: 53, name: 'Thriller' },
  science: { id: 878, name: 'Science Fiction' },
}
type Entry = [string, string, number, number?]

const entries: Entry[] = [
  ['A Room Full of Rain', 'drama', 142, 15], ['The Orchard Was Empty', 'drama', 131, 22],
  ['All the Quiet Hours', 'drama', 117, 28], ['An Unsent Letter', 'drama', 108, 31],
  ['The Shape of Sunday', 'drama', 146, 38], ['Rooms We Left Behind', 'drama', 125, 38],
  ['A Brief Winter', 'drama', 97, 47], ['Clouds Over Colfax', 'drama', 104, 53],
  ['The Third Kitchen', 'drama', 136, 64], ['House of Dust', 'drama', 151, 74],
  ['October Again', 'drama', 112, 89], ['Four Miles Home', 'drama', 95],
  ['Your Other Birthday', 'comedy', 86], ['The Mayor of Snacks', 'comedy', 94],
  ['Dial M for Mild Inconvenience', 'comedy', 91, 44], ['Extremely Casual Friday', 'comedy', 83],
  ['Crimes Against Brunch', 'comedy', 98], ['Good Luck With That', 'comedy', 106, 72],
  ['The Last Breadstick', 'comedy', 90], ['Municipal Goblin', 'comedy', 88, 55],
  ['Where Is My Soup?', 'comedy', 93], ['Do Not RSVP', 'comedy', 101, 79],
  ['Car Park at Midnight', 'thriller', 103, 50], ['Door Number Zero', 'thriller', 92],
  ['No Signal After Dark', 'thriller', 131, 66], ['The Wrong Floor', 'thriller', 109, 74],
  ['All Lines Are Busy', 'thriller', 99], ['Keep the Lights On', 'thriller', 117, 83],
  ['The Last Elevator', 'thriller', 108], ['North Exit', 'thriller', 128, 94],
  ['The Window Across', 'thriller', 106], ['Cold Return', 'science', 137, 42],
  ['The Moon Has a Landlord', 'science', 97], ['Second Sun', 'science', 149, 63],
  ['What the Satellite Saw', 'science', 112, 71], ['Orbit of the Missing', 'science', 143, 74],
  ['Seven Yesterday', 'science', 125, 101], ['The Soft Apocalypse', 'science', 132],
  ['Please Hold for Earth', 'science', 95], ['A Very Small Black Hole', 'science', 110],
]

function movie([title, genre, runtimeMinutes]: Entry): Movie {
  return { tmdbId: null, title, posterPath: null, genres: [genres[genre]], runtimeMinutes }
}

export const demoLogs: WatchLog[] = entries.map((entry, index) => ({
  id: `demo-${index}`,
  movie: movie(entry),
  loggedAt: new Date(Date.UTC(2025, 8, 40 - index)).toISOString(),
  outcome: entry[3] === undefined ? { kind: 'finished' } : { kind: 'quit', minute: entry[3] },
}))

export const demoCandidates = ([
  ['Two Tickets to Nowhere', 'comedy', 87], ['The Quietest Divorce', 'drama', 116],
  ['An Unscheduled Ghost', 'comedy', 92], ['Lost Property', 'thriller', 96],
  ['Late Fee on Mars', 'science', 101], ['A Small Administrative Error', 'comedy', 90],
  ['The Blue Corridor', 'thriller', 114], ['Everyone Leaves Eventually', 'drama', 148],
  ['Weird Little Weekend', 'comedy', 98], ['The Vacuum Has Opinions', 'science', 122],
  ['The Key Doesn’t Fit', 'thriller', 107], ['The House Stays Empty', 'drama', 135],
] satisfies Entry[]).map(movie)

export const demoSeries: Series[] = [
  { tmdbId: null, title: 'Station After Midnight', posterPath: null, genres: [genres.science], seasons: [1, 2, 3] },
  { tmdbId: null, title: 'The Department of Small Fires', posterPath: null, genres: [genres.comedy], seasons: [0, 1, 2, 3, 4] },
]
