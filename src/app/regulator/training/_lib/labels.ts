// Display labels for workforce training codes (officer and admin screens, export).

import type { BadgeTone } from "@/components/ui/badge";

export const POSITION_LABEL: Record<string, string> = {
  DIRECTOR: "Director",
  CAREGIVER: "Caregiver",
  ASSISTANT: "Assistant",
  COOK: "Cook",
  OTHER: "Other",
};

export const STAFF_STATUS_LABEL: Record<string, string> = { ACTIVE: "Active", LEFT: "Left" };

export const TRAINING_STATE_LABEL: Record<string, string> = {
  NOT_INVITED: "Not invited",
  INVITED: "Invited",
  MEMBER: "Joined",
  REMOVED: "Removed",
};

export const TRAINING_STATE_TONE: Record<string, BadgeTone> = {
  NOT_INVITED: "neutral",
  INVITED: "info",
  MEMBER: "success",
  REMOVED: "neutral",
};

export const label = (map: Record<string, string>, code: string) => map[code] ?? code;
