import React from 'react';
import Card from './ui/Card';
import { cn } from '../lib/utils';

interface StatsProps {
  icon: React.ReactNode;
  title: string;
  value: string | number;
  change?: {
    value: string | number;
    isPositive: boolean;
  };
  className?: string;
}

export const StatItem: React.FC<StatsProps> = ({ 
  icon, 
  title, 
  value, 
  change, 
  className 
}) => {
  return (
    <div className={cn('flex flex-col space-y-1', className)}>
      <div className="flex items-center gap-2">
        <div className="w-7 h-7 flex items-center justify-center rounded-md bg-success/10 text-success">
          {icon}
        </div>
        <span className="text-sm text-dark-400">{title}</span>
      </div>
      
      <div className="flex items-center justify-between">
        <span className="text-lg font-bold text-dark-400">{value}</span>
        
        {change && (
          <div className={cn(
            'text-xs px-2 py-1 rounded flex items-center gap-1',
            change.isPositive ? 'bg-success/10 text-success' : 'bg-danger/10 text-danger'
          )}>
            {change.isPositive ? (
              <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="m18 15-6-6-6 6"/>
              </svg>
            ) : (
              <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="m6 9 6 6 6-6"/>
              </svg>
            )}
            {change.value}
          </div>
        )}
      </div>
    </div>
  );
};

interface StatsCardProps {
  className?: string;
}

const StatsCard: React.FC<StatsCardProps> = ({ className }) => {
  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('fa-IR').format(price);
  };
  
  const stats = [
    {
      title: 'قیمت خرید',
      value: `${formatPrice(4250000)} تومان`,
      icon: (
        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M8 12h8" /><path d="M12 16V8" />
        </svg>
      ),
      change: {
        value: '2.1%',
        isPositive: true
      }
    },
    {
      title: 'قیمت فروش',
      value: `${formatPrice(4200000)} تومان`,
      icon: (
        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M8 12h8" />
        </svg>
      ),
      change: {
        value: '1.8%',
        isPositive: true
      }
    },
    {
      title: 'بیشترین قیمت امروز',
      value: `${formatPrice(4300000)} تومان`,
      icon: (
        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="m18 15-6-6-6 6"/>
        </svg>
      )
    },
    {
      title: 'کمترین قیمت امروز',
      value: `${formatPrice(4150000)} تومان`,
      icon: (
        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="m6 9 6 6 6-6"/>
        </svg>
      )
    }
  ];
  
  return (
    <Card className={cn('p-4', className)}>
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="sm:w-2/5 mb-4 sm:mb-0 border-b sm:border-b-0 sm:border-l sm:border-gray-200 sm:pl-4 pb-4 sm:pb-0">
          <div className="flex justify-between items-center mb-4">
            <h3 className="font-medium text-dark-400">آخرین به‌روزرسانی</h3>
            <div className="text-xs bg-success/10 text-success px-2 py-0.5 rounded">
              آنلاین
            </div>
          </div>
          
          <p className="text-sm text-dark-400 mb-2">
            قیمت لحظه‌ای طلای 18 عیار
          </p>
          
          <div className="flex justify-between items-center">
            <div className="text-2xl font-bold text-dark-400">
              {formatPrice(4250000)} <span className="text-sm font-normal">تومان</span>
            </div>
            <div className="flex items-center gap-1 bg-success/10 text-success px-2 py-1 rounded">
              <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="m18 15-6-6-6 6"/>
              </svg>
              <span className="text-xs">2.1%</span>
            </div>
          </div>
          
          <div className="text-xs text-gray-500 mt-1">
            ۱۴۰۳/۰۷/۲۸ - ۱۵:۴۵
          </div>
        </div>
        
        <div className="sm:w-3/5 grid grid-cols-1 sm:grid-cols-2 gap-4">
          {stats.map((stat, index) => (
            <StatItem
              key={index}
              title={stat.title}
              value={stat.value}
              icon={stat.icon}
              change={stat.change}
            />
          ))}
        </div>
      </div>
    </Card>
  );
};

export default StatsCard; 