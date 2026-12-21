import { getJson } from '../api/client.js';
import { useApiResource } from '../hooks/useApiResource.js';

type LeaderboardEntry = {
  teamName: string;
  totalPoints: number;
  rank: number;
};
type LeaderboardResponse = { leaderboard: LeaderboardEntry[] };

export default function Leaderboard() {
  const { data, loading, error } = useApiResource<LeaderboardResponse>('/api/leaderboard', getJson<LeaderboardResponse>);

  return (
    <section className="card h-100" aria-labelledby="leaderboard-heading">
      <div className="card-body">
        <h2 className="h4" id="leaderboard-heading">Leaderboard</h2>
        <p>Compare team point totals.</p>
        {loading && <p role="status">Loading leaderboard...</p>}
        {!loading && error && <p role="alert">Unable to load leaderboard: {error}</p>}
        {!loading && !error && data?.leaderboard.length === 0 && <p>No leaderboard entries found.</p>}
        {!loading && !error && data && data.leaderboard.length > 0 && (
          <ol className="list-group list-group-numbered">
            {data.leaderboard.map((entry) => (
              <li className="list-group-item d-flex justify-content-between" key={`${entry.rank}-${entry.teamName}`}>
                <span>{entry.teamName} (rank {entry.rank})</span>
                <strong>{entry.totalPoints} points</strong>
              </li>
            ))}
          </ol>
        )}
      </div>
    </section>
  );
}
