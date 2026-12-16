import { auth, db } from "./firebase.js";
import {
  createUserWithEmailAndPassword, signInWithEmailAndPassword,
  signOut, onAuthStateChanged, updateProfile
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import {
  collection, addDoc, getDocs, doc, updateDoc, query, orderBy,
  serverTimestamp, setDoc, getDoc
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

const $ = (id) => document.getElementById(id);
let currentUser = null;
let courses = [];
let assignments = [];
let registerMode = false;
let activeCourse = null;

const authView = $("authView");
const appView = $("appView");
const authForm = $("authForm");

function notify(message) {
  const toast = $("toast");
  toast.textContent = message;
  toast.classList.add("show");
  setTimeout(() => toast.classList.remove("show"), 2600);
}
function errorMessage(error) {
  const messages = {
    "auth/email-already-in-use": "This email is already registered.",
    "auth/invalid-email": "Please enter a valid email address.",
    "auth/weak-password": "Choose a password with at least 6 characters.",
    "auth/invalid-credential": "Email or password is incorrect.",
    "auth/network-request-failed": "Network error. Check your internet connection."
  };
  return messages[error.code] || error.message || "Something went wrong.";
}
function setAuthMode() {
  $("authTitle").textContent = registerMode ? "Create your account" : "Welcome back";
  $("authSubtitle").textContent = registerMode ? "Join your ITU learning community." : "Sign in to continue to your learning space.";
  $("nameField").classList.toggle("hidden", !registerMode);
  $("fullName").required = registerMode;
  $("authSubmit").textContent = registerMode ? "Create account" : "Sign in";
  $("switchText").textContent = registerMode ? "Already have an account?" : "New to ITU Learn?";
  $("switchMode").textContent = registerMode ? "Sign in" : "Create an account";
  $("authMessage").textContent = "";
}
$("switchMode").addEventListener("click", () => { registerMode = !registerMode; setAuthMode(); });

authForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  $("authSubmit").disabled = true;
  $("authMessage").textContent = "";
  try {
    const email = $("email").value.trim();
    const password = $("password").value;
    if (registerMode) {
      const name = $("fullName").value.trim();
      const result = await createUserWithEmailAndPassword(auth, email, password);
      await updateProfile(result.user, { displayName: name });
      await setDoc(doc(db, "users", result.user.uid), {
        uid: result.user.uid, name, email, createdAt: serverTimestamp()
      });
    } else {
      await signInWithEmailAndPassword(auth, email, password);
    }
  } catch (error) {
    $("authMessage").textContent = errorMessage(error);
  } finally {
    $("authSubmit").disabled = false;
  }
});

$("logoutBtn").addEventListener("click", () => signOut(auth));
onAuthStateChanged(auth, async (user) => {
  currentUser = user;
  authView.classList.toggle("hidden", !!user);
  appView.classList.toggle("hidden", !user);
  if (user) {
    const displayName = user.displayName || user.email.split("@")[0];
    $("userName").textContent = displayName;
    $("welcomeTitle").textContent = `Welcome, ${displayName.split(" ")[0]}`;
    $("userAvatar").textContent = displayName.charAt(0).toUpperCase();
    $("todayDate").textContent = new Intl.DateTimeFormat("en", { weekday:"short", month:"short", day:"numeric", year:"numeric" }).format(new Date());
    await loadData();
  }
});

async function loadData() {
  try {
    const courseSnap = await getDocs(query(collection(db, "courses"), orderBy("createdAt", "desc")));
    courses = courseSnap.docs.map(d => ({ id:d.id, ...d.data() }));
    const assignmentSnap = await getDocs(query(collection(db, "assignments"), orderBy("createdAt", "desc")));
    assignments = assignmentSnap.docs.map(d => ({ id:d.id, ...d.data() }));
    renderAll();
  } catch (error) {
    console.error(error);
    notify("Could not load data. Check Firestore rules and setup.");
  }
}
function renderAll() {
  $("courseCount").textContent = courses.length;
  $("assignmentCount").textContent = assignments.length;
  $("completedCount").textContent = assignments.filter(a => a.completed).length;
  $("dashboardCourses").innerHTML = courses.slice(0,3).map(courseCard).join("") || empty("No courses yet. Add your first course.");
  $("coursesGrid").innerHTML = courses.map(courseCard).join("") || empty("No courses available. Add a course to get started.");
  $("dashboardAssignments").innerHTML = assignments.filter(a => !a.completed).slice(0,4).map(assignmentRow).join("") || empty("You are all caught up. No pending assignments.");
  renderAssignments();
  populateCourseSelect();
}
function empty(message) { return `<div class="empty-state">${escapeHtml(message)}</div>`; }
function escapeHtml(value="") {
  return String(value).replace(/[&<>"']/g, char => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" }[char]));
}
function courseCard(course) {
  return `<article class="course-card">
    <div class="course-art"><span>${escapeHtml((course.code || "ITU").slice(0,5))}</span><span>✦</span></div>
    <div class="course-code">${escapeHtml(course.code || "")}</div>
    <h3>${escapeHtml(course.name || "Untitled course")}</h3>
    <p>${escapeHtml(course.description || "")}</p>
    <div class="course-meta"><span>${escapeHtml(course.instructor || "Instructor not set")}</span><button class="card-link" data-course="${course.id}">View course ↗</button></div>
  </article>`;
}
function assignmentRow(item) {
  const course = courses.find(c => c.id === item.courseId);
  const date = item.deadline ? new Date(`${item.deadline}T00:00:00`).toLocaleDateString() : "No deadline";
  return `<article class="assignment-item">
    <div class="assignment-icon">▣</div>
    <div class="assignment-info"><strong>${escapeHtml(item.title)}</strong><span>${escapeHtml(course?.name || "Course")} · ${escapeHtml(item.description || "")}</span></div>
    <span class="deadline">${escapeHtml(date)}</span>
    <span class="status ${item.completed ? "done" : ""}">${item.completed ? "Completed" : "Pending"}</span>
    ${item.completed ? "" : `<button class="complete-btn" data-complete="${item.id}">Mark done</button>`}
  </article>`;
}
function renderAssignments() {
  const filter = $("assignmentFilter").value;
  const filtered = assignments.filter(a => filter === "all" || (filter === "completed" ? a.completed : !a.completed));
  $("assignmentsList").innerHTML = filtered.map(assignmentRow).join("") || empty("No assignments match this filter.");
}
function populateCourseSelect() {
  $("assignmentCourse").innerHTML = courses.map(c => `<option value="${c.id}">${escapeHtml(c.code)} · ${escapeHtml(c.name)}</option>`).join("");
  $("addAssignmentBtn").disabled = courses.length === 0;
}
function showPage(page) {
  document.querySelectorAll(".page").forEach(p => p.classList.add("hidden"));
  $(`${page}Page`).classList.remove("hidden");
  document.querySelectorAll(".nav-link[data-page]").forEach(b => b.classList.toggle("active", b.dataset.page === page));
  $("pageName").textContent = page === "courseDetail" ? "Course details" : page.charAt(0).toUpperCase() + page.slice(1);
  $("sidebar").classList.remove("open");
}
document.querySelectorAll(".nav-link[data-page]").forEach(button => button.addEventListener("click", () => showPage(button.dataset.page)));
document.querySelectorAll("[data-go]").forEach(button => button.addEventListener("click", () => showPage(button.dataset.go)));
$("menuToggle").addEventListener("click", () => $("sidebar").classList.toggle("open"));
$("assignmentFilter").addEventListener("change", renderAssignments);

$("addCourseBtn").addEventListener("click", () => $("courseDialog").showModal());
$("addAssignmentBtn").addEventListener("click", () => {
  if (!courses.length) return notify("Add a course before creating an assignment.");
  populateCourseSelect();
  $("assignmentDialog").showModal();
});
document.querySelectorAll("[data-close]").forEach(button => button.addEventListener("click", () => $(button.dataset.close).close()));

$("courseForm").addEventListener("submit", async (event) => {
  event.preventDefault();
  try {
    await addDoc(collection(db, "courses"), {
      name: $("courseName").value.trim(), code: $("courseCode").value.trim().toUpperCase(),
      instructor: $("instructorName").value.trim(), description: $("courseDescription").value.trim(),
      createdBy: currentUser.uid, createdAt: serverTimestamp()
    });
    $("courseForm").reset(); $("courseDialog").close(); await loadData(); notify("Course added successfully.");
  } catch (error) { notify(errorMessage(error)); }
});
$("assignmentForm").addEventListener("submit", async (event) => {
  event.preventDefault();
  try {
    await addDoc(collection(db, "assignments"), {
      title: $("assignmentTitle").value.trim(), courseId: $("assignmentCourse").value,
      description: $("assignmentDescription").value.trim(), deadline: $("assignmentDeadline").value,
      completed: false, createdBy: currentUser.uid, createdAt: serverTimestamp()
    });
    $("assignmentForm").reset(); $("assignmentDialog").close(); await loadData(); notify("Assignment created successfully.");
  } catch (error) { notify(errorMessage(error)); }
});
document.addEventListener("click", async (event) => {
  const completeId = event.target.dataset.complete;
  if (completeId) {
    try {
      await updateDoc(doc(db, "assignments", completeId), { completed: true, completedBy: currentUser.uid });
      await loadData(); notify("Assignment marked as completed.");
    } catch (error) { notify(errorMessage(error)); }
  }
  const courseId = event.target.dataset.course;
  if (courseId) openCourse(courseId);
});
function openCourse(id) {
  const course = courses.find(c => c.id === id);
  if (!course) return;
  activeCourse = course;
  const courseAssignments = assignments.filter(a => a.courseId === id);
  $("courseDetail").innerHTML = `<div class="detail-hero"><div class="eyebrow">COURSE DETAILS · ${escapeHtml(course.code)}</div><h1>${escapeHtml(course.name)}</h1><p>${escapeHtml(course.description)}</p><div class="detail-info"><span>Instructor: ${escapeHtml(course.instructor)}</span><span>${courseAssignments.length} assignments</span></div></div><div class="section-heading"><div><h2>Course assignments</h2><p class="muted">Assignments associated with this course.</p></div></div><div class="assignment-list">${courseAssignments.map(assignmentRow).join("") || empty("No assignments have been added to this course.")}</div>`;
  showPage("courseDetail");
}
$("backCourses").addEventListener("click", () => showPage("courses"));
