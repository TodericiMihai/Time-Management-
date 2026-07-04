package ro.rheinsystems.attendancekiosk.ui.components

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.border
import androidx.compose.foundation.gestures.detectDragGestures
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.mutableStateListOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.unit.dp

/**
 * Signature pad with snapshot-friendly state.
 * @param color stroke color (adapt to theme outside).
 * @param onDrawingChanged called whenever any stroke is added, with non-empty drawing state.
 */
@Composable
fun SignaturePad(
    color: Color,
    onDrawingChanged: (hasDrawing: Boolean) -> Unit,
    modifier: Modifier = Modifier,
    clearSignal: Int = 0,
) {
    val strokes = remember { mutableStateListOf<List<Offset>>() }
    val currentStroke = remember { mutableStateOf<List<Offset>>(emptyList()) }

    LaunchedEffect(clearSignal) {
        if (clearSignal > 0) {
            strokes.clear()
            currentStroke.value = emptyList()
            onDrawingChanged(false)
        }
    }

    Box(
        modifier = modifier
            .fillMaxWidth()
            .height(180.dp)
            .clip(RoundedCornerShape(12.dp))
            .border(2.dp, color.copy(alpha = 0.3f), RoundedCornerShape(12.dp))
    ) {
        Canvas(
            modifier = Modifier
                .fillMaxWidth()
                .height(180.dp)
                .pointerInput(Unit) {
                    detectDragGestures(
                        onDragStart = { offset ->
                            currentStroke.value = listOf(offset)
                        },
                        onDrag = { change, _ ->
                            currentStroke.value = currentStroke.value + change.position
                        },
                        onDragEnd = {
                            if (currentStroke.value.size > 1) {
                                strokes.add(currentStroke.value)
                                onDrawingChanged(true)
                            }
                            currentStroke.value = emptyList()
                        },
                    )
                },
        ) {
            val stroke = Stroke(width = 4f)
            (strokes + listOf(currentStroke.value)).forEach { line ->
                if (line.size < 2) return@forEach
                val p = Path().apply {
                    moveTo(line.first().x, line.first().y)
                    line.drop(1).forEach { lineTo(it.x, it.y) }
                }
                drawPath(p, color = color, style = stroke)
            }
        }
    }
}
