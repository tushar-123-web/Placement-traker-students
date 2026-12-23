const form = document.querySelector("#add-student form");
const nameInput = document.getElementById("f-name");
const courseInput = document.getElementById("f-course");
const companyInput = document.getElementById("f-company");
const modal = document.getElementById("add-student");
const formError = document.querySelector(".form-error");
const toast = document.querySelector(".toast");
let toastTimer;
let editId = null;
let visible = [];

function setTitle(title, button) {
    document.getElementById("modal-title").textContent = title;
    form.querySelector("[type=submit]").textContent = button;
}

function openModal() {
    if (!modal.open) modal.showModal();
    nameInput.focus();
}

function showToast(message) {
    toast.textContent = message;
    toast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove("show"), 2500);
}

document.querySelectorAll('a[href="#add-student"]').forEach(link => {
    link.addEventListener("click", e => {
        e.preventDefault();
        openModal();
    });
});

modal.querySelector(".modal-close").addEventListener("click", () => modal.close());

// Box ke bahar click karne par band
modal.addEventListener("mousedown", e => {
    if (e.target !== modal) return;
    const r = modal.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) modal.close();
});

modal.addEventListener("close", () => {
    if (editId) form.reset();
    editId = null;
    setTitle("Add Placement Record", "+ Add Record");
    formError.textContent = "";
});
form.addEventListener("reset", () => { formError.textContent = ""; });

const searchInput = document.querySelector(".search input");
const statusFilter = document.querySelectorAll(".filters select")[0];
const companyFilter = document.querySelectorAll(".filters select")[1];
const tableBody = document.querySelector("tbody");
const tableEmpty = document.querySelector(".table-empty");
const recordsCount = document.querySelector(".records-count");

// Local Storage
let students = JSON.parse(localStorage.getItem("placementStudents")) || [];

function saveData() {
    localStorage.setItem("placementStudents", JSON.stringify(students));
}

form.addEventListener("submit", function(e) {
    e.preventDefault();
    const name = nameInput.value.trim();
    const course = courseInput.value.trim();
    const company = companyInput.value.trim();
    const status = form.elements.status.value;

    if (!name || !course || !company) {
        formError.textContent = "Please fill all student details.";
        return;
    }

    const student = {
        id: editId || Date.now(),
        package: document.getElementById("f-package").value,
        name: name,
        course: course,
        company: company,
        status: status,
        date: new Date().toLocaleString()
    };

    const wasEdit = Boolean(editId);
    if (wasEdit) students = students.map(s => s.id === editId ? student : s);
    else students.push(student);

    saveData();
    form.reset();
    renderStudents();
    modal.close();
    showToast(wasEdit ? "✅ Record updated" : "✅ Student record added");
});

function renderStudents() {
    const searchValue = searchInput.value.toLowerCase();
    const selectedStatus = statusFilter.value;
    const selectedCompany = companyFilter.value;

    tableBody.innerHTML = "";

    const filteredStudents = students.filter(student => {
        const matchSearch =
            student.name.toLowerCase().includes(searchValue) ||
            student.company.toLowerCase().includes(searchValue);
        const matchStatus =
            selectedStatus === "All Statuses" || student.status === selectedStatus;
        const matchCompany =
            selectedCompany === "All Companies" || student.company === selectedCompany;
        return matchSearch && matchStatus && matchCompany;
    });

    const order = document.getElementById("sort").value;
    filteredStudents.sort((a, b) =>
        order === "name" ? a.name.localeCompare(b.name) :
        order === "package" ? (b.package || 0) - (a.package || 0) :
        b.id - a.id);
    visible = filteredStudents;
    document.getElementById("sample").hidden = students.length > 0;

    // Empty Message
    tableEmpty.style.display = filteredStudents.length === 0 ? "block" : "none";
    recordsCount.textContent = `${filteredStudents.length} records shown`;

    // Create Table Rows
    filteredStudents.forEach((student, index) => {
        const row = document.createElement("tr");
        const statusClass =
            student.status === "Selected" ? "green" :
            student.status === "Pending" ? "amber" : "red";

        row.innerHTML = `
            <td>${index + 1}</td>
            <td>${escapeHTML(student.name)}</td>
            <td>${escapeHTML(student.course)}</td>
            <td>${escapeHTML(student.company)}</td>
            <td>${student.package ? escapeHTML(student.package) + " LPA" : "-"}</td>
            <td><span class="pill ${statusClass}">${student.status}</span></td>
            <td>
                <button class="edit-btn" data-id="${student.id}" type="button">✏️ Edit</button>
                <button class="delete-btn" data-id="${student.id}" type="button">🗑️ Delete</button>
            </td>
        `;
        tableBody.appendChild(row);
    });

    updateDashboard();
    updateCompanyFilter();
}

function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[char]);
}

tableBody.addEventListener("click", function(e) {
    const id = Number(e.target.dataset.id);

    if (e.target.classList.contains("edit-btn")) {
        const s = students.find(x => x.id === id);
        openModal();
        editId = id;
        nameInput.value = s.name;
        courseInput.value = s.course;
        companyInput.value = s.company;
        document.getElementById("f-package").value = s.package || "";
        form.elements.status.value = s.status;
        setTitle("Edit Placement Record", "Save Changes");
    }

    if (e.target.classList.contains("delete-btn") &&
        confirm("Are you sure you want to delete this record?")) {
        students = students.filter(x => x.id !== id);
        saveData();
        renderStudents();
        showToast("🗑️ Record deleted");
    }
});

function updateDashboard() {
    const total = students.length;
    const selected = students.filter(s => s.status === "Selected").length;
    const pending = students.filter(s => s.status === "Pending").length;
    const rejected = students.filter(s => s.status === "Rejected").length;

    const statNumbers = document.querySelectorAll(".stat-num");
    statNumbers[0].textContent = total;
    statNumbers[1].textContent = selected;
    statNumbers[2].textContent = pending;
    statNumbers[3].textContent = rejected;

    // Calculate Percentage and Update Progress Bars
    const fills = document.querySelectorAll(".overview-row .fill");
    const pctLabels = document.querySelectorAll(".overview-row .pct");

    [selected, pending, rejected].forEach((count, index) => {
        const percent = total ? (count / total) * 100 : 0;
        fills[index].style.width = percent + "%";
        pctLabels[index].textContent = Math.round(percent) + "%";
    });

    updateActivity();
    updateChart();
}

function updateActivity() {
    const activityPanel = document.querySelectorAll(".cols .panel")[1];
    activityPanel.querySelector(".empty-state")?.remove();
    activityPanel.querySelector(".activity-list")?.remove();

    const recentStudents = [...students].slice(-5).reverse();

    if (recentStudents.length === 0) {
        const empty = document.createElement("div");
        empty.className = "empty-state";
        empty.textContent = "No placement activity available yet.";
        activityPanel.appendChild(empty);
        return;
    }

    const activityList = document.createElement("div");
    activityList.className = "activity-list";

    recentStudents.forEach(student => {
        const item = document.createElement("div");
        item.style.padding = "12px 0";
        item.style.borderBottom = "1px solid #eee";
        item.textContent = `${student.name} - ${student.company} (${student.status})`;
        activityList.appendChild(item);
    });

    activityPanel.appendChild(activityList);
}

function updateCompanyFilter() {
    const currentValue = companyFilter.value;
    const companies = [...new Set(students.map(student => student.company))];

    companyFilter.innerHTML = '<option value="All Companies">All Companies</option>';

    companies.forEach(company => {
        const option = document.createElement("option");
        option.value = company;
        option.textContent = company;
        companyFilter.appendChild(option);
    });

    companyFilter.value = companies.includes(currentValue) ? currentValue : "All Companies";
}

searchInput.addEventListener("input", renderStudents);
statusFilter.addEventListener("change", renderStudents);
companyFilter.addEventListener("change", renderStudents);

document.querySelector(".reset-btn:not(#export)").addEventListener("click", function() {
    searchInput.value = "";
    statusFilter.value = "All Statuses";
    companyFilter.value = "All Companies";
    renderStudents();
});

function updateChart() {
    const counts = {};
    students.filter(s => s.status === "Selected")
        .forEach(s => counts[s.company] = (counts[s.company] || 0) + 1);
    const list = Object.entries(counts).sort((a, b) => b[1] - a[1]);
    const max = list.length ? list[0][1] : 1;
    document.getElementById("chart").innerHTML = list.map(([name, n]) =>
        `<div class="bar-row"><span>${escapeHTML(name)}</span>
         <div class="track"><div class="bar" style="width:${n / max * 100}%"></div></div><b>${n}</b></div>`
    ).join("") || "No selections yet.";

    const top = students.filter(s => s.status === "Selected" && s.package)
        .sort((a, b) => b.package - a.package).slice(0, 3);
    document.getElementById("podium").innerHTML = top.map((s, i) =>
        `<div class="winner"><span>${["🥇", "🥈", "🥉"][i]}</span>
         <strong>${escapeHTML(s.package)} LPA</strong>
         <b>${escapeHTML(s.name)}</b><small>${escapeHTML(s.company)} (${escapeHTML(s.course)})</small></div>`
    ).join("") || "Selected student ka package add karo, yahan ranking dikhegi.";

    const pk = students.filter(s => s.status === "Selected" && s.package).map(s => Number(s.package));
    document.getElementById("pkg-summary").textContent = pk.length
        ? `Highest package: ${Math.max(...pk)} LPA | Average: ${(pk.reduce((a, b) => a + b) / pk.length).toFixed(1)} LPA`
        : "Package details will appear here";
}

document.getElementById("sort").addEventListener("change", renderStudents);

const report = document.getElementById("report");
const HEAD = ["S.No.", "Student Name", "Course", "Company", "Package (LPA)", "Status"];
const reportRows = () => visible.map((s, i) =>
    [i + 1, s.name, s.course, s.company, s.package ? Number(s.package) : "-", s.status]);

document.getElementById("export").addEventListener("click", () => {
    if (!visible.length) return showToast("No records to download");
    document.getElementById("report-info").textContent =
        `${visible.length} records. Search aur filter wali list hi download hogi.`;
    document.getElementById("sheet").innerHTML =
        `<table><thead><tr>${HEAD.map(t => `<th>${t}</th>`).join("")}</tr></thead><tbody>` +
        reportRows().map(r => `<tr>${r.map(v => `<td>${escapeHTML(v)}</td>`).join("")}</tr>`).join("") +
        "</tbody></table>";
    report.showModal();
});

document.getElementById("report-close").addEventListener("click", () => report.close());

document.getElementById("download").addEventListener("click", async () => {
    if (!window.ExcelJS) return showToast("Excel ke liye internet chahiye");
    const book = new ExcelJS.Workbook();
    const sheet = book.addWorksheet("Placements", { views: [{ state: "frozen", ySplit: 2 }] });
    const fill = color => ({ type: "pattern", pattern: "solid", fgColor: { argb: color } });

    sheet.mergeCells("A1:F1");
    sheet.getCell("A1").value = "Student Placement Report - " + new Date().toLocaleDateString("en-IN");
    sheet.getCell("A1").font = { size: 16, bold: true, color: { argb: "FF1D4ED8" } };
    sheet.addRow(HEAD);
    sheet.addRows(reportRows());
    [8, 26, 18, 20, 16, 14].forEach((w, i) => sheet.getColumn(i + 1).width = w);

    const colors = { Selected: "FFDCFCE7", Pending: "FFFEF3C7", Rejected: "FFFEE2E2" };
    sheet.eachRow((row, n) => {
        if (n === 1) return;
        row.eachCell(cell => {
            cell.border = { top: { style: "thin" }, bottom: { style: "thin" }, left: { style: "thin" }, right: { style: "thin" } };
            cell.alignment = { horizontal: "center" };
            if (n === 2) {
                cell.fill = fill("FF2563EB");
                cell.font = { bold: true, color: { argb: "FFFFFFFF" } };
            }
        });
        if (n > 2) row.getCell(6).fill = fill(colors[row.getCell(6).value]);
    });
    sheet.getColumn(5).numFmt = '0.0#';
    sheet.eachRow(row => { row.height = 22; row.alignment = { vertical: "middle", horizontal: "center" }; });
    sheet.pageSetup = { paperSize: 9, orientation: "landscape", fitToPage: true, fitToWidth: 1, fitToHeight: 0 };
    sheet.autoFilter = `A2:F${visible.length + 2}`;

    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([await book.xlsx.writeBuffer()]));
    link.download = "placement-report.xlsx";
    link.click();
    report.close();
    showToast("✅ Excel downloaded");
});

document.getElementById("sample").addEventListener("click", () => {
    students = [
        ["Sample Student 1", "BCA", "Wipro", "3.5", "Selected"],
        ["Sample Student 2", "MCA", "TCS", "7", "Selected"],
        ["Sample Student 3", "B.Tech", "TCS", "6.5", "Selected"],
        ["Sample Student 4", "BCA", "Infosys", "", "Pending"],
        ["Sample Student 5", "MCA", "Wipro", "", "Rejected"]
    ].map(([name, course, company, pack, status], i) =>
        ({ id: Date.now() + i, name, course, company, package: pack, status }));
    saveData();
    renderStudents();
});

const themeBtn = document.querySelector(".theme-btn");
function setTheme(dark) {
    document.body.classList.toggle("dark", dark);
    themeBtn.textContent = dark ? "☀️" : "🌙";
    localStorage.setItem("theme", dark ? "dark" : "light");
}
themeBtn.addEventListener("click", () => setTheme(!document.body.classList.contains("dark")));
setTheme(localStorage.getItem("theme") === "dark");

// Shortcut: N dabane se Add Student khulega (sirf login ke baad)
document.addEventListener("keydown", e => {
    if (document.body.classList.contains("locked")) return;
    if (e.key.toLowerCase() === "n" && !e.ctrlKey && !e.metaKey && !modal.open &&
        !/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) {
        e.preventDefault();
        openModal();
    }
});
document.querySelector(".help-fab").addEventListener("click", () => showToast("Press N to add a student"));

renderStudents();

if (location.hash === "#add-student") openModal();
