import type { SchemeProfile, StateEntry } from '../types.ts';
import centralRaw from './schemes/central-ignoaps.json';
import tamilNaduRaw from './schemes/tamil-nadu-oap.json';
import statesRaw from './states.json';

const PROFILES: SchemeProfile[] = [
  centralRaw as unknown as SchemeProfile,
  tamilNaduRaw as unknown as SchemeProfile,
];

const STATES: StateEntry[] = (statesRaw as { states: StateEntry[] }).states;

export function listStates(): StateEntry[] {
  return STATES;
}

export function findState(id: string): StateEntry | undefined {
  return STATES.find((state) => state.id === id);
}

export function getProfile(id: string): SchemeProfile | undefined {
  return PROFILES.find((profile) => profile.scheme_id === id);
}

export function profilesForState(stateId: string): SchemeProfile[] {
  const state = findState(stateId);
  if (!state) return [];
  return state.profile_ids
    .map((id) => getProfile(id))
    .filter((profile): profile is SchemeProfile => Boolean(profile));
}

export function centralProfile(): SchemeProfile {
  const profile = getProfile('central-ignoaps');
  if (!profile) throw new Error('Central profile missing');
  return profile;
}

export function resolveProfile(stateId: string | null): {
  profile: SchemeProfile;
  stateSpecific: boolean;
} {
  const profiles = stateId ? profilesForState(stateId) : [];
  const verified = profiles[0];
  if (verified) return { profile: verified, stateSpecific: true };
  return { profile: centralProfile(), stateSpecific: false };
}
