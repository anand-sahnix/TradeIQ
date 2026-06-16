import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { aiApi } from '@/lib/api';
import {
  Brain, Zap, TrendingUp, TrendingDown, AlertTriangle,
  CheckCircle, Clock, RefreshCw, ChevronDown, ChevronUp,
  Target, Shield, BookOpen, Award,
} from 'lucide-react';
import { formatDate } from '@/lib/utils';
import toast from 'react-hot-toast';

const PERIODS = [
  { label: '7 Days', value: 7 },
  { label: '30 Days', value: 30 },
  { label: '90 Days', value: 90 },
];

const priorityColors: Record<string, string> = {
  high: 'var(--loss)',
  medium: 'var(--warning)',
  low: 'var(--profit)',
};

const categoryIcons: Record<string, React.ReactNode> = {
  risk: <Shield size={14} />,
  psychology: <Brain size={14} />,
  strategy: <Target size={14} />,
  execution: <Zap size={14} />,
};

const InsightCard = ({ insight }: { insight: any }) => {
  const colors = {
    positive: { bg: 'var(--profit-dim)', border: 'rgba(0,200,83,0.2)', icon: 'var(--profit)', IconComp: CheckCircle },
    negative: { bg: 'var(--loss-dim)', border: 'rgba(255,82,82,0.2)', icon: 'var(--loss)', IconComp: AlertTriangle },
    neutral: { bg: 'var(--accent-dim)', border: 'rgba(0,212,170,0.2)', icon: 'var(--accent)', IconComp: TrendingUp },
  };
  const c = colors[insight.type as keyof typeof colors] || colors.neutral;
  const IconComp = c.IconComp;

  return (
    <div
      className="rounded-lg p-4 flex gap-3"
      style={{ background: c.bg, border: `1px solid ${c.border}` }}
    >
      <IconComp size={18} style={{ color: c.icon, flexShrink: 0, marginTop: 2 }} />
      <div>
        <div className="font-medium text-sm mb-1" style={{ color: 'var(--text-primary)' }}>
          {insight.title}
          <span
            className="ml-2 text-xs px-2 py-0.5 rounded-full"
            style={{ background: 'rgba(0,0,0,0.2)', color: c.icon }}
          >
            {insight.impact} impact
          </span>
        </div>
        <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>{insight.description}</p>
      </div>
    </div>
  );
};

const MistakeCard = ({ mistake }: { mistake: any }) => {
  const [expanded, setExpanded] = useState(false);

  return (
    <div className="card p-4">
      <div
        className="flex items-start justify-between cursor-pointer"
        onClick={() => setExpanded(!expanded)}
      >
        <div className="flex items-start gap-3">
          <AlertTriangle size={16} style={{ color: 'var(--warning)', flexShrink: 0, marginTop: 2 }} />
          <div>
            <div className="font-medium text-sm" style={{ color: 'var(--text-primary)' }}>
              {mistake.type}
            </div>
            <div className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
              Frequency: <span style={{ color: 'var(--warning)' }}>{mistake.frequency}</span>
            </div>
          </div>
        </div>
        {expanded ? <ChevronUp size={16} style={{ color: 'var(--text-muted)' }} /> : <ChevronDown size={16} style={{ color: 'var(--text-muted)' }} />}
      </div>
      {expanded && (
        <div className="mt-4 space-y-3 animate-fade-in">
          <div>
            <p className="text-xs font-medium mb-1" style={{ color: 'var(--text-muted)' }}>Description</p>
            <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>{mistake.description}</p>
          </div>
          {mistake.example && (
            <div>
              <p className="text-xs font-medium mb-1" style={{ color: 'var(--text-muted)' }}>Example</p>
              <p className="text-sm italic" style={{ color: 'var(--text-secondary)' }}>{mistake.example}</p>
            </div>
          )}
          <div
            className="rounded-lg p-3"
            style={{ background: 'var(--profit-dim)', border: '1px solid rgba(0,200,83,0.2)' }}
          >
            <p className="text-xs font-medium mb-1" style={{ color: 'var(--profit)' }}>✓ Fix</p>
            <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>{mistake.fix}</p>
          </div>
        </div>
      )}
    </div>
  );
};

export const AICoach: React.FC = () => {
  const [period, setPeriod] = useState(30);
  const [analysis, setAnalysis] = useState<any>(null);
  const queryClient = useQueryClient();

  const { data: reports = [], isLoading: reportsLoading } = useQuery({
    queryKey: ['ai-reports'],
    queryFn: () => aiApi.getReports().then(r => r.data.data),
  });

  const analyzeMutation = useMutation({
    mutationFn: () => aiApi.analyze(period).then(r => r.data.data),
    onSuccess: (data) => {
      setAnalysis(data);
      queryClient.invalidateQueries({ queryKey: ['ai-reports'] });
      toast.success('AI analysis complete!');
    },
    onError: () => toast.error('Analysis failed. Please try again.'),
  });

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header Card */}
      <div
        className="rounded-xl p-6 relative overflow-hidden"
        style={{
          background: 'linear-gradient(135deg, rgba(0,212,170,0.1), rgba(68,138,255,0.1))',
          border: '1px solid rgba(0,212,170,0.2)',
        }}
      >
        <div className="absolute right-6 top-6 opacity-10">
          <Brain size={80} style={{ color: 'var(--accent)' }} />
        </div>
        <div className="flex items-start gap-4">
          <div
            className="w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0"
            style={{ background: 'var(--gradient-accent)' }}
          >
            <Brain size={22} color="#000" />
          </div>
          <div>
            <h2 className="text-lg font-bold mb-1" style={{ color: 'var(--text-primary)' }}>
              AI Trading Coach
            </h2>
            <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
              Powered by Google Gemini. Analyzes your journal to detect mistakes, patterns, and provide personalized coaching.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 mt-5">
          <div className="flex items-center gap-2">
            {PERIODS.map(p => (
              <button
                key={p.value}
                onClick={() => setPeriod(p.value)}
                className={`tab-trigger ${period === p.value ? 'active' : ''}`}
              >
                {p.label}
              </button>
            ))}
          </div>
          <button
            onClick={() => analyzeMutation.mutate()}
            disabled={analyzeMutation.isPending}
            className="btn btn-primary"
          >
            {analyzeMutation.isPending ? (
              <RefreshCw size={16} className="animate-spin" />
            ) : (
              <Zap size={16} />
            )}
            {analyzeMutation.isPending ? 'Analyzing...' : 'Analyze Now'}
          </button>
        </div>
      </div>

      {/* Analysis Results */}
      {(analysis || analyzeMutation.isPending) && (
        <div className="space-y-6">
          {analyzeMutation.isPending ? (
            <div className="space-y-4">
              {[1, 2, 3].map(i => <div key={i} className="skeleton" style={{ height: 100 }} />)}
            </div>
          ) : analysis ? (
            <>
              {/* Overall Assessment */}
              <div className="card p-6">
                <div className="flex items-start gap-4">
                  <div
                    className="w-16 h-16 rounded-xl flex items-center justify-center text-2xl font-bold flex-shrink-0"
                    style={{
                      background: analysis.performanceScore >= 70 ? 'var(--profit-dim)' : analysis.performanceScore >= 40 ? 'var(--warning-dim)' : 'var(--loss-dim)',
                      color: analysis.performanceScore >= 70 ? 'var(--profit)' : analysis.performanceScore >= 40 ? 'var(--warning)' : 'var(--loss)',
                      border: `2px solid ${analysis.performanceScore >= 70 ? 'rgba(0,200,83,0.3)' : analysis.performanceScore >= 40 ? 'rgba(255,179,0,0.3)' : 'rgba(255,82,82,0.3)'}`,
                    }}
                  >
                    {analysis.performanceScore}
                  </div>
                  <div>
                    <h3 className="font-semibold mb-2" style={{ color: 'var(--text-primary)' }}>
                      Performance Score
                    </h3>
                    <p className="text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                      {analysis.overallAssessment}
                    </p>
                  </div>
                </div>

                {analysis.weeklyFocus && (
                  <div
                    className="mt-4 rounded-lg p-3 flex items-start gap-2"
                    style={{ background: 'var(--accent-dim)', border: '1px solid rgba(0,212,170,0.2)' }}
                  >
                    <Target size={14} style={{ color: 'var(--accent)', flexShrink: 0, marginTop: 2 }} />
                    <div>
                      <p className="text-xs font-medium mb-0.5" style={{ color: 'var(--accent)' }}>This Week's Focus</p>
                      <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>{analysis.weeklyFocus}</p>
                    </div>
                  </div>
                )}
              </div>

              {/* Insights */}
              {analysis.insights?.length > 0 && (
                <div>
                  <h3 className="font-semibold mb-3" style={{ color: 'var(--text-primary)' }}>
                    Key Insights
                  </h3>
                  <div className="space-y-3">
                    {analysis.insights.map((insight: any, i: number) => (
                      <InsightCard key={i} insight={insight} />
                    ))}
                  </div>
                </div>
              )}

              {/* Mistakes */}
              {analysis.mistakes?.length > 0 && (
                <div>
                  <h3 className="font-semibold mb-3" style={{ color: 'var(--text-primary)' }}>
                    Detected Mistakes
                  </h3>
                  <div className="space-y-3">
                    {analysis.mistakes.map((m: any, i: number) => (
                      <MistakeCard key={i} mistake={m} />
                    ))}
                  </div>
                </div>
              )}

              {/* Psychology Report */}
              {analysis.psychologyReport && (
                <div className="card p-6">
                  <div className="flex items-center gap-2 mb-4">
                    <Brain size={18} style={{ color: 'var(--accent)' }} />
                    <h3 className="font-semibold" style={{ color: 'var(--text-primary)' }}>Psychology Report</h3>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <p className="text-xs font-medium mb-2" style={{ color: 'var(--text-muted)' }}>STRENGTHS</p>
                      <div className="space-y-1">
                        {analysis.psychologyReport.psychologicalStrengths?.map((s: string, i: number) => (
                          <div key={i} className="flex items-center gap-2 text-sm">
                            <CheckCircle size={13} style={{ color: 'var(--profit)' }} />
                            <span style={{ color: 'var(--text-secondary)' }}>{s}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                    <div>
                      <p className="text-xs font-medium mb-2" style={{ color: 'var(--text-muted)' }}>WEAKNESSES</p>
                      <div className="space-y-1">
                        {analysis.psychologyReport.psychologicalWeaknesses?.map((w: string, i: number) => (
                          <div key={i} className="flex items-center gap-2 text-sm">
                            <AlertTriangle size={13} style={{ color: 'var(--warning)' }} />
                            <span style={{ color: 'var(--text-secondary)' }}>{w}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Recommendations */}
              {analysis.recommendations?.length > 0 && (
                <div>
                  <h3 className="font-semibold mb-3" style={{ color: 'var(--text-primary)' }}>
                    Action Plan
                  </h3>
                  <div className="space-y-3">
                    {analysis.recommendations.map((rec: any, i: number) => (
                      <div key={i} className="card p-4 flex gap-3">
                        <div
                          className="w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0"
                          style={{
                            background: priorityColors[rec.priority] + '20',
                            color: priorityColors[rec.priority],
                            border: `1px solid ${priorityColors[rec.priority]}40`,
                          }}
                        >
                          {i + 1}
                        </div>
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <span style={{ color: priorityColors[rec.priority], fontSize: 11, fontWeight: 600, textTransform: 'uppercase' }}>
                              {rec.priority} priority
                            </span>
                            <span className="flex items-center gap-1 text-xs" style={{ color: 'var(--text-muted)' }}>
                              {categoryIcons[rec.category]}
                              {rec.category}
                            </span>
                          </div>
                          <p className="text-sm font-medium mb-1" style={{ color: 'var(--text-primary)' }}>{rec.action}</p>
                          {rec.expectedImpact && (
                            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                              Expected impact: {rec.expectedImpact}
                            </p>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          ) : null}
        </div>
      )}

      {/* Past Reports */}
      {!analysis && reports.length > 0 && (
        <div>
          <h3 className="font-semibold mb-3" style={{ color: 'var(--text-primary)' }}>
            Past Reports
          </h3>
          <div className="space-y-3">
            {reports.map((r: any) => (
              <div key={r.id} className="card p-4 flex items-center justify-between cursor-pointer hover:bg-[var(--bg-hover)]"
                onClick={() => setAnalysis(r.content)}>
                <div className="flex items-center gap-3">
                  <BookOpen size={16} style={{ color: 'var(--accent)' }} />
                  <div>
                    <p className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>{r.title}</p>
                    <p className="text-xs" style={{ color: 'var(--text-muted)' }}>{formatDate(r.generatedAt)}</p>
                  </div>
                </div>
                <ChevronDown size={14} style={{ color: 'var(--text-muted)' }} />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Empty State */}
      {!analysis && !analyzeMutation.isPending && reports.length === 0 && (
        <div className="card p-12 text-center">
          <Brain size={48} style={{ color: 'var(--text-muted)', margin: '0 auto 16px', opacity: 0.5 }} />
          <h3 className="font-semibold mb-2" style={{ color: 'var(--text-primary)' }}>
            Start Your AI Analysis
          </h3>
          <p className="text-sm mb-6" style={{ color: 'var(--text-secondary)', maxWidth: 400, margin: '0 auto 24px' }}>
            Click "Analyze Now" to get personalized coaching insights based on your trading journal. The AI will detect patterns, mistakes, and suggest improvements.
          </p>
          <button
            onClick={() => analyzeMutation.mutate()}
            className="btn btn-primary btn-lg"
          >
            <Zap size={18} /> Run First Analysis
          </button>
        </div>
      )}
    </div>
  );
};

export default AICoach;
