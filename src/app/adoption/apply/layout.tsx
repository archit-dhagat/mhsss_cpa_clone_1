import { FamilyGate } from "./FamilyGate";

export default function AdoptionApplyLayout({ children }: { children: React.ReactNode }) {
  return <FamilyGate intent="apply">{children}</FamilyGate>;
}
