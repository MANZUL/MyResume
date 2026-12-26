package expo.modules.savefile

import android.app.Activity
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.provider.DocumentsContract
import expo.modules.kotlin.Promise
import expo.modules.kotlin.exception.CodedException
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.io.File
import kotlin.concurrent.thread

private const val REQUEST_CODE = 8611

private class SaveFailedException(cause: Throwable) :
  CodedException("The file could not be saved: ${cause.message}", cause)

private class NotAnAppFileException :
  CodedException("Only the app's own temporary files can be saved.")

/**
 * Android's "save as" window for one of the app's temporary files. The user picks the place, so no
 * storage permission is needed. Resolves true when the copy is complete, false when cancelled.
 */
class SaveFileModule : Module() {
  private class Pending(val source: File, val promise: Promise)

  private var pending: Pending? = null
  private val context: Context
    get() = appContext.reactContext ?: throw Exceptions.ReactContextLost()

  override fun definition() = ModuleDefinition {
    Name("SaveFile")

    AsyncFunction("saveAs") { sourceUri: String, name: String, mimeType: String, promise: Promise ->
      val source = File(Uri.parse(sourceUri).path ?: throw NotAnAppFileException()).canonicalFile
      if (!source.startsWith(context.cacheDir.canonicalFile) || !source.isFile) throw NotAnAppFileException()

      val intent = Intent(Intent.ACTION_CREATE_DOCUMENT)
        .addCategory(Intent.CATEGORY_OPENABLE)
        .setType(mimeType)
        .putExtra(Intent.EXTRA_TITLE, name)
      // A window whose answer never came (e.g. the system closed it) must not block saving for good.
      pending?.promise?.resolve(false)
      pending = Pending(source, promise)
      try {
        appContext.throwingActivity.startActivityForResult(intent, REQUEST_CODE)
      } catch (error: Throwable) {
        pending = null
        throw SaveFailedException(error)
      }
    }

    OnActivityResult { _, result ->
      if (result.requestCode != REQUEST_CODE) return@OnActivityResult
      val request = pending ?: return@OnActivityResult
      pending = null
      val target = result.data?.data
      if (result.resultCode != Activity.RESULT_OK || target == null) {
        request.promise.resolve(false)
        return@OnActivityResult
      }
      // Off the main thread: the target can be a cloud drive.
      thread(name = "save-file") { copy(request, target) }
    }
  }

  private fun copy(request: Pending, target: Uri) {
    val resolver = context.contentResolver
    try {
      val output = resolver.openOutputStream(target, "wt") ?: throw IllegalStateException("no access to the chosen place")
      output.use { out -> request.source.inputStream().use { it.copyTo(out) } }
      request.promise.resolve(true)
    } catch (error: Throwable) {
      // No empty or partial file is left in the user's folder.
      runCatching { DocumentsContract.deleteDocument(resolver, target) }
      request.promise.reject(SaveFailedException(error))
    }
  }
}
