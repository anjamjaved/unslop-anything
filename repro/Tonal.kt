@Composable
fun Form() {
    FilledTonalButton(onClick = { save() }) { Text("Submit") }
    ElevatedButton(onClick = { save() }) { Text("Submit") }
}
