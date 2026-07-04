package ro.rheinsystems.attendancekiosk.ui.components

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.KeyboardArrowDown
import androidx.compose.material.icons.filled.KeyboardArrowUp
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp

@Composable
fun TimePicker(
    hour: Int,
    minute: Int,
    onHourChange: (Int) -> Unit,
    onMinuteChange: (Int) -> Unit,
    hourLabel: String,
    minuteLabel: String,
    modifier: Modifier = Modifier,
) {
    Row(
        modifier = modifier.padding(vertical = 8.dp),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.Center,
    ) {
        NumberColumn(
            label = hourLabel,
            value = hour,
            onIncrement = { onHourChange((hour + 1) % 24) },
            onDecrement = { onHourChange((hour - 1 + 24) % 24) },
        )
        Spacer(Modifier.width(12.dp))
        Text(":", style = MaterialTheme.typography.displayLarge, fontWeight = FontWeight.Bold)
        Spacer(Modifier.width(12.dp))
        NumberColumn(
            label = minuteLabel,
            value = minute,
            onIncrement = { onMinuteChange((minute + 5) % 60) },
            onDecrement = { onMinuteChange((minute - 5 + 60) % 60) },
        )
    }
}

@Composable
private fun NumberColumn(
    label: String,
    value: Int,
    onIncrement: () -> Unit,
    onDecrement: () -> Unit,
) {
    Column(horizontalAlignment = Alignment.CenterHorizontally) {
        Text(
            label,
            style = MaterialTheme.typography.labelSmall,
            color = MaterialTheme.colorScheme.onSurface.copy(alpha = 0.6f),
        )
        IconButton(onClick = onIncrement) {
            Icon(Icons.Default.KeyboardArrowUp, contentDescription = null)
        }
        Text(
            value.toString().padStart(2, '0'),
            style = MaterialTheme.typography.displayMedium,
            fontWeight = FontWeight.Bold,
        )
        IconButton(onClick = onDecrement) {
            Icon(Icons.Default.KeyboardArrowDown, contentDescription = null)
        }
    }
}
