@Composable
fun Home() {
    Scaffold(
        drawerContent = { Text("Inbox") },
    ) { padding -> Content(padding) }
}
