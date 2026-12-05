// ---- Contact form setup ----
// To receive messages straight to your inbox, create a free form at https://formspree.io,
// then paste its endpoint here, e.g. "https://formspree.io/f/abcdwxyz".
// While this is empty, the form opens the visitor's email app with the message filled in.
const FORM_ENDPOINT = "";
const CONTACT_EMAIL = "email-removed@example.com";

document.getElementById("year").textContent = new Date().getFullYear();

// ---- Theme toggle ----
const root = document.documentElement;
const themeBtn = document.querySelector(".dock-theme");
const systemDark = matchMedia("(prefers-color-scheme: dark)");
const isDark = () => root.dataset.theme ? root.dataset.theme === "dark" : systemDark.matches;

function syncThemeButton() {
  const dark = isDark();
  themeBtn.setAttribute("aria-pressed", String(dark));
  themeBtn.title = dark ? "Turn off dark mode" : "Turn on dark mode";
}
themeBtn.addEventListener("click", () => {
  const next = isDark() ? "light" : "dark";
  root.dataset.theme = next;
  try { localStorage.setItem("theme", next); } catch (e) {}
  syncThemeButton();
});
systemDark.addEventListener("change", syncThemeButton);
syncThemeButton();

// ---- Active section in the dock ----
const links = [...document.querySelectorAll(".dock-link")];
const byId = Object.fromEntries(links.map(a => [a.getAttribute("href").slice(1), a]));
const observer = new IntersectionObserver(entries => {
  entries.forEach(entry => {
    if (!entry.isIntersecting) return;
    const link = byId[entry.target.id];
    if (!link) return;
    links.forEach(a => { a.classList.remove("is-active"); a.removeAttribute("aria-current"); });
    link.classList.add("is-active");
    link.setAttribute("aria-current", "true");
  });
}, { rootMargin: "-45% 0px -50% 0px" });
document.querySelectorAll("main section[id]").forEach(s => observer.observe(s));

// ---- Bookshelf: pick a spine to show that book ----
const spines = [...document.querySelectorAll(".spine")];
spines.forEach(spine => {
  spine.addEventListener("click", () => {
    spines.forEach(s => {
      const on = s === spine;
      s.setAttribute("aria-pressed", String(on));
      document.getElementById(s.getAttribute("aria-controls")).hidden = !on;
    });
  });
});

// ---- Contact form ----
const form = document.getElementById("contact-form");

// "Request CV" links: jump to the form with a CV request started in the message box
const CV_REQUEST = "Hi Jasbir, I'd like to request a copy of your CV.\n\nThe role: ";
document.querySelectorAll("[data-request-cv]").forEach(link => {
  link.addEventListener("click", () => {
    const message = form.elements.message;
    if (!message.value.trim()) message.value = CV_REQUEST;
    setTimeout(() => form.elements.name.focus({ preventScroll: true }), 450);
  });
});
const status = form.querySelector(".form-status");
const button = form.querySelector(".btn-send");

function setStatus(text, isError = false) {
  status.textContent = text;
  status.classList.toggle("is-error", isError);
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const data = new FormData(form);
  if (data.get("_gotcha")) return; // bot filled the hidden field

  const required = ["name", "email", "message"];
  let firstInvalid = null;
  required.forEach(name => {
    const field = form.elements[name];
    const value = String(data.get(name) || "").trim();
    const invalid = !value || (name === "email" && !field.checkValidity());
    field.setAttribute("aria-invalid", invalid ? "true" : "false");
    if (invalid && !firstInvalid) firstInvalid = field;
  });
  if (firstInvalid) {
    setStatus(firstInvalid.name === "email" && firstInvalid.value
      ? "Enter a valid email address, like name@company.com."
      : "Fill in your name, email and message to send.", true);
    firstInvalid.focus();
    return;
  }

  const name = data.get("name").trim();
  const company = String(data.get("company") || "").trim();

  if (!FORM_ENDPOINT) {
    const subject = `Message from ${name}${company ? `, ${company}` : ""}`;
    const body = `${data.get("message").trim()}\n\n${name}\n${data.get("email").trim()}${company ? `\n${company}` : ""}`;
    window.location.href = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    setStatus("Your email app has opened with the message ready. Press send there to finish.");
    return;
  }

  button.disabled = true;
  button.textContent = "Sending…";
  setStatus("");
  try {
    const res = await fetch(FORM_ENDPOINT, {
      method: "POST",
      body: data,
      headers: { Accept: "application/json" },
    });
    if (!res.ok) throw new Error(String(res.status));
    form.reset();
    form.querySelectorAll("[aria-invalid]").forEach(f => f.removeAttribute("aria-invalid"));
    setStatus("Message sent. Thanks, I'll reply by email.");
  } catch (e) {
    setStatus(`The message didn't send. Email me at ${CONTACT_EMAIL} instead.`, true);
  } finally {
    button.disabled = false;
    button.textContent = "Send message";
  }
});
