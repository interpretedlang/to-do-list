(function () {
  "use strict";

  const USERS_KEY = "todolist_users";
  const CURRENT_USER_KEY = "todolist_current_user";

  function readUsers() {
    try {
      return JSON.parse(localStorage.getItem(USERS_KEY) || "[]");
    } catch (error) {
      return [];
    }
  }

  function getCurrentUser() {
    try {
      return JSON.parse(localStorage.getItem(CURRENT_USER_KEY) || "null");
    } catch (error) {
      return null;
    }
  }

  function setCurrentUser(user) {
    localStorage.setItem(
      CURRENT_USER_KEY,
      JSON.stringify({ id: user.id, name: user.name, email: user.email }),
    );
  }

  function logout() {
    localStorage.removeItem(CURRENT_USER_KEY);
  }

  function makeSalt() {
    const bytes = new Uint8Array(16);
    if (window.crypto && window.crypto.getRandomValues)
      window.crypto.getRandomValues(bytes);
    else
      for (let i = 0; i < bytes.length; i += 1)
        bytes[i] = Math.floor(Math.random() * 256);
    return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join(
      "",
    );
  }

  async function hashPassword(password, salt) {
    const value = `${salt}:${password}`;
    if (window.crypto && window.crypto.subtle && window.TextEncoder) {
      const data = new TextEncoder().encode(value);
      const digest = await window.crypto.subtle.digest("SHA-256", data);
      return Array.from(new Uint8Array(digest), (byte) =>
        byte.toString(16).padStart(2, "0"),
      ).join("");
    }
    // Fallback for local previews that do not expose Web Crypto. This is not secure storage.
    return btoa(unescape(encodeURIComponent(value)));
  }

  function validateForm(form) {
    if (!form.checkValidity()) {
      form.classList.add("was-validated");
      return false;
    }
    form.classList.add("was-validated");
    return true;
  }

  function initRegister() {
    const form = document.getElementById("registerForm");
    if (!form) return;
    const registerEmail = document.getElementById("registerEmail");
    registerEmail.addEventListener("input", function () {
      registerEmail.setCustomValidity("");
      registerEmail.classList.remove("is-invalid");
    });
    form.addEventListener("submit", async function (event) {
      event.preventDefault();
      const nameInput = document.getElementById("registerName");
      const emailInput = document.getElementById("registerEmail");
      const passwordInput = document.getElementById("registerPassword");
      const confirmInput = document.getElementById("confirmPassword");
      const email = emailInput.value.trim().toLowerCase();
      emailInput.setCustomValidity("");
      confirmInput.setCustomValidity(
        passwordInput.value === confirmInput.value
          ? ""
          : "Hai mật khẩu không trùng khớp",
      );
      if (!validateForm(form)) return;
      const users = readUsers();
      if (users.some((user) => user.email === email)) {
        emailInput.setCustomValidity("Địa chỉ email này đã được đăng ký");
        emailInput.classList.add("is-invalid");
        window.TodoListUI.showAuthAlert(
          "Email này đã có tài khoản. Vui lòng đăng nhập.",
        );
        return;
      }
      emailInput.setCustomValidity("");
      const salt = makeSalt();
      const newUser = {
        id: `user_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
        name: nameInput.value.trim(),
        email,
        salt,
        passwordHash: await hashPassword(passwordInput.value, salt),
        createdAt: new Date().toISOString(),
      };
      users.push(newUser);
      localStorage.setItem(USERS_KEY, JSON.stringify(users));
      setCurrentUser(newUser);
      window.location.href = "index.html";
    });
  }

  function initLogin() {
    const form = document.getElementById("loginForm");
    if (!form) return;
    form.addEventListener("submit", async function (event) {
      event.preventDefault();
      if (!validateForm(form)) return;
      const email = document
        .getElementById("loginEmail")
        .value.trim()
        .toLowerCase();
      const password = document.getElementById("loginPassword").value;
      const user = readUsers().find((item) => item.email === email);
      if (
        !user ||
        user.passwordHash !== (await hashPassword(password, user.salt))
      ) {
        window.TodoListUI.showAuthAlert(
          "Email hoặc mật khẩu không chính xác. Vui lòng thử lại.",
        );
        return;
      }
      setCurrentUser(user);
      window.location.href = "index.html";
    });
  }

  function initChangePassword() {
    const form = document.getElementById("changePasswordForm");
    if (!form) return;
    const currentUser = getCurrentUser();
    const emailLabel = document.getElementById("settingsUserEmail");
    if (!currentUser) {
      window.TodoListUI.showAuthAlert(
        "Vui lòng đăng nhập trước khi đổi mật khẩu.",
        "warning",
      );
      form.querySelector('button[type="submit"]').disabled = true;
      return;
    }
    if (emailLabel) emailLabel.textContent = currentUser.email;

    const currentPasswordInput = document.getElementById("currentPassword");
    currentPasswordInput.addEventListener("input", function () {
      currentPasswordInput.setCustomValidity("");
      currentPasswordInput.classList.remove("is-invalid");
    });
    form.addEventListener("submit", async function (event) {
      event.preventDefault();
      const currentInput = document.getElementById("currentPassword");
      const newInput = document.getElementById("newPassword");
      const confirmInput = document.getElementById("confirmNewPassword");
      currentInput.setCustomValidity("");
      confirmInput.setCustomValidity(
        newInput.value === confirmInput.value
          ? ""
          : "Hai mật khẩu không trùng khớp",
      );
      if (!validateForm(form)) return;
      const users = readUsers();
      const userIndex = users.findIndex((user) => user.id === currentUser.id);
      if (userIndex < 0) {
        window.TodoListUI.showAuthAlert(
          "Không tìm thấy tài khoản trong trình duyệt. Vui lòng đăng nhập lại.",
        );
        return;
      }
      const user = users[userIndex];
      if (
        user.passwordHash !==
        (await hashPassword(currentInput.value, user.salt))
      ) {
        currentInput.setCustomValidity("Mật khẩu hiện tại không chính xác");
        currentInput.classList.add("is-invalid");
        window.TodoListUI.showAuthAlert("Mật khẩu hiện tại không chính xác.");
        return;
      }
      if (newInput.value === currentInput.value) {
        window.TodoListUI.showAuthAlert(
          "Vui lòng chọn mật khẩu mới khác với mật khẩu hiện tại.",
          "warning",
        );
        return;
      }
      const newSalt = makeSalt();
      user.salt = newSalt;
      user.passwordHash = await hashPassword(newInput.value, newSalt);
      users[userIndex] = user;
      localStorage.setItem(USERS_KEY, JSON.stringify(users));
      form.reset();
      form.classList.remove("was-validated");
      window.TodoListUI.showAuthAlert(
        "Mật khẩu đã được cập nhật trong trình duyệt này.",
        "success",
      );
    });
  }

  document.addEventListener("DOMContentLoaded", function () {
    initRegister();
    initLogin();
    initChangePassword();
  });

  window.TodoListAuth = { getCurrentUser, logout };
})();
