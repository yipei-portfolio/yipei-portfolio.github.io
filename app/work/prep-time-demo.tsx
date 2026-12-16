"use client";

import { useId, useState } from "react";

type DemoOrder = {
  id: number;
  normal: number;
  delayed?: number;
  row: number;
};

// 20 fictional order durations (in minutes) packed into non-overlapping rows.
const ORDERS: DemoOrder[] = [
  { id: 1, normal: 2.4, row: 0 },
  { id: 2, normal: 2.6, row: 1 },
  { id: 3, normal: 2.8, row: 2 },
  { id: 4, normal: 3.0, row: 0 },
  { id: 5, normal: 3.2, row: 1 },
  { id: 6, normal: 3.4, delayed: 19.4, row: 2 },
  { id: 7, normal: 3.5, row: 0 },
  { id: 8, normal: 3.6, row: 4 },
  { id: 9, normal: 3.7, row: 1 },
  { id: 10, normal: 3.8, row: 3 },
  { id: 11, normal: 4.0, row: 0 },
  { id: 12, normal: 4.0, row: 2 },
  { id: 13, normal: 4.2, row: 1 },
  { id: 14, normal: 4.3, row: 3 },
  { id: 15, normal: 4.5, row: 0 },
  { id: 16, normal: 4.6, delayed: 22.6, row: 2 },
  { id: 17, normal: 4.8, row: 1 },
  { id: 18, normal: 5.0, row: 0 },
  { id: 19, normal: 5.2, row: 2 },
  { id: 20, normal: 5.4, row: 1 },
];

const MAX_MINUTES = 24;
const TICKS = [0, 4, 8, 12, 16, 20, 24];
const MOBILE_TICKS = [0, 8, 16, 24];
const VIEWBOX_WIDTH = 520;
const PLOT_LEFT = 28;
const PLOT_RIGHT = 492;
const PLOT_WIDTH = PLOT_RIGHT - PLOT_LEFT;
const BASELINE_Y = 122;
const ROW_STEP = 11;

function computeMean(values: number[]): number {
  const sum = values.reduce((acc, value) => acc + value, 0);
  return sum / values.length;
}

function computeMedian(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0
    ? (sorted[mid - 1] + sorted[mid]) / 2
    : sorted[mid];
}

function xFor(minutes: number): number {
  return PLOT_LEFT + (minutes / MAX_MINUTES) * PLOT_WIDTH;
}

export function PrepTimeDemo({
  initialIncludeDelayed = false,
}: {
  initialIncludeDelayed?: boolean;
} = {}) {
  const [includeDelayed, setIncludeDelayed] = useState(initialIncludeDelayed);
  const labelId = useId();
  const captionId = useId();

  const durations = ORDERS.map((order) =>
    includeDelayed && order.delayed !== undefined ? order.delayed : order.normal,
  );
  const mean = computeMean(durations);
  const median = computeMedian(durations);
  const meanText = mean.toFixed(1);
  const medianText = median.toFixed(1);
  const meanX = xFor(mean);
  const medianX = xFor(median);

  return (
    <figure className="prep-demo" aria-labelledby={labelId} aria-describedby={captionId}>
      <div className="prep-demo-head">
        <div className="prep-demo-title">
          <span id={labelId}>交互示意 · 20 笔虚构订单出餐时长</span>
          <dl className="prep-demo-metrics" aria-live="polite" aria-atomic="true">
            <div>
              <dt>均值</dt>
              <dd className={includeDelayed ? "is-shifted" : ""}>
                <strong>{meanText}</strong>
                <span>分钟</span>
              </dd>
            </div>
            <div>
              <dt>中位数</dt>
              <dd>
                <strong>{medianText}</strong>
                <span>分钟</span>
              </dd>
            </div>
          </dl>
        </div>

        <button
          type="button"
          role="switch"
          aria-checked={includeDelayed}
          className={`prep-demo-switch ${includeDelayed ? "is-on" : ""}`}
          onClick={() => setIncludeDelayed((prev) => !prev)}
        >
          <span className="prep-switch-track" aria-hidden="true">
            <span className="prep-switch-thumb" />
          </span>
          <span className="prep-switch-label">混入 2 笔延迟点击的订单</span>
        </button>
      </div>

      <div className="prep-demo-chart">
        <div className="prep-mobile-annotations" aria-hidden="true">
          <span className="prep-mobile-tag prep-mobile-tag-median">
            <i />
            中位数 {medianText}
          </span>
          <span className="prep-mobile-tag prep-mobile-tag-mean">
            <i />
            均值 {meanText}
          </span>
          {includeDelayed && (
            <span className="prep-mobile-tag prep-mobile-tag-outlier">
              <i />
              2 笔延迟点击
            </span>
          )}
        </div>

        <svg
          viewBox="0 0 520 156"
          role="img"
          aria-label={`20 笔虚构订单出餐时长点图：当前均值 ${meanText} 分钟，中位数 ${medianText} 分钟`}
        >
          {/* Baseline & vertical grid ticks */}
          {TICKS.map((tick) => {
            const x = xFor(tick);
            const isMobileMajor = MOBILE_TICKS.includes(tick);
            return (
              <g key={tick} className={isMobileMajor ? undefined : "prep-tick-minor"}>
                <line
                  x1={x}
                  y1={40}
                  x2={x}
                  y2={BASELINE_Y}
                  className="prep-grid-line"
                />
                <text x={x} y={142} textAnchor="middle" className="prep-axis-label">
                  {tick}m
                </text>
              </g>
            );
          })}
          <line
            x1={PLOT_LEFT}
            y1={BASELINE_Y}
            x2={PLOT_RIGHT}
            y2={BASELINE_Y}
            className="prep-axis-line"
          />

          {/* Median marker */}
          <g className="prep-marker prep-marker-median">
            <line x1={medianX} y1={28} x2={medianX} y2={BASELINE_Y} />
            <text x={medianX - 6} y={22} textAnchor="end">
              中位数 {medianText}
            </text>
          </g>

          {/* Mean marker */}
          <g className="prep-marker prep-marker-mean">
            <line x1={meanX} y1={28} x2={meanX} y2={BASELINE_Y} />
            <text x={meanX + 6} y={22} textAnchor="start">
              均值 {meanText}
            </text>
          </g>

          {/* Delayed-click annotation when toggled on */}
          {includeDelayed && (
            <text
              x={xFor(21)}
              y={94}
              textAnchor="middle"
              className="prep-outlier-note"
            >
              2 笔延迟点击
            </text>
          )}

          {/* 20 order dots */}
          {ORDERS.map((order) => {
            const isDelayed = includeDelayed && order.delayed !== undefined;
            const value = isDelayed && order.delayed !== undefined ? order.delayed : order.normal;
            const cx = xFor(value);
            const cy = isDelayed ? BASELINE_Y - 12 : BASELINE_Y - 12 - order.row * ROW_STEP;
            return (
              <circle
                key={order.id}
                cx={cx}
                cy={cy}
                r={isDelayed ? 4.4 : 3.6}
                className={isDelayed ? "prep-dot prep-dot-delayed" : "prep-dot"}
              />
            );
          })}
        </svg>

        <div className="prep-mobile-axis" aria-hidden="true">
          {MOBILE_TICKS.map((tick) => (
            <span
              key={tick}
              className="prep-mobile-tick"
              style={{ left: `${(xFor(tick) / VIEWBOX_WIDTH) * 100}%` }}
            >
              {tick}m
            </span>
          ))}
        </div>
      </div>

      <figcaption id={captionId} className="prep-demo-caption">
        演示数据为虚构，不代表任何门店的实际情况
      </figcaption>
    </figure>
  );
}
