const STORAGE_KEY = 'btechHubData_v2';

let state = loadState();

function defaultState() {
  return {
    exams: [],
    attendance: [],
    gpaItems: [],
    tasks: [],
    notes: []
  };
}

function loadState() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return saved ? { ...defaultState(), ...saved } : defaultState();
  } catch {
    return defaultState();
  }
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function escapeHtml(text = '') {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

/* ---------------- EXAM COUNTDOWN ---------------- */
function addExam() {
  const name = document.getElementById('examName').value.trim();
  const date = document.getElementById('examDate').value;
  if (!name || !date) return;
  state.exams.push({ name, date });
  document.getElementById('examName').value = '';
  document.getElementById('examDate').value = '';
  saveState();
  renderExams();
}

function deleteExam(i) {
  state.exams.splice(i, 1);
  saveState();
  renderExams();
}

function renderExams() {
  const el = document.getElementById('examList');
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  el.innerHTML = state.exams.map((exam, i) => {
    const target = new Date(exam.date + 'T00:00:00');
    const diffDays = Math.ceil((target - today) / (1000 * 60 * 60 * 24));
    const status =
      diffDays > 1 ? `${diffDays} days left` :
      diffDays === 1 ? 'Tomorrow' :
      diffDays === 0 ? 'Today!' : 'Completed';
    const cls = diffDays >= 0 && diffDays <= 7 ? 'danger' : 'safe';

    return `
      <div class="item-row">
        <div>
          <strong>${escapeHtml(exam.name)}</strong>
          <span class="meta">Date: ${escapeHtml(exam.date)} • <span class="${cls}">${status}</span></span>
        </div>
        <button class="btn-del" onclick="deleteExam(${i})">✕</button>
      </div>
    `;
  }).join('');
}

/* ---------------- ATTENDANCE + BUNK CALC ---------------- */
function addSubject() {
  const input = document.getElementById('subjectName');
  const name = input.value.trim();
  if (!name) return;
  state.attendance.push({ name, attended: 0, total: 0 });
  input.value = '';
  saveState();
  renderAttendance();
}

function markAttendance(i, present) {
  state.attendance[i].total += 1;
  if (present) state.attendance[i].attended += 1;
  saveState();
  renderAttendance();
}

function deleteSubject(i) {
  state.attendance.splice(i, 1);
  saveState();
  renderAttendance();
}

function getBunkAdvice(attended, total) {
  if (total === 0) return 'Add classes to calculate 75% buffer';
  const pct = (attended / total) * 100;
  if (pct >= 75) {
    const canBunk = Math.floor((attended / 0.75) - total);
    return canBunk > 0 ? `Safe: Can bunk ${canBunk} more class(es)` : 'Safe: Do not bunk next class';
  }
  const needAttend = Math.ceil((0.75 * total - attended) / 0.25);
  return `Shortage: Attend ${needAttend} more class(es) for 75%`;
}

function renderAttendance() {
  const el = document.getElementById('subjectList');
  el.innerHTML = state.attendance.map((sub, i) => {
    const pct = sub.total === 0 ? 0 : (sub.attended / sub.total) * 100;
    const cls = pct >= 75 || sub.total === 0 ? 'safe' : 'danger';
    const advice = getBunkAdvice(sub.attended, sub.total);

    return `
      <div class="item-row">
        <div>
          <strong>${escapeHtml(sub.name)}</strong> — ${sub.attended}/${sub.total}
          (<span class="${cls}">${pct.toFixed(1)}%</span>)
          <span class="meta ${cls}">${advice}</span>
        </div>
        <div class="actions">
          <button class="btn-present" onclick="markAttendance(${i}, true)">+P</button>
          <button class="btn-absent" onclick="markAttendance(${i}, false)">+A</button>
          <button class="btn-del" onclick="deleteSubject(${i})">✕</button>
        </div>
      </div>
    `;
  }).join('');
}

/* ---------------- SGPA SIMULATOR ---------------- */
function addGpaRow() {
  const sub = document.getElementById('gpaSub').value.trim() || 'Subject';
  const credits = parseFloat(document.getElementById('gpaCredits').value);
  const grade = parseFloat(document.getElementById('gpaGrade').value);
  if (!credits || credits <= 0) return;
  state.gpaItems.push({ sub, credits, grade });
  document.getElementById('gpaSub').value = '';
  document.getElementById('gpaCredits').value = '';
  saveState();
  renderGpa();
}

function deleteGpa(i) {
  state.gpaItems.splice(i, 1);
  saveState();
  renderGpa();
}

function renderGpa() {
  const el = document.getElementById('gpaList');
  let totalCredits = 0;
  let totalPoints = 0;

  el.innerHTML = state.gpaItems.map((item, i) => {
    totalCredits += item.credits;
    totalPoints += item.credits * item.grade;
    return `
      <div class="item-row">
        <span><strong>${escapeHtml(item.sub)}</strong> • Credits: ${item.credits} • Grade Pt: ${item.grade}</span>
        <button class="btn-del" onclick="deleteGpa(${i})">✕</button>
      </div>
    `;
  }).join('');

  const sgpa = totalCredits === 0 ? 0 : (totalPoints / totalCredits).toFixed(2);
  document.getElementById('sgpaResult').textContent = sgpa;
}

/* ---------------- ASSIGNMENTS & LAB FILES ---------------- */
function addTask() {
  const sub = document.getElementById('taskSub').value.trim() || 'General';
  const title = document.getElementById('taskTitle').value.trim();
  const due = document.getElementById('taskDue').value;
  if (!title) return;
  state.tasks.push({ sub, title, due, done: false });
  document.getElementById('taskTitle').value = '';
  document.getElementById('taskDue').value = '';
  saveState();
  renderTasks();
}

function toggleTask(i) {
  state.tasks[i].done = !state.tasks[i].done;
  saveState();
  renderTasks();
}

function deleteTask(i) {
  state.tasks.splice(i, 1);
  saveState();
  renderTasks();
}

function renderTasks() {
  const el = document.getElementById('taskList');
  el.innerHTML = state.tasks.map((t, i) => `
    <div class="item-row">
      <div>
        <strong class="${t.done ? 'done-text' : ''}">[${escapeHtml(t.sub)}] ${escapeHtml(t.title)}</strong>
        <span class="meta">Due: ${t.due ? escapeHtml(t.due) : 'No deadline'}</span>
      </div>
      <div class="actions">
        <button class="btn-done" onclick="toggleTask(${i})">${t.done ? 'Undo' : 'Done'}</button>
        <button class="btn-del" onclick="deleteTask(${i})">✕</button>
      </div>
    </div>
  `).join('');
}

/* ---------------- NOTES & LINKS VAULT ---------------- */
function addNote() {
  const sub = document.getElementById('noteSub').value.trim() || 'General';
  const title = document.getElementById('noteTitle').value.trim();
  const url = document.getElementById('noteUrl').value.trim();
  if (!title || !url) return;
  if (!/^https?:\/\//i.test(url)) {
    alert('Please enter a valid http:// or https:// link');
    return;
  }
  state.notes.push({ sub, title, url });
  document.getElementById('noteTitle').value = '';
  document.getElementById('noteUrl').value = '';
  saveState();
  renderNotes();
}

function deleteNote(i) {
  state.notes.splice(i, 1);
  saveState();
  renderNotes();
}

function renderNotes() {
  const el = document.getElementById('noteList');
  el.innerHTML = state.notes.map((n, i) => `
    <div class="item-row">
      <div>
        <strong>[${escapeHtml(n.sub)}] ${escapeHtml(n.title)}</strong>
        <span class="meta"><a class="link-btn" href="${escapeHtml(n.url)}" target="_blank" rel="noopener">Open Link ↗</a></span>
      </div>
      <button class="btn-del" onclick="deleteNote(${i})">✕</button>
    </div>
  `).join('');
}

/* ---------------- JSON BACKUP & RESTORE ---------------- */
function exportBackup() {
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'btech-hub-backup.json';
  a.click();
  URL.revokeObjectURL(url);
}

function importBackup(event) {
  const file = event.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const parsed = JSON.parse(reader.result);
      state = { ...defaultState(), ...parsed };
      saveState();
      renderAll();
      alert('Backup imported successfully!');
    } catch {
      alert('Invalid JSON backup file.');
    }
  };
  reader.readAsText(file);
  event.target.value = '';
}

function renderAll() {
  renderExams();
  renderAttendance();
  renderGpa();
  renderTasks();
  renderNotes();
}

renderAll();
(() => {
  const welcomeScreen = document.getElementById("welcome-screen");
  const enterHubBtn = document.getElementById("enter-hub-btn");
  const studentNameInput = document.getElementById("student-name");
  const welcomeLabel = document.getElementById("welcome-user-label");

  const savedName = localStorage.getItem("btech_hub_name");
  if (savedName) {
    if (studentNameInput) studentNameInput.value = savedName;
    if (welcomeLabel) welcomeLabel.textContent = savedName;
  }

  studentNameInput?.addEventListener("input", () => {
    const val = studentNameInput.value.trim();
    if (welcomeLabel) welcomeLabel.textContent = val || "Yogesh";
  });

  enterHubBtn?.addEventListener("click", () => {
    const name = studentNameInput?.value.trim();
    if (name) {
      localStorage.setItem("btech_hub_name", name);
    }
    welcomeScreen?.classList.add("hidden");
  });
})();
