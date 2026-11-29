(function () {
  "use strict";

  function showToast(message, type) {
    const toastEl = document.getElementById("appToast");
    const messageEl = document.getElementById("toastMessage");
    const iconEl = document.getElementById("toastIcon");
    if (!toastEl || !window.bootstrap) return;
    if (messageEl) messageEl.textContent = message;
    if (iconEl) {
      iconEl.className =
        type === "error"
          ? "bi bi-exclamation-circle-fill me-2"
          : "bi bi-check-circle-fill me-2";
      iconEl.style.color = type === "error" ? "#d95f72" : "#29a77e";
    }
    bootstrap.Toast.getOrCreateInstance(toastEl, { delay: 3000 }).show();
  }

  function showAuthAlert(message, type) {
    const alertEl = document.getElementById("authAlert");
    if (!alertEl) return;
    alertEl.className = `alert alert-${type || "danger"} py-2 small`;
    alertEl.textContent = message;
    alertEl.classList.remove("d-none");
  }

  function updateAuthNavigation() {
    const nav = document.getElementById("authNav");
    if (!nav) return;
    const user = window.TodoListAuth && window.TodoListAuth.getCurrentUser();
    if (user) {
      const initial = (user.name || user.email || "U")
        .trim()
        .charAt(0)
        .toUpperCase();
      const shortName = (user.name || user.email || "Tài khoản").split(" ")[0];
      nav.innerHTML = `
        <span class="nav-user-chip"><span class="nav-user-avatar">${escapeHTML(initial)}</span><span class="d-none d-xl-inline">${escapeHTML(shortName)}</span></span>
        <a class="btn btn-link nav-login" href="change-password.html">Cài đặt</a>
        <button class="nav-logout" type="button" data-logout>Đăng xuất</button>`;
    }
  }

  function escapeHTML(value) {
    return String(value).replace(
      /[&<>"']/g,
      (character) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#039;",
        })[character],
    );
  }

  function initContactForm() {
    const form = document.getElementById("contactForm");
    if (!form) return;
    form.addEventListener("submit", function (event) {
      event.preventDefault();
      if (!form.checkValidity()) {
        form.classList.add("was-validated");
        return;
      }
      const feedbacks = JSON.parse(
        localStorage.getItem("todolist_feedbacks") || "[]",
      );
      feedbacks.push({
        id: Date.now(),
        name: document.getElementById("contactName").value.trim(),
        email: document.getElementById("contactEmail").value.trim(),
        subject: document.getElementById("contactSubject").value.trim(),
        message: document.getElementById("contactMessage").value.trim(),
        createdAt: new Date().toISOString(),
      });
      localStorage.setItem("todolist_feedbacks", JSON.stringify(feedbacks));
      form.reset();
      form.classList.remove("was-validated");
      showToast("Cảm ơn bạn! Góp ý đã được lưu trong trình duyệt này.");
    });
  }

  function initPasswordToggles() {
    document.addEventListener("click", function (event) {
      const button = event.target.closest("[data-toggle-password]");
      if (!button) return;
      const input = document.getElementById(button.dataset.togglePassword);
      if (!input) return;
      const show = input.type === "password";
      input.type = show ? "text" : "password";
      button.innerHTML = show
        ? '<i class="bi bi-eye-slash"></i>'
        : '<i class="bi bi-eye"></i>';
      button.setAttribute("aria-label", show ? "Ẩn mật khẩu" : "Hiện mật khẩu");
    });
  }

  function initLogout() {
    document.addEventListener("click", function (event) {
      if (!event.target.closest("[data-logout]")) return;
      if (window.TodoListAuth) window.TodoListAuth.logout();
      window.location.href = "index.html";
    });
  }

  function setYear() {
    document.querySelectorAll(".current-year").forEach((element) => {
      element.textContent = new Date().getFullYear();
    });
  }

  function initRevealAnimation() {
    document.querySelectorAll(".reveal-up").forEach((element, index) => {
      element.style.animationDelay = `${Math.min(index * 45, 220)}ms`;
    });
  }

  document.addEventListener("DOMContentLoaded", function () {
    setYear();
    updateAuthNavigation();
    initContactForm();
    initPasswordToggles();
    initLogout();
    initRevealAnimation();
  });

  window.TodoListUI = {
    showToast,
    showAuthAlert,
    escapeHTML,
    updateAuthNavigation,
  };
})();
