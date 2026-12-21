import { getJson } from '../api/client.js';
import { useApiResource } from '../hooks/useApiResource.js';

type TeamMember = string | { _id?: string; name?: string };
type Team = {
  _id?: string;
  name: string;
  mascot: string;
  members: TeamMember[];
};
type TeamResponse = { teams: Team[] };

export default function Teams() {
  const { data, loading, error } = useApiResource<TeamResponse>('/api/teams', getJson<TeamResponse>);

  return (
    <section className="card h-100" aria-labelledby="teams-heading">
      <div className="card-body">
        <h2 className="h4" id="teams-heading">Teams</h2>
        <p>Manage teams and members.</p>
        {loading && <p role="status">Loading teams...</p>}
        {!loading && error && <p role="alert">Unable to load teams: {error}</p>}
        {!loading && !error && data?.teams.length === 0 && <p>No teams found.</p>}
        {!loading && !error && data && data.teams.length > 0 && (
          <ul className="list-group">
            {data.teams.map((team, index) => (
              <li className="list-group-item" key={team._id ?? `${team.name}-${index}`}>
                <h3 className="h5">{team.name}</h3>
                <p className="mb-1">Mascot: {team.mascot}</p>
                <p className="mb-0">
                  Members: {team.members.length > 0
                    ? team.members.map((member) => typeof member === 'string' ? member : member.name ?? member._id ?? 'Member').join(', ')
                    : 'No members'}
                </p>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
