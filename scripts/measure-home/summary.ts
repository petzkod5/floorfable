import { itemAt } from "../../src/lib/item-at.ts";
import type { Download } from "./downloads.ts";
import type { Seen } from "./watch-home.ts";
import type { LightTimes } from "./watch-light.ts";

type Summary = {
  framesPerSecond: number;
  lowest: number;
  highest: number;
  slowFrameMs: number;
  downloadedBytes: number;
  modelBytes: number;
  modelFiles: number;
  modelsDoneAfter: number;
  isNoisy: boolean;
};

const SLOWEST_SHARE = 0.99;
const MOST_SPREAD = 0.1;
const A_SECOND = 1000;
const A_MEGABYTE = 1_000_000;
const MODEL_FILES = "/api/furniture/models/file";

export function summarize(runs: readonly Seen[]): Summary {
  const models = runs.map(({ downloads }) => downloads.filter(({ path }) => path === MODEL_FILES));
  const rates = runs.map(({ gaps }) => rateOf(gaps)).toSorted((first, second) => first - second);
  const framesPerSecond = middleOf(rates);
  const lowest = itemAt(rates, 0);
  const highest = itemAt(rates, rates.length - 1);
  return {
    framesPerSecond,
    lowest,
    highest,
    slowFrameMs: middleOf(runs.map(({ gaps }) => slowestOf(gaps))),
    downloadedBytes: middleOf(runs.map(({ downloads }) => bytesOf(downloads))),
    modelBytes: middleOf(models.map((files) => bytesOf(files))),
    modelFiles: middleOf(models.map((files) => files.length)),
    modelsDoneAfter: Math.max(0, ...models.flat().map(({ doneAfter }) => doneAfter)),
    isNoisy: (highest - lowest) / framesPerSecond > MOST_SPREAD,
  };
}

export function rateOf(gaps: readonly number[]): number {
  return (gaps.length * A_SECOND) / gaps.reduce((sum, gap) => sum + gap, 0);
}

function bytesOf(downloads: readonly Download[]): number {
  return downloads.reduce((sum, { bytes }) => sum + bytes, 0);
}

function slowestOf(gaps: readonly number[]): number {
  const sorted = gaps.toSorted((first, second) => first - second);
  return itemAt(sorted, Math.floor((sorted.length - 1) * SLOWEST_SHARE));
}

function middleOf(values: readonly number[]): number {
  const sorted = values.toSorted((first, second) => first - second);
  return itemAt(sorted, Math.floor(sorted.length / 2));
}

export function describe(summary: Summary): string {
  const { framesPerSecond, lowest, highest, slowFrameMs, downloadedBytes, isNoisy } = summary;
  return [
    `${framesPerSecond.toFixed(1)} frames a second (${lowest.toFixed(1)} to ${highest.toFixed(1)})`,
    `1 in 100 frames took ${slowFrameMs.toFixed(1)} ms or longer`,
    `${inMegabytes(downloadedBytes)} downloaded`,
    describeModels(summary),
    ...(isNoisy ? ["noisy: the runs differ by more than 10%"] : []),
  ].join(", ");
}

export function describeLight(times: readonly LightTimes[]): string {
  const first = describeSeconds(times.map(({ firstMs }) => firstMs));
  const afterMove = describeSeconds(times.map(({ afterMoveMs }) => afterMoveMs));
  return `light on High: the first after ${first}, and after a cabinet is moved ${afterMove}`;
}

function inSeconds(ms: number): string {
  return (ms / A_SECOND).toFixed(2);
}

function describeSeconds(times: readonly number[]): string {
  return `${inSeconds(middleOf(times))} s (${inSeconds(Math.min(...times))} to ${inSeconds(Math.max(...times))})`;
}

function describeModels({ modelBytes, modelFiles, modelsDoneAfter }: Summary): string {
  return modelFiles === 0
    ? "no 3D models of products"
    : `${inMegabytes(modelBytes)} of it in ${modelFiles} files of 3D models, the last one after ${modelsDoneAfter.toFixed(1)} s at most`;
}

function inMegabytes(bytes: number): string {
  return `${(bytes / A_MEGABYTE).toFixed(2)} MB`;
}
