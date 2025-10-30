export interface PerformanceMetrics {
  strategyName: string;
  contextRetrievalTime: number;
  aiResponseTime: number;
  totalTime: number;
  chunksRetrieved: number;
  filesRetrieved: number;
  relevanceScores: number[];
  averageRelevanceScore: number;
  tokenCount: number;
  responseLength: number;
  timestamp: Date;
}

export interface DebugLog {
  timestamp: Date;
  level: 'info' | 'warn' | 'error' | 'success';
  message: string;
  data?: any;
}

export class PerformanceTrackingService {
  private static metrics: Map<string, PerformanceMetrics[]> = new Map();
  private static debugLogs: Map<string, DebugLog[]> = new Map();

  static startTracking(strategyId: string): number {
    return performance.now();
  }

  static recordMetrics(strategyId: string, metrics: PerformanceMetrics): void {
    if (!this.metrics.has(strategyId)) {
      this.metrics.set(strategyId, []);
    }
    this.metrics.get(strategyId)!.push(metrics);
  }

  static addDebugLog(strategyId: string, log: Omit<DebugLog, 'timestamp'>): void {
    if (!this.debugLogs.has(strategyId)) {
      this.debugLogs.set(strategyId, []);
    }
    this.debugLogs.get(strategyId)!.push({
      ...log,
      timestamp: new Date()
    });
  }

  static getMetrics(strategyId: string): PerformanceMetrics[] {
    return this.metrics.get(strategyId) || [];
  }

  static getLatestMetrics(strategyId: string): PerformanceMetrics | null {
    const metrics = this.getMetrics(strategyId);
    return metrics.length > 0 ? metrics[metrics.length - 1] : null;
  }

  static getDebugLogs(strategyId: string): DebugLog[] {
    return this.debugLogs.get(strategyId) || [];
  }

  static clearLogs(strategyId: string): void {
    this.debugLogs.set(strategyId, []);
  }

  static compareMetrics(strategyIds: string[]): {
    fastest: string;
    mostRelevant: string;
    mostEfficient: string;
    comparison: Record<string, PerformanceMetrics | null>;
  } {
    const comparison: Record<string, PerformanceMetrics | null> = {};
    let fastest = '';
    let fastestTime = Infinity;
    let mostRelevant = '';
    let highestRelevance = 0;
    let mostEfficient = '';
    let bestEfficiency = 0;

    strategyIds.forEach(id => {
      const latest = this.getLatestMetrics(id);
      comparison[id] = latest;

      if (latest) {
        if (latest.totalTime < fastestTime) {
          fastestTime = latest.totalTime;
          fastest = id;
        }

        if (latest.averageRelevanceScore > highestRelevance) {
          highestRelevance = latest.averageRelevanceScore;
          mostRelevant = id;
        }

        const efficiency = latest.averageRelevanceScore / (latest.totalTime / 1000);
        if (efficiency > bestEfficiency) {
          bestEfficiency = efficiency;
          mostEfficient = id;
        }
      }
    });

    return { fastest, mostRelevant, mostEfficient, comparison };
  }
}

