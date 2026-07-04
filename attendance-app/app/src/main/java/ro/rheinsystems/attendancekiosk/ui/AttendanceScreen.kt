package ro.rheinsystems.attendancekiosk.ui

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.wrapContentSize
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyListState
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Close
import androidx.compose.material.icons.filled.Cloud
import androidx.compose.material.icons.filled.DarkMode
import androidx.compose.material.icons.filled.LightMode
import androidx.compose.material.icons.filled.Science
import androidx.compose.material.icons.filled.Search
import androidx.compose.material.icons.filled.Translate
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Snackbar
import androidx.compose.material3.SnackbarHost
import androidx.compose.material3.SnackbarHostState
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateMapOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.onGloballyPositioned
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.foundation.Image
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.res.painterResource
import kotlinx.coroutines.launch
import ro.rheinsystems.attendancekiosk.R
import ro.rheinsystems.attendancekiosk.data.ApiEnvironment
import ro.rheinsystems.attendancekiosk.data.EmployeeAttendanceStatus
import ro.rheinsystems.attendancekiosk.ui.components.SignInDialog
import ro.rheinsystems.attendancekiosk.ui.components.SignOutDialog
import java.time.OffsetDateTime
import java.time.ZoneId
import java.time.format.DateTimeFormatter
import java.util.Locale

@Composable
fun AttendanceScreen(
    vm: AttendanceViewModel,
    locale: AppLocale,
    darkTheme: Boolean,
    environment: ApiEnvironment,
    onToggleLocale: () -> Unit,
    onToggleTheme: () -> Unit,
    onChooseEnvironment: (ApiEnvironment) -> Unit,
) {
    val state by vm.state.collectAsStateCompat()
    val strings = rememberI18n(locale)
    var searchQuery by rememberSaveable { mutableStateOf("") }
    var activeDialog by remember { mutableStateOf<ModalTarget?>(null) }
    val snackbarHostState = remember { SnackbarHostState() }
    val scope = rememberCoroutineScope()

    LaunchedEffect(state.error) {
        state.error?.let {
            snackbarHostState.showSnackbar(it)
            vm.clearError()
        }
    }

    val filtered = remember(state.employees, searchQuery) {
        val q = searchQuery.trim().lowercase(Locale.getDefault())
        if (q.isEmpty()) state.employees
        else state.employees.filter { emp ->
            emp.displayName.lowercase(Locale.getDefault())
                .split(Regex("\\s+"))
                .any { it.startsWith(q) }
        }
    }
    val grouped = remember(filtered) {
        filtered.groupBy { it.displayName.firstOrNull()?.uppercaseChar() ?: '#' }
            .toSortedMap()
    }

    val listState = rememberLazyListState()

    // Flatten grouped employees into a linear list: header + row items, and note header indices
    val (items, letterIndices) = remember(grouped) {
        val columns = 4
        val list = mutableListOf<GridItemData>()
        val idx = mutableMapOf<Char, Int>()
        grouped.forEach { (letter, emps) ->
            idx[letter] = list.size
            list.add(GridItemData(letter, null))
            emps.chunked(columns).forEach { chunk ->
                list.add(GridItemData(letter, chunk))
            }
        }
        list to idx
    }

    Box(
        Modifier
            .fillMaxSize()
            .background(MaterialTheme.colorScheme.background),
    ) {
        Column(Modifier.fillMaxSize()) {
            Header(
                strings = strings,
                locale = locale,
                darkTheme = darkTheme,
                environment = environment,
                onToggleLocale = onToggleLocale,
                onToggleTheme = onToggleTheme,
                onChooseEnvironment = onChooseEnvironment,
            )

            SearchBar(
                query = searchQuery,
                onQueryChange = { searchQuery = it },
                strings = strings,
                modifier = Modifier.padding(16.dp),
            )

            if (state.loading) {
                Box(
                    Modifier.fillMaxSize(),
                    contentAlignment = Alignment.Center,
                ) { CircularProgressIndicator() }
            } else if (filtered.isEmpty() && searchQuery.isNotEmpty()) {
                Box(Modifier.fillMaxSize().padding(16.dp), contentAlignment = Alignment.TopCenter) {
                    Text(strings.searchNoResults, color = MaterialTheme.colorScheme.onSurface)
                }
            } else {
                Row(Modifier.fillMaxSize()) {
                    EmployeeGrid(
                        items = items,
                        listState = listState,
                        strings = strings,
                        onEmployeeClick = { activeDialog = ModalTarget(it) },
                        modifier = Modifier.weight(1f),
                    )
                    AlphabetSidebar(
                        available = grouped.keys,
                        onLetterClick = { letter ->
                            letterIndices[letter]?.let { idx ->
                                scope.launch { listState.animateScrollToItem(idx) }
                            }
                        },
                    )
                }
            }
        }

        SnackbarHost(
            hostState = snackbarHostState,
            modifier = Modifier.align(Alignment.BottomCenter).padding(16.dp),
        ) { data ->
            Snackbar(
                action = {
                    TextButton(onClick = { data.dismiss() }) {
                        Text(strings.dismissError, color = Color.White)
                    }
                },
            ) { Text(data.visuals.message) }
        }
    }

    activeDialog?.let { target ->
        val emp = target.employee
        if (emp.isSignedIn && emp.activeAttendanceId != null) {
            SignOutDialog(
                employeeName = emp.displayName,
                signedInAtHourMinute = emp.signedInAt?.let { parseHourMinute(it) },
                strings = strings,
                submitting = state.submitting,
                onDismiss = { activeDialog = null },
                onConfirm = { iso, obs ->
                    scope.launch {
                        val ok = vm.signOut(emp.activeAttendanceId, iso, obs)
                        if (ok) activeDialog = null
                    }
                },
            )
        } else {
            SignInDialog(
                employeeName = emp.displayName,
                strings = strings,
                submitting = state.submitting,
                onDismiss = { activeDialog = null },
                onConfirm = { iso, motive ->
                    scope.launch {
                        val ok = vm.signIn(emp.userId, iso, motive)
                        if (ok) activeDialog = null
                    }
                },
            )
        }
    }
}

@Composable
private fun Header(
    strings: I18n,
    locale: AppLocale,
    darkTheme: Boolean,
    environment: ApiEnvironment,
    onToggleLocale: () -> Unit,
    onToggleTheme: () -> Unit,
    onChooseEnvironment: (ApiEnvironment) -> Unit,
) {
    var pendingEnv by remember { mutableStateOf<ApiEnvironment?>(null) }

    Row(
        modifier = Modifier
            .fillMaxWidth()
            .background(MaterialTheme.colorScheme.surface)
            .padding(16.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Image(
            painter = painterResource(id = R.drawable.logo),
            contentDescription = null,
            contentScale = ContentScale.Fit,
            modifier = Modifier
                .size(56.dp)
                .padding(end = 12.dp),
        )
        Column(Modifier.weight(1f)) {
            Text(
                strings.appTitle,
                style = MaterialTheme.typography.headlineMedium,
                fontWeight = FontWeight.Bold,
                color = MaterialTheme.colorScheme.onSurface,
            )
            Text(
                strings.appSubtitle,
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurface.copy(alpha = 0.6f),
            )
        }
        Row(
            horizontalArrangement = Arrangement.spacedBy(4.dp),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            IconButton(onClick = onToggleTheme) {
                Icon(
                    if (darkTheme) Icons.Default.LightMode else Icons.Default.DarkMode,
                    contentDescription = if (darkTheme) strings.themeLight else strings.themeDark,
                )
            }
            IconButton(onClick = onToggleLocale) {
                Icon(
                    Icons.Default.Translate,
                    contentDescription = if (locale == AppLocale.Ro) strings.languageRo else strings.languageEn,
                )
            }
            IconButton(onClick = {
                pendingEnv = if (environment == ApiEnvironment.LIVE) ApiEnvironment.TEST
                else ApiEnvironment.LIVE
            }) {
                Icon(
                    if (environment == ApiEnvironment.LIVE) Icons.Default.Cloud
                    else Icons.Default.Science,
                    contentDescription = if (environment == ApiEnvironment.LIVE) strings.envLive
                    else strings.envTest,
                    tint = if (environment == ApiEnvironment.TEST) MaterialTheme.colorScheme.primary
                    else MaterialTheme.colorScheme.onSurface,
                )
            }
        }
    }

    pendingEnv?.let { target ->
        val targetLabel = if (target == ApiEnvironment.LIVE) strings.envLive else strings.envTest
        AlertDialog(
            onDismissRequest = { pendingEnv = null },
            title = { Text(strings.envSwitchTitle) },
            text = { Text(strings.envSwitchMessage(targetLabel)) },
            confirmButton = {
                Button(onClick = {
                    onChooseEnvironment(target)
                    pendingEnv = null
                }) { Text(strings.envSwitchConfirm) }
            },
            dismissButton = {
                TextButton(onClick = { pendingEnv = null }) { Text(strings.cancel) }
            },
        )
    }
}

@Composable
private fun SearchBar(
    query: String,
    onQueryChange: (String) -> Unit,
    strings: I18n,
    modifier: Modifier = Modifier,
) {
    OutlinedTextField(
        value = query,
        onValueChange = onQueryChange,
        placeholder = { Text(strings.searchPlaceholder) },
        leadingIcon = { Icon(Icons.Default.Search, contentDescription = null) },
        trailingIcon = {
            if (query.isNotEmpty()) {
                IconButton(onClick = { onQueryChange("") }) {
                    Icon(Icons.Default.Close, contentDescription = strings.searchClear)
                }
            }
        },
        singleLine = true,
        shape = RoundedCornerShape(12.dp),
        modifier = modifier.fillMaxWidth(),
    )
}

@Composable
private fun EmployeeGrid(
    items: List<GridItemData>,
    listState: LazyListState,
    strings: I18n,
    onEmployeeClick: (EmployeeAttendanceStatus) -> Unit,
    columns: Int = 4,
    modifier: Modifier = Modifier,
) {
    LazyColumn(
        state = listState,
        modifier = modifier.padding(horizontal = 16.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp),
        contentPadding = androidx.compose.foundation.layout.PaddingValues(vertical = 12.dp),
    ) {
        items(items.size) { i ->
            val item = items[i]
            if (item.rowItems == null) {
                // Letter header
                Text(
                    item.letter.toString(),
                    style = MaterialTheme.typography.headlineSmall,
                    color = MaterialTheme.colorScheme.primary,
                    fontWeight = FontWeight.Bold,
                )
            } else {
                // Row of employee cards
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                ) {
                    item.rowItems.forEach { emp ->
                        Box(modifier = Modifier.weight(1f)) {
                            EmployeeCard(emp, strings, onClick = { onEmployeeClick(emp) })
                        }
                    }
                    repeat(columns - item.rowItems.size) {
                        Spacer(modifier = Modifier.weight(1f))
                    }
                }
            }
        }
    }
}

data class GridItemData(val letter: Char, val rowItems: List<EmployeeAttendanceStatus>?)

@Composable
private fun EmployeeCard(
    emp: EmployeeAttendanceStatus,
    strings: I18n,
    onClick: () -> Unit,
) {
    val present = emp.isSignedIn
    Box(
        modifier = Modifier
            .fillMaxWidth()
            .height(120.dp)
            .clip(RoundedCornerShape(12.dp))
            .background(
                if (present) MaterialTheme.colorScheme.primary.copy(alpha = 0.1f)
                else MaterialTheme.colorScheme.surface,
            )
            .border(
                width = 2.dp,
                color = if (present) MaterialTheme.colorScheme.primary
                else MaterialTheme.colorScheme.outline,
                shape = RoundedCornerShape(12.dp),
            )
            .clickable { onClick() }
            .padding(12.dp),
    ) {
        Box(
            Modifier
                .size(12.dp)
                .clip(CircleShape)
                .background(
                    if (present) MaterialTheme.colorScheme.primary else Color.Gray,
                )
                .align(Alignment.TopEnd),
        )
        Column(
            Modifier.align(Alignment.Center),
            horizontalAlignment = Alignment.CenterHorizontally,
        ) {
            Text(
                emp.displayName,
                style = MaterialTheme.typography.titleMedium,
                fontWeight = FontWeight.SemiBold,
                color = MaterialTheme.colorScheme.onSurface,
            )
            if (present && emp.signedInAt != null) {
                val time = formatTime(emp.signedInAt)
                Text(
                    strings.presentSince(time),
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.primary,
                )
            }
        }
    }
}

@Composable
private fun AlphabetSidebar(
    available: Set<Char>,
    onLetterClick: (Char) -> Unit,
) {
    Column(
        modifier = Modifier
            .width(48.dp)
            .verticalScroll(rememberScrollState())
            .padding(vertical = 8.dp, horizontal = 2.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.spacedBy(2.dp),
    ) {
        ('A'..'Z').forEach { letter ->
            val enabled = letter in available
            // 44dp minimum tap area per WCAG / Material touch target guidance.
            Box(
                modifier = Modifier
                    .size(width = 44.dp, height = 44.dp)
                    .clip(RoundedCornerShape(8.dp))
                    .then(
                        if (enabled) Modifier.clickable { onLetterClick(letter) }
                        else Modifier,
                    ),
                contentAlignment = Alignment.Center,
            ) {
                Text(
                    letter.toString(),
                    color = if (enabled) MaterialTheme.colorScheme.primary
                    else MaterialTheme.colorScheme.onSurface.copy(alpha = 0.3f),
                    fontWeight = FontWeight.Bold,
                    style = MaterialTheme.typography.labelLarge,
                )
            }
        }
    }
}

private data class ModalTarget(val employee: EmployeeAttendanceStatus)

private fun formatTime(iso: String): String = runCatching {
    OffsetDateTime.parse(iso)
        .atZoneSameInstant(ZoneId.systemDefault())
        .format(DateTimeFormatter.ofPattern("HH:mm"))
}.getOrDefault("--:--")

private fun parseHourMinute(iso: String): Pair<Int, Int>? = runCatching {
    val dt = OffsetDateTime.parse(iso).atZoneSameInstant(ZoneId.systemDefault())
    dt.hour to dt.minute
}.getOrNull()

@Composable
private fun <T> kotlinx.coroutines.flow.StateFlow<T>.collectAsStateCompat(): androidx.compose.runtime.State<T> =
    this.collectAsState()
