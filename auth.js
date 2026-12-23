/* ========== ADMIN LOGIN ========== */
(() => {
    const $ = id => document.getElementById(id);
    const auth = $("auth");
    const KEY = "placementAdmins";
    const SESSION = "placementAdmin";
    const DEMO = {
        Admin: { email: "admin@demo.com", pass: "admin123" },
        TPO: { email: "tpo@demo.com", pass: "tpo12345" }
    };
    let mode = "login"; // "login" | "signup" | "new"

    // Purane popup ki jagah full-page login
    auth.className = "login-screen";
    auth.setAttribute("aria-labelledby", "a-title");
    auth.innerHTML = `
      <div class="login-wrap">
        <div class="login-info">
          <div class="login-brand">
            <div class="login-logo">P</div>
            <div><b>Student Placement Tracker</b><span>Connect students to careers</span></div>
          </div>
          <h1>Track every student’s journey to the right job.</h1>
          <p>A simple platform for placement cells to manage student records, company selections and packages in one place.</p>
          <ul>
            <li>Live dashboard of selected, pending and rejected students</li>
            <li>Search, filter and download Excel reports</li>
            <li>Highest packages and company-wise selections</li>
          </ul>
        </div>

        <form class="login-card" novalidate>
          <h2 id="a-title"></h2>
          <p class="login-sub" id="a-sub"></p>

          <label for="a-user">Email</label>
          <input id="a-user" type="text" autocomplete="username" placeholder="you@college.edu">

          <label for="a-pass">Password</label>
          <input id="a-pass" type="password" placeholder="••••••••">

          <div id="a-again-field">
            <label for="a-again">Confirm password</label>
            <input id="a-again" type="password" autocomplete="new-password">
          </div>

          <p class="login-error" id="a-error" role="alert"></p>
          <button type="submit" class="login-btn"></button>

          <div id="a-demo">
            <small>Demo accounts (click to fill):</small>
            ${Object.keys(DEMO).map(r => `<button type="button" class="demo-chip" data-role="${r}">${r}</button>`).join("")}
          </div>

          <p class="login-switch"><span id="a-question"></span> <button type="button" id="a-switch"></button></p>
        </form>
      </div>`;

    const form = auth.querySelector("form");
    const user = $("a-user");
    const pass = $("a-pass");
    const again = $("a-again");
    const error = $("a-error");
    const submit = form.querySelector("[type=submit]");

    const getAdmins = () => JSON.parse(localStorage.getItem(KEY)) || [];
    const saveAdmins = list => localStorage.setItem(KEY, JSON.stringify(list));

    // Password seedha save nahi hota, uska hash save hota hai
    async function hash(text) {
        if (!crypto.subtle) return btoa(unescape(encodeURIComponent(text)));
        const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
        return [...new Uint8Array(bytes)].map(b => b.toString(16).padStart(2, "0")).join("");
    }

    // Demo accounts pehli baar apne aap ban jaate hain
    const demoReady = (async () => {
        for (const d of Object.values(DEMO)) {
            const hashed = await hash(d.pass);
            const list = getAdmins();
            if (!list.some(a => a.name === d.email)) saveAdmins([...list, { name: d.email, pass: hashed }]);
        }
    })();

    function show(newMode) {
        mode = newMode;
        form.reset();
        error.textContent = "";
        const text = {
            login: ["Welcome back", "Sign in to your account", "Sign in", "Don't have an account?", "Create one"],
            signup: ["Create account", "Register as a new admin", "Create account", "Already have an account?", "Sign in"],
            new: ["Add new admin", "Create login for another person", "Add admin", "", "Cancel"]
        }[mode];
        [$("a-title"), $("a-sub"), submit, $("a-question"), $("a-switch")]
            .forEach((el, i) => el.textContent = text[i]);
        $("a-again-field").hidden = mode === "login";
        $("a-demo").hidden = mode !== "login";
        pass.autocomplete = mode === "login" ? "current-password" : "new-password";
        if (!auth.open) auth.showModal();
        user.focus();
    }

    function unlock(name) {
        sessionStorage.setItem(SESSION, name);
        document.body.classList.remove("locked");
        const avatar = document.querySelector(".avatar");
        avatar.textContent = name[0].toUpperCase();
        avatar.title = name;
        if (auth.open) auth.close();
        window.scrollTo(0, 0);
    }

    function lock() {
        sessionStorage.removeItem(SESSION);
        document.body.classList.add("locked");
        document.querySelectorAll("dialog[open]").forEach(d => { if (d !== auth) d.close(); });
        show("login");
    }

    form.addEventListener("submit", async e => {
        e.preventDefault();
        const name = user.value.trim().toLowerCase();
        const password = pass.value;
        if (!name || !password) return error.textContent = "Email aur password dono bharein.";
        if (name.includes("@") && !/^\S+@\S+\.\S+$/.test(name))
            return error.textContent = "Sahi email id dalein.";

        await demoReady;
        const hashed = await hash(password);
        const admins = getAdmins();

        if (mode === "login") {
            if (!admins.some(a => a.name === name && a.pass === hashed))
                return error.textContent = "Galat email ya password.";
            return unlock(name);
        }

        if (password.length < 6) return error.textContent = "Password kam se kam 6 characters ka ho.";
        if (password !== again.value) return error.textContent = "Dono password match nahi kar rahe.";
        if (admins.some(a => a.name === name)) return error.textContent = "Ye account pehle se hai.";
        saveAdmins([...admins, { name, pass: hashed }]);

        if (mode === "new") {
            auth.close();
            showToast("✅ New admin added");
        } else unlock(name);
    });

    $("a-demo").addEventListener("click", e => {
        const demo = DEMO[e.target.dataset.role];
        if (!demo) return;
        user.value = demo.email;
        pass.value = demo.pass;
        error.textContent = "";
    });

    $("a-switch").addEventListener("click", () => {
        if (mode === "new") auth.close();
        else show(mode === "login" ? "signup" : "login");
    });
    $("new-admin").addEventListener("click", () => show("new"));
    $("logout").addEventListener("click", lock);

    // Login se pehle Esc se screen band na ho
    auth.addEventListener("cancel", e => {
        if (document.body.classList.contains("locked")) e.preventDefault();
    });
    auth.addEventListener("close", () => {
        if (document.body.classList.contains("locked") && !auth.open) show(mode);
    });

    const saved = sessionStorage.getItem(SESSION);
    if (saved && getAdmins().some(a => a.name === saved)) unlock(saved);
    else lock();
})();
