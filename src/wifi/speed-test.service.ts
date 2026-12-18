import { Injectable, BadGatewayException } from '@nestjs/common';

// Measures download/upload throughput and latency against Cloudflare's
// public, free, no-API-key speed test endpoints (speed.cloudflare.com),
// confirmed during research as the real service backing
// https://speed.cloudflare.com and the @cloudflare/speedtest npm package.
// We call the raw HTTP endpoints directly with plain fetch rather than
// depending on that package, since it's designed around the browser's
// PerformanceResourceTiming API and this is a server-side Node context —
// timing the fetch ourselves is simpler and keeps this module dependency-
// free.
//
// This is the one feature in this module that inherently requires real
// network traffic to an external server — same documented exception
// category as Module 2's LLM provider calls and Module 3's VirusTotal
// lookups. Measuring "how fast is your connection" is impossible without
// actually moving data across it.

const DOWNLOAD_URL = 'https://speed.cloudflare.com/__down';
const UPLOAD_URL = 'https://speed.cloudflare.com/__up';

export interface SpeedTestResult {
  downloadMbps: number;
  uploadMbps: number;
  latencyMs: number;
  jitterMs: number;
}

@Injectable()
export class SpeedTestService {
  async run(): Promise<SpeedTestResult> {
    const latencySamples = await this.measureLatency(3);
    const latencyMs = average(latencySamples);
    const jitterMs = standardDeviation(latencySamples);

    const downloadMbps = await this.measureDownload();
    const uploadMbps = await this.measureUpload();

    return { downloadMbps, uploadMbps, latencyMs, jitterMs };
  }

  private async measureLatency(samples: number): Promise<number[]> {
    const results: number[] = [];
    for (let i = 0; i < samples; i++) {
      const start = performance.now();
      const res = await fetch(`${DOWNLOAD_URL}?bytes=0`);
      if (!res.ok) {
        throw new BadGatewayException('Could not reach the speed test server for a latency check.');
      }
      await res.arrayBuffer(); // drain the (empty) body so the connection is properly closed
      results.push(performance.now() - start);
    }
    return results;
  }

  private async measureDownload(): Promise<number> {
    const bytes = 6 * 1024 * 1024; // Shorter transfer keeps the test responsive while still sampling several seconds at typical home speeds.
    const res = await fetch(`${DOWNLOAD_URL}?bytes=${bytes}`);
    if (!res.ok) {
      throw new BadGatewayException('Download speed test request failed.');
    }
    if (!res.body) {
      throw new BadGatewayException('Download speed test returned no data stream.');
    }
    const reader = res.body.getReader();
    let receivedBytes = 0;
    let transferStart: number | null = null;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (value) {
        transferStart ??= performance.now();
        receivedBytes += value.byteLength;
      }
    }
    if (transferStart === null || receivedBytes === 0) {
      throw new BadGatewayException('Download speed test returned no data.');
    }
    const elapsedSeconds = (performance.now() - transferStart) / 1000;
    return bitsToMbps(receivedBytes * 8, elapsedSeconds);
  }

  private async measureUpload(): Promise<number> {
    const bytes = 2 * 1024 * 1024; // smaller than download — keeps upload sampling responsive on asymmetric home connections
    const payload = new Uint8Array(bytes); // zero-filled; content doesn't matter, only size
    const start = performance.now();
    const res = await fetch(UPLOAD_URL, { method: 'POST', body: payload });
    if (!res.ok) {
      throw new BadGatewayException('Upload speed test request failed.');
    }
    await res.arrayBuffer();
    const elapsedSeconds = (performance.now() - start) / 1000;
    return bitsToMbps(bytes * 8, elapsedSeconds);
  }
}

function bitsToMbps(bits: number, seconds: number): number {
  return Math.round((bits / seconds / 1_000_000) * 100) / 100;
}

function average(nums: number[]): number {
  return Math.round((nums.reduce((a, b) => a + b, 0) / nums.length) * 100) / 100;
}

function standardDeviation(nums: number[]): number {
  const avg = nums.reduce((a, b) => a + b, 0) / nums.length;
  const variance = nums.reduce((sum, n) => sum + (n - avg) ** 2, 0) / nums.length;
  return Math.round(Math.sqrt(variance) * 100) / 100;
}
