import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js";
import {
    getFirestore,
    collection,
    addDoc,
    getDocs,
    deleteDoc,
    doc,
    updateDoc
} from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";

const firebaseConfig = {
    apiKey: "AIzaSyDfJULLGV04iGyhhZN6HObNlc4X7u2n8v4",
    authDomain: "exam-ans.firebaseapp.com",
    projectId: "exam-ans",
    storageBucket: "exam-ans.firebasestorage.app",
    messagingSenderId: "354132019352",
    appId: "1:354132019352:web:87bcae32707704c446a8ed"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

const ui = {
    levelBadge: document.getElementById("levelBadge"),
    countBadge: document.getElementById("countBadge"),
    breadcrumbs: document.getElementById("breadcrumbs"),
    backBtn: document.getElementById("backBtn"),
    sectionTitle: document.getElementById("sectionTitle"),
    sectionSubtitle: document.getElementById("sectionSubtitle"),
    formArea: document.getElementById("formArea"),
    cardsArea: document.getElementById("cardsArea"),
    statusBox: document.getElementById("statusBox")
};

const state = {
    level: "subjects",
    subjectId: null,
    subjectName: "",
    unitId: null,
    unitName: "",
    editingQuestionId: null
};

window.goBack = function() {
    if (state.level === "questions") {
        state.level = "units";
        state.unitId = null;
        state.unitName = "";
        state.editingQuestionId = null;
        loadUnits();
        return;
    }

    if (state.level === "units") {
        state.level = "subjects";
        state.subjectId = null;
        state.subjectName = "";
        state.editingQuestionId = null;
        loadSubjects();
    }
};

window.refreshCurrentView = function() {
    if (state.level === "subjects") {
        loadSubjects();
    } else if (state.level === "units") {
        loadUnits();
    } else {
        loadQuestions();
    }
};

window.openSubject = function(id, name) {
    state.subjectId = id;
    state.subjectName = name;
    state.unitId = null;
    state.unitName = "";
    state.level = "units";
    state.editingQuestionId = null;
    loadUnits();
};

window.openUnit = function(id, name) {
    state.unitId = id;
    state.unitName = name;
    state.level = "questions";
    state.editingQuestionId = null;
    loadQuestions();
};

window.addSubject = async function() {
    const nameInput = document.getElementById("subjectName");
    const name = nameInput.value.trim();

    if (!name) {
        showStatus("Please enter a subject name.", "error");
        return;
    }

    await addDoc(collection(db, "subjects"), { name });
    nameInput.value = "";
    showStatus("Subject added successfully.", "success");
    loadSubjects();
};

window.deleteSubject = async function(subjectId) {
    const subjectDocRef = doc(db, "subjects", subjectId);
    const unitsSnap = await getDocs(collection(db, "subjects", subjectId, "units"));

    for (const unitDoc of unitsSnap.docs) {
        const questionsSnap = await getDocs(collection(db, "subjects", subjectId, "units", unitDoc.id, "questions"));
        for (const questionDoc of questionsSnap.docs) {
            await deleteDoc(questionDoc.ref);
        }
        await deleteDoc(unitDoc.ref);
    }

    await deleteDoc(subjectDocRef);
    showStatus("Subject deleted successfully.", "success");

    if (state.subjectId === subjectId) {
        state.subjectId = null;
        state.subjectName = "";
        state.level = "subjects";
    }

    loadSubjects();
};

window.addUnit = async function() {
    const nameInput = document.getElementById("unitName");
    const name = nameInput.value.trim();

    if (!name) {
        showStatus("Please enter a unit name.", "error");
        return;
    }

    if (!state.subjectId) {
        showStatus("Please select a subject first.", "error");
        return;
    }

    await addDoc(collection(db, "subjects", state.subjectId, "units"), { name });
    nameInput.value = "";
    showStatus("Unit added successfully.", "success");
    loadUnits();
};

window.deleteUnit = async function(unitId) {
    if (!state.subjectId) return;

    const questionsSnap = await getDocs(collection(db, "subjects", state.subjectId, "units", unitId, "questions"));

    for (const questionDoc of questionsSnap.docs) {
        await deleteDoc(questionDoc.ref);
    }

    await deleteDoc(doc(db, "subjects", state.subjectId, "units", unitId));
    showStatus("Unit deleted successfully.", "success");

    if (state.unitId === unitId) {
        state.unitId = null;
        state.unitName = "";
        state.level = "units";
    }

    loadUnits();
};

window.addQuestion = async function() {
    const q = document.getElementById("questionText").value.trim();
    const a = document.getElementById("answerText").value.trim();

    if (!q || !a) {
        alert("Fill all fields");
        return;
    }

    console.log("Subject:", state.subjectId);
    console.log("Unit:", state.unitId);

    await addDoc(
        collection(db, "subjects", state.subjectId, "units", state.unitId, "questions"), {
            question: q,
            answer: a
        }
    );

    loadQuestions();
};

window.startEditQuestion = function(questionId, encodedQuestion, encodedAnswer) {
    state.editingQuestionId = questionId;
    renderQuestionForm(decodeURIComponent(encodedQuestion), decodeURIComponent(encodedAnswer));
    showStatus("", "success");
};

window.updateQuestion = async function() {
    const questionInput = document.getElementById("questionText");
    const answerInput = document.getElementById("answerText");

    const question = questionInput.value.trim();
    const answer = answerInput.value.trim();

    if (!question || !answer) {
        showStatus("Both question and answer are required.", "error");
        return;
    }

    if (!state.subjectId || !state.unitId || !state.editingQuestionId) {
        showStatus("No question selected for editing.", "error");
        return;
    }

    await updateDoc(
        doc(db, "subjects", state.subjectId, "units", state.unitId, "questions", state.editingQuestionId), { question, answer }
    );

    state.editingQuestionId = null;
    showStatus("Question updated successfully.", "success");
    loadQuestions();
};

window.deleteQuestion = async function(questionId) {
    if (!state.subjectId || !state.unitId) return;

    await deleteDoc(doc(db, "subjects", state.subjectId, "units", state.unitId, "questions", questionId));
    showStatus("Question deleted successfully.", "success");
    loadQuestions();
};

function escapeHtml(text) {
    return String(text)
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;")
        .replaceAll("'", "&#39;");
}

function showStatus(message, type) {
    if (!message) {
        ui.statusBox.className = "status";
        ui.statusBox.textContent = "";
        return;
    }

    ui.statusBox.textContent = message;
    ui.statusBox.className = `status show ${type}`;
}

function setHeader(level, title, subtitle, count) {
    ui.levelBadge.textContent = level;
    ui.sectionTitle.textContent = title;
    ui.sectionSubtitle.textContent = subtitle;
    ui.countBadge.textContent = `${count} item${count === 1 ? "" : "s"}`;

    if (state.level === "subjects") {
        ui.breadcrumbs.innerHTML = `<span>Home</span><span>Subjects</span>`;
        ui.backBtn.style.display = "none";
    } else if (state.level === "units") {
        ui.breadcrumbs.innerHTML = `<span>Home</span><span>Subjects</span><span>${escapeHtml(state.subjectName)}</span>`;
        ui.backBtn.style.display = "inline-flex";
    } else {
        ui.breadcrumbs.innerHTML = `<span>Home</span><span>Subjects</span><span>${escapeHtml(state.subjectName)}</span><span>${escapeHtml(state.unitName)}</span>`;
        ui.backBtn.style.display = "inline-flex";
    }
}

function renderSubjectForm() {
    ui.formArea.innerHTML = `
        <div class="form-card">
            <div class="qa-content">
                <div>
                    <div class="qa-label">Add Subject</div>
                    <input id="subjectName" class="input" type="text" placeholder="Enter subject name">
                </div>
                <div class="form-actions">
                    <button class="btn btn-primary" onclick="addSubject()">Add Subject</button>
                </div>
            </div>
        </div>
    `;
}

function renderUnitForm() {
    ui.formArea.innerHTML = `
        <div class="form-card">
            <div class="qa-content">
                <div>
                    <div class="qa-label">Add Unit</div>
                    <input id="unitName" class="input" type="text" placeholder="Enter unit name">
                </div>
                <div class="form-actions">
                    <button class="btn btn-primary" onclick="addUnit()">Add Unit</button>
                </div>
            </div>
        </div>
    `;
}

function renderQuestionForm(question = "", answer = "") {
    const isEdit = Boolean(state.editingQuestionId);

    ui.formArea.innerHTML = `
        <div class="form-card">
            <div class="qa-content">
                <div>
                    <div class="qa-label">${isEdit ? "Edit Question" : "Add Question"}</div>
                    <textarea id="questionText" class="textarea" placeholder="Enter question here">${escapeHtml(question)}</textarea>
                </div>
                <div>
                    <div class="qa-label">Answer</div>
                    <textarea id="answerText" class="textarea" placeholder="Enter answer here">${escapeHtml(answer)}</textarea>
                </div>
                <div class="form-actions">
                    <button class="btn btn-primary" onclick="${isEdit ? "updateQuestion()" : "addQuestion()"}">${isEdit ? "Update Question" : "Add Question"}</button>
                    ${isEdit ? `<button class="btn btn-secondary" onclick="cancelEdit()">Cancel</button>` : ""}
                </div>
            </div>
        </div>
    `;
}

window.cancelEdit = function () {
    state.editingQuestionId = null;
    loadQuestions();
};

async function loadSubjects() {
    state.level = "subjects";
    state.editingQuestionId = null;

    const snapshot = await getDocs(collection(db, "subjects"));
    const items = snapshot.docs.map(docSnap => ({
        id: docSnap.id,
        ...docSnap.data()
    })).sort((a, b) => a.name.localeCompare(b.name));

    setHeader(
        "Subjects",
        "All Subjects",
        "Add, open, or delete subjects from this screen.",
        items.length
    );

    renderSubjectForm();

    if (!items.length) {
        ui.cardsArea.innerHTML = `
            <div class="empty" style="grid-column: 1 / -1;">
                <h3>No subjects yet</h3>
                <p>Add your first subject to start building the Q&A structure.</p>
            </div>
        `;
        return;
    }

    ui.cardsArea.innerHTML = items.map(subject => `
        <div class="card">
            <div>
                <h3 class="card-title">${escapeHtml(subject.name)}</h3>
                <p class="card-text">Click open to view units under this subject.</p>
            </div>
            <div class="card-actions">
                <button class="card-link" onclick="openSubject('${subject.id}', '${encodeURIComponent(subject.name)}')">Open</button>
                <button class="btn btn-danger" onclick="deleteSubject('${subject.id}')">Delete</button>
            </div>
        </div>
    `).join("");
}

async function loadUnits() {
    state.level = "units";
    state.editingQuestionId = null;

    const snapshot = await getDocs(collection(db, "subjects", state.subjectId, "units"));
    const items = snapshot.docs.map(docSnap => ({
        id: docSnap.id,
        ...docSnap.data()
    })).sort((a, b) => a.name.localeCompare(b.name));

    setHeader(
        "Units",
        `Units in ${state.subjectName}`,
        "Manage units inside the selected subject.",
        items.length
    );

    renderUnitForm();

    if (!items.length) {
        ui.cardsArea.innerHTML = `
            <div class="empty" style="grid-column: 1 / -1;">
                <h3>No units yet</h3>
                <p>Add a unit to organize questions for this subject.</p>
            </div>
        `;
        return;
    }

    ui.cardsArea.innerHTML = items.map(unit => `
        <div class="card">
            <div>
                <h3 class="card-title">${escapeHtml(unit.name)}</h3>
                <p class="card-text">Open this unit to manage questions and answers.</p>
            </div>
            <div class="card-actions">
                <button class="card-link" onclick="openUnit('${unit.id}', '${encodeURIComponent(unit.name)}')">Open</button>
                <button class="btn btn-danger" onclick="deleteUnit('${unit.id}')">Delete</button>
            </div>
        </div>
    `).join("");
}

async function loadQuestions() {
    state.level = "questions";

    const snapshot = await getDocs(collection(db, "subjects", state.subjectId, "units", state.unitId, "questions"));
    const items = snapshot.docs.map(docSnap => ({
        id: docSnap.id,
        ...docSnap.data()
    }));

    setHeader(
        "Questions",
        `Q&A in ${state.unitName}`,
        "Add, edit, and delete questions and answers.",
        items.length
    );

    if (state.editingQuestionId) {
        const selected = items.find(item => item.id === state.editingQuestionId);
        renderQuestionForm(selected ? selected.question : "", selected ? selected.answer : "");
    } else {
        renderQuestionForm();
    }

    if (!items.length) {
        ui.cardsArea.innerHTML = `
            <div class="empty" style="grid-column: 1 / -1;">
                <h3>No questions yet</h3>
                <p>Add the first question and answer for this unit.</p>
            </div>
        `;
        return;
    }

    ui.cardsArea.innerHTML = items.map(q => `
        <div class="card">
            <div>
                <h3 class="card-title">${escapeHtml(q.question)}</h3>
                <div id="ans-${q.id}" class="card-text answer-box hidden">
    ${escapeHtml(q.answer)}
</div>
            </div>
           <div class="card-actions">
<button class="btn-view" onclick="openModal('${encodeURIComponent(q.question)}','${encodeURIComponent(q.answer)}')">View</button>
    <button class="btn btn-success" onclick="startEditQuestion('${q.id}', '${encodeURIComponent(q.question)}', '${encodeURIComponent(q.answer)}')">Edit</button>
    <button class="btn btn-danger" onclick="deleteQuestion('${q.id}')">Delete</button>
</div>
        </div>
    `).join("");
}
window.toggleAnswer = function(id) {
    const el = document.getElementById("ans-" + id);

    if (el.classList.contains("hidden")) {
        el.classList.remove("hidden");
    } else {
        el.classList.add("hidden");
    }
}
window.openModal = function(q, a) {
    document.getElementById("answerModal").classList.remove("hidden");

    document.getElementById("modalQuestion").innerText = decodeURIComponent(q);
    document.getElementById("modalAnswer").innerText = decodeURIComponent(a);
}

window.closeModal = function() {
    document.getElementById("answerModal").classList.add("hidden");
}

function formatAnswer(text){
  return text
    // Main headings (ALL CAPS lines)
    .replace(/^(.*[A-Z]{3,}.*)$/gm, '<h2>$1</h2>')

    // Section headings
    .replace(/(Definition:)/g, '<b>Definition:</b>')
    .replace(/(Detailed Explanation:)/g, '<b>Detailed Explanation:</b>')
    .replace(/(Key Points:)/g, '<b>Key Points:</b>')
    .replace(/(Advantages:)/g, '<b>Advantages:</b>')
    .replace(/(Disadvantages:)/g, '<b>Disadvantages:</b>')
    .replace(/(Example:)/g, '<b>Example:</b>')

    // Line breaks
    .replace(/\n/g, '<br>');
}
loadSubjects();