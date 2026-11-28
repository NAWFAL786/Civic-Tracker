// FilterBar.jsx: Category chips (All, Pothole, Streetlight, Waterlogging, Traffic),
// status select, and sort dropdown (Most upvoted default, Newest).
import { useApp } from '../context/AppContext.jsx';

const CATEGORY_KEYS = ['all', 'pothole', 'streetlight', 'waterlogging', 'traffic'];

export default function FilterBar() {
  const { category, setCategory, status, setStatus, sort, setSort, t } = useApp();

  return (
    <section
      aria-label="Filter and sort issues"
      className="bg-white rounded-2xl border border-[#DCE4F0] p-3.5 sm:p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3"
    >
      {/* Category chips */}
      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Category filter">
        {CATEGORY_KEYS.map((key) => {
          const isActive = category === key;
          const label = key === 'all' ? t.allCategories : t.categories[key] || key;
          return (
            <button
              key={key}
              type="button"
              onClick={() => setCategory(key)}
              aria-pressed={isActive}
              className={`min-h-[44px] px-4 py-2 rounded-xl text-xs sm:text-sm font-medium transition-colors cursor-pointer whitespace-nowrap focus:outline-none focus:ring-2 focus:ring-[#1D4ED8] ${
                isActive
                  ? 'bg-[#1D4ED8] text-white'
                  : 'bg-[#F6F8FC] text-[#4A5B78] border border-[#DCE4F0] hover:text-[#0B1B33]'
              }`}
            >
              {label}
            </button>
          );
        })}
      </div>

      {/* Status & Sort dropdowns */}
      <div className="grid grid-cols-2 sm:flex items-center gap-2.5">
        <div>
          <label htmlFor="filter-status" className="sr-only">
            {t.allStatuses}
          </label>
          <select
            id="filter-status"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="w-full sm:w-auto min-h-[44px] rounded-xl border border-[#DCE4F0] bg-white px-3 py-2 text-xs sm:text-sm font-medium text-[#0B1B33] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
          >
            <option value="all">{t.allStatuses}</option>
            <option value="reported">{t.statuses.reported}</option>
            <option value="in_progress">{t.statuses.in_progress}</option>
            <option value="resolved">{t.statuses.resolved}</option>
          </select>
        </div>

        <div>
          <label htmlFor="sort-issues" className="sr-only">
            Sort issues
          </label>
          <select
            id="sort-issues"
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            className="w-full sm:w-auto min-h-[44px] rounded-xl border border-[#DCE4F0] bg-white px-3 py-2 text-xs sm:text-sm font-medium text-[#0B1B33] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
          >
            <option value="upvotes">{t.mostUpvoted}</option>
            <option value="newest">{t.newest}</option>
          </select>
        </div>
      </div>
    </section>
  );
}
