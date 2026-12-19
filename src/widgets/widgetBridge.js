// Shared bridge between the player state and the home-screen widgets.
// Native side: android/.../widget/{WidgetData,TinviaWidget*Provider}.kt
import {
  updateHomeWidget,
  updateHomeWidgetProgress,
  resolveShareableArtworkUri,
} from '../library/nativeMetadata';

// Temporarily disabled: set to true (and ENABLE_WIDGETS in plugins/withTinviaNative.js) to restore.
const WIDGETS_ENABLED = false;

/**
 * @typedef {Object} WidgetTrackSnapshot
 * @property {string} title
 * @property {string} artist
 * @property {boolean} isPlaying
 * @property {string|null} artworkUri  Local/remote cover URI (file:// is converted for the media session).
 * @property {number} positionMs
 * @property {number} durationMs
 */

/**
 * @typedef {Object} WidgetProgress
 * @property {number} positionMs
 * @property {number} durationMs
 */

/**
 * Push a full widget snapshot (track change / play state). Rendered by every widget size.
 * @param {WidgetTrackSnapshot} snapshot
 */
export function pushWidgetSnapshot(snapshot) {
  if (!WIDGETS_ENABLED) return;
  updateHomeWidget(
    snapshot.title,
    snapshot.artist,
    snapshot.isPlaying,
    snapshot.artworkUri,
    snapshot.positionMs,
    snapshot.durationMs
  );
}

/**
 * Push only progress/time. Android providers apply this with partiallyUpdateAppWidget,
 * so the widget tree is not re-inflated every second.
 * @param {WidgetProgress} progress
 */
export function pushWidgetProgress(progress) {
  if (!WIDGETS_ENABLED) return;
  updateHomeWidgetProgress(progress.positionMs, progress.durationMs);
}

/**
 * Resolve a file:// cover into a content:// URI the media session/notification can read.
 * @param {string} uri
 * @returns {Promise<string|null>}
 */
export function resolveWidgetArtwork(uri) {
  return resolveShareableArtworkUri(uri);
}
