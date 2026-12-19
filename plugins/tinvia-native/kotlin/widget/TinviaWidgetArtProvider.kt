package __PACKAGE__.widget

import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.graphics.Bitmap
import android.graphics.BitmapShader
import android.graphics.Canvas
import android.graphics.Paint
import android.graphics.RectF
import android.graphics.Shader
import android.widget.RemoteViews
import __PACKAGE__.R

// Square 2x2 widget: big artwork + track + tap-to-toggle.
class TinviaWidgetArtProvider : AppWidgetProvider() {

  override fun onUpdate(context: Context, appWidgetManager: AppWidgetManager, appWidgetIds: IntArray) {
    for (id in appWidgetIds) render(context, appWidgetManager, id)
  }

  companion object {
    fun refresh(context: Context) {
      val manager = AppWidgetManager.getInstance(context)
      val ids = manager.getAppWidgetIds(ComponentName(context, TinviaWidgetArtProvider::class.java))
      for (id in ids) render(context, manager, id)
    }

    private fun roundCorners(source: Bitmap, radiusPx: Float): Bitmap {
      val output = Bitmap.createBitmap(source.width, source.height, Bitmap.Config.ARGB_8888)
      val canvas = Canvas(output)
      val paint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        shader = BitmapShader(source, Shader.TileMode.CLAMP, Shader.TileMode.CLAMP)
      }
      val rect = RectF(0f, 0f, source.width.toFloat(), source.height.toFloat())
      canvas.drawRoundRect(rect, radiusPx, radiusPx, paint)
      return output
    }

    private fun render(context: Context, manager: AppWidgetManager, widgetId: Int) {
      val state = WidgetData.read(context)
      val views = RemoteViews(context.packageName, R.layout.widget_tinvia_art)

      views.setTextViewText(R.id.widget_art_title, state.title)
      views.setTextViewText(R.id.widget_art_artist, state.artist)

      // widget_art_toggle ImageView ise sistem ikonlarını kullanır:
      views.setImageViewResource(
        R.id.widget_art_toggle,
        if (state.playing) android.R.drawable.ic_media_pause else android.R.drawable.ic_media_play
      )

      if (state.art != null) {
        val radius = 14f * context.resources.displayMetrics.density
        views.setImageViewBitmap(R.id.widget_art_image, roundCorners(state.art, radius))
      } else {
        views.setImageViewResource(R.id.widget_art_image, R.drawable.widget_art_placeholder)
      }

      views.setOnClickPendingIntent(R.id.widget_art_root, WidgetData.openApp(context))
      views.setOnClickPendingIntent(
        R.id.widget_art_toggle,
        WidgetData.command(context, WidgetActionActivity.CMD_TOGGLE, 21)
      )
      views.setOnClickPendingIntent(
        R.id.widget_art_next,
        WidgetData.command(context, WidgetActionActivity.CMD_NEXT, 22)
      )

      manager.updateAppWidget(widgetId, views)
    }
  }
}
