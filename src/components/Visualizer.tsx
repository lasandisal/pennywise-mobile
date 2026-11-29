import { useMemo } from 'react'
import {
  Bar,
  BarChart,
  Cell,
  Pie,
  PieChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'

import { useCurrency } from '../context/CurrencyContext'
import type { Transaction } from '../types'
import { formatMonthTitle } from '../utils/formatDate'
import { fromMinor } from '../utils/money'
import {
  dailyBalanceSeries,
  groupExpensesByCategory,
  groupIncomeByCategory,
} from '../utils/stats'
import { EmptyState, PaperCard, WashiTape } from './ui'
import type { TapeColour } from './ui'

/** Chart colours come from the paper palette only. */
const PALETTE = ['#B5543A', '#7C8B6A', '#D9A441', '#5B7C8D', '#9C4A32', '#456276', '#E8D9B5']

interface VisualizerProps {
  entries: Transaction[]
  loading: boolean
  year: number
  month: number
}

interface PolaroidProps {
  title: string
  caption: string
  tape: TapeColour
  children: React.ReactNode
}

/** A chart pressed into a polaroid frame, taped at the top, captioned by hand. */
function Polaroid({ title, caption, tape, children }: PolaroidProps) {
  return (
    <figure className="m-0">
      <div className="polaroid relative p-4 pt-8">
        <WashiTape colour={tape} position="top-centre" rotate={-3}>
          {title}
        </WashiTape>

        {children}
      </div>

      <figcaption className="mt-2 text-center font-hand text-lg text-dusty-text">
        {caption}
      </figcaption>
    </figure>
  )
}

const TOOLTIP_STYLE = {
  backgroundColor: '#FBF6EA',
  border: '1px solid rgba(59,47,47,0.3)',
  borderRadius: 2,
  fontFamily: "'Special Elite', monospace",
  fontSize: 12,
  color: '#3B2F2F',
}

/** Scrapbook of the Month: where the money went, and how the month ran. */
export function Visualizer({ entries, loading, year, month }: VisualizerProps) {
  const { convert, display } = useCurrency()

  // Convert every entry into the display currency ONCE, up front. Everything below
  // then works on a list whose amountMinor is already in the display currency, so the
  // totals, the slices and the running balance can never disagree with each other.
  const converted = useMemo<Transaction[]>(
    () =>
      entries.map((entry) => ({
        ...entry,
        amountMinor: convert(entry.amountMinor, entry.currency),
        currency: display,
      })),
    [entries, convert, display],
  )

  const expenseSlices = useMemo(
    () =>
      groupExpensesByCategory(converted).map((slice) => ({
        ...slice,
        value: fromMinor(slice.value),
      })),
    [converted],
  )

  const incomeSlices = useMemo(
    () =>
      groupIncomeByCategory(converted).map((slice) => ({
        ...slice,
        value: fromMinor(slice.value),
      })),
    [converted],
  )

  const balanceSeries = useMemo(
    () =>
      dailyBalanceSeries(converted).map((point) => ({
        day: point.day,
        balance: fromMinor(point.balanceMinor),
      })),
    [converted],
  )

  const monthTitle = formatMonthTitle(year, month)
  const empty = !loading && converted.length === 0

  // Recharts types the formatter's value as possibly undefined, so coerce once here
  // rather than casting at every call site.
  const formatValue = (value: unknown, word: string): [string, string] => [
    `${display} ${Number(value).toFixed(2)}`,
    word,
  ]

  if (empty) {
    return (
      <PaperCard tilt={0.3} className="p-2">
        <EmptyState
          message="Nothing pinned yet. Your first page is waiting."
          caption="Once there are entries, the charts appear here pressed into polaroids."
        />
      </PaperCard>
    )
  }

  return (
    <section className="flex flex-col gap-9">
      <div className="grid gap-9 lg:grid-cols-2">
        {/* ── where it went ───────────────────────────────── */}
        <Polaroid
          title="where it went"
          caption={`spending by category — ${monthTitle}`}
          tape="rust"
        >
          <ResponsiveContainer width="100%" height={260}>
            <PieChart>
              <Pie
                data={expenseSlices}
                dataKey="value"
                nameKey="name"
                cx="50%"
                cy="50%"
                outerRadius={92}
                innerRadius={44}
                paddingAngle={2}
                label={({ name }) => name}
                labelLine={false}
                style={{ fontSize: 11, fontFamily: "'Special Elite', monospace" }}
              >
                {expenseSlices.map((slice, index) => (
                  <Cell
                    key={slice.name}
                    fill={PALETTE[index % PALETTE.length]}
                    stroke="#FBF6EA"
                    strokeWidth={1.5}
                  />
                ))}
              </Pie>

              <Tooltip
                contentStyle={TOOLTIP_STYLE}
                formatter={(value) => formatValue(value, 'spent')}
              />
            </PieChart>
          </ResponsiveContainer>
        </Polaroid>

        {/* ── where it came from ──────────────────────────── */}
        <Polaroid
          title="where it came from"
          caption={`income by category — ${monthTitle}`}
          tape="sage"
        >
          {incomeSlices.length === 0 ? (
            <div className="flex h-[260px] items-center justify-center px-4 text-center">
              <p className="font-hand text-2xl text-ink-soft/70">
                no income pinned this month
              </p>
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={incomeSlices} margin={{ top: 8, right: 8, bottom: 8, left: 0 }}>
                <XAxis
                  dataKey="name"
                  tick={{ fontSize: 10, fill: '#3B2F2F', fontFamily: "'Special Elite', monospace" }}
                  axisLine={{ stroke: 'rgba(59,47,47,0.3)' }}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fontSize: 10, fill: '#6B5B56', fontFamily: "'Special Elite', monospace" }}
                  axisLine={false}
                  tickLine={false}
                  width={54}
                />
                <Tooltip
                  contentStyle={TOOLTIP_STYLE}
                  cursor={{ fill: 'rgba(217,164,65,0.12)' }}
                  formatter={(value) => formatValue(value, 'received')}
                />
                <Bar dataKey="value" radius={[2, 2, 0, 0]} maxBarSize={54}>
                  {incomeSlices.map((slice, index) => (
                    <Cell key={slice.name} fill={PALETTE[index % PALETTE.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          )}
        </Polaroid>
      </div>

      {/* ── running balance ─────────────────────────────────── */}
      <Polaroid
        title="how the month ran"
        caption="running balance, day by day"
        tape="mustard"
      >
        <ResponsiveContainer width="100%" height={230}>
          <BarChart data={balanceSeries} margin={{ top: 8, right: 8, bottom: 8, left: 0 }}>
            <XAxis
              dataKey="day"
              tick={{ fontSize: 10, fill: '#3B2F2F', fontFamily: "'Special Elite', monospace" }}
              axisLine={{ stroke: 'rgba(59,47,47,0.3)' }}
              tickLine={false}
              interval="preserveStartEnd"
            />
            <YAxis
              tick={{ fontSize: 10, fill: '#6B5B56', fontFamily: "'Special Elite', monospace" }}
              axisLine={false}
              tickLine={false}
              width={58}
            />
            <ReferenceLine y={0} stroke="#3B2F2F" strokeWidth={1.5} strokeDasharray="4 3" />
            <Tooltip
              contentStyle={TOOLTIP_STYLE}
              cursor={{ fill: 'rgba(217,164,65,0.12)' }}
              formatter={(value) => formatValue(value, 'balance')}
              labelFormatter={(day) => `${monthTitle}, day ${day}`}
            />
            <Bar dataKey="balance" radius={[2, 2, 0, 0]} maxBarSize={22} fill="#7C8B6A" />
          </BarChart>
        </ResponsiveContainer>
      </Polaroid>

      {/* ── caption list, so the chart is readable without colour ── */}
      <PaperCard tilt={-0.5} tape="dusty" tapePosition="top-right" tapeLabel="the tally" className="p-5">
        <h3 className="font-display text-lg font-bold text-ink">
          The tally, in words
        </h3>

        <p className="mt-1 font-hand text-lg text-dusty-text">
          every category with its share of the month
        </p>

        <ul className="mt-4 flex flex-col gap-2">
          {expenseSlices.map((slice, index) => {
            const total = expenseSlices.reduce((sum, item) => sum + item.value, 0)
            const share = total > 0 ? Math.round((slice.value / total) * 100) : 0

            return (
              <li
                key={slice.name}
                className="flex items-center justify-between gap-3 border-b border-dashed border-ink/15 pb-1.5 text-sm"
              >
                <span className="flex items-center gap-2">
                  <span
                    aria-hidden="true"
                    className="inline-block h-3 w-3 shrink-0 rounded-sm border border-ink/25"
                    style={{ backgroundColor: PALETTE[index % PALETTE.length] }}
                  />
                  {slice.name}
                </span>

                <span className="tabular text-ink-soft">
                  {display} {slice.value.toFixed(2)}{' '}
                  <span className="text-ink-soft/70">({share}%)</span>
                </span>
              </li>
            )
          })}
        </ul>
      </PaperCard>
    </section>
  )
}