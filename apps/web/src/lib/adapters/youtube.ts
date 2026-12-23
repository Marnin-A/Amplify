/**
 * YouTubeAdapter — Official YouTube Data API v3 adapter (free tier: 10,000 quota units/day;
 * `channels.list` costs 1 unit per call).
 * Respects BLUEPRINT.md §4.1 & §10.1 #15 (subscriber count rounded down to 3 sig figs)
 * and §10.1 #10 (never substitutes 0 when `hiddenSubscriberCount` is true).
 */

import type {
  AdapterRights,
  AdapterValidationResult,
  FetchInput,
  MetricAdapter,
  MetricSnapshotInput,
  RawObservation
} from './types.ts';
import { isFutureTimestamp, isValidIsoTimestamp } from './types.ts';

const YOUTUBE_CHANNEL_ID_RE = /^UC[A-Za-z0-9_-]{22}$/;

export interface YouTubeChannelApiItem {
  id: string;
  snippet?: {
    title?: string;
    customUrl?: string;
  };
  statistics?: {
    viewCount?: string;
    subscriberCount?: string;
    hiddenSubscriberCount?: boolean;
    videoCount?: string;
  };
}

export interface YouTubeChannelsListResponse {
  items?: YouTubeChannelApiItem[];
}

export interface YouTubeAdapterOptions {
  apiKey?: string;
  derivativeScoreAllowed?: boolean;
  storageDays?: number;
  fetcher?: typeof fetch;
}

export class YouTubeAdapter implements MetricAdapter {
  readonly key = 'youtube_data_api_v3';
  readonly rights: AdapterRights;
  private readonly apiKey: string;
  private readonly fetcher: typeof fetch;

  constructor(options: YouTubeAdapterOptions = {}) {
    this.apiKey = options.apiKey ?? '';
    this.fetcher = options.fetcher ?? globalThis.fetch;
    this.rights = Object.freeze({
      publicDisplay: true,
      derivativeScore: Boolean(options.derivativeScoreAllowed ?? false),
      storageDays: options.storageDays ?? 30,
      attributionText:
        'Channel metrics retrieved via official YouTube Data API v3 (subscriber counts rounded down to 3 significant figures by YouTube).'
    });
  }

  async fetch(input: FetchInput): Promise<RawObservation[]> {
    const channelId = input.externalId.trim();
    if (!YOUTUBE_CHANNEL_ID_RE.test(channelId)) {
      throw new Error(`Invalid YouTube channel ID: ${channelId}`);
    }
    if (!this.apiKey) {
      throw new Error('YOUTUBE_API_KEY is not configured.');
    }

    const url = new URL('https://www.googleapis.com/youtube/v3/channels');
    url.searchParams.set('part', 'statistics,snippet');
    url.searchParams.set('id', channelId);
    url.searchParams.set('key', this.apiKey);

    const response = await this.fetcher(url.toString(), {
      method: 'GET',
      headers: { Accept: 'application/json' }
    });

    if (!response.ok) {
      throw new Error(`YouTube Data API returned HTTP ${response.status}`);
    }

    const payload = (await response.json()) as YouTubeChannelsListResponse;
    const item = payload.items?.[0];
    if (!item || !item.statistics) {
      return [];
    }

    return this.extractObservationsFromChannel(input.artistId, item);
  }

  /**
   * Pure helper for converting a YouTube `channels.list` item into RawObservations.
   * Deliberately omits `youtube_subscribers` when `hiddenSubscriberCount` is true
   * (never silently substitutes zero).
   */
  extractObservationsFromChannel(
    artistId: string,
    item: YouTubeChannelApiItem,
    observedAt = new Date().toISOString()
  ): RawObservation[] {
    const stats = item.statistics;
    if (!stats) return [];

    const sourceUrl = `https://www.youtube.com/channel/${item.id}`;
    const results: RawObservation[] = [];

    if (!stats.hiddenSubscriberCount && stats.subscriberCount !== undefined) {
      const subscribers = Number(stats.subscriberCount);
      if (Number.isFinite(subscribers) && subscribers >= 0) {
        results.push({
          artistId,
          platform: 'youtube',
          externalId: item.id,
          metricKey: 'youtube_subscribers',
          value: subscribers,
          unit: 'subscribers',
          observedAt,
          sourceUrl,
          confidence: 'B',
          isEstimate: true, // YouTube rounds down to 3 significant figures
          metadata: {
            roundingNote: 'YouTube rounds public subscriber counts down to 3 significant figures.',
            channelTitle: item.snippet?.title ?? null
          }
        });
      }
    }

    if (stats.viewCount !== undefined) {
      const views = Number(stats.viewCount);
      if (Number.isFinite(views) && views >= 0) {
        results.push({
          artistId,
          platform: 'youtube',
          externalId: item.id,
          metricKey: 'youtube_views',
          value: views,
          unit: 'views',
          observedAt,
          sourceUrl,
          confidence: 'B',
          isEstimate: false,
          metadata: {
            note: 'Cumulative public channel views including autoplay; not unique viewers.'
          }
        });
      }
    }

    return results;
  }

  validate(observation: RawObservation): AdapterValidationResult {
    const errors: string[] = [];
    const warnings: string[] = [];

    if (!observation.artistId?.trim()) {
      errors.push('artistId is required.');
    }
    if (!YOUTUBE_CHANNEL_ID_RE.test(observation.externalId ?? '')) {
      errors.push('externalId must be a valid YouTube channel ID (UC...).');
    }
    if (
      observation.metricKey !== 'youtube_subscribers' &&
      observation.metricKey !== 'youtube_views'
    ) {
      errors.push(`Unsupported YouTube metricKey: ${observation.metricKey}`);
    }
    if (!Number.isFinite(observation.value) || observation.value < 0) {
      errors.push('value must be a finite non-negative number.');
    }
    if (!isValidIsoTimestamp(observation.observedAt)) {
      errors.push('observedAt must be a valid ISO-8601 timestamp.');
    } else if (isFutureTimestamp(observation.observedAt)) {
      errors.push('observedAt cannot be in the future.');
    }

    if (observation.metricKey === 'youtube_subscribers') {
      warnings.push('YouTube subscriber count is rounded down to 3 significant figures.');
    }

    return { valid: errors.length === 0, errors, warnings };
  }

  normalise(observation: RawObservation): MetricSnapshotInput {
    const check = this.validate(observation);
    if (!check.valid) {
      throw new Error(`Invalid YouTube observation: ${check.errors.join(' ')}`);
    }

    const isSubscriberMetric = observation.metricKey === 'youtube_subscribers';
    return {
      artistId: observation.artistId,
      platformAccountId: observation.platformAccountId ?? null,
      metricKey: observation.metricKey,
      value: observation.value,
      unit: isSubscriberMetric ? 'subscribers' : 'views',
      periodStart: null,
      periodEnd: null,
      observedAt: new Date(observation.observedAt).toISOString(),
      capturedAt: new Date().toISOString(),
      sourceKey: this.key,
      sourceUrl:
        observation.sourceUrl ?? `https://www.youtube.com/channel/${observation.externalId}`,
      method: 'api',
      confidence: 'B',
      isEstimate: isSubscriberMetric ? true : Boolean(observation.isEstimate ?? false),
      publicDisplay: this.rights.publicDisplay ? 'allowed' : 'restricted',
      derivativeScoreAllowed: this.rights.derivativeScore,
      rawPayloadRef: null,
      note: isSubscriberMetric
        ? 'YouTube Data API v3: subscriber counts are rounded down to 3 significant figures.'
        : 'YouTube Data API v3: cumulative views include autoplay and are not unique viewers.',
      supersedesId: null
    };
  }
}
