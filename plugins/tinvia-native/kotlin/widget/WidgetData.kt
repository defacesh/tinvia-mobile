package __PACKAGE__.widget

import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import __PACKAGE__.MainActivity
import java.io.File

object WidgetData {
  private const val PREFS = "tinvia_widget"
  private const val KEY_TITLE = "title"
  private const val KEY_ARTIST = "artist"
  private const val KEY_PLAYING = "playing"
  private const val KEY_ART = "art"

  data class State(val title: String, val artist: String, val playing: Boolean, val art: Bitmap?)

  fun update(context: Context, title: String?, artist: String?, isPlaying: Boolean, artworkUri: String?) {
    context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit()
      .putString(KEY_TITLE, title ?: "TINVIA")
      .putString(KEY_ARTIST, artist ?: "")
      .putBoolean(KEY_PLAYING, isPlaying)
      .putString(KEY_ART, artworkUri)
      .apply()

    TinviaWidgetProvider.refresh(context)
    TinviaWidgetCompactProvider.refresh(context)
    TinviaWidgetArtProvider.refresh(context)
  }

  fun read(context: Context): State {
    val prefs = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
    return State(
      prefs.getString(KEY_TITLE, null) ?: "TINVIA",
      prefs.getString(KEY_ARTIST, null) ?: "",
      prefs.getBoolean(KEY_PLAYING, false),
      decodeArtwork(prefs.getString(KEY_ART, null)),
    )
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

  private fun decodeArtwork(uri: String?): Bitmap? {
    if (uri.isNullOrBlank()) return null
    return try {
      val path = if (uri.startsWith("file://")) uri.removePrefix("file://") else uri
      val file = File(path)
      if (!file.exists()) return null
      val bounds = BitmapFactory.Options().apply { inJustDecodeBounds = true }
      BitmapFactory.decodeFile(path, bounds)
      var sample = 1
      while (bounds.outWidth / sample > 256 || bounds.outHeight / sample > 256) sample *= 2
      BitmapFactory.decodeFile(path, BitmapFactory.Options().apply { inSampleSize = sample })
    } catch (_: Exception) {
      null
    }
  }
}
