Widget build(BuildContext context) {
  return Column(children: [
    BackdropFilter(filter: ImageFilter.blur(sigmaX: 10, sigmaY: 10), child: header),
    BackdropFilter(filter: ImageFilter.blur(sigmaX: 10, sigmaY: 10), child: footer),
  ]);
}
