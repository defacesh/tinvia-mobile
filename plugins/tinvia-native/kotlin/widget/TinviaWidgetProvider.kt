package __PACKAGE__.widget

import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.widget.RemoteViews
import __PACKAGE__.R

// 3x2 landscape widget: detail & time card.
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

    // Per-second updates touch only the progress bar and the time label.
    fun refreshProgress(context: Context) {
      val (positionMs, durationMs) = WidgetData.readProgress(context)
      if (durationMs <= 0) return
      val manager = AppWidgetManager.getInstance(context)
      val ids = manager.getAppWidgetIds(ComponentName(context, TinviaWidgetProvider::class.java))
      for (id in ids) {
        try {
          val views = RemoteViews(context.packageName, R.layout.widget_tinvia)
          views.setProgressBar(R.id.widget_progress, 1000, WidgetData.progressPermille(positionMs, durationMs), false)
          views.setTextViewText(R.id.widget_time, "${WidgetData.formatTime(positionMs)} / ${WidgetData.formatTime(durationMs)}")
          manager.partiallyUpdateAppWidget(id, views)
        } catch (_: Exception) {
          // Widget not inflated yet: the next full update covers it.
        }
      }
    }

    private fun dp(context: Context, value: Int): Int =
      (value * context.resources.displayMetrics.density).toInt()

    private fun render(context: Context, manager: AppWidgetManager, widgetId: Int) {
      val state = WidgetData.read(context)
      val views = RemoteViews(context.packageName, R.layout.widget_tinvia)

      if (state.art != null) {
        views.setImageViewBitmap(R.id.widget_art, WidgetData.rounded(state.art, dp(context, 10).toFloat()))
      } else {
        views.setImageViewResource(R.id.widget_art, R.drawable.widget_art_placeholder)
      }
      views.setTextViewText(R.id.widget_title, state.title)
      views.setTextViewText(R.id.widget_artist, state.artist)
      views.setTextViewText(R.id.widget_time, "${WidgetData.formatTime(state.positionMs)} / ${WidgetData.formatTime(state.durationMs)}")
      views.setProgressBar(R.id.widget_progress, 1000, WidgetData.progressPermille(state.positionMs, state.durationMs), false)
      views.setTextViewText(R.id.widget_toggle, if (state.playing) "⏸" else "▶")
      views.setImageViewBitmap(R.id.widget_toggle_bg, WidgetData.circle(state.accent, dp(context, 36)))
      views.setTextColor(R.id.widget_toggle, state.onAccent)

      val open = WidgetData.openApp(context)
      val prev = WidgetData.command(context, WidgetActionActivity.CMD_PREV, 1)
      val toggle = WidgetData.command(context, WidgetActionActivity.CMD_TOGGLE, 2)
      val next = WidgetData.command(context, WidgetActionActivity.CMD_NEXT, 3)
      views.setOnClickPendingIntent(R.id.widget_root, open)
      views.setOnClickPendingIntent(R.id.widget_prev, prev)
      views.setOnClickPendingIntent(R.id.widget_toggle, toggle)
      views.setOnClickPendingIntent(R.id.widget_toggle_bg, toggle)
      views.setOnClickPendingIntent(R.id.widget_next, next)
      manager.updateAppWidget(widgetId, views)
    }
  }
}
