package __PACKAGE__.widget

import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.widget.RemoteViews
import __PACKAGE__.R

// 2x2 square widget: cover-first mini control card.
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

    private fun dp(context: Context, value: Int): Int =
      (value * context.resources.displayMetrics.density).toInt()

    private fun render(context: Context, manager: AppWidgetManager, widgetId: Int) {
      val state = WidgetData.read(context)
      val views = RemoteViews(context.packageName, R.layout.widget_tinvia_art)

      if (state.art != null) {
        views.setImageViewBitmap(R.id.widget_art_cover, WidgetData.rounded(state.art, dp(context, 14).toFloat()))
      } else {
        views.setImageViewResource(R.id.widget_art_cover, R.drawable.widget_art_placeholder)
      }

      views.setTextViewText(R.id.widget_art_title, state.title)
      views.setTextViewText(R.id.widget_art_toggle, if (state.playing) "⏸" else "▶")
      views.setImageViewBitmap(R.id.widget_art_toggle_bg, WidgetData.circle(state.accent, dp(context, 36)))
      views.setTextColor(R.id.widget_art_toggle, state.onAccent)

      val open = WidgetData.openApp(context)
      val toggle = WidgetData.command(context, WidgetActionActivity.CMD_TOGGLE, 21)
      val next = WidgetData.command(context, WidgetActionActivity.CMD_NEXT, 22)
      views.setOnClickPendingIntent(R.id.widget_art_root, open)
      views.setOnClickPendingIntent(R.id.widget_art_toggle_bg, toggle)
      views.setOnClickPendingIntent(R.id.widget_art_toggle, toggle)
      views.setOnClickPendingIntent(R.id.widget_art_next, next)
      manager.updateAppWidget(widgetId, views)
    }
  }
}
