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
fun SignOutDialog(
    employeeName: String,
    signedInAtHourMinute: Pair<Int, Int>?,
    strings: I18n,
    submitting: Boolean,
    onDismiss: () -> Unit,
    onConfirm: (customIso: String?, observations: String?) -> Unit,
) {
    val now = remember { LocalDateTime.now() }
    var mode by remember { mutableStateOf(SignOutMode.Choose) }
    var isCustom by remember { mutableStateOf(false) }
    var hour by remember { mutableStateOf(now.hour) }
    var minute by remember { mutableStateOf(0) }
    var observations by remember { mutableStateOf("") }
    var signatureVersion by remember { mutableStateOf(0) }
    var hasSignature by remember { mutableStateOf(false) }

    val canCustomTime = !isCustom || run {
        val signedIn = signedInAtHourMinute
        if (signedIn == null) true
        else (hour * 60 + minute) >= (signedIn.first * 60 + signedIn.second)
    }

    AlertDialog(
        onDismissRequest = { if (!submitting) onDismiss() },
        title = { Text(strings.signOutTitle, fontWeight = FontWeight.Bold) },
        text = {
            Column {
                Text(
                    "$employeeName, ${strings.signOutQuestion}",
                    style = MaterialTheme.typography.bodyMedium,
                )
                Spacer(Modifier.height(16.dp))
                when (mode) {
                    SignOutMode.Choose -> Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                        Button(
                            onClick = { isCustom = false; mode = SignOutMode.Sign },
                            enabled = !submitting,
                            modifier = Modifier.fillMaxWidth().height(56.dp),
                        ) { Text(strings.signOutNow) }
                        OutlinedButton(
                            onClick = { isCustom = true; mode = SignOutMode.CustomTime },
                            enabled = !submitting,
                            modifier = Modifier.fillMaxWidth().height(56.dp),
                        ) { Text(strings.signOutOtherTime) }
                    }
                    SignOutMode.CustomTime -> Column {
                        Text(strings.signOutSelectTime, style = MaterialTheme.typography.bodySmall)
                        TimePicker(
                            hour = hour,
                            minute = minute,
                            onHourChange = { hour = it },
                            onMinuteChange = { minute = it },
                            hourLabel = strings.timeHour,
                            minuteLabel = strings.timeMinutes,
                            modifier = Modifier.fillMaxWidth(),
                        )
                        if (!canCustomTime && signedInAtHourMinute != null) {
                            val (h, m) = signedInAtHourMinute
                            Text(
                                strings.signOutInvalidTime("%02d:%02d".format(h, m)),
                                color = MaterialTheme.colorScheme.error,
                                style = MaterialTheme.typography.bodySmall,
                                modifier = Modifier.padding(vertical = 4.dp),
                            )
                        }
                        Spacer(Modifier.height(8.dp))
                        OutlinedTextField(
                            value = observations,
                            onValueChange = { if (it.length <= 2000) observations = it },
                            label = { Text(strings.signOutObservations) },
                            placeholder = { Text(strings.signOutObservationsPlaceholder) },
                            modifier = Modifier.fillMaxWidth().height(120.dp),
                            maxLines = 5,
                        )
                        Text(
                            "${observations.length} / 2000",
                            style = MaterialTheme.typography.labelSmall,
                            modifier = Modifier.fillMaxWidth().padding(top = 4.dp),
                        )
                    }
                    SignOutMode.Sign -> Column {
                        Text(
                            strings.signatureWarning,
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.error,
                            modifier = Modifier.padding(bottom = 8.dp),
                        )
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = androidx.compose.ui.Alignment.CenterVertically,
                        ) {
                            Text(
                                strings.signatureLabel,
                                style = MaterialTheme.typography.labelLarge,
                            )
                            TextButton(onClick = { signatureVersion++; hasSignature = false }) {
                                Text(strings.signatureClear)
                            }
                        }
                        SignaturePad(
                            color = MaterialTheme.colorScheme.onSurface,
                            onDrawingChanged = { hasSignature = it },
                            clearSignal = signatureVersion,
                        )
                        if (!hasSignature) {
                            Text(
                                strings.signatureHint,
                                style = MaterialTheme.typography.labelSmall,
                                color = MaterialTheme.colorScheme.onSurface.copy(alpha = 0.6f),
                                modifier = Modifier.padding(top = 4.dp),
                            )
                        }
                    }
                }
            }
        },
        confirmButton = {
            when (mode) {
                SignOutMode.Choose -> TextButton(onClick = onDismiss, enabled = !submitting) {
                    Text(strings.cancel)
                }
                SignOutMode.CustomTime -> Row {
                    TextButton(onClick = { mode = SignOutMode.Choose }, enabled = !submitting) {
                        Text(strings.back)
                    }
                    Button(
                        onClick = { mode = SignOutMode.Sign },
                        enabled = canCustomTime && !submitting,
                    ) { Text(strings.signOutContinue) }
                }
                SignOutMode.Sign -> Row {
                    TextButton(
                        onClick = { mode = if (isCustom) SignOutMode.CustomTime else SignOutMode.Choose },
                        enabled = !submitting,
                    ) { Text(strings.back) }
                    Button(
                        onClick = {
                            val iso = if (isCustom) {
                                LocalDateTime.now()
                                    .withHour(hour).withMinute(minute).withSecond(0).withNano(0)
                                    .atZone(ZoneId.systemDefault())
                                    .toInstant()
                                    .toString()
                            } else null
                            onConfirm(iso, observations.trim().ifEmpty { null })
                        },
                        enabled = hasSignature && !submitting,
                    ) {
                        if (submitting) CircularProgressIndicator(Modifier.height(18.dp))
                        else Text(strings.signOutConfirm)
                    }
                }
            }
        },
        dismissButton = null,
    )
}

private enum class SignOutMode { Choose, CustomTime, Sign }
