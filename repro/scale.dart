Widget build(BuildContext context) {
  return MediaQuery(
    data: MediaQuery.of(context).copyWith(textScaler: MediaQuery.textScalerOf(context).clamp(maxScaleFactor: 1.0)),
    child: child,
  );
}
