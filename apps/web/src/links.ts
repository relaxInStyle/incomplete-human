import { useEffect, useState } from "react";
export type Link = {
  symbol: string;
  clock: string;
  modality: string;
  features: string[];
};
export function useLinks() {
  const [links, set] = useState<Link[]>();
  useEffect(() => {
    fetch("/api/v1/clock-links", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : undefined))
      .then(set)
      .catch(() => set(undefined));
  }, []);
  return links;
}
