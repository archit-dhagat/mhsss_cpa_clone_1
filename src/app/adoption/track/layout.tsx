import { FamilyGate } from "../apply/FamilyGate";

export default function AdoptionTrackLayout({ children }: { children: React.ReactNode }) {
  return <FamilyGate intent="track">{children}</FamilyGate>;
}
