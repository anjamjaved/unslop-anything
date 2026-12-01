@Composable
fun Form() {
    Button(onClick = { save() }) { Text(text = "Submit") }
    FilledTonalButton(onClick = { save() }) { Text("Submit") }
}
