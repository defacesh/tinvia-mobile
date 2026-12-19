package __PACKAGE__.widget

import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.widget.RemoteViews
import __PACKAGE__.R

// Slim 3x1 widget: artwork + track + play/pause.
class TinviaWidgetCompactProvider : AppWidgetProvider() {

  override fun onUpdate(context: Context, appWidgetManager: AppWidgetManager, appWidgetIds: IntArray) {
    for (id in appWidgetIds) render(context, appWidgetManager, id)
  }

  companion object {
    fun refresh(context: Context) {
      val manager = AppWidgetManager.getInstance(context)
      val ids = manager.getAppWidgetIds(ComponentName(context, TinviaWidgetCompactProvider::class.java))
      for (id in ids) render(context, manager, id)
    }

    private fun render(context: Context, manager: AppWidgetManager, widgetId: Int) {
      val state = WidgetData.read(context)
      val views = RemoteViews(context.packageName, R.layout.widget_tinvia_compact)
      views.setTextViewText(R.id.widget_compact_title, state.title)
      views.setTextViewText(R.id.widget_compact_artist, state.artist)
      views.setTextViewText(R.id.widget_compact_toggle, if (state.playing) "⏸" else "▶")
      if (state.art != null) {
        views.setImageViewBitmap(R.id.widget_compact_art, state.art)
      } else {
        views.setImageViewResource(R.id.widget_compact_art, R.drawable.widget_art_placeholder)
      }
      views.setOnClickPendingIntent(R.id.widget_compact_root, WidgetData.openApp(context))
      views.setOnClickPendingIntent(R.id.widget_compact_toggle, WidgetData.command(context, WidgetActionActivity.CMD_TOGGLE, 11))
      manager.updateAppWidget(widgetId, views)
    }
  }
}
