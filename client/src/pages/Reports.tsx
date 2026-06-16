import React from 'react';
import { FileText, Download, Calendar, BarChart3, TrendingUp, AlertTriangle } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { analyticsApi } from '@/lib/api';
import { formatCurrency, formatDate } from '@/lib/utils';

const ReportCard = ({ icon: Icon, title, description, period, color, onGenerate }: any) => (
  <div className="card p-6">
    <div
      className="w-10 h-10 rounded-lg flex items-center justify-center mb-4"
      style={{ background: `${color}20`, border: `1px solid ${color}40` }}
    >
      <Icon size={20} style={{ color }} />
    </div>
    <h3 className="font-semibold mb-1" style={{ color: 'var(--text-primary)' }}>{title}</h3>
    <p className="text-sm mb-2" style={{ color: 'var(--text-secondary)' }}>{description}</p>
    <span className="badge badge-neutral mb-4">{period}</span>
    <div className="mt-2">
      <button
        onClick={onGenerate}
        className="btn btn-secondary w-full"
        style={{ justifyContent: 'center', fontSize: 13 }}
      >
        <Download size={14} /> Generate PDF
      </button>
    </div>
  </div>
);

export const Reports: React.FC = () => {
  const { data } = useQuery({
    queryKey: ['dashboard', '30d'],
    queryFn: () => analyticsApi.getDashboard('30d').then(r => r.data.data),
  });

  const stats = data?.summary;

  const handleGenerate = () => {
    alert('PDF generation requires a Puppeteer backend job. Configure your server to generate PDFs. The data is ready from the analytics API.');
  };

  const reportTypes = [
    {
      icon: Calendar,
      title: 'Weekly Performance Report',
      description: 'Complete breakdown of your weekly trading activity, P&L, and key metrics',
      period: 'Weekly',
      color: 'var(--accent)',
    },
    {
      icon: BarChart3,
      title: 'Monthly Analytics Report',
      description: 'In-depth monthly analysis with equity curve, emotion tracker, and strategy performance',
      period: 'Monthly',
      color: 'var(--profit)',
    },
    {
      icon: TrendingUp,
      title: 'Strategy Performance Report',
      description: 'Detailed breakdown of each strategy: win rate, profit factor, avg R:R',
      period: 'All time',
      color: '#448aff',
    },
    {
      icon: AlertTriangle,
      title: 'Risk Management Report',
      description: 'Risk per trade, drawdown analysis, consecutive losses, risk of ruin',
      period: 'Custom',
      color: 'var(--warning)',
    },
  ];

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h2 className="text-lg font-semibold" style={{ color: 'var(--text-primary)' }}>Reports</h2>
        <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
          Generate comprehensive PDF reports of your trading performance
        </p>
      </div>

      {/* Quick Stats for Current Period */}
      {stats && (
        <div
          className="rounded-xl p-5"
          style={{ background: 'var(--bg-card)', border: '1px solid var(--border)' }}
        >
          <div className="flex items-center gap-2 mb-4">
            <FileText size={16} style={{ color: 'var(--accent)' }} />
            <h3 className="font-medium" style={{ color: 'var(--text-primary)' }}>
              Current Period Summary (Last 30 Days)
            </h3>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[
              { label: 'Total Trades', value: stats.totalTrades, isNum: false },
              { label: 'Net Profit', value: formatCurrency(stats.netProfit), isNum: true, cls: stats.netProfit >= 0 ? 'profit' : 'loss' },
              { label: 'Win Rate', value: `${stats.winRate.toFixed(1)}%`, isNum: true, cls: stats.winRate >= 50 ? 'profit' : 'loss' },
              { label: 'Profit Factor', value: stats.profitFactor.toFixed(2), isNum: true, cls: stats.profitFactor >= 1 ? 'profit' : 'loss' },
            ].map(({ label, value, isNum, cls }: any) => (
              <div key={label} className="text-center">
                <div className={`text-xl font-bold ${isNum ? 'num' : ''} ${cls || ''}`} style={{ color: cls ? undefined : 'var(--text-primary)' }}>
                  {value}
                </div>
                <div className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>{label}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Report Types */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {reportTypes.map(r => (
          <ReportCard key={r.title} {...r} onGenerate={handleGenerate} />
        ))}
      </div>

      {/* Note */}
      <div
        className="rounded-lg p-4 flex items-start gap-3"
        style={{ background: 'var(--accent-dim)', border: '1px solid rgba(0,212,170,0.2)' }}
      >
        <FileText size={16} style={{ color: 'var(--accent)', flexShrink: 0, marginTop: 2 }} />
        <div>
          <p className="text-sm font-medium mb-0.5" style={{ color: 'var(--accent)' }}>PDF Export</p>
          <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
            PDF generation requires Puppeteer on the backend. To enable: install <code className="num">puppeteer</code> on the server and add a <code className="num">/api/reports/pdf</code> endpoint that renders the analytics data to PDF.
          </p>
        </div>
      </div>
    </div>
  );
};

export default Reports;
