'use client'

import React, { useState, useEffect, useCallback } from 'react'
import { callAIAgent } from '@/lib/aiAgent'
import type { AIAgentResponse } from '@/lib/aiAgent'
import { getSchedule, pauseSchedule, resumeSchedule, cronToHuman } from '@/lib/scheduler'
import type { Schedule } from '@/lib/scheduler'
import { RiDashboardLine, RiHistoryLine, RiSettings4Line, RiPlayCircleLine, RiArrowUpLine, RiArrowDownLine, RiRefreshLine, RiCloseLine, RiAddLine, RiTimeLine, RiMailLine, RiStockLine, RiCalendarLine, RiPauseLine, RiCheckLine, RiAlertLine, RiArrowRightLine, RiSearchLine, RiDeleteBinLine } from 'react-icons/ri'

import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { Switch } from '@/components/ui/switch'
import { Separator } from '@/components/ui/separator'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Label } from '@/components/ui/label'

// --- Constants ---
const MANAGER_AGENT_ID = '699c2ae2c10386a9cdb3eb10'
const SCHEDULE_ID = '699c2ae7399dfadeac38919c'

// --- Types ---
interface PortfolioSummary {
  overall_direction: string
  total_stocks_analyzed: string
  top_gainer: string
  top_gainer_change: string
  top_loser: string
  top_loser_change: string
  market_sentiment: string
}

interface StockAnalysis {
  ticker: string
  company_name: string
  current_price: string
  daily_change_percent: string
  performance_summary: string
  trend_direction: string
  trend_analysis: string
  risk_flags: string
  actionable_insight: string
  key_news_headline: string
}

interface EmailConfirmation {
  email_sent: string
  recipient: string
  delivery_status: string
}

interface ManagerResponse {
  report_date: string
  portfolio_summary: PortfolioSummary
  stock_analyses: StockAnalysis[]
  key_takeaways: string[]
  risk_assessment: string
  market_outlook: string
  email_confirmation: EmailConfirmation
}

interface SavedReport extends ManagerResponse {
  savedAt: string
}

interface AppSettings {
  watchlist: string[]
  email: string
  timezone: string
}

// --- Sample Data ---
const SAMPLE_DATA: ManagerResponse = {
  report_date: '2026-02-23',
  portfolio_summary: {
    overall_direction: 'Bullish',
    total_stocks_analyzed: '5',
    top_gainer: 'NVDA',
    top_gainer_change: '+4.2%',
    top_loser: 'TSLA',
    top_loser_change: '-1.8%',
    market_sentiment: 'Cautiously Optimistic'
  },
  stock_analyses: [
    {
      ticker: 'AAPL',
      company_name: 'Apple Inc.',
      current_price: '$227.50',
      daily_change_percent: '+1.3%',
      performance_summary: 'Apple continues to show strength with iPhone 16 sales exceeding expectations in key Asian markets. Services revenue continues to grow at double digits.',
      trend_direction: 'Upward',
      trend_analysis: 'The stock is trading above its 50-day and 200-day moving averages, indicating a strong upward trend. RSI at 62 suggests room for further upside.',
      risk_flags: 'China tariff concerns, regulatory antitrust pressure in EU',
      actionable_insight: 'Hold current positions. Consider adding on dips below $220.',
      key_news_headline: 'Apple Vision Pro 2 launch expected in Q2 2026'
    },
    {
      ticker: 'NVDA',
      company_name: 'NVIDIA Corporation',
      current_price: '$1,045.00',
      daily_change_percent: '+4.2%',
      performance_summary: 'NVIDIA surges on strong data center demand driven by enterprise AI adoption. Blackwell Ultra architecture receiving significant pre-orders.',
      trend_direction: 'Upward',
      trend_analysis: 'Breakout above $1,000 resistance with strong volume. MACD crossover signals continued bullish momentum.',
      risk_flags: 'Elevated valuation at 45x forward P/E, semiconductor supply constraints',
      actionable_insight: 'Strong buy on momentum. Set trailing stop at 8% below current levels.',
      key_news_headline: 'NVIDIA announces Blackwell Ultra chip for sovereign AI deployments'
    },
    {
      ticker: 'MSFT',
      company_name: 'Microsoft Corporation',
      current_price: '$485.20',
      daily_change_percent: '+0.8%',
      performance_summary: 'Steady gains driven by Azure cloud growth at 32% YoY and Copilot enterprise adoption reaching 60% of Fortune 500.',
      trend_direction: 'Upward',
      trend_analysis: 'Consolidating near all-time highs with healthy accumulation pattern. Support at $470.',
      risk_flags: 'FTC scrutiny on Activision integration, AI infrastructure capex rising',
      actionable_insight: 'Core holding. Maintain position with target of $520 by Q3.',
      key_news_headline: 'Microsoft Azure revenue crosses $100B annual run rate'
    },
    {
      ticker: 'TSLA',
      company_name: 'Tesla, Inc.',
      current_price: '$312.40',
      daily_change_percent: '-1.8%',
      performance_summary: 'Tesla pulls back on profit-taking after recent Robotaxi excitement. Vehicle deliveries for Q1 expected to be flat YoY.',
      trend_direction: 'Downward',
      trend_analysis: 'Short-term pullback within a longer uptrend. Key support at $295. Volume declining on selloff suggests limited downside pressure.',
      risk_flags: 'Competition in EV market intensifying, margin pressure from price cuts',
      actionable_insight: 'Wait for confirmation of support at $295 before adding. Reduce position if broken.',
      key_news_headline: 'Tesla Robotaxi pilot program expands to 5 new US cities'
    },
    {
      ticker: 'AMZN',
      company_name: 'Amazon.com, Inc.',
      current_price: '$215.80',
      daily_change_percent: '+2.1%',
      performance_summary: 'Amazon rallies on AWS growth acceleration and improved retail margins. Advertising business growing at 25% YoY.',
      trend_direction: 'Upward',
      trend_analysis: 'Strong breakout from $210 resistance on high volume. Next target at $230.',
      risk_flags: 'Regulatory risk in EU digital markets, rising logistics costs',
      actionable_insight: 'Accumulate. Strong risk-reward at current levels with $230 target.',
      key_news_headline: 'Amazon launches AI-powered supply chain optimization for Prime'
    }
  ],
  key_takeaways: [
    'Technology sector leads with AI-driven momentum across NVDA, MSFT, and AMZN',
    'Market sentiment remains cautiously optimistic despite geopolitical headwinds',
    'NVIDIA is the top performer with +4.2% gain on Blackwell Ultra news',
    'Tesla shows short-term weakness but long-term thesis remains intact with Robotaxi expansion',
    'Cloud infrastructure spending continues to accelerate, benefiting MSFT and AMZN'
  ],
  risk_assessment: 'Overall portfolio risk is moderate. Key risks include: (1) Potential tariff escalation with China affecting AAPL supply chain, (2) Semiconductor valuation compression if AI revenue growth decelerates, (3) Broader market correction risk with S&P 500 at elevated multiples. Recommended to maintain 10-15% cash allocation for opportunistic buying.',
  market_outlook: 'The technology sector is well-positioned for continued growth through Q2 2026, driven by enterprise AI adoption and cloud infrastructure investment. Fed rate policy remains supportive with markets pricing in potential rate cuts by mid-year. Watch for earnings season catalysts starting in April. Maintain overweight position in quality tech names with strong AI exposure.',
  email_confirmation: {
    email_sent: 'true',
    recipient: 'investor@example.com',
    delivery_status: 'Delivered successfully'
  }
}

// --- Helpers ---
function renderMarkdown(text: string) {
  if (!text) return null
  return (
    <div className="space-y-2">
      {text.split('\n').map((line, i) => {
        if (line.startsWith('### ')) return <h4 key={i} className="font-sans font-medium text-sm mt-3 mb-1 text-foreground">{line.slice(4)}</h4>
        if (line.startsWith('## ')) return <h3 key={i} className="font-sans font-medium text-base mt-3 mb-1 text-foreground">{line.slice(3)}</h3>
        if (line.startsWith('# ')) return <h2 key={i} className="font-sans font-medium text-lg mt-4 mb-2 text-foreground">{line.slice(2)}</h2>
        if (line.startsWith('- ') || line.startsWith('* ')) return <li key={i} className="ml-4 list-disc text-sm font-light leading-relaxed">{formatInline(line.slice(2))}</li>
        if (/^\d+\.\s/.test(line)) return <li key={i} className="ml-4 list-decimal text-sm font-light leading-relaxed">{formatInline(line.replace(/^\d+\.\s/, ''))}</li>
        if (!line.trim()) return <div key={i} className="h-1" />
        return <p key={i} className="text-sm font-light leading-relaxed">{formatInline(line)}</p>
      })}
    </div>
  )
}

function formatInline(text: string) {
  const parts = text.split(/\*\*(.*?)\*\*/g)
  if (parts.length === 1) return text
  return parts.map((part, i) =>
    i % 2 === 1 ? <strong key={i} className="font-medium">{part}</strong> : part
  )
}

function parseAgentResponse(result: AIAgentResponse): ManagerResponse | null {
  if (!result.success) return null
  const rawResult = result?.response?.result
  if (!rawResult) return null
  let data = rawResult
  if (typeof data === 'string') {
    try {
      data = JSON.parse(data)
    } catch {
      return null
    }
  }
  return data as ManagerResponse
}

function isPositiveChange(change: string): boolean {
  if (!change) return false
  return change.includes('+') || (!change.includes('-') && parseFloat(change) > 0)
}

function isNegativeChange(change: string): boolean {
  if (!change) return false
  return change.includes('-') && parseFloat(change.replace(/[^0-9.-]/g, '')) < 0
}

// --- ErrorBoundary ---
class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; error: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props)
    this.state = { hasError: false, error: '' }
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error: error.message }
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-background text-foreground">
          <div className="text-center p-8 max-w-md">
            <h2 className="text-xl font-medium mb-2 font-serif uppercase tracking-[0.1em]">Something went wrong</h2>
            <p className="text-muted-foreground mb-4 text-sm font-light">{this.state.error}</p>
            <button onClick={() => this.setState({ hasError: false, error: '' })} className="px-6 py-2 bg-primary text-primary-foreground text-sm font-medium tracking-wide">
              Try again
            </button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

// --- Sub-components ---

function SidebarNav({ activeView, setActiveView, schedule }: {
  activeView: string
  setActiveView: (v: string) => void
  schedule: Schedule | null
}) {
  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: RiDashboardLine },
    { id: 'history', label: 'History', icon: RiHistoryLine },
    { id: 'settings', label: 'Settings', icon: RiSettings4Line },
  ]

  return (
    <div className="w-[240px] min-w-[240px] h-screen bg-card border-r border-border flex flex-col">
      <div className="p-6 pb-4">
        <div className="flex items-center gap-3">
          <RiStockLine className="w-6 h-6 text-primary" />
          <h1 className="font-serif text-xl font-medium uppercase tracking-[0.1em] text-foreground">StockPulse</h1>
        </div>
        <p className="text-xs text-muted-foreground mt-2 font-light tracking-wide uppercase">Morning Briefing</p>
      </div>
      <Separator />
      <nav className="flex-1 py-4 px-3">
        {navItems.map((item) => {
          const isActive = activeView === item.id
          return (
            <button
              key={item.id}
              onClick={() => setActiveView(item.id)}
              className={`w-full flex items-center gap-3 px-4 py-3 mb-1 text-sm tracking-wide transition-all duration-200 ${isActive ? 'bg-primary/10 text-primary border-l-2 border-primary' : 'text-muted-foreground hover:text-foreground hover:bg-secondary border-l-2 border-transparent'}`}
            >
              <item.icon className="w-4 h-4" />
              <span className="font-light">{item.label}</span>
            </button>
          )
        })}
      </nav>
      <Separator />
      <div className="p-4">
        <div className="flex items-center gap-2 text-xs text-muted-foreground mb-2">
          <RiCalendarLine className="w-3 h-3" />
          <span className="uppercase tracking-[0.15em] font-light">Schedule</span>
        </div>
        {schedule ? (
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <div className={`w-2 h-2 rounded-full ${schedule.is_active ? 'bg-green-500' : 'bg-muted-foreground'}`} />
              <span className="text-xs font-light text-foreground">{schedule.is_active ? 'Active' : 'Paused'}</span>
            </div>
            {schedule.cron_expression && (
              <p className="text-xs text-muted-foreground font-light">{cronToHuman(schedule.cron_expression)}</p>
            )}
            {schedule.next_run_time && (
              <p className="text-xs text-muted-foreground font-light">Next: {new Date(schedule.next_run_time).toLocaleString()}</p>
            )}
          </div>
        ) : (
          <p className="text-xs text-muted-foreground font-light">Loading schedule...</p>
        )}
      </div>
      <Separator />
      <div className="p-4">
        <div className="text-xs text-muted-foreground space-y-1">
          <p className="uppercase tracking-[0.15em] font-light mb-2">Agents</p>
          <div className="flex items-center gap-2">
            <div className="w-1.5 h-1.5 rounded-full bg-primary" />
            <span className="font-light">Stock Analysis Manager</span>
          </div>
          <div className="flex items-center gap-2 pl-4">
            <div className="w-1 h-1 rounded-full bg-muted-foreground" />
            <span className="font-light text-muted-foreground">Market Research</span>
          </div>
          <div className="flex items-center gap-2 pl-4">
            <div className="w-1 h-1 rounded-full bg-muted-foreground" />
            <span className="font-light text-muted-foreground">Analysis & Report</span>
          </div>
          <div className="flex items-center gap-2 pl-4">
            <div className="w-1 h-1 rounded-full bg-muted-foreground" />
            <span className="font-light text-muted-foreground">Email Delivery</span>
          </div>
        </div>
      </div>
    </div>
  )
}

function MetricCard({ label, value, subValue, variant }: {
  label: string
  value: string
  subValue?: string
  variant?: 'default' | 'positive' | 'negative'
}) {
  const colorClass = variant === 'positive' ? 'text-green-400' : variant === 'negative' ? 'text-red-400' : 'text-primary'
  return (
    <Card className="bg-card border-border">
      <CardContent className="p-5">
        <p className="text-xs text-muted-foreground uppercase tracking-[0.15em] font-light mb-2">{label}</p>
        <p className={`text-2xl font-medium ${colorClass}`}>{value}</p>
        {subValue && <p className={`text-sm font-light mt-1 ${colorClass}`}>{subValue}</p>}
      </CardContent>
    </Card>
  )
}

function StockCard({ stock }: { stock: StockAnalysis }) {
  const positive = isPositiveChange(stock?.daily_change_percent ?? '')
  const negative = isNegativeChange(stock?.daily_change_percent ?? '')

  return (
    <Card className="bg-card border-border hover:border-primary/30 transition-all duration-300">
      <CardContent className="p-5 space-y-4">
        <div className="flex items-start justify-between">
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-serif text-lg font-medium uppercase tracking-[0.1em]">{stock?.ticker ?? ''}</h3>
              <Badge variant={positive ? 'default' : negative ? 'destructive' : 'secondary'} className={`text-xs font-light ${positive ? 'bg-green-500/15 text-green-400 border-green-500/30' : negative ? 'bg-red-500/15 text-red-400 border-red-500/30' : ''}`}>
                {stock?.daily_change_percent ?? 'N/A'}
              </Badge>
            </div>
            <p className="text-sm text-muted-foreground font-light mt-0.5">{stock?.company_name ?? ''}</p>
          </div>
          <div className="text-right">
            <p className="text-xl font-medium text-foreground">{stock?.current_price ?? ''}</p>
            <div className="flex items-center gap-1 justify-end mt-0.5">
              {positive ? <RiArrowUpLine className="w-3 h-3 text-green-400" /> : negative ? <RiArrowDownLine className="w-3 h-3 text-red-400" /> : null}
              <span className={`text-xs font-light ${positive ? 'text-green-400' : negative ? 'text-red-400' : 'text-muted-foreground'}`}>{stock?.trend_direction ?? ''}</span>
            </div>
          </div>
        </div>

        <Separator />

        <div>
          <p className="text-xs text-muted-foreground uppercase tracking-[0.15em] font-light mb-1">Performance</p>
          <p className="text-sm font-light leading-relaxed text-foreground">{stock?.performance_summary ?? ''}</p>
        </div>

        <div>
          <p className="text-xs text-muted-foreground uppercase tracking-[0.15em] font-light mb-1">Trend Analysis</p>
          <p className="text-sm font-light leading-relaxed text-foreground">{stock?.trend_analysis ?? ''}</p>
        </div>

        {stock?.risk_flags && stock.risk_flags.toLowerCase() !== 'none' && (
          <div className="bg-destructive/5 border border-destructive/20 p-3">
            <div className="flex items-center gap-2 mb-1">
              <RiAlertLine className="w-3 h-3 text-destructive" />
              <p className="text-xs text-destructive uppercase tracking-[0.15em] font-light">Risk Flags</p>
            </div>
            <p className="text-sm font-light leading-relaxed text-destructive/80">{stock.risk_flags}</p>
          </div>
        )}

        <div className="bg-primary/5 border border-primary/20 p-3">
          <p className="text-xs text-primary uppercase tracking-[0.15em] font-light mb-1">Actionable Insight</p>
          <p className="text-sm font-light leading-relaxed text-foreground">{stock?.actionable_insight ?? ''}</p>
        </div>

        <div className="flex items-start gap-2 pt-1">
          <RiStockLine className="w-3 h-3 text-muted-foreground mt-0.5 flex-shrink-0" />
          <p className="text-xs font-light text-muted-foreground leading-relaxed">{stock?.key_news_headline ?? ''}</p>
        </div>
      </CardContent>
    </Card>
  )
}

function ReportDisplay({ data }: { data: ManagerResponse }) {
  const portfolioSummary = data?.portfolio_summary
  const stockAnalyses = Array.isArray(data?.stock_analyses) ? data.stock_analyses : []
  const keyTakeaways = Array.isArray(data?.key_takeaways) ? data.key_takeaways : []

  return (
    <div className="space-y-8">
      <div>
        <h2 className="font-serif text-lg font-medium uppercase tracking-[0.1em] text-foreground mb-4">Portfolio Summary</h2>
        <Card className="bg-card border-border">
          <CardContent className="p-6">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
              <div>
                <p className="text-xs text-muted-foreground uppercase tracking-[0.15em] font-light mb-1">Direction</p>
                <p className="text-sm font-medium text-foreground">{portfolioSummary?.overall_direction ?? 'N/A'}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground uppercase tracking-[0.15em] font-light mb-1">Stocks Analyzed</p>
                <p className="text-sm font-medium text-foreground">{portfolioSummary?.total_stocks_analyzed ?? 'N/A'}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground uppercase tracking-[0.15em] font-light mb-1">Top Gainer</p>
                <p className="text-sm font-medium text-green-400">{portfolioSummary?.top_gainer ?? 'N/A'} {portfolioSummary?.top_gainer_change ?? ''}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground uppercase tracking-[0.15em] font-light mb-1">Top Loser</p>
                <p className="text-sm font-medium text-red-400">{portfolioSummary?.top_loser ?? 'N/A'} {portfolioSummary?.top_loser_change ?? ''}</p>
              </div>
            </div>
            <Separator className="my-4" />
            <div>
              <p className="text-xs text-muted-foreground uppercase tracking-[0.15em] font-light mb-1">Market Sentiment</p>
              <p className="text-sm font-light leading-relaxed text-foreground">{portfolioSummary?.market_sentiment ?? 'N/A'}</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {stockAnalyses.length > 0 && (
        <div>
          <h2 className="font-serif text-lg font-medium uppercase tracking-[0.1em] text-foreground mb-4">Stock Analysis</h2>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {stockAnalyses.map((stock, idx) => (
              <StockCard key={stock?.ticker ?? idx} stock={stock} />
            ))}
          </div>
        </div>
      )}

      {keyTakeaways.length > 0 && (
        <div>
          <h2 className="font-serif text-lg font-medium uppercase tracking-[0.1em] text-foreground mb-4">Key Takeaways</h2>
          <Card className="bg-card border-border">
            <CardContent className="p-6">
              <ul className="space-y-3">
                {keyTakeaways.map((takeaway, idx) => (
                  <li key={idx} className="flex items-start gap-3">
                    <RiArrowRightLine className="w-4 h-4 text-primary mt-0.5 flex-shrink-0" />
                    <span className="text-sm font-light leading-relaxed text-foreground">{takeaway}</span>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        </div>
      )}

      {data?.risk_assessment && (
        <div>
          <h2 className="font-serif text-lg font-medium uppercase tracking-[0.1em] text-foreground mb-4">Risk Assessment</h2>
          <Card className="bg-card border-border border-l-2 border-l-destructive/50">
            <CardContent className="p-6">
              {renderMarkdown(data.risk_assessment)}
            </CardContent>
          </Card>
        </div>
      )}

      {data?.market_outlook && (
        <div>
          <h2 className="font-serif text-lg font-medium uppercase tracking-[0.1em] text-foreground mb-4">Market Outlook</h2>
          <Card className="bg-card border-border border-l-2 border-l-primary/50">
            <CardContent className="p-6">
              {renderMarkdown(data.market_outlook)}
            </CardContent>
          </Card>
        </div>
      )}

      {data?.email_confirmation && (
        <div>
          <h2 className="font-serif text-lg font-medium uppercase tracking-[0.1em] text-foreground mb-4">Email Delivery</h2>
          <Card className="bg-card border-border">
            <CardContent className="p-6">
              <div className="flex items-center gap-4">
                <div className={`w-10 h-10 flex items-center justify-center ${(data.email_confirmation?.delivery_status ?? '').toLowerCase().includes('success') || data.email_confirmation?.email_sent === 'true' ? 'bg-green-500/10 text-green-400' : 'bg-red-500/10 text-red-400'}`}>
                  {(data.email_confirmation?.delivery_status ?? '').toLowerCase().includes('success') || data.email_confirmation?.email_sent === 'true' ? <RiCheckLine className="w-5 h-5" /> : <RiAlertLine className="w-5 h-5" />}
                </div>
                <div>
                  <p className="text-sm font-medium text-foreground">{data.email_confirmation?.delivery_status ?? 'Unknown'}</p>
                  <p className="text-xs text-muted-foreground font-light">Sent to: {data.email_confirmation?.recipient ?? 'N/A'}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  )
}

function DashboardSkeleton() {
  return (
    <div className="space-y-8">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {[1, 2, 3].map((i) => (
          <Card key={i} className="bg-card border-border">
            <CardContent className="p-5 space-y-3">
              <Skeleton className="h-3 w-24 bg-muted" />
              <Skeleton className="h-8 w-16 bg-muted" />
              <Skeleton className="h-3 w-20 bg-muted" />
            </CardContent>
          </Card>
        ))}
      </div>
      <div>
        <Skeleton className="h-5 w-48 mb-4 bg-muted" />
        <Card className="bg-card border-border">
          <CardContent className="p-6 space-y-4">
            <div className="grid grid-cols-4 gap-4">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="space-y-2">
                  <Skeleton className="h-3 w-20 bg-muted" />
                  <Skeleton className="h-4 w-16 bg-muted" />
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
      <div>
        <Skeleton className="h-5 w-48 mb-4 bg-muted" />
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <Card key={i} className="bg-card border-border">
              <CardContent className="p-5 space-y-3">
                <div className="flex justify-between">
                  <Skeleton className="h-5 w-24 bg-muted" />
                  <Skeleton className="h-6 w-20 bg-muted" />
                </div>
                <Skeleton className="h-3 w-full bg-muted" />
                <Skeleton className="h-3 w-3/4 bg-muted" />
                <Skeleton className="h-16 w-full bg-muted" />
                <Skeleton className="h-12 w-full bg-muted" />
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </div>
  )
}

function DashboardView({ settings, onGoToSettings }: { settings: AppSettings; onGoToSettings: () => void }) {
  const [reportData, setReportData] = useState<ManagerResponse | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [statusMessage, setStatusMessage] = useState<string | null>(null)
  const [lastUpdated, setLastUpdated] = useState<string | null>(null)
  const [showSample, setShowSample] = useState(false)
  const [activeAgentId, setActiveAgentId] = useState<string | null>(null)

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const savedReports = localStorage.getItem('stockpulse_reports')
      if (savedReports) {
        try {
          const reports = JSON.parse(savedReports)
          if (Array.isArray(reports) && reports.length > 0) {
            setReportData(reports[0])
            setLastUpdated(reports[0]?.savedAt ?? null)
          }
        } catch {
          // ignore parse errors
        }
      }
    }
  }, [])

  const displayData = showSample ? SAMPLE_DATA : reportData

  const runAnalysis = useCallback(async () => {
    if (!settings.watchlist || settings.watchlist.length === 0) {
      setError('No stocks configured. Please add tickers in Settings first.')
      return
    }
    if (!settings.email) {
      setError('No email configured. Please set your email in Settings first.')
      return
    }

    setLoading(true)
    setError(null)
    setStatusMessage(null)
    setActiveAgentId(MANAGER_AGENT_ID)

    try {
      const message = `Analyze the following stocks: ${settings.watchlist.join(', ')}. Send the morning briefing email to ${settings.email}.`
      const result = await callAIAgent(message, MANAGER_AGENT_ID)
      const data = parseAgentResponse(result)

      if (data) {
        setReportData(data)
        const now = new Date().toISOString()
        setLastUpdated(now)
        setStatusMessage(`Analysis complete. Report delivered to ${data?.email_confirmation?.recipient ?? settings.email}.`)

        if (typeof window !== 'undefined') {
          const existing = localStorage.getItem('stockpulse_reports')
          let reports: SavedReport[] = []
          try {
            reports = JSON.parse(existing ?? '[]')
          } catch {
            // ignore
          }
          if (!Array.isArray(reports)) reports = []
          reports.unshift({ ...data, savedAt: now })
          localStorage.setItem('stockpulse_reports', JSON.stringify(reports.slice(0, 50)))
        }
      } else {
        setError(result?.error ?? 'Failed to parse agent response. Please try again.')
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An unexpected error occurred.')
    } finally {
      setLoading(false)
      setActiveAgentId(null)
    }
  }, [settings])

  const hasWatchlist = Array.isArray(settings?.watchlist) && settings.watchlist.length > 0

  return (
    <div className="flex-1 flex flex-col h-screen overflow-hidden">
      <div className="flex items-center justify-between px-8 py-4 border-b border-border bg-card">
        <div className="flex items-center gap-4">
          <h2 className="font-serif text-lg font-medium uppercase tracking-[0.1em] text-foreground">Dashboard</h2>
          {lastUpdated && !showSample && (
            <span className="text-xs text-muted-foreground font-light">Last updated: {new Date(lastUpdated).toLocaleString()}</span>
          )}
          {activeAgentId && (
            <Badge className="bg-primary/10 text-primary border-primary/30 text-xs font-light">
              <RiRefreshLine className="w-3 h-3 mr-1 animate-spin" />
              Agent processing
            </Badge>
          )}
        </div>
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <Label htmlFor="sample-toggle" className="text-xs text-muted-foreground uppercase tracking-[0.15em] font-light cursor-pointer">Sample Data</Label>
            <Switch id="sample-toggle" checked={showSample} onCheckedChange={setShowSample} />
          </div>
          <Button onClick={runAnalysis} disabled={loading || !hasWatchlist} className="bg-primary text-primary-foreground hover:bg-primary/90 font-light tracking-wide">
            {loading ? (
              <>
                <RiRefreshLine className="w-4 h-4 mr-2 animate-spin" />
                Analyzing...
              </>
            ) : (
              <>
                <RiPlayCircleLine className="w-4 h-4 mr-2" />
                Run Analysis Now
              </>
            )}
          </Button>
        </div>
      </div>

      <ScrollArea className="flex-1">
        <div className="p-8 max-w-6xl">
          {statusMessage && (
            <div className="mb-6 flex items-center gap-3 bg-green-500/10 border border-green-500/20 p-4">
              <RiCheckLine className="w-5 h-5 text-green-400 flex-shrink-0" />
              <p className="text-sm font-light text-green-400">{statusMessage}</p>
              <button onClick={() => setStatusMessage(null)} className="ml-auto text-green-400 hover:text-green-300">
                <RiCloseLine className="w-4 h-4" />
              </button>
            </div>
          )}

          {error && (
            <div className="mb-6 flex items-center gap-3 bg-destructive/10 border border-destructive/20 p-4">
              <RiAlertLine className="w-5 h-5 text-destructive flex-shrink-0" />
              <p className="text-sm font-light text-destructive">{error}</p>
              <button onClick={() => setError(null)} className="ml-auto text-destructive hover:text-destructive/80">
                <RiCloseLine className="w-4 h-4" />
              </button>
            </div>
          )}

          {loading && <DashboardSkeleton />}

          {!loading && !displayData && !error && (
            <div className="flex flex-col items-center justify-center py-24 text-center">
              <RiStockLine className="w-16 h-16 text-muted-foreground/30 mb-6" />
              <h3 className="font-serif text-xl font-medium uppercase tracking-[0.1em] text-foreground mb-3">
                {hasWatchlist ? 'Ready to Analyze' : 'Welcome to StockPulse'}
              </h3>
              <p className="text-sm text-muted-foreground font-light max-w-md mb-6 leading-relaxed">
                {hasWatchlist
                  ? `Your watchlist contains ${settings.watchlist.length} stock${settings.watchlist.length > 1 ? 's' : ''}. Click "Run Analysis Now" to generate your morning briefing.`
                  : 'Configure your watchlist in Settings to get started with automated stock analysis and morning briefings.'
                }
              </p>
              {!hasWatchlist && (
                <Button onClick={onGoToSettings} variant="outline" className="border-primary text-primary hover:bg-primary/10 font-light tracking-wide">
                  <RiSettings4Line className="w-4 h-4 mr-2" />
                  Go to Settings
                </Button>
              )}
            </div>
          )}

          {!loading && displayData && (
            <>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
                <MetricCard label="Total Stocks Analyzed" value={displayData?.portfolio_summary?.total_stocks_analyzed ?? '0'} />
                <MetricCard label="Top Gainer" value={displayData?.portfolio_summary?.top_gainer ?? 'N/A'} subValue={displayData?.portfolio_summary?.top_gainer_change ?? ''} variant="positive" />
                <MetricCard label="Top Loser" value={displayData?.portfolio_summary?.top_loser ?? 'N/A'} subValue={displayData?.portfolio_summary?.top_loser_change ?? ''} variant="negative" />
              </div>

              {displayData?.report_date && (
                <div className="flex items-center gap-2 mb-6">
                  <RiCalendarLine className="w-4 h-4 text-muted-foreground" />
                  <span className="text-xs text-muted-foreground font-light uppercase tracking-[0.15em]">Report Date: {displayData.report_date}</span>
                </div>
              )}

              <ReportDisplay data={displayData} />
            </>
          )}
        </div>
      </ScrollArea>
    </div>
  )
}

function HistoryView() {
  const [reports, setReports] = useState<SavedReport[]>([])
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null)
  const [searchQuery, setSearchQuery] = useState('')

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('stockpulse_reports')
      if (saved) {
        try {
          const parsed = JSON.parse(saved)
          if (Array.isArray(parsed)) setReports(parsed)
        } catch {
          // ignore
        }
      }
    }
  }, [])

  const filteredReports = reports.filter((r) => {
    if (!searchQuery.trim()) return true
    const q = searchQuery.toLowerCase()
    const tickers = Array.isArray(r?.stock_analyses) ? r.stock_analyses.map(s => (s?.ticker ?? '').toLowerCase()).join(' ') : ''
    const date = (r?.report_date ?? '').toLowerCase()
    const direction = (r?.portfolio_summary?.overall_direction ?? '').toLowerCase()
    return tickers.includes(q) || date.includes(q) || direction.includes(q)
  })

  const selectedReport = selectedIndex !== null && selectedIndex >= 0 && selectedIndex < filteredReports.length ? filteredReports[selectedIndex] : null

  const deleteReport = (idx: number) => {
    const actualReport = filteredReports[idx]
    if (!actualReport) return
    const actualIdx = reports.indexOf(actualReport)
    if (actualIdx === -1) return
    const updated = [...reports]
    updated.splice(actualIdx, 1)
    setReports(updated)
    if (typeof window !== 'undefined') {
      localStorage.setItem('stockpulse_reports', JSON.stringify(updated))
    }
    if (selectedIndex === idx) setSelectedIndex(null)
    else if (selectedIndex !== null && selectedIndex > idx) setSelectedIndex(selectedIndex - 1)
  }

  return (
    <div className="flex-1 flex h-screen overflow-hidden">
      <div className="w-[340px] min-w-[340px] border-r border-border flex flex-col bg-card">
        <div className="p-6 pb-4">
          <h2 className="font-serif text-lg font-medium uppercase tracking-[0.1em] text-foreground mb-4">History</h2>
          <div className="relative">
            <RiSearchLine className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Search by ticker, date..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9 bg-secondary border-border text-foreground font-light text-sm"
            />
          </div>
        </div>
        <Separator />
        <ScrollArea className="flex-1">
          {filteredReports.length === 0 ? (
            <div className="p-8 text-center">
              <RiHistoryLine className="w-10 h-10 text-muted-foreground/30 mx-auto mb-4" />
              <p className="text-sm text-muted-foreground font-light">
                {reports.length === 0 ? 'No reports yet -- configure your watchlist to get started.' : 'No matching reports found.'}
              </p>
            </div>
          ) : (
            <div className="py-2">
              {filteredReports.map((report, idx) => {
                const stocks = Array.isArray(report?.stock_analyses) ? report.stock_analyses : []
                const isSelected = selectedIndex === idx
                return (
                  <button
                    key={report?.savedAt ?? idx}
                    onClick={() => setSelectedIndex(idx)}
                    className={`w-full text-left px-6 py-4 border-b border-border/50 transition-all duration-200 ${isSelected ? 'bg-primary/10 border-l-2 border-l-primary' : 'hover:bg-secondary border-l-2 border-l-transparent'}`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-sm font-medium text-foreground">{report?.report_date ?? 'Unknown'}</span>
                      <button
                        onClick={(e) => { e.stopPropagation(); deleteReport(idx) }}
                        className="text-muted-foreground hover:text-destructive transition-colors p-1"
                      >
                        <RiDeleteBinLine className="w-3 h-3" />
                      </button>
                    </div>
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-xs text-muted-foreground font-light">{stocks.length} stock{stocks.length !== 1 ? 's' : ''}</span>
                      <span className="text-xs text-muted-foreground font-light">{report?.portfolio_summary?.overall_direction ?? ''}</span>
                    </div>
                    <div className="flex gap-1.5 flex-wrap mt-1">
                      {stocks.slice(0, 5).map((s, sIdx) => (
                        <Badge key={s?.ticker ?? sIdx} variant="secondary" className="text-xs font-light px-1.5 py-0">
                          {s?.ticker ?? ''}
                        </Badge>
                      ))}
                    </div>
                    <p className="text-xs text-muted-foreground font-light mt-2">
                      {report?.savedAt ? new Date(report.savedAt).toLocaleString() : ''}
                    </p>
                  </button>
                )
              })}
            </div>
          )}
        </ScrollArea>
      </div>

      <div className="flex-1 overflow-hidden">
        <ScrollArea className="h-full">
          <div className="p-8 max-w-5xl">
            {selectedReport ? (
              <ReportDisplay data={selectedReport} />
            ) : (
              <div className="flex flex-col items-center justify-center py-24 text-center">
                <RiHistoryLine className="w-12 h-12 text-muted-foreground/30 mb-4" />
                <p className="text-sm text-muted-foreground font-light">Select a report from the list to view details.</p>
              </div>
            )}
          </div>
        </ScrollArea>
      </div>
    </div>
  )
}

function SettingsView({ settings, setSettings }: { settings: AppSettings; setSettings: (s: AppSettings) => void }) {
  const [tickerInput, setTickerInput] = useState('')
  const [emailInput, setEmailInput] = useState(settings.email)
  const [localWatchlist, setLocalWatchlist] = useState<string[]>(Array.isArray(settings.watchlist) ? settings.watchlist : [])
  const [saveMessage, setSaveMessage] = useState<string | null>(null)
  const [tickerError, setTickerError] = useState<string | null>(null)

  const [schedule, setSchedule] = useState<Schedule | null>(null)
  const [scheduleLoading, setScheduleLoading] = useState(false)
  const [scheduleError, setScheduleError] = useState<string | null>(null)
  const [scheduleActionMsg, setScheduleActionMsg] = useState<string | null>(null)

  useEffect(() => {
    setEmailInput(settings.email)
    setLocalWatchlist(Array.isArray(settings.watchlist) ? settings.watchlist : [])
  }, [settings])

  useEffect(() => {
    loadSchedule()
  }, [])

  const loadSchedule = async () => {
    setScheduleLoading(true)
    setScheduleError(null)
    try {
      const result = await getSchedule(SCHEDULE_ID)
      if (result.success && result.schedule) {
        setSchedule(result.schedule)
      } else {
        setScheduleError(result.error ?? 'Failed to load schedule')
      }
    } catch {
      setScheduleError('Failed to load schedule')
    }
    setScheduleLoading(false)
  }

  const toggleScheduleActive = async () => {
    if (!schedule) return
    setScheduleLoading(true)
    setScheduleActionMsg(null)
    setScheduleError(null)
    try {
      if (schedule.is_active) {
        const result = await pauseSchedule(SCHEDULE_ID)
        if (result.success) {
          setScheduleActionMsg('Schedule paused successfully.')
        } else {
          setScheduleError(result.error ?? 'Failed to pause schedule')
        }
      } else {
        const result = await resumeSchedule(SCHEDULE_ID)
        if (result.success) {
          setScheduleActionMsg('Schedule resumed successfully.')
        } else {
          setScheduleError(result.error ?? 'Failed to resume schedule')
        }
      }
      // Refresh schedule state after pause/resume
      const refreshed = await getSchedule(SCHEDULE_ID)
      if (refreshed.success && refreshed.schedule) {
        setSchedule(refreshed.schedule)
      } else {
        setSchedule(prev => prev ? { ...prev, is_active: !prev.is_active } : prev)
      }
    } catch {
      setScheduleError('Failed to toggle schedule')
    }
    setScheduleLoading(false)
  }

  const addTicker = () => {
    const ticker = tickerInput.trim().toUpperCase()
    setTickerError(null)
    if (!ticker) return
    if (ticker.length < 1 || ticker.length > 5) {
      setTickerError('Ticker must be 1-5 characters.')
      return
    }
    if (!/^[A-Z]+$/.test(ticker)) {
      setTickerError('Ticker must contain only letters.')
      return
    }
    if (localWatchlist.includes(ticker)) {
      setTickerError('Ticker already in watchlist.')
      return
    }
    setLocalWatchlist(prev => [...prev, ticker])
    setTickerInput('')
  }

  const removeTicker = (ticker: string) => {
    setLocalWatchlist(prev => prev.filter(t => t !== ticker))
  }

  const handleSave = () => {
    const newSettings: AppSettings = {
      watchlist: localWatchlist,
      email: emailInput,
      timezone: settings.timezone || 'America/New_York',
    }
    setSettings(newSettings)
    if (typeof window !== 'undefined') {
      localStorage.setItem('stockpulse_settings', JSON.stringify(newSettings))
    }
    setSaveMessage('Settings saved successfully.')
    setTimeout(() => setSaveMessage(null), 4000)
  }

  const handleTickerKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault()
      addTicker()
    }
  }

  return (
    <div className="flex-1 h-screen overflow-hidden">
      <ScrollArea className="h-full">
        <div className="p-8 max-w-2xl">
          <h2 className="font-serif text-lg font-medium uppercase tracking-[0.1em] text-foreground mb-8">Settings</h2>

          {saveMessage && (
            <div className="mb-6 flex items-center gap-3 bg-green-500/10 border border-green-500/20 p-4">
              <RiCheckLine className="w-5 h-5 text-green-400 flex-shrink-0" />
              <p className="text-sm font-light text-green-400">{saveMessage}</p>
              <button onClick={() => setSaveMessage(null)} className="ml-auto text-green-400">
                <RiCloseLine className="w-4 h-4" />
              </button>
            </div>
          )}

          <Card className="bg-card border-border mb-6">
            <CardHeader className="pb-2">
              <CardTitle className="font-serif text-base font-medium uppercase tracking-[0.1em] flex items-center gap-2">
                <RiStockLine className="w-4 h-4 text-primary" />
                Stock Watchlist
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label className="text-xs text-muted-foreground uppercase tracking-[0.15em] font-light mb-2 block">Add Ticker Symbol</Label>
                <div className="flex gap-2">
                  <Input
                    placeholder="e.g. AAPL"
                    value={tickerInput}
                    onChange={(e) => { setTickerInput(e.target.value.toUpperCase()); setTickerError(null) }}
                    onKeyDown={handleTickerKeyDown}
                    maxLength={5}
                    className="bg-secondary border-border text-foreground font-light flex-1"
                  />
                  <Button onClick={addTicker} variant="outline" className="border-primary text-primary hover:bg-primary/10">
                    <RiAddLine className="w-4 h-4" />
                  </Button>
                </div>
                {tickerError && <p className="text-xs text-destructive font-light mt-1">{tickerError}</p>}
              </div>

              {localWatchlist.length > 0 ? (
                <div className="flex flex-wrap gap-2">
                  {localWatchlist.map((ticker) => (
                    <Badge key={ticker} variant="secondary" className="px-3 py-1.5 text-sm font-light flex items-center gap-2 bg-secondary text-secondary-foreground">
                      {ticker}
                      <button onClick={() => removeTicker(ticker)} className="text-muted-foreground hover:text-destructive transition-colors">
                        <RiCloseLine className="w-3 h-3" />
                      </button>
                    </Badge>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-muted-foreground font-light">No tickers added yet. Add stock symbols above.</p>
              )}
            </CardContent>
          </Card>

          <Card className="bg-card border-border mb-6">
            <CardHeader className="pb-2">
              <CardTitle className="font-serif text-base font-medium uppercase tracking-[0.1em] flex items-center gap-2">
                <RiMailLine className="w-4 h-4 text-primary" />
                Email Configuration
              </CardTitle>
            </CardHeader>
            <CardContent>
              <Label className="text-xs text-muted-foreground uppercase tracking-[0.15em] font-light mb-2 block">Delivery Email Address</Label>
              <Input
                type="email"
                placeholder="investor@example.com"
                value={emailInput}
                onChange={(e) => setEmailInput(e.target.value)}
                className="bg-secondary border-border text-foreground font-light"
              />
              <p className="text-xs text-muted-foreground font-light mt-2">Morning briefing reports will be sent to this address.</p>
            </CardContent>
          </Card>

          <Card className="bg-card border-border mb-6">
            <CardHeader className="pb-2">
              <CardTitle className="font-serif text-base font-medium uppercase tracking-[0.1em] flex items-center gap-2">
                <RiTimeLine className="w-4 h-4 text-primary" />
                Schedule Management
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {scheduleError && (
                <div className="flex items-center gap-2 bg-destructive/10 border border-destructive/20 p-3">
                  <RiAlertLine className="w-4 h-4 text-destructive flex-shrink-0" />
                  <p className="text-xs font-light text-destructive">{scheduleError}</p>
                </div>
              )}

              {scheduleActionMsg && (
                <div className="flex items-center gap-2 bg-green-500/10 border border-green-500/20 p-3">
                  <RiCheckLine className="w-4 h-4 text-green-400 flex-shrink-0" />
                  <p className="text-xs font-light text-green-400">{scheduleActionMsg}</p>
                </div>
              )}

              {scheduleLoading && !schedule ? (
                <div className="space-y-3">
                  <Skeleton className="h-4 w-48 bg-muted" />
                  <Skeleton className="h-4 w-32 bg-muted" />
                  <Skeleton className="h-10 w-40 bg-muted" />
                </div>
              ) : schedule ? (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-xs text-muted-foreground uppercase tracking-[0.15em] font-light mb-1">Status</p>
                      <div className="flex items-center gap-2">
                        <div className={`w-2 h-2 rounded-full ${schedule.is_active ? 'bg-green-500' : 'bg-muted-foreground'}`} />
                        <span className="text-sm font-medium text-foreground">{schedule.is_active ? 'Active' : 'Paused'}</span>
                      </div>
                    </div>
                    <Button
                      onClick={toggleScheduleActive}
                      disabled={scheduleLoading}
                      variant="outline"
                      className={`font-light tracking-wide ${schedule.is_active ? 'border-destructive/50 text-destructive hover:bg-destructive/10' : 'border-green-500/50 text-green-400 hover:bg-green-500/10'}`}
                    >
                      {scheduleLoading ? (
                        <RiRefreshLine className="w-4 h-4 mr-2 animate-spin" />
                      ) : schedule.is_active ? (
                        <RiPauseLine className="w-4 h-4 mr-2" />
                      ) : (
                        <RiPlayCircleLine className="w-4 h-4 mr-2" />
                      )}
                      {schedule.is_active ? 'Pause Schedule' : 'Resume Schedule'}
                    </Button>
                  </div>

                  <Separator />

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-xs text-muted-foreground uppercase tracking-[0.15em] font-light mb-1">Schedule</p>
                      <p className="text-sm font-light text-foreground">{schedule.cron_expression ? cronToHuman(schedule.cron_expression) : 'Not set'}</p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground uppercase tracking-[0.15em] font-light mb-1">Timezone</p>
                      <p className="text-sm font-light text-foreground">{schedule.timezone ?? 'America/New_York'}</p>
                    </div>
                  </div>

                  {schedule.next_run_time && (
                    <div>
                      <p className="text-xs text-muted-foreground uppercase tracking-[0.15em] font-light mb-1">Next Run</p>
                      <p className="text-sm font-light text-foreground">{new Date(schedule.next_run_time).toLocaleString()}</p>
                    </div>
                  )}

                  {schedule.last_run_at && (
                    <div>
                      <p className="text-xs text-muted-foreground uppercase tracking-[0.15em] font-light mb-1">Last Run</p>
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-light text-foreground">{new Date(schedule.last_run_at).toLocaleString()}</p>
                        {schedule.last_run_success !== null && (
                          <Badge variant={schedule.last_run_success ? 'default' : 'destructive'} className={`text-xs font-light ${schedule.last_run_success ? 'bg-green-500/15 text-green-400 border-green-500/30' : ''}`}>
                            {schedule.last_run_success ? 'Success' : 'Failed'}
                          </Badge>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground font-light">Schedule not found. It may not be configured yet.</p>
              )}
            </CardContent>
          </Card>

          <Button onClick={handleSave} className="w-full bg-primary text-primary-foreground hover:bg-primary/90 font-light tracking-wide py-5">
            <RiCheckLine className="w-4 h-4 mr-2" />
            Save Settings
          </Button>
        </div>
      </ScrollArea>
    </div>
  )
}

// --- Main Page ---
export default function Page() {
  const [activeView, setActiveView] = useState('dashboard')
  const [settings, setSettings] = useState<AppSettings>({
    watchlist: [],
    email: '',
    timezone: 'America/New_York',
  })
  const [schedule, setSchedule] = useState<Schedule | null>(null)

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('stockpulse_settings')
      if (saved) {
        try {
          const parsed = JSON.parse(saved)
          if (parsed && typeof parsed === 'object') {
            setSettings({
              watchlist: Array.isArray(parsed.watchlist) ? parsed.watchlist : [],
              email: parsed.email ?? '',
              timezone: parsed.timezone ?? 'America/New_York',
            })
          }
        } catch {
          // ignore
        }
      }
    }
  }, [])

  useEffect(() => {
    async function fetchSchedule() {
      try {
        const result = await getSchedule(SCHEDULE_ID)
        if (result.success && result.schedule) {
          setSchedule(result.schedule)
        }
      } catch {
        // ignore
      }
    }
    fetchSchedule()
  }, [])

  return (
    <ErrorBoundary>
      <div className="min-h-screen bg-background text-foreground flex">
        <SidebarNav activeView={activeView} setActiveView={setActiveView} schedule={schedule} />
        {activeView === 'dashboard' && (
          <DashboardView settings={settings} onGoToSettings={() => setActiveView('settings')} />
        )}
        {activeView === 'history' && <HistoryView />}
        {activeView === 'settings' && <SettingsView settings={settings} setSettings={setSettings} />}
      </div>
    </ErrorBoundary>
  )
}
