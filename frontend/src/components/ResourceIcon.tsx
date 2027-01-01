import type { ResourceType } from "../services/consumptionApi";

const paths: Record<ResourceType, string> = {
  ELECTRICITY: "M13 2 4 14h7l-1 8 10-13h-7z",
  NATURAL_GAS: "M12 2c1 4 7 7 7 12.5a7 7 0 0 1-14 0C5 11 7 9 8 8c0 2 1 3 2 3 2-2 0-5 2-9z",
  WATER: "M12 2.5S5.5 10 5.5 15a6.5 6.5 0 0 0 13 0C18.5 10 12 2.5 12 2.5z",
};

export function ResourceIcon({ type }: { type: ResourceType }) {
  return (
    <span className="carbon-resource-icon" data-resource={type} aria-hidden="true">
      <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor">
        <path d={paths[type]} />
      </svg>
    </span>
  );
}
