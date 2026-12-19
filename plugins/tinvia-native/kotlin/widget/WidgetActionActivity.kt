package __PACKAGE__.widget

import android.app.Activity
import android.app.ActivityManager
import android.content.Context
import android.content.ComponentName
import android.content.Intent
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import androidx.core.content.ContextCompat
import androidx.media3.session.MediaController
import androidx.media3.session.SessionToken
import com.doublesymmetry.trackplayer.service.MusicService

// Invisible trampoline: widget buttons launch this activity so the media command
// is issued from a foreground context (Android 12+ blocks background playback start).
class WidgetActionActivity : Activity() {

  override fun onCreate(savedInstanceState: Bundle?) {
    super.onCreate(savedInstanceState)
    val command = intent?.getStringExtra(EXTRA_COMMAND)
    if (command == null) {
      finish()
      return
    }
    try {
      // Do not start the playback service cold from a widget tap: nothing is playing
      // and starting the media session outside the JS setup flow can crash it.
      val am = getSystemService(Context.ACTIVITY_SERVICE) as ActivityManager
      val serviceRunning = am.getRunningServices(Int.MAX_VALUE)
        .any { it.service.className == MusicService::class.java.name }
      if (!serviceRunning) {
        finish()
        return
      }
      val token = SessionToken(this, ComponentName(this, MusicService::class.java))
      val future = MediaController.Builder(this, token).buildAsync()
      future.addListener({
        try {
          val controller = future.get()
          when (command) {
            CMD_PREV -> controller.seekToPreviousMediaItem()
            CMD_TOGGLE -> if (controller.isPlaying) controller.pause() else controller.play()
            CMD_NEXT -> controller.seekToNextMediaItem()
          }
        } catch (_: Exception) {
          // Nothing playing: ignore.
        } finally {
          Handler(Looper.getMainLooper()).postDelayed({
            try { MediaController.releaseFuture(future) } catch (_: Exception) {}
            finish()
          }, 1200)
        }
      }, ContextCompat.getMainExecutor(this))
    } catch (_: Exception) {
      finish()
    }
  }

  companion object {
    const val EXTRA_COMMAND = "command"
    const val CMD_PREV = "prev"
    const val CMD_TOGGLE = "toggle"
    const val CMD_NEXT = "next"

    fun intent(context: android.content.Context, command: String): Intent =
      Intent(context, WidgetActionActivity::class.java).putExtra(EXTRA_COMMAND, command)
  }
}
