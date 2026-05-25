/** Team definitions for team mode (spec §16 bonus — mode équipes). */
export interface TeamDef {
  id: number;
  name: string;
  color: string;
  emoji: string;
}

export const TEAMS: TeamDef[] = [
  { id: 1, name: 'Rouge', color: '#FF4D6D', emoji: '🔴' },
  { id: 2, name: 'Bleue', color: '#1E8BFF', emoji: '🔵' },
  { id: 3, name: 'Verte', color: '#3DDC97', emoji: '🟢' },
  { id: 4, name: 'Jaune', color: '#F2C14E', emoji: '🟡' },
];

export function teamDef(id: number): TeamDef | undefined {
  return TEAMS.find((t) => t.id === id);
}
