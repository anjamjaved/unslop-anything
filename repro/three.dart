Widget build(BuildContext context) => Column(children: [
  BackdropFilter(filter: ImageFilter.blur(sigmaX: 10, sigmaY: 10), child: a),
  BackdropFilter(filter: ImageFilter.blur(sigmaX: 10, sigmaY: 10), child: b),
  BackdropFilter(filter: ImageFilter.blur(sigmaX: 10, sigmaY: 10), child: c),
]);
