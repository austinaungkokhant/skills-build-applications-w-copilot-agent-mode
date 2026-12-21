import { getJson } from '../api/client.js';
import { useApiResource } from '../hooks/useApiResource.js';

type Activity = {
  _id?: string;
  type: string;
  minutes: number;
  points: number;
  occurredAt?: string;
};

type ActivityResponse = { activities: Activity[] };

export default function Activities() {
  const { data, loading, error } = useApiResource<ActivityResponse>('/api/activities', getJson<ActivityResponse>);

  return (
    <section className="card h-100" aria-labelledby="activities-heading">
      <div className="card-body">
        <h2 className="h4" id="activities-heading">Activities</h2>
        <p>Track student activity minutes and points.</p>
        {loading && <p role="status">Loading activities...</p>}
        {!loading && error && <p role="alert">Unable to load activities: {error}</p>}
        {!loading && !error && data?.activities.length === 0 && <p>No activities found.</p>}
        {!loading && !error && data && data.activities.length > 0 && (
          <ul className="list-group">
            {data.activities.map((activity, index) => (
              <li className="list-group-item" key={activity._id ?? `${activity.type}-${index}`}>
                <strong>{activity.type}</strong>
                <span> — {activity.minutes} minutes, {activity.points} points</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
