"use client";

import clsx from "clsx";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { Button, Checkbox, EmptyState, ErrorState, Icon, LoadingRows, PageHeader } from "@/components/ui";
import { formatMoney, pluralize } from "@/lib/format";
import { useBusinesses, useCategories, type BusinessesParams } from "../api";
import { SearchBar } from "@/components/layout/SearchBar/SearchBar";
import { BusinessResultCard } from "./BusinessResultCard";
import styles from "./DirectoryView.module.scss";

const PRICE_MIN = 500;
const PRICE_MAX = 15000;
const PAGE_SIZE = 10;

type Sort = NonNullable<BusinessesParams["sort"]>;

/** Figma "02 · Service directory": filters (260) + results (1052). URL is the source of truth for q/category. */
export function DirectoryView() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  const q = searchParams.get("q") ?? undefined;
  const category = searchParams.get("category") ?? undefined;
  const city = searchParams.get("city") ?? undefined;
  // YYYY-MM-DD from the search bar; cards show free time for this day (default: tomorrow).
  const dateParam = searchParams.get("date");
  const date = dateParam && /^\d{4}-\d{2}-\d{2}$/.test(dateParam) ? dateParam : undefined;
  const page = Number(searchParams.get("page") ?? 1) || 1;

  const [sort, setSort] = useState<Sort>("rating");
  const [maxPrice, setMaxPrice] = useState(PRICE_MAX);
  const [topRated, setTopRated] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);

  const categories = useCategories();
  const list = useBusinesses({ q, category, city, sort, page, limit: PAGE_SIZE });
  const currentCategory = categories.data?.find((c) => c.slug === category);

  const setParam = (key: string, value: string | undefined) => {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(key, value);
    else next.delete(key);
    if (key !== "page") next.delete("page");
    router.push(`${pathname}?${next}`);
  };

  // Price and rating filters refine the current page client-side (API filters by q/category).
  const items = useMemo(
    () =>
      (list.data?.items ?? [])
        .filter((b) => !topRated || Number(b.averageRating) >= 4.5)
        .filter((b) => maxPrice >= PRICE_MAX || !b.services[0] || Number(b.services[0].price) <= maxPrice),
    [list.data, topRated, maxPrice],
  );

  const total = list.data?.total ?? 0;
  const pricePercent = ((maxPrice - PRICE_MIN) / (PRICE_MAX - PRICE_MIN)) * 100;
  const resetAll = () => {
    setMaxPrice(PRICE_MAX);
    setTopRated(false);
    router.push(pathname);
  };

  return (
    <div className={styles.page}>
      {/* Tablet/phone: the sticky header only has a compact search, so the full bar (city, date) lives here. */}
      <SearchBar
        key={searchParams.toString()}
        className={styles.mobileSearch}
        defaultQuery={q ?? ""}
        defaultCity={city ?? ""}
        defaultDate={date ?? ""}
      />
      <PageHeader
        size="lg"
        eyebrow={
          <span className={styles.breadcrumbs}>
            <Link href="/">Каталог</Link>
            <span aria-hidden="true">/</span>
            <span>{q ? `Поиск «${q}»` : (currentCategory?.name ?? "Все категории")}</span>
          </span>
        }
        title={q ? "Результаты поиска" : currentCategory ? `${currentCategory.name}: лучшие места рядом` : "Найдите своё место"}
        description="Проверенные мастера и честные отзывы после визитов. Выберите время — и готово."
      />

      <div className={styles.layout}>
        <aside className={clsx(styles.filters, filtersOpen && styles.filtersOpen)} aria-label="Фильтры">
          <div className={styles.filtersHead}>
            <h2 className={styles.filtersTitle}>Фильтры</h2>
            <button type="button" className={styles.reset} onClick={resetAll}>
              Сбросить все
            </button>
          </div>

          <fieldset className={styles.group}>
            <legend className={styles.groupTitle}>Категория</legend>
            {(categories.data ?? []).map((c) => (
              <Checkbox key={c.id} label={c.name} checked={category === c.slug} onChange={() => setParam("category", category === c.slug ? undefined : c.slug)} />
            ))}
          </fieldset>

          <fieldset className={styles.group}>
            <legend className={styles.groupTitle}>Стоимость</legend>
            <div className={styles.priceLabels}>
              <span>{formatMoney(PRICE_MIN)}</span>
              <span>{formatMoney(PRICE_MAX)}+</span>
            </div>
            <input
              type="range"
              min={PRICE_MIN}
              max={PRICE_MAX}
              step={500}
              value={maxPrice}
              onChange={(e) => setMaxPrice(Number(e.target.value))}
              className={styles.range}
              style={{ "--fill": `${pricePercent}%` } as React.CSSProperties}
              aria-label="Максимальная стоимость"
            />
            <p className={styles.priceHint}>{maxPrice >= PRICE_MAX ? "Любая стоимость" : `До ${formatMoney(maxPrice)} за визит`}</p>
          </fieldset>

          <fieldset className={clsx(styles.group, styles.groupLast)}>
            <legend className={styles.groupTitle}>Рейтинг</legend>
            <Checkbox label="4,5 звезды и выше" checked={topRated} onChange={() => setTopRated((v) => !v)} />
          </fieldset>

          <p className={styles.note}>Все мастера проверены командой Slotly</p>

          <Button size="lg" fullWidth className={styles.applyMobile} onClick={() => setFiltersOpen(false)}>
            Показать результаты
          </Button>
        </aside>

        <section className={styles.results} aria-label="Результаты">
          <div className={styles.resultsHead}>
            <p className={styles.resultsCount}>
              {list.isPending ? "Ищем места…" : list.isError ? "Каталог" : `${total} ${pluralize(total, ["место", "места", "мест"])}, где вас ждут`}
            </p>
            <div className={styles.resultsTools}>
              <Button variant="secondary" size="sm" iconLeft="filter" className={styles.filtersButton} onClick={() => setFiltersOpen(true)}>
                Фильтры
              </Button>
              <label className={styles.sort}>
                <span>Сортировка:</span>
                <select value={sort} onChange={(e) => setSort(e.target.value as Sort)} className={styles.sortSelect}>
                  <option value="rating">по рейтингу</option>
                  <option value="newest">новые</option>
                  <option value="name">по названию</option>
                </select>
                <Icon name="chevronDown" size={18} />
              </label>
            </div>
          </div>

          {list.isError ? (
            <ErrorState error={list.error} onRetry={() => list.refetch()} />
          ) : list.isPending ? (
            <LoadingRows rows={3} height={208} />
          ) : items.length === 0 ? (
            <EmptyState
              icon="search"
              title="Ничего не нашлось"
              description="Попробуйте изменить запрос или сбросить фильтры."
              action={
                <Button variant="secondary" onClick={resetAll}>
                  Сбросить фильтры
                </Button>
              }
            />
          ) : (
            <div className={styles.list}>
              {items.map((business) => (
                <BusinessResultCard key={business.id} business={business} date={date} />
              ))}
            </div>
          )}

          {list.data && list.data.totalPages > 1 && (
            <div className={styles.pagination}>
              <p>
                Страница {list.data.page} из {list.data.totalPages}
              </p>
              <nav className={styles.pages} aria-label="Страницы">
                {Array.from({ length: list.data.totalPages }, (_, i) => i + 1).map((p) => (
                  <button
                    key={p}
                    type="button"
                    className={clsx(styles.pageButton, p === page && styles.pageActive)}
                    aria-current={p === page ? "page" : undefined}
                    onClick={() => setParam("page", String(p))}
                  >
                    {p}
                  </button>
                ))}
              </nav>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
