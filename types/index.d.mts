/** Types for @asticore/spark, @asticore/spark/core and the add-on entries. */

/** Undo function returned by most helpers. */
export type Stop = () => void;
export type OptionValue = number | boolean | string | unknown[];
export type Options = Record<string, any>;

/** A feature: what it claims, its option defaults and how it starts. */
export interface Feature {
  name: string;
  /** CSS selector the feature claims, usually `.spark-<name>`. */
  selector: string;
  /** Start only when the element comes near the viewport. */
  lazy?: boolean;
  /** Option defaults. Each key is read from `data-spark-<kebab-key>` and typed by its default. */
  defaults?: Record<string, OptionValue>;
  /** Set the element up; return a function that undoes it. */
  init(el: any, options: any, spark: SparkApi): void | null | Stop;
}

/** Any chart input. `null` means "no data" and is never drawn as 0. */
export type ChartValue = number | string | null | { label?: string; value: number | null };
export interface ChartSeries { name?: string; data?: ChartValue[]; values?: ChartValue[]; color?: string }
export interface ChartData { labels?: (string | number)[]; series?: (ChartSeries | ChartValue[])[] }

export interface SparkApi {
  readonly version: string;
  /** Register features; scans the page for them if Spark has already started. */
  define(...features: (Feature | Feature[])[]): SparkApi;
  /** Start every registered feature inside root (default: the document). Safe to repeat. */
  init(root?: ParentNode | null, only?: string[]): SparkApi;
  /** Stop features on root and everything inside it (all, or only `name`). */
  destroy(root?: ParentNode | null, name?: string): SparkApi;
  /** destroy + init: re-reads data-spark-* after you change them. */
  refresh(root?: ParentNode | null, name?: string): SparkApi;
  /** Watch the DOM: start added elements, clean up removed ones. */
  observe(target?: Node | null): SparkApi;
  disconnect(): SparkApi;
  options(el: Element, defaults?: Record<string, OptionValue>): Options;
  isMounted(el: Element, name: string): boolean;
  /** Names of the registered features. */
  features(): string[];
  /** Register a plugin: particle-shape, divider-shape, easing, format, step-validate… */
  add(kind: string, name: string, impl: unknown): SparkApi;
  add(kind: string, impls: Record<string, unknown>): SparkApi;
  get(kind: string, name: string): any;
  list(kind: string): string[];
  /** Built-in label, translated with `add('phrase', { 'No data': '…' })`; {0}, {1}… are filled from args. */
  phrase(text: string, ...args: unknown[]): string;
  /** Push new data into a chart, table or odometer (fires `spark:data`). */
  setData(el: Element | string | null, data: ChartData | unknown): SparkApi;
  parseCSV(text: string): string[][];
  /** Register a live source used by `data-spark-live="name"`. */
  chartSource(name: string, fn: (push: (data: ChartData) => void, el: Element) => void | Stop): SparkApi;
  motionOK(): boolean;
  finePointer(): boolean;
  cssVar(el: Element, name: string, fallback?: string): string;
  themeColor(el: Element): string;
  on(target: EventTarget, type: string, fn: (event: any) => void, options?: boolean | AddEventListenerOptions): Stop;
  rafThrottle<A extends unknown[]>(fn: (...args: A) => void): ((...args: A) => void) & { cancel(): void };
  onVisible(el: Element, cb: (visible: boolean, entry: IntersectionObserverEntry) => void, rootMargin?: string, threshold?: number | number[]): Stop;
  /** onVisible for movement that repeats: also false while the page is paused. */
  onLoop: SparkApi['onVisible'];
  /** Hold all repeating movement on the page; pause(false) resumes it. */
  pause(hold?: boolean): SparkApi;
  onScroll(fn: (scrollY: number, viewportHeight: number) => void | (() => void)): Stop;
  /** Chart toolkit, present once a chart add-on is loaded. */
  charts?: Record<string, any>;
  /** Auto-loader only: load one feature's files by name. Resolves to false if they could not be fetched. */
  load?(name: string): Promise<boolean>;
  /** Auto-loader only: load the files for features found inside root. */
  autoload?(root?: ParentNode): void;
}

/** `window.SparkConfig`, set before Spark loads. */
export interface SparkConfig {
  /** false = don't start by itself; call `Spark.init()`. */
  auto?: boolean;
  /** true = also start features on elements added later. */
  observe?: boolean;
  /** Runs before the first scan, e.g. to register plugins. */
  extend?(spark: SparkApi): void;
}

/** detail of `spark:select` on charts. */
export interface SelectDetail { index: number; label: string; value: number | null; series?: string }

/** detail of `spark:hover` on charts; null when the pointer or focus leaves. */
export type HoverDetail = { label: string; series?: string; value: number | null } | null;

declare global {
  interface Window { Spark?: SparkApi; SparkConfig?: SparkConfig }
}

declare const Spark: SparkApi;
export default Spark;
