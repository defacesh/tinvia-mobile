package __PACKAGE__.widget

import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.graphics.PorterDuff
import android.graphics.PorterDuffXfermode
import android.graphics.RectF
import __PACKAGE__.MainActivity
import java.io.File

object WidgetData {
  private const val PREFS = "tinvia_widget"
  private const val KEY_TITLE = "title"
  private const val KEY_ARTIST = "artist"
  private const val KEY_PLAYING = "playing"
  private const val KEY_ART = "art"
  private const val KEY_POSITION = "position"
  private const val KEY_DURATION = "duration"

  // Neutral fallback when the cover has no usable color.
  private const val FALLBACK_ACCENT = 0xFFE6E8EC.toInt()
  private const val FALLBACK_ON_ACCENT = 0xFF14161A.toInt()

  private var cachedArtKey: String? = null
  private var cachedArt: Bitmap? = null
  private var cachedAccent: Int = FALLBACK_ACCENT
  private var cachedOnAccent: Int = FALLBACK_ON_ACCENT

  data class State(
    val title: String,
    val artist: String,
    val playing: Boolean,
    val art: Bitmap?,
    val positionMs: Long,
    val durationMs: Long,
    val accent: Int,
    val onAccent: Int,
  )

  fun update(
    context: Context,
    title: String?,
    artist: String?,
    isPlaying: Boolean,
    artworkUri: String?,
    positionMs: Long,
    durationMs: Long,
  ) {
    context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit()
      .putString(KEY_TITLE, title ?: "TINVIA")
      .putString(KEY_ARTIST, artist ?: "")
      .putBoolean(KEY_PLAYING, isPlaying)
      .putString(KEY_ART, artworkUri)
      .putLong(KEY_POSITION, positionMs.coerceAtLeast(0))
      .putLong(KEY_DURATION, durationMs.coerceAtLeast(0))
      .apply()
    refreshAll(context)
  }

  // Progress-only path: providers use partiallyUpdateAppWidget, so the widget tree is not rebuilt.
  fun updateProgress(context: Context, positionMs: Long, durationMs: Long) {
    context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit()
      .putLong(KEY_POSITION, positionMs.coerceAtLeast(0))
      .putLong(KEY_DURATION, durationMs.coerceAtLeast(0))
      .apply()
    TinviaWidgetProvider.refreshProgress(context)
  }

  private fun refreshAll(context: Context) {
    TinviaWidgetProvider.refresh(context)
    TinviaWidgetArtProvider.refresh(context)
    TinviaWidgetCompactProvider.refresh(context)
  }

  fun read(context: Context): State {
    val prefs = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
    val artKey = prefs.getString(KEY_ART, null)
    val art = decodeArtwork(artKey)
    return State(
      prefs.getString(KEY_TITLE, null) ?: "TINVIA",
      prefs.getString(KEY_ARTIST, null) ?: "",
      prefs.getBoolean(KEY_PLAYING, false),
      art,
      prefs.getLong(KEY_POSITION, 0),
      prefs.getLong(KEY_DURATION, 0),
      cachedAccent,
      cachedOnAccent,
    )
  }

  fun readProgress(context: Context): Pair<Long, Long> {
    val prefs = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
    return prefs.getLong(KEY_POSITION, 0) to prefs.getLong(KEY_DURATION, 0)
  }

  fun progressPermille(positionMs: Long, durationMs: Long): Int {
    if (durationMs <= 0) return 0
    return ((positionMs.toDouble() / durationMs) * 1000).toInt().coerceIn(0, 1000)
  }

  fun formatTime(ms: Long): String {
    if (ms <= 0) return "00:00"
    val total = ms / 1000
    return "%02d:%02d".format(total / 60, total % 60)
  }

  fun openApp(context: Context): PendingIntent =
    PendingIntent.getActivity(
      context,
      0,
      Intent(context, MainActivity::class.java).apply {
        flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP
      },
      PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT,
    )

  fun command(context: Context, command: String, requestCode: Int): PendingIntent =
    PendingIntent.getActivity(
      context,
      requestCode,
      WidgetActionActivity.intent(context, command),
      PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT,
    )

  fun rounded(src: Bitmap, radiusPx: Float): Bitmap {
    val out = Bitmap.createBitmap(src.width, src.height, Bitmap.Config.ARGB_8888)
    val canvas = Canvas(out)
    val paint = Paint(Paint.ANTI_ALIAS_FLAG)
    canvas.drawRoundRect(RectF(0f, 0f, src.width.toFloat(), src.height.toFloat()), radiusPx, radiusPx, paint)
    paint.xfermode = PorterDuffXfermode(PorterDuff.Mode.SRC_IN)
    canvas.drawBitmap(src, 0f, 0f, paint)
    return out
  }

  fun circle(color: Int, sizePx: Int): Bitmap {
    val out = Bitmap.createBitmap(sizePx, sizePx, Bitmap.Config.ARGB_8888)
    val canvas = Canvas(out)
    val paint = Paint(Paint.ANTI_ALIAS_FLAG).apply { this.color = color }
    canvas.drawCircle(sizePx / 2f, sizePx / 2f, sizePx / 2f, paint)
    return out
  }

  private fun decodeArtwork(uri: String?): Bitmap? {
    if (uri.isNullOrBlank()) {
      cachedArtKey = null
      cachedArt = null
      cachedAccent = FALLBACK_ACCENT
      cachedOnAccent = FALLBACK_ON_ACCENT
      return null
    }
    if (uri == cachedArtKey) return cachedArt
    return try {
      val path = if (uri.startsWith("file://")) uri.removePrefix("file://") else uri
      val file = File(path)
      if (!file.exists()) return null
      val bounds = BitmapFactory.Options().apply { inJustDecodeBounds = true }
      BitmapFactory.decodeFile(path, bounds)
      var sample = 1
      while (bounds.outWidth / sample > 256 || bounds.outHeight / sample > 256) sample *= 2
      val bitmap = BitmapFactory.decodeFile(path, BitmapFactory.Options().apply { inSampleSize = sample })
      if (bitmap != null) {
        val accent = extractAccent(bitmap)
        cachedAccent = accent
        cachedOnAccent = onAccentFor(accent)
        cachedArtKey = uri
        cachedArt = bitmap
      }
      bitmap
    } catch (_: Exception) {
      null
    }
  }

  private fun extractAccent(src: Bitmap): Int {
    return try {
      val tiny = Bitmap.createScaledBitmap(src, 1, 1, false)
      val avg = tiny.getPixel(0, 0)
      val hsv = FloatArray(3)
      Color.colorToHSV(avg, hsv)
      // Keep the color readable as a button surface.
      hsv[1] = hsv[1].coerceIn(0.18f, 0.72f)
      hsv[2] = hsv[2].coerceIn(0.55f, 0.9f)
      if (hsv[1] < 0.15f) return FALLBACK_ACCENT
      Color.HSVToColor(220, hsv)
    } catch (_: Exception) {
      FALLBACK_ACCENT
    }
  }

  private fun onAccentFor(color: Int): Int {
    val r = Color.red(color) / 255f
    val g = Color.green(color) / 255f
    val b = Color.blue(color) / 255f
    val luminance = 0.2126f * r + 0.7152f * g + 0.0722f * b
    return if (luminance > 0.45f) 0xFF14161A.toInt() else 0xFFFFFFFF.toInt()
  }
}
