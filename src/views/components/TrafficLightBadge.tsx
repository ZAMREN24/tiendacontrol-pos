import { AlertTriangle, CheckCircle2, XOctagon } from 'lucide-react';
import type { TrafficLightInfo } from '../../models/types';

interface TrafficLightBadgeProps {
  info: TrafficLightInfo;
  showReason?: boolean;
}

export function TrafficLightBadge({ info, showReason = true }: TrafficLightBadgeProps) {
  if (info.status === 'bueno') {
    return (
      <div className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 whitespace-nowrap">
        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
        <span>{info.label}</span>
        {showReason && info.daysRemaining !== null && (
          <span className="text-slate-400 font-normal tabular-nums">
            · {info.daysRemaining}d
          </span>
        )}
      </div>
    );
  }

  if (info.status === 'por_danar') {
    return (
      <div className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-700 whitespace-nowrap">
        <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
        <span>{info.label}</span>
        {showReason && (
          <span className="text-amber-600/80 font-normal tabular-nums">
            · {info.reason}
          </span>
        )}
      </div>
    );
  }

  return (
    <div className="inline-flex items-center gap-1.5 text-xs font-medium text-red-700 whitespace-nowrap">
      <XOctagon className="w-3.5 h-3.5 text-red-600 shrink-0" />
      <span>{info.label}</span>
      {showReason && (
        <span className="text-red-600/80 font-normal tabular-nums">
          · {info.reason}
        </span>
      )}
    </div>
  );
}
