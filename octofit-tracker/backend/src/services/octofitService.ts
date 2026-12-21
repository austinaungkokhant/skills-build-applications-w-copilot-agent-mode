import { Types } from 'mongoose';
import { Activity, Team, User, Workout } from '../models/index.js';

type HttpError = Error & { status: number };

function httpError(message: string, status: number): HttpError {
  return Object.assign(new Error(message), { status });
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export async function listActivities() {
  return Activity.find().lean();
}

export async function createActivity(input: unknown) {
  if (!isRecord(input)) throw httpError('Activity details are required', 400);

  const { userId, teamId, type, minutes } = input;
  if (
    typeof userId !== 'string' ||
    typeof teamId !== 'string' ||
    typeof type !== 'string' ||
    type.trim().length === 0 ||
    typeof minutes !== 'number' ||
    !Number.isFinite(minutes) ||
    minutes <= 0
  ) {
    throw httpError('Valid userId, teamId, type, and positive minutes are required', 400);
  }
  if (!/^[\da-f]{24}$/i.test(userId) || !/^[\da-f]{24}$/i.test(teamId)) {
    throw httpError('userId and teamId must be valid MongoDB ObjectIds', 400);
  }

  const [user, team] = await Promise.all([
    User.exists({ _id: userId }),
    Team.exists({ _id: teamId }),
  ]);
  if (!user || !team) throw httpError('The referenced user or team does not exist', 404);

  return Activity.create({
    user: userId,
    team: teamId,
    type: type.trim(),
    minutes,
    points: minutes,
    occurredAt: new Date(),
  });
}

export async function listTeams() {
  return Team.find().lean();
}

export async function createTeam(input: unknown) {
  if (!isRecord(input)) throw httpError('Team details are required', 400);

  const { name, mascot } = input;
  const members = input.members ?? [];
  if (typeof name !== 'string' || name.trim().length === 0) {
    throw httpError('A team name is required', 400);
  }
  if (typeof mascot !== 'string' || mascot.trim().length === 0) {
    throw httpError('A team mascot is required', 400);
  }
  if (!Array.isArray(members) || members.some((member) => typeof member !== 'string' || !/^[\da-f]{24}$/i.test(member))) {
    throw httpError('Team members must be valid MongoDB ObjectIds', 400);
  }

  if (members.length > 0) {
    const existingMembers = await User.countDocuments({ _id: { $in: members } });
    if (existingMembers !== new Set(members).size) {
      throw httpError('One or more team members do not exist', 404);
    }
  }

  return Team.create({
    name: name.trim(),
    mascot: mascot.trim(),
    members,
  });
}

export async function getLeaderboard() {
  const [teams, pointTotals] = await Promise.all([
    Team.find().select('_id name').lean(),
    Activity.aggregate<{ _id: Types.ObjectId; totalPoints: number }>([
      { $group: { _id: '$team', totalPoints: { $sum: '$points' } } },
    ]),
  ]);
  const totalsByTeam = new Map(pointTotals.map(({ _id, totalPoints }) => [_id.toString(), totalPoints]));
  return teams
    .map(({ _id, name }) => ({
      teamName: name,
      totalPoints: totalsByTeam.get(_id.toString()) ?? 0,
    }))
    .sort((left, right) => right.totalPoints - left.totalPoints || left.teamName.localeCompare(right.teamName))
    .map((entry, index) => ({ ...entry, rank: index + 1 }));
}

export async function suggestWorkouts(userEmail: string) {
  const user = await User.findOne({ email: userEmail }).lean();
  if (!user) throw httpError('User not found', 404);

  const [recentActivities, workouts] = await Promise.all([
    Activity.find({ user: user._id }).sort({ occurredAt: -1 }).limit(5).lean(),
    Workout.find().lean(),
  ]);
  const goalFocus = user.fitnessGoal.trim().toLowerCase();
  const recentActivity = recentActivities[0];
  const activityFocus = recentActivity
    ? ({ run: 'endurance', walk: 'endurance', cycle: 'endurance', strength: 'strength', yoga: 'mobility', stretch: 'mobility' }[recentActivity.type.toLowerCase()] ?? recentActivity.type.trim().toLowerCase())
    : undefined;
  const availableFocuses = new Set(workouts.map(({ focus }) => focus.trim().toLowerCase()));
  const preferredFocus = availableFocuses.has(goalFocus)
    ? goalFocus
    : activityFocus && availableFocuses.has(activityFocus)
      ? activityFocus
      : undefined;

  if (!preferredFocus) return [];

  const relevantWorkouts = workouts
    .filter(({ focus }) => {
      const normalizedFocus = focus.trim().toLowerCase();
      return normalizedFocus === goalFocus || normalizedFocus === activityFocus;
    })
    .sort((left, right) => {
      const leftFocus = left.focus.trim().toLowerCase();
      const rightFocus = right.focus.trim().toLowerCase();
      const leftPriority = leftFocus === goalFocus ? 0 : 1;
      const rightPriority = rightFocus === goalFocus ? 0 : 1;
      return leftPriority - rightPriority || left.title.localeCompare(right.title);
    });

  return relevantWorkouts.map((workout) => {
    const focus = workout.focus.trim().toLowerCase();
    const reason = focus === goalFocus
      ? `Recommended because it supports your ${user.fitnessGoal} goal.`
      : `Recommended based on your recent ${recentActivity?.type} activity.`;
    return { ...workout, reason };
  });
}

export { User };
