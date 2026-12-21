import { getJson } from '../api/client.js';
import { useApiResource } from '../hooks/useApiResource.js';

const userEmail = 'mona@example.com';
const suggestionsPath = `/api/workouts/suggestions/${encodeURIComponent(userEmail)}`;

type WorkoutSuggestion = {
  _id?: string;
  title: string;
  focus?: string;
  minutes?: number;
  difficulty?: string;
  reason: string;
};
type WorkoutResponse = { suggestions: WorkoutSuggestion[] };

export default function Workouts() {
  const { data, loading, error } = useApiResource<WorkoutResponse>(suggestionsPath, getJson<WorkoutResponse>);

  return (
    <section className="card h-100" aria-labelledby="workouts-heading">
      <div className="card-body">
        <h2 className="h4" id="workouts-heading">Workout suggestions</h2>
        <p>Recommend workouts from activity patterns.</p>
        {loading && <p role="status">Loading workout suggestions...</p>}
        {!loading && error && <p role="alert">Unable to load workout suggestions: {error}</p>}
        {!loading && !error && data?.suggestions.length === 0 && <p>No workout suggestions available.</p>}
        {!loading && !error && data && data.suggestions.length > 0 && (
          <ul className="list-group">
            {data.suggestions.map((suggestion, index) => (
              <li className="list-group-item" key={suggestion._id ?? `${suggestion.title}-${index}`}>
                <h3 className="h5">{suggestion.title}</h3>
                {suggestion.focus && <p className="mb-1">Focus: {suggestion.focus}</p>}
                {suggestion.minutes !== undefined && <p className="mb-1">Duration: {suggestion.minutes} minutes</p>}
                {suggestion.difficulty && <p className="mb-1">Difficulty: {suggestion.difficulty}</p>}
                <p className="mb-0">Reason: {suggestion.reason}</p>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
