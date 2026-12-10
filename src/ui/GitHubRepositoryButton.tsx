import { useEffect, useState } from 'react';

const REPOSITORY = {
  owner: 'vighneshtule',
  name: 'duck-hunt',
  url: 'https://github.com/vighneshtule/duck-hunt',
};
const CACHE_KEY = `github-stars:${REPOSITORY.owner}/${REPOSITORY.name}`;
const CACHE_DURATION_MS = 15 * 60 * 1000;

interface StarCache {
  count: number;
  savedAt: number;
}

let requestInFlight: Promise<number | null> | null = null;

function readCachedStars(): number | null {
  try {
    const value = localStorage.getItem(CACHE_KEY);
    if (!value) return null;
    const cache = JSON.parse(value) as StarCache;
    return Number.isInteger(cache.count) && cache.count >= 0 && Date.now() - cache.savedAt < CACHE_DURATION_MS
      ? cache.count
      : null;
  } catch {
    return null;
  }
}

function fetchStars(): Promise<number | null> {
  if (!requestInFlight) {
    requestInFlight = fetch(`https://api.github.com/repos/${REPOSITORY.owner}/${REPOSITORY.name}`, {
      headers: { Accept: 'application/vnd.github+json' },
    })
      .then(async (response) => {
        if (!response.ok) return null;
        const repo = await response.json() as { stargazers_count?: unknown };
        const count = repo.stargazers_count;
        if (typeof count !== 'number' || !Number.isInteger(count) || count < 0) return null;
        try {
          localStorage.setItem(CACHE_KEY, JSON.stringify({ count, savedAt: Date.now() } satisfies StarCache));
        } catch {
          // A blocked storage API should not prevent showing a fresh API response.
        }
        return count;
      })
      .catch(() => null)
      .finally(() => { requestInFlight = null; });
  }
  return requestInFlight;
}

export function GitHubRepositoryButton() {
  const [starCount, setStarCount] = useState<number | null>(readCachedStars);

  useEffect(() => {
    let active = true;
    if (readCachedStars() === null) {
      void fetchStars().then((count) => {
        if (active && count !== null) setStarCount(count);
      });
    }
    return () => { active = false; };
  }, []);

  return (
    <a
      className="github-repository"
      href={REPOSITORY.url}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={starCount === null
        ? `Open ${REPOSITORY.owner}/${REPOSITORY.name} on GitHub`
        : `Open ${REPOSITORY.owner}/${REPOSITORY.name} on GitHub; ${starCount.toLocaleString()} stars`}
    >
      <svg className="github-mark" viewBox="0 0 16 16" aria-hidden="true">
        <path fill="currentColor" d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38l-.01-1.49c-2.23.48-2.7-.95-2.7-.95-.36-.92-.89-1.16-.89-1.16-.73-.5.06-.49.06-.49.8.06 1.22.82 1.22.82.71 1.21 1.87.86 2.33.66.07-.52.28-.86.51-1.06-1.78-.2-3.64-.89-3.64-3.96 0-.88.31-1.6.82-2.17-.08-.2-.36-1.02.08-2.13 0 0 .67-.21 2.2.83A7.65 7.65 0 0 1 8 4.33c.68 0 1.36.09 2 .27 1.53-1.04 2.2-.83 2.2-.83.44 1.11.16 1.93.08 2.13.51.57.82 1.29.82 2.17 0 3.08-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48l-.01 2.2c0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8Z" />
      </svg>
      <span className="github-name">{REPOSITORY.name}</span>
      <span className="github-stars" aria-label={starCount === null ? 'Star count unavailable' : `${starCount.toLocaleString()} stars`}>
        <svg viewBox="0 0 16 16" aria-hidden="true"><path fill="currentColor" d="m8 0 2.3 4.66 5.14.75-3.72 3.63.88 5.12L8 11.74l-4.6 2.42.88-5.12L.56 5.41l5.14-.75L8 0Z" /></svg>
        {starCount === null ? <span className="star-placeholder">Stars</span> : starCount.toLocaleString()}
      </span>
    </a>
  );
}
