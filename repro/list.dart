Widget build(BuildContext context) {
  return SingleChildScrollView(
    child: Column(
      children: List.generate(items.length, (i) => ItemRow(items[i])),
    ),
  );
}
