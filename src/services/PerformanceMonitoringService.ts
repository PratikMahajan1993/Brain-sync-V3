/**
 * Performance Monitoring Service
 * Tracks and logs performance metrics for RAG operations
 */

export class PerformanceMonitoringService {
  private static metrics = new Map<string, {
    count: number;
    totalTime: number;
    avgTime: number;
    maxTime: number;
    minTime: number;
  }>();

  static startTimer(operation: string): () => void {
    const start = performance.now();

    return () => {
      const duration = performance.now() - start;
      this.recordMetric(operation, duration);

      if (duration > 1000) {
        console.warn(`Slow operation: ${operation} took ${duration.toFixed(2)}ms`);
      }
    };
  }

  private static recordMetric(operation: string, duration: number): void {
    const existing = this.metrics.get(operation);

    if (existing) {
      existing.count++;
      existing.totalTime += duration;
      existing.avgTime = existing.totalTime / existing.count;
      existing.maxTime = Math.max(existing.maxTime, duration);
      existing.minTime = Math.min(existing.minTime, duration);
    } else {
      this.metrics.set(operation, {
        count: 1,
        totalTime: duration,
        avgTime: duration,
        maxTime: duration,
        minTime: duration
      });
    }
  }

  static getMetrics(): any {
    return Object.fromEntries(this.metrics);
  }

  static logMetrics(): void {
    console.table(this.getMetrics());
  }

  static resetMetrics(): void {
    this.metrics.clear();
  }

  static getOperationStats(operation: string): any {
    return this.metrics.get(operation) || null;
  }
}
