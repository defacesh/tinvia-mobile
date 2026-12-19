package __PACKAGE__

import android.content.ContentUris
import android.media.MediaMetadataRetriever
import android.net.Uri
import android.os.Build
import android.provider.MediaStore
import android.util.Size
import com.facebook.react.bridge.*
import java.io.File
import java.io.FileOutputStream
import java.security.MessageDigest
import androidx.core.content.FileProvider
import __PACKAGE__.widget.WidgetData

class TinviaMetadataModule(private val reactContext: ReactApplicationContext) : ReactContextBaseJavaModule(reactContext) {
  override fun getName(): String = "TinviaMetadata"

  @ReactMethod
  fun scanAudio(promise: Promise) {
    try {
      val resolver = reactContext.contentResolver
      val collection = MediaStore.Audio.Media.EXTERNAL_CONTENT_URI
      val projection = arrayOf(
        MediaStore.Audio.Media._ID,
        MediaStore.Audio.Media.TITLE,
        MediaStore.Audio.Media.ARTIST,
        MediaStore.Audio.Media.ALBUM,
        MediaStore.Audio.Media.ALBUM_ID,
        MediaStore.Audio.Media.ARTIST_ID,
        MediaStore.Audio.Media.DURATION,
        MediaStore.Audio.Media.TRACK,
        MediaStore.Audio.Media.YEAR,
        MediaStore.Audio.Media.DATE_ADDED,
        MediaStore.Audio.Media.DATE_MODIFIED,
        MediaStore.Audio.Media.MIME_TYPE,
        MediaStore.Audio.Media.SIZE,
        MediaStore.Audio.Media.DISPLAY_NAME
      )
      val selection = "(${MediaStore.Audio.Media.IS_MUSIC} != 0 OR ${MediaStore.Audio.Media.DURATION} > 0)"
      val sortOrder = "${MediaStore.Audio.Media.TITLE} COLLATE NOCASE ASC"
      val out = Arguments.createArray()

      resolver.query(collection, projection, selection, null, sortOrder)?.use { c ->
        val idC = c.getColumnIndexOrThrow(MediaStore.Audio.Media._ID)
        val titleC = c.getColumnIndexOrThrow(MediaStore.Audio.Media.TITLE)
        val artistC = c.getColumnIndexOrThrow(MediaStore.Audio.Media.ARTIST)
        val albumC = c.getColumnIndexOrThrow(MediaStore.Audio.Media.ALBUM)
        val albumIdC = c.getColumnIndexOrThrow(MediaStore.Audio.Media.ALBUM_ID)
        val artistIdC = c.getColumnIndexOrThrow(MediaStore.Audio.Media.ARTIST_ID)
        val durationC = c.getColumnIndexOrThrow(MediaStore.Audio.Media.DURATION)
        val trackC = c.getColumnIndexOrThrow(MediaStore.Audio.Media.TRACK)
        val yearC = c.getColumnIndexOrThrow(MediaStore.Audio.Media.YEAR)
        val dateAddedC = c.getColumnIndexOrThrow(MediaStore.Audio.Media.DATE_ADDED)
        val dateModC = c.getColumnIndexOrThrow(MediaStore.Audio.Media.DATE_MODIFIED)
        val mimeC = c.getColumnIndexOrThrow(MediaStore.Audio.Media.MIME_TYPE)
        val sizeC = c.getColumnIndexOrThrow(MediaStore.Audio.Media.SIZE)
        val nameC = c.getColumnIndexOrThrow(MediaStore.Audio.Media.DISPLAY_NAME)

        while (c.moveToNext()) {
          val id = c.getLong(idC)
          val contentUri = ContentUris.withAppendedId(collection, id)
          val map = Arguments.createMap()
          map.putString("id", id.toString())
          map.putString("uri", contentUri.toString())
          val title = c.getString(titleC)
          val displayName = c.getString(nameC)
          map.putString("title", if (!title.isNullOrBlank()) title else displayName?.replace(Regex("\\.[^/.]+$"), "") ?: "Unknown Track")
          val artist = c.getString(artistC)
          map.putString("artist", if (!artist.isNullOrBlank() && artist != "<unknown>") artist else "Unknown Artist")
          val album = c.getString(albumC)
          map.putString("album", if (!album.isNullOrBlank() && album != "<unknown>") album else "Unknown Album")
          val albumId = c.getLong(albumIdC)
          if (albumId > 0) map.putString("albumId", albumId.toString()) else map.putNull("albumId")
          val artistId = c.getLong(artistIdC)
          if (artistId > 0) map.putString("artistId", artistId.toString()) else map.putString("artistId", if (!artist.isNullOrBlank()) artist else "Unknown Artist")
          map.putDouble("durationMs", c.getLong(durationC).toDouble())
          val trackRaw = c.getInt(trackC)
          val trackNum = if (trackRaw >= 1000) trackRaw % 1000 else trackRaw // MediaStore encodes disc*1000+track sometimes
          if (trackNum > 0) map.putInt("trackNumber", trackNum) else map.putNull("trackNumber")
          val year = c.getInt(yearC)
          if (year > 0) map.putInt("year", year) else map.putNull("year")
          val dateAdded = c.getLong(dateAddedC)
          if (dateAdded > 0) map.putDouble("dateAdded", dateAdded.toDouble() * 1000.0) else map.putNull("dateAdded")
          val dateMod = c.getLong(dateModC)
          if (dateMod > 0) map.putDouble("dateModified", dateMod.toDouble() * 1000.0) else map.putNull("dateModified")
          map.putString("mime", c.getString(mimeC))
          val size = c.getLong(sizeC)
          if (size > 0) map.putDouble("size", size.toDouble()) else map.putNull("size")
          out.pushMap(map)
        }
      }
      promise.resolve(out)
    } catch (e: Exception) {
      promise.reject("SCAN_ERROR", e.message, e)
    }
  }

  @ReactMethod
  fun getShareableUri(path: String, promise: Promise) {
    try {
      val clean = path.removePrefix("file://")
      val file = File(clean)
      val uri = FileProvider.getUriForFile(reactContext, reactContext.packageName + ".tinviafileprovider", file)
      promise.resolve(uri.toString())
    } catch (e: Exception) {
      promise.reject("SHARE_URI_ERROR", e.message, e)
    }
  }

  @ReactMethod
  fun updateWidget(title: String?, artist: String?, isPlaying: Boolean, artworkUri: String?, positionMs: Double, durationMs: Double, promise: Promise) {
    try {
      WidgetData.update(reactContext, title, artist, isPlaying, artworkUri, positionMs.toLong(), durationMs.toLong())
      promise.resolve(null)
    } catch (e: Exception) {
      promise.reject("WIDGET_ERROR", e.message, e)
    }
  }

  @ReactMethod
  fun updateWidgetProgress(positionMs: Double, durationMs: Double, promise: Promise) {
    try {
      WidgetData.updateProgress(reactContext, positionMs.toLong(), durationMs.toLong())
      promise.resolve(null)
    } catch (e: Exception) {
      promise.reject("WIDGET_ERROR", e.message, e)
    }
  }

  @ReactMethod
  fun getArtwork(id: String, uriString: String, promise: Promise) {
    try {
      val uri = Uri.parse(uriString)
      val thumb = tryLoadThumbnail(uri)
      if (thumb != null) { promise.resolve("file://$thumb"); return }
      val mmr = MediaMetadataRetriever()
      try {
        try { mmr.setDataSource(reactContext, uri) } catch (_: Exception) { mmr.setDataSource(uriString) }
        val artPath = extractArt(mmr, id)
        if (artPath != null) { promise.resolve("file://$artPath"); return }
      } finally {
        try { mmr.release() } catch (_: Exception) {}
      }
      promise.resolve(null)
    } catch (_: Exception) {
      promise.resolve(null)
    }
  }

  @ReactMethod
  fun getAudioMetadata(uriString: String, promise: Promise) {
    try {
      val uri = Uri.parse(uriString)
      val mmr = MediaMetadataRetriever()
      var mmrOk = true
      try {
        try { mmr.setDataSource(reactContext, uri) } catch (_: Exception) { mmr.setDataSource(uriString) }
      } catch (_: Exception) {
        mmrOk = false
      }

      // MediaStore fallback (content:// files often lack embedded tags).
      var dbTitle: String? = null
      var dbArtist: String? = null
      var dbAlbum: String? = null
      var dbDuration: Long? = null
      var dbAlbumId: Long? = null
      var dbTrack: Int? = null
      var dbYear: Int? = null
      if (uri.scheme == "content") {
        try {
          reactContext.contentResolver.query(
            uri,
            arrayOf(
              MediaStore.Audio.Media.TITLE,
              MediaStore.Audio.Media.ARTIST,
              MediaStore.Audio.Media.ALBUM,
              MediaStore.Audio.Media.DURATION,
              MediaStore.Audio.Media.ALBUM_ID,
              MediaStore.Audio.Media.TRACK,
              MediaStore.Audio.Media.YEAR
            ),
            null, null, null
          )?.use { c ->
            if (c.moveToFirst()) {
              dbTitle = c.getString(0)
              dbArtist = c.getString(1)
              dbAlbum = c.getString(2)
              dbDuration = c.getLong(3)
              dbAlbumId = c.getLong(4)
              dbTrack = c.getInt(5)
              dbYear = c.getInt(6)
            }
          }
        } catch (_: Exception) {}
      }

      fun meta(key: Int): String? = if (mmrOk) try { mmr.extractMetadata(key) } catch (_: Exception) { null } else null

      val map = Arguments.createMap()
      map.putString("title", meta(MediaMetadataRetriever.METADATA_KEY_TITLE) ?: dbTitle)
      map.putString(
        "artist",
        meta(MediaMetadataRetriever.METADATA_KEY_ARTIST)
          ?: meta(MediaMetadataRetriever.METADATA_KEY_ALBUMARTIST)
          ?: dbArtist?.takeIf { it != "<unknown>" }
      )
      map.putString("album", meta(MediaMetadataRetriever.METADATA_KEY_ALBUM) ?: dbAlbum)
      map.putString("albumArtist", meta(MediaMetadataRetriever.METADATA_KEY_ALBUMARTIST))
      map.putString("genre", meta(MediaMetadataRetriever.METADATA_KEY_GENRE))
      map.putString(
        "year",
        meta(MediaMetadataRetriever.METADATA_KEY_YEAR)
          ?: meta(MediaMetadataRetriever.METADATA_KEY_DATE)
          ?: dbYear?.takeIf { it > 0 }?.toString()
      )

      val trackNum = parseTrackNumber(meta(MediaMetadataRetriever.METADATA_KEY_CD_TRACK_NUMBER)) ?: dbTrack?.takeIf { it > 0 }
      if (trackNum != null) map.putInt("trackNumber", trackNum) else map.putNull("trackNumber")

      val durationMs = meta(MediaMetadataRetriever.METADATA_KEY_DURATION)?.toLongOrNull() ?: dbDuration?.takeIf { it > 0 }
      if (durationMs != null) map.putDouble("durationMs", durationMs.toDouble()) else map.putNull("durationMs")

      // Artwork: embedded art first, then MediaStore album art thumbnail.
      var artPath: String? = null
      if (mmrOk) artPath = extractArt(mmr, uriString)
      if (artPath == null && dbAlbumId != null && dbAlbumId!! > 0) {
        artPath = tryLoadThumbnail(Uri.parse("content://media/external/audio/albumart/${dbAlbumId}"))
      }
      if (artPath != null) map.putString("artworkUri", "file://$artPath") else map.putNull("artworkUri")

      if (mmrOk) try { mmr.release() } catch (_: Exception) {}
      promise.resolve(map)
    } catch (e: Exception) {
      promise.reject("METADATA_ERROR", e.message, e)
    }
  }

  private fun parseTrackNumber(raw: String?): Int? {
    if (raw.isNullOrBlank()) return null
    val first = raw.split('/')[0].trim()
    return first.toIntOrNull()?.takeIf { it > 0 }
  }

  private fun tryLoadThumbnail(uri: android.net.Uri): String? {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.Q) return null
    return try {
      val bitmap = reactContext.contentResolver.loadThumbnail(uri, Size(512, 512), null)
      val outDir = File(reactContext.cacheDir, "tinvia-art")
      if (!outDir.exists()) outDir.mkdirs()
      val name = "thumb_" + hash(uri.toString()) + ".webp"
      val outFile = File(outDir, name)
      if (!outFile.exists() || outFile.length() == 0L) {
        FileOutputStream(outFile).use { bitmap.compress(android.graphics.Bitmap.CompressFormat.WEBP_LOSSY, 88, it) }
      }
      try { bitmap.recycle() } catch (_: Exception) {}
      outFile.absolutePath
    } catch (_: Exception) {
      null
    }
  }

  private fun extractArt(mmr: MediaMetadataRetriever, key: String): String? {
    return try {
      val bytes = mmr.embeddedPicture ?: return null
      val outDir = File(reactContext.cacheDir, "tinvia-art")
      if (!outDir.exists()) outDir.mkdirs()
      val name = "art_" + hash(key) + ".webp"
      val outFile = File(outDir, name)
      if (!outFile.exists() || outFile.length() == 0L) {
        FileOutputStream(outFile).use { it.write(bytes) }
      }
      outFile.absolutePath
    } catch (_: Exception) {
      null
    }
  }

  private fun hash(s: String): String {
    val md = MessageDigest.getInstance("MD5")
    val bytes = md.digest(s.toByteArray())
    return bytes.joinToString("") { "%02x".format(it) }
  }
}
