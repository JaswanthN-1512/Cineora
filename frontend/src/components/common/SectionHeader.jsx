import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';

export function SectionHeader({ title, subtitle, actionLabel, actionTo, badge }) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-6">
      <div>
        <div className="flex items-center gap-2.5">
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#F8FAFC]">
            {title}
          </h2>
          {badge && (
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-[#8B5CF6]/15 text-[#A78BFA] border border-[#8B5CF6]/30">
              {badge}
            </span>
          )}
        </div>
        {subtitle && <p className="text-sm text-[#94A3B8] mt-1">{subtitle}</p>}
      </div>
      {actionLabel && actionTo && (
        <Link
          to={actionTo}
          className="inline-flex items-center gap-1 text-sm font-medium text-[#A78BFA] hover:text-[#EC4899] transition-colors self-start sm:self-auto"
        >
          {actionLabel}
          <ChevronRight className="h-4 w-4" />
        </Link>
      )}
    </div>
  );
}
