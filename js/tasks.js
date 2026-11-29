(function () {
  "use strict";

  const GUEST_ID = "guest";
  const FILTERS = ["all", "active", "completed", "high"];
  let activeFilter = "all";
  let tasks = [];
  let taskModal;

  const byId = (id) => document.getElementById(id);
  const currentUser = () =>
    window.TodoListAuth && window.TodoListAuth.getCurrentUser();
  const storageKey = () => {
    const user = currentUser();
    return `todolist_tasks_${user ? user.id : GUEST_ID}`;
  };

  function localDateOffset(offset) {
    const date = new Date();
    date.setDate(date.getDate() + offset);
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  }

  function starterTasks() {
    return [
      {
        id: "sample_1",
        title: "Lên kế hoạch cho tuần mới",
        description: "Chọn ba việc quan trọng nhất cần ưu tiên.",
        category: "Personal",
        priority: "High",
        dueDate: localDateOffset(0),
        completed: false,
        createdAt: new Date(Date.now() - 86400000 * 2).toISOString(),
      },
      {
        id: "sample_2",
        title: "Ôn lại ghi chép trên lớp",
        description: "Dành 30 phút xem lại những nội dung chính trong tuần.",
        category: "Study",
        priority: "Medium",
        dueDate: localDateOffset(1),
        completed: false,
        createdAt: new Date(Date.now() - 86400000).toISOString(),
      },
      {
        id: "sample_3",
        title: "Nghỉ giải lao sau khi dùng máy tính",
        description:
          "Rời màn hình, vận động nhẹ và hít thở không khí trong lành.",
        category: "Health",
        priority: "Low",
        dueDate: localDateOffset(2),
        completed: true,
        createdAt: new Date(Date.now() - 86400000 * 3).toISOString(),
      },
    ];
  }

  function loadTasks() {
    try {
      const saved = localStorage.getItem(storageKey());
      if (saved === null) {
        tasks = starterTasks();
        saveTasks();
      } else {
        const parsed = JSON.parse(saved);
        tasks = Array.isArray(parsed) ? parsed : [];
      }
    } catch (error) {
      tasks = [];
    }
  }

  function saveTasks() {
    localStorage.setItem(storageKey(), JSON.stringify(tasks));
  }

  function formatDate(dateString) {
    if (!dateString) return "Chưa có hạn hoàn thành";
    const date = new Date(`${dateString}T00:00:00`);
    if (Number.isNaN(date.getTime())) return "Chưa có hạn hoàn thành";
    const today = localDateOffset(0);
    const tomorrow = localDateOffset(1);
    if (dateString === today) return "Đến hạn hôm nay";
    if (dateString === tomorrow) return "Ngày mai";
    return date.toLocaleDateString("vi-VN", { day: "numeric", month: "short" });
  }

  function isOverdue(task) {
    return Boolean(
      task.dueDate && !task.completed && task.dueDate < localDateOffset(0),
    );
  }

  function escapeHTML(value) {
    return window.TodoListUI.escapeHTML(value == null ? "" : value);
  }

  function updateGreeting() {
    const user = currentUser();
    const name = user && user.name ? user.name.trim().split(" ")[0] : "bạn";
    byId("welcomeName").textContent = name;
    const label = byId("todayLabel");
    if (label) {
      const today = new Date();
      label.textContent = today.toLocaleDateString("vi-VN", {
        weekday: "long",
        month: "long",
        day: "numeric",
        year: "numeric",
      });
    }
  }

  function updateStats() {
    const total = tasks.length;
    const completed = tasks.filter((task) => task.completed).length;
    const pending = total - completed;
    const dueToday = tasks.filter(
      (task) => !task.completed && task.dueDate === localDateOffset(0),
    ).length;
    const percent = total ? Math.round((completed / total) * 100) : 0;
    byId("totalTasks").textContent = total;
    byId("pendingTasks").textContent = pending;
    byId("completedTasks").textContent = completed;
    byId("dueTodayTasks").textContent = dueToday;
    byId("allCount").textContent = total;
    byId("activeCount").textContent = pending;
    byId("doneCount").textContent = completed;
    byId("progressPercent").textContent = `${percent}%`;
    byId("progressFraction").textContent = `${completed} / ${total}`;
    byId("progressBar").style.width = `${percent}%`;
    byId("progressRing").style.setProperty("--progress", `${percent * 3.6}deg`);
    byId("progressRing").setAttribute(
      "aria-label",
      `${percent}% công việc đã hoàn thành`,
    );
    byId("progressSummary").textContent =
      percent === 100 && total
        ? "Bạn đã hoàn thành tất cả!"
        : percent >= 60
          ? "Bạn đang có tiến độ rất tốt!"
          : percent > 0
            ? "Bạn đang tiến bộ đều đặn."
            : "Cùng bắt đầu nhé!";
    byId("progressDetail").textContent = total
      ? `Đã hoàn thành ${completed}/${total} công việc.`
      : "Thêm một công việc để bắt đầu theo dõi tiến độ.";
  }

  function getVisibleTasks() {
    const query = byId("taskSearch").value.trim().toLowerCase();
    const sort = byId("sortTasks").value;
    let visible = tasks.filter((task) => {
      if (activeFilter === "active" && task.completed) return false;
      if (activeFilter === "completed" && !task.completed) return false;
      if (activeFilter === "high" && task.priority !== "High") return false;
      if (
        query &&
        !`${task.title} ${task.description || ""} ${task.category || ""}`
          .toLowerCase()
          .includes(query)
      )
        return false;
      return true;
    });
    visible.sort((a, b) => {
      if (sort === "priority") {
        const order = { High: 0, Medium: 1, Low: 2 };
        return (order[a.priority] ?? 3) - (order[b.priority] ?? 3);
      }
      if (sort === "newest")
        return new Date(b.createdAt || 0) - new Date(a.createdAt || 0);
      if (sort === "alpha") return a.title.localeCompare(b.title);
      const dateA = a.dueDate || "9999-12-31";
      const dateB = b.dueDate || "9999-12-31";
      return dateA.localeCompare(dateB);
    });
    return visible;
  }

  function categoryLabel(category) {
    return (
      {
        Personal: "Cá nhân",
        Study: "Học tập",
        Work: "Công việc",
        Health: "Sức khỏe",
        Other: "Khác",
      }[category] || category
    );
  }

  function priorityLabel(priority) {
    return (
      { Low: "Thấp", Medium: "Trung bình", High: "Cao" }[priority] || priority
    );
  }

  function renderTasks() {
    updateStats();
    const list = byId("taskList");
    const empty = byId("emptyState");
    const visible = getVisibleTasks();
    list.innerHTML = "";
    if (!visible.length) {
      empty.classList.remove("d-none");
      if (!tasks.length) {
        byId("emptyTitle").textContent = "Bắt đầu với một danh sách gọn gàng";
        byId("emptyMessage").textContent =
          "Bạn chưa có công việc nào. Hãy thêm việc đầu tiên để bắt đầu.";
      } else {
        byId("emptyTitle").textContent = "Không tìm thấy công việc";
        byId("emptyMessage").textContent =
          "Hãy thử từ khóa khác hoặc chọn bộ lọc khác.";
      }
      return;
    }
    empty.classList.add("d-none");
    visible.forEach((task) => {
      const item = document.createElement("article");
      item.className = `task-item${task.completed ? " is-completed" : ""}`;
      const overdue = isOverdue(task);
      const priorityClass =
        task.priority === "High"
          ? "priority-high"
          : task.priority === "Low"
            ? "priority-low"
            : "";
      item.innerHTML = `
        <button class="task-check" type="button" data-action="toggle" data-id="${escapeHTML(task.id)}" aria-label="${task.completed ? "Đánh dấu chưa hoàn thành" : "Đánh dấu đã hoàn thành"}">${task.completed ? '<i class="bi bi-check-lg"></i>' : ""}</button>
        <div class="task-content">
          <h3 class="task-title">${escapeHTML(task.title)}</h3>
          ${task.description ? `<p class="task-description">${escapeHTML(task.description)}</p>` : ""}
          <div class="task-meta">
            <span class="task-tag">${escapeHTML(categoryLabel(task.category || "Other"))}</span>
            <span class="task-priority ${priorityClass}">${escapeHTML(priorityLabel(task.priority || "Medium"))} ưu tiên</span>
            <span class="task-due${overdue ? " overdue" : ""}"><i class="bi bi-calendar3"></i>${overdue ? "Quá hạn · " : ""}${escapeHTML(formatDate(task.dueDate))}</span>
          </div>
        </div>
        <div class="task-actions">
          <button class="task-action" type="button" data-action="edit" data-id="${escapeHTML(task.id)}" aria-label="Chỉnh sửa công việc"><i class="bi bi-pencil"></i></button>
          <button class="task-action delete" type="button" data-action="delete" data-id="${escapeHTML(task.id)}" aria-label="Xóa công việc"><i class="bi bi-trash3"></i></button>
        </div>`;
      list.appendChild(item);
    });
  }

  function resetTaskForm() {
    byId("taskForm").reset();
    byId("taskForm").classList.remove("was-validated");
    byId("taskId").value = "";
    byId("taskModalTitle").textContent = "Thêm công việc mới";
    byId("saveTaskBtn").textContent = "Lưu công việc";
  }

  function openEditModal(task) {
    resetTaskForm();
    byId("taskId").value = task.id;
    byId("taskTitle").value = task.title;
    byId("taskDescription").value = task.description || "";
    byId("taskCategory").value = task.category || "Personal";
    byId("taskPriority").value = task.priority || "Medium";
    byId("taskDueDate").value = task.dueDate || "";
    byId("taskModalTitle").textContent = "Chỉnh sửa công việc";
    byId("saveTaskBtn").textContent = "Cập nhật công việc";
    taskModal.show();
  }

  function handleTaskSubmit(event) {
    event.preventDefault();
    const form = byId("taskForm");
    if (!form.checkValidity()) {
      form.classList.add("was-validated");
      return;
    }
    const id = byId("taskId").value;
    const payload = {
      title: byId("taskTitle").value.trim(),
      description: byId("taskDescription").value.trim(),
      category: byId("taskCategory").value,
      priority: byId("taskPriority").value,
      dueDate: byId("taskDueDate").value,
      updatedAt: new Date().toISOString(),
    };
    if (id) {
      const index = tasks.findIndex((task) => String(task.id) === String(id));
      if (index >= 0) tasks[index] = { ...tasks[index], ...payload };
      window.TodoListUI.showToast("Đã cập nhật công việc.");
    } else {
      tasks.unshift({
        id: `task_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        ...payload,
        completed: false,
        createdAt: new Date().toISOString(),
      });
      window.TodoListUI.showToast("Đã thêm công việc mới.");
    }
    saveTasks();
    renderTasks();
    taskModal.hide();
  }

  function handleTaskAction(event) {
    const button = event.target.closest("[data-action]");
    if (!button) return;
    const id = button.dataset.id;
    const task = tasks.find((item) => String(item.id) === String(id));
    if (!task) return;
    const action = button.dataset.action;
    if (action === "toggle") {
      task.completed = !task.completed;
      saveTasks();
      renderTasks();
      window.TodoListUI.showToast(
        task.completed
          ? "Làm tốt lắm! Bạn đã hoàn thành công việc."
          : "Đã chuyển công việc về danh sách cần thực hiện.",
      );
    } else if (action === "edit") {
      openEditModal(task);
    } else if (action === "delete") {
      if (!window.confirm(`Bạn có chắc muốn xóa “${task.title}” không?`))
        return;
      tasks = tasks.filter((item) => String(item.id) !== String(id));
      saveTasks();
      renderTasks();
      window.TodoListUI.showToast("Đã xóa công việc.");
    }
  }

  function initFilters() {
    document.querySelectorAll("[data-filter]").forEach((button) => {
      button.addEventListener("click", function () {
        const filter = button.dataset.filter;
        if (!FILTERS.includes(filter)) return;
        activeFilter = filter;
        document
          .querySelectorAll("[data-filter]")
          .forEach((tab) => tab.classList.toggle("active", tab === button));
        renderTasks();
      });
    });
    byId("taskSearch").addEventListener("input", renderTasks);
    byId("sortTasks").addEventListener("change", renderTasks);
  }

  function initDashboard() {
    if (!byId("taskList")) return;
    loadTasks();
    updateGreeting();
    taskModal = bootstrap.Modal.getOrCreateInstance(byId("taskModal"));
    byId("taskForm").addEventListener("submit", handleTaskSubmit);
    byId("taskList").addEventListener("click", handleTaskAction);
    byId("openAddTask").addEventListener("click", resetTaskForm);
    byId("emptyState")
      .querySelector('[data-bs-target="#taskModal"]')
      .addEventListener("click", resetTaskForm);
    byId("taskModal").addEventListener("hidden.bs.modal", resetTaskForm);
    byId("clearCompleted").addEventListener("click", function () {
      const completedCount = tasks.filter((task) => task.completed).length;
      if (!completedCount) {
        window.TodoListUI.showToast(
          "Không có công việc đã hoàn thành để xóa.",
          "error",
        );
        return;
      }
      if (!window.confirm(`Xóa ${completedCount} công việc đã hoàn thành?`))
        return;
      tasks = tasks.filter((task) => !task.completed);
      saveTasks();
      renderTasks();
      window.TodoListUI.showToast("Đã xóa các công việc hoàn thành.");
    });
    initFilters();
    renderTasks();
  }

  document.addEventListener("DOMContentLoaded", initDashboard);
})();
