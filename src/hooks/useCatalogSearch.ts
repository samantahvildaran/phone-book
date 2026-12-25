import { useCallback, useEffect, useRef, useState } from "react";
import { CATALOG_PAGE_SIZE, personnelApi, servicesApi, type Personnel, type Service } from "../lib/api-client";

export { CATALOG_PAGE_SIZE };
type Item = { id: number };
type Query = { search?: string; page?: number; limit?: number; ids?: number[]; activeOnly?: boolean };
type List<T> = (query: Query) => Promise<{ data: T[] }>;

function useCatalogSearch<T extends Item>(list: List<T>, selectedIds: string[], enabled = true, activeOnly = false) {
  const [search, setSearchValue] = useState("");
  const searchRef = useRef("");
  const setSearch = useCallback((value: string) => {
    if (value !== searchRef.current) {
      searchRef.current = value;
      setLoading(true);
      setSearchValue(value);
    }
  }, []);
  const [items, setItems] = useState<T[]>([]);
  const [selected, setSelected] = useState<T[]>([]);
  const [loading, setLoading] = useState(enabled);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const cache = useRef(new Map<number, T>());
  const selectedKey = selectedIds.filter(Boolean).join(",");
  useEffect(() => {
    if (!enabled) return;
    let cancelled = false;
    setLoading(true);
    setError("");
    const timer = window.setTimeout(async () => {
      try {
        const result = await list({ search: search.trim(), page: 1, limit: CATALOG_PAGE_SIZE, activeOnly });
        if (cancelled) return;
        result.data.forEach((item) => cache.current.set(item.id, item));
        setItems(result.data);
      } catch {
        if (!cancelled) { setItems([]); setError("دریافت اطلاعات ناموفق بود. دوباره جستجو کنید."); }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }, 250);
    return () => { cancelled = true; window.clearTimeout(timer); };
  }, [list, search, enabled, activeOnly, reloadKey]);

  useEffect(() => {
    if (!enabled) return;
    let cancelled = false;
    const ids = selectedKey.split(",").map(Number).filter((id) => Number.isInteger(id) && id > 0);
    const update = () => setSelected(ids.map((id) => cache.current.get(id)).filter((item): item is T => Boolean(item)));
    update();
    const missing = ids.filter((id) => !cache.current.has(id));
    const chunks: number[][] = [];
    for (let i = 0; i < missing.length; i += CATALOG_PAGE_SIZE) chunks.push(missing.slice(i, i + CATALOG_PAGE_SIZE));
    if (chunks.length) {
      void Promise.all(chunks.map((ids) => list({ ids, page: 1, limit: CATALOG_PAGE_SIZE })))
        .then((results) => {
          if (cancelled) return;
          results.forEach((result) => result.data.forEach((item) => cache.current.set(item.id, item)));
          update();
        }).catch(() => { /* Keep selected IDs even if labels cannot be loaded. */ });
    }
    return () => { cancelled = true; };
  }, [list, selectedKey, enabled, reloadKey]);

  const reload = useCallback(() => setReloadKey((key) => key + 1), []);
  return { items, selected, loading, error, search, setSearch, reload };
}

export const useServiceSearch = (ids: string[], enabled = true, activeOnly = false) =>
  useCatalogSearch<Service>(servicesApi.list, ids, enabled, activeOnly);
export const usePersonnelSearch = (id: string) =>
  useCatalogSearch<Personnel>(personnelApi.list, [id]);

export function serviceOption(service: Service, ids: string[], display: "personnel" | "description" | "status" = "personnel") {
  return {
    value: String(service.id), label: service.name,
    description: display === "status" ? (service.is_active ? "فعال" : "غیرفعال") : display === "description" ? service.description || undefined : service.personnel ? `پرسنل: ${service.personnel.full_name} • ${service.personnel.phone}` : "بدون پرسنل",
    disabled: display !== "status" && !service.is_active && !ids.includes(String(service.id)),
  };
}
export function personnelOption(person: Personnel) {
  return { value: String(person.id), label: person.full_name, description: `${person.position} • ${person.phone}` };
}
