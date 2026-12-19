package __PACKAGE__.widget

import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.widget.RemoteViews
import __PACKAGE__.R

class TinviaWidgetProvider : AppWidgetProvider() {

  override fun onUpdate(context: Context, appWidgetManager: AppWidgetManager, appWidgetIds: IntArray) {
    for (id in appWidgetIds) render(context, appWidgetManager, id)
  }

  companion object {
    fun refresh(context: Context) {
      val manager = AppWidgetManager.getInstance(context)
      val ids = manager.getAppWidgetIds(ComponentName(context, TinviaWidgetProvider::class.java))
      for (id in ids) render(context, manager, id)
    }

    private fun render(context: Context, manager: AppWidgetManager, widgetId: Int) {
      val state = WidgetData.read(context)
      val views = RemoteViews(context.packageName, R.layout.widget_tinvia)
      views.setTextViewText(R.id.widget_title, state.title)
      views.setTextViewText(R.id.widget_artist, state.artist)
      views.setTextViewText(R.id.widget_toggle, if (state.playing) "⏸" else "▶")
      if (state.art != null) {
        views.setImageViewBitmap(R.id.widget_art, state.art)
      } else {
        views.setImageViewResource(R.id.widget_art, R.drawable.widget_art_placeholder)
      }
      views.setOnClickPendingIntent(R.id.widget_root, WidgetData.openApp(context))
      views.setOnClickPendingIntent(R.id.widget_prev, WidgetData.command(context, WidgetActionActivity.CMD_PREV, 1))
      views.setOnClickPendingIntent(R.id.widget_toggle, WidgetData.command(context, WidgetActionActivity.CMD_TOGGLE, 2))
      views.setOnClickPendingIntent(R.id.widget_next, WidgetData.command(context, WidgetActionActivity.CMD_NEXT, 3))
      manager.updateAppWidget(widgetId, views)
    }
  }
}
