package ro.rheinsystems.attendancekiosk.ui.components

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import ro.rheinsystems.attendancekiosk.ui.I18n
import java.time.LocalDateTime
import java.time.ZoneId

@Composable
fun SignInDialog(
    employeeName: String,
    strings: I18n,
    submitting: Boolean,
    onDismiss: () -> Unit,
    onConfirm: (customIso: String?, motive: String?) -> Unit,
) {
    val now = remember { LocalDateTime.now() }
    var mode by remember { mutableStateOf(SignInMode.Choose) }
    var hour by remember { mutableStateOf(now.hour) }
    var minute by remember { mutableStateOf(0) }
    var motive by remember { mutableStateOf("") }

    AlertDialog(
        onDismissRequest = { if (!submitting) onDismiss() },
        title = { Text(strings.signInTitle, fontWeight = FontWeight.Bold) },
        text = {
            Column {
                Text(
                    "$employeeName, ${strings.signInQuestion}",
                    style = MaterialTheme.typography.bodyMedium,
                )
                Spacer(Modifier.height(16.dp))
                when (mode) {
                    SignInMode.Choose -> Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                        Button(
                            onClick = { onConfirm(null, null) },
                            enabled = !submitting,
                            modifier = Modifier.fillMaxWidth().height(56.dp),
                        ) {
                            if (submitting) CircularProgressIndicator(Modifier.height(20.dp))
                            else Text(strings.signInNow)
                        }
                        OutlinedButton(
                            onClick = { mode = SignInMode.Custom },
                            enabled = !submitting,
                            modifier = Modifier.fillMaxWidth().height(56.dp),
                        ) { Text(strings.signInOtherTime) }
                    }
                    SignInMode.Custom -> Column {
                        Text(
                            strings.signInSelectTime,
                            style = MaterialTheme.typography.bodySmall,
                        )
                        TimePicker(
                            hour = hour,
                            minute = minute,
                            onHourChange = { hour = it },
                            onMinuteChange = { minute = it },
                            hourLabel = strings.timeHour,
                            minuteLabel = strings.timeMinutes,
                            modifier = Modifier.fillMaxWidth(),
                        )
                        Spacer(Modifier.height(8.dp))
                        OutlinedTextField(
                            value = motive,
                            onValueChange = { if (it.length <= 2000) motive = it },
                            label = { Text("${strings.signInMotive} *") },
                            placeholder = { Text(strings.signInMotivePlaceholder) },
                            modifier = Modifier.fillMaxWidth().height(120.dp),
                            maxLines = 5,
                        )
                        Text(
                            "${motive.length} / 2000",
                            style = MaterialTheme.typography.labelSmall,
                            modifier = Modifier.fillMaxWidth().padding(top = 4.dp),
                        )
                    }
                }
            }
        },
        confirmButton = {
            when (mode) {
                SignInMode.Choose -> TextButton(onClick = onDismiss, enabled = !submitting) {
                    Text(strings.cancel)
                }
                SignInMode.Custom -> {
                    val canConfirm = motive.trim().isNotEmpty() && !submitting
                    Row {
                        TextButton(
                            onClick = { mode = SignInMode.Choose },
                            enabled = !submitting,
                        ) { Text(strings.back) }
                        Button(
                            onClick = {
                                val iso = LocalDateTime.now()
                                    .withHour(hour).withMinute(minute).withSecond(0).withNano(0)
                                    .atZone(ZoneId.systemDefault())
                                    .toInstant()
                                    .toString()
                                onConfirm(iso, motive.trim())
                            },
                            enabled = canConfirm,
                            colors = ButtonDefaults.buttonColors(
                                containerColor = MaterialTheme.colorScheme.primary,
                            ),
                        ) {
                            if (submitting) CircularProgressIndicator(Modifier.height(18.dp))
                            else Text(
                                strings.signInConfirmAt(
                                    "%02d:%02d".format(hour, minute),
                                ),
                            )
                        }
                    }
                }
            }
        },
        dismissButton = null,
    )
}

private enum class SignInMode { Choose, Custom }
