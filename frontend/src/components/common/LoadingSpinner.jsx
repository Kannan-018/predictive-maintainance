import React from 'react';
import { Loader2 } from 'lucide-react';

export const LoadingSpinner = ({ text = 'Loading system metrics...', size = 'md' }) => {
  const sizeMap = {
    sm: 'w-4 h-4',
    md: 'w-8 h-8',
    lg: 'w-12 h-12',
  };

  return (
    <div className="flex flex-col items-center justify-center py-12 space-y-3">
      <Loader2 className={`${sizeMap[size] || 'w-8 h-8'} animate-spin text-cyan-500`} />
      {text && <p className="text-sm font-medium text-slate-400">{text}</p>}
    </div>
  );
};

export const SkeletonCard = () => {
  return (
    <div className="glass-panel p-5 rounded-xl animate-pulse space-y-3">
      <div className="h-4 bg-slate-800 rounded w-1/3"></div>
      <div className="h-8 bg-slate-800 rounded w-1/2"></div>
      <div className="h-3 bg-slate-800 rounded w-3/4"></div>
    </div>
  );
};

export default LoadingSpinner;
