fun load() {
    if (failed) throw IllegalStateException("Something went wrong")
    Timber.e("Something went wrong while syncing")
}
