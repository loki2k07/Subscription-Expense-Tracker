
const API_URL = "https://subscription-expense-tracker-api.onrender.com/subscriptions";

let subscriptions = [];
let editId = null;

// ---------------- LOAD SUBSCRIPTIONS ----------------

async function loadSubscriptions() {
    try {
        const response = await fetch(API_URL);

        if (!response.ok) {
            throw new Error("Could not load subscriptions");
        }

        const data = await response.json();

        subscriptions = data.map(sub => ({
            id: sub.id,
            service: sub.name ?? sub.service,
            category: sub.category,
            amount: Number(sub.amount),
            frequency: sub.billing_cycle ?? sub.frequency,
            date: sub.start_date ?? sub.date
        }));

        displaySubscriptions();
        updateDashboard();
        displayPayments();
        displayExpenseChart();

    } catch (error) {
        console.error("Loading error:", error);
        alert("Unable to load subscriptions. Check whether your server is running.");
    }
}

// ---------------- FORM FUNCTIONS ----------------

function showForm() {
    document.getElementById("subscriptionForm").classList.remove("hidden");
}

function hideForm() {
    document.getElementById("subscriptionForm").classList.add("hidden");
    clearForm();
}

function clearForm() {
    document.getElementById("service").value = "";
    document.getElementById("category").value = "";
    document.getElementById("amount").value = "";
    document.getElementById("frequency").value = "Monthly";
    document.getElementById("date").value = "";

    editId = null;

    document.getElementById("formTitle").textContent =
        "Add New Subscription";
}

// ---------------- SAVE SUBSCRIPTION ----------------

async function saveSubscription(event) {
    event.preventDefault();

    const service = document.getElementById("service").value.trim();
    const category = document.getElementById("category").value;
    const amount = Number(document.getElementById("amount").value);
    const frequency = document.getElementById("frequency").value;
    const date = document.getElementById("date").value;

    if (!service || !category || amount <= 0 || !date) {
        alert("Please fill all the fields correctly.");
        return;
    }

    const subscription = {
        service,
        category,
        amount,
        frequency,
        date
    };

    try {
        const url = editId
            ? `${API_URL}/${editId}`
            : API_URL;

        const method = editId ? "PUT" : "POST";

        const response = await fetch(url, {
            method: method,
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(subscription)
        });

        if (!response.ok) {
            const errorText = await response.text();
            throw new Error(errorText || "Could not save subscription");
        }

        alert(editId
            ? "Subscription updated successfully!"
            : "Subscription added successfully!"
        );

        hideForm();
        await loadSubscriptions();

    } catch (error) {
        console.error("Save error:", error);
        alert("Unable to save subscription. Check your server and database.");
    }
}

// ---------------- DISPLAY SUBSCRIPTIONS ----------------

function displaySubscriptions() {
    const list = document.getElementById("subscriptionList");
    if (!list) return;

    const searchText =
        document.getElementById("searchInput").value.toLowerCase();

    const selectedCategory =
        document.getElementById("categoryFilter").value;

    const filtered = subscriptions.filter(sub => {
        const matchesSearch =
            sub.service.toLowerCase().includes(searchText);

        const matchesCategory =
            selectedCategory === "All" ||
            sub.category === selectedCategory;

        return matchesSearch && matchesCategory;
    });

    list.innerHTML = "";

    if (filtered.length === 0) {
        list.innerHTML =
            `<tr><td colspan="6">No subscriptions found.</td></tr>`;
        return;
    }

    filtered.forEach(sub => {
        const row = document.createElement("tr");

        row.innerHTML = `
            <td>${escapeHTML(sub.service)}</td>
            <td>${escapeHTML(sub.category)}</td>
            <td>₹${sub.amount.toFixed(2)}</td>
            <td>${escapeHTML(sub.frequency)}</td>
            <td>${escapeHTML(sub.date)}</td>
            <td>
                <button onclick="editSubscription(${sub.id})">Edit</button>
                <button onclick="deleteSubscription(${sub.id})">Delete</button>
            </td>
        `;

        list.appendChild(row);
    });
}

// ---------------- EDIT SUBSCRIPTION ----------------

function editSubscription(id) {
    const sub = subscriptions.find(item => item.id === id);
    if (!sub) return;

    document.getElementById("service").value = sub.service;
    document.getElementById("category").value = sub.category;
    document.getElementById("amount").value = sub.amount;
    document.getElementById("frequency").value = sub.frequency;
    document.getElementById("date").value = sub.date;

    editId = id;

    document.getElementById("formTitle").textContent =
        "Edit Subscription";

    showForm();
}

// ---------------- DELETE SUBSCRIPTION ----------------

async function deleteSubscription(id) {
    if (!confirm("Are you sure you want to delete this subscription?")) {
        return;
    }

    try {
        const response = await fetch(`${API_URL}/${id}`, {
            method: "DELETE"
        });

        if (!response.ok) {
            throw new Error("Delete failed");
        }

        alert("Subscription deleted successfully!");
        await loadSubscriptions();

    } catch (error) {
        console.error("Delete error:", error);
        alert("Unable to delete subscription.");
    }
}

// ---------------- MONTHLY AMOUNT ----------------

function getMonthlyAmount(sub) {
    if (sub.frequency.toLowerCase() === "yearly") {
        return sub.amount / 12;
    }

    return sub.amount;
}

// ---------------- DASHBOARD ----------------

function updateDashboard() {
    const monthlyTotal = subscriptions.reduce(
        (total, sub) => total + getMonthlyAmount(sub), 0
    );

    const yearlyTotal = monthlyTotal * 12;

    document.getElementById("monthlyExpense").textContent =
        "₹" + monthlyTotal.toFixed(2);

    document.getElementById("activeCount").textContent =
        subscriptions.length;

    document.getElementById("yearlyExpense").textContent =
        "₹" + yearlyTotal.toFixed(2);
}

// ---------------- UPCOMING PAYMENTS ----------------

function displayPayments() {
    const list = document.getElementById("paymentList");
    if (!list) return;

    list.innerHTML = "";

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    subscriptions.forEach(sub => {
        const paymentDate = new Date(sub.date + "T00:00:00");

        const difference = Math.ceil(
            (paymentDate - today) / (1000 * 60 * 60 * 24)
        );

        let status;

        if (difference < 0) {
            status = "Overdue";
        } else if (difference === 0) {
            status = "Due Today";
        } else {
            status = `In ${difference} day${difference === 1 ? "" : "s"}`;
        }

        const row = document.createElement("tr");

        row.innerHTML = `
            <td>${escapeHTML(sub.service)}</td>
            <td>₹${sub.amount.toFixed(2)}</td>
            <td>${escapeHTML(sub.date)}</td>
            <td>${status}</td>
        `;

        list.appendChild(row);
    });

    if (subscriptions.length === 0) {
        list.innerHTML =
            `<tr><td colspan="4">No upcoming payments.</td></tr>`;
    }
}

// ---------------- EXPENSE CHART ----------------

function displayExpenseChart() {
    const chart = document.getElementById("expenseChart");
    if (!chart) return;

    const categories = {};

    subscriptions.forEach(sub => {
        categories[sub.category] =
            (categories[sub.category] || 0) + getMonthlyAmount(sub);
    });

    chart.innerHTML = "";

    const maxAmount = Math.max(...Object.values(categories), 1);

    Object.entries(categories).forEach(([category, amount]) => {
        const percentage = (amount / maxAmount) * 100;

        const item = document.createElement("div");

        item.innerHTML = `
            <p>${escapeHTML(category)} - ₹${amount.toFixed(2)}</p>

            <div style="background:#ddd; border-radius:10px; height:12px;">
                <div style="
                    width:${percentage}%;
                    background:#8b5cf6;
                    height:12px;
                    border-radius:10px;">
                </div>
            </div>
        `;

        chart.appendChild(item);
    });
}

// ---------------- SEARCH AND FILTER ----------------

function filterSubscriptions() {
    displaySubscriptions();
}

// ---------------- BASIC EXPENSE ASSISTANT ----------------

function getAssistantReply(message) {
    const text = message.toLowerCase().trim();

    if (text.includes("hello") || text.includes("hi")) {
        return "Hello! I am your Expense Assistant. Ask me about your subscriptions and expenses.";
    }

    if (text.includes("monthly") || text.includes("per month")) {
        const total = subscriptions.reduce(
            (sum, sub) => sum + getMonthlyAmount(sub), 0
        );

        return `Your total monthly expense is ₹${total.toFixed(2)}.`;
    }

    if (text.includes("yearly") || text.includes("annual")) {
        const total = subscriptions.reduce(
            (sum, sub) => sum + getMonthlyAmount(sub), 0
        ) * 12;

        return `Your estimated yearly expense is ₹${total.toFixed(2)}.`;
    }

    if (text.includes("how many") || text.includes("count")) {
        return `You have ${subscriptions.length} subscriptions.`;
    }

    if (text.includes("highest") || text.includes("most expensive")) {
        if (subscriptions.length === 0) {
            return "You have no subscriptions yet.";
        }

        const highest = [...subscriptions].sort(
            (a, b) => b.amount - a.amount
        )[0];

        return `${highest.service} has your highest individual subscription amount: ₹${highest.amount}.`;
    }

    if (text.includes("overdue") || text.includes("late")) {
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        const overdue = subscriptions.filter(sub =>
            new Date(sub.date + "T00:00:00") < today
        );

        if (overdue.length === 0) {
            return "You have no overdue payments.";
        }

        return "Overdue subscriptions: " +
            overdue.map(sub => sub.service).join(", ");
    }

    if (
        text.includes("upcoming") ||
        text.includes("next payment") ||
        text.includes("coming")
    ) {
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        const upcoming = subscriptions.filter(sub =>
            new Date(sub.date + "T00:00:00") >= today
        );

        if (upcoming.length === 0) {
            return "You have no upcoming payments.";
        }

        return "Upcoming payments: " +
            upcoming.map(sub => `${sub.service} on ${sub.date}`).join(", ");
    }

    if (
        text.includes("show") ||
        text.includes("list") ||
        text.includes("all subscriptions")
    ) {
        if (subscriptions.length === 0) {
            return "You have no subscriptions.";
        }

        return "Your subscriptions: " +
            subscriptions.map(sub =>
                `${sub.service} (₹${sub.amount})`
            ).join(", ");
    }

    const matched = subscriptions.find(sub =>
        text.includes(sub.service.toLowerCase())
    );

    if (matched) {
        return `${matched.service}: ₹${matched.amount}, ${matched.frequency}, category ${matched.category}, next billing date ${matched.date}.`;
    }

    const category = Object.keys(
        subscriptions.reduce((result, sub) => {
            result[sub.category.toLowerCase()] = true;
            return result;
        }, {})
    ).find(cat => text.includes(cat));

    if (category) {
        const total = subscriptions
            .filter(sub => sub.category.toLowerCase() === category)
            .reduce((sum, sub) => sum + getMonthlyAmount(sub), 0);

        return `Your monthly spending on ${category} is ₹${total.toFixed(2)}.`;
    }

    return "Sorry, I didn't understand. Try asking about monthly expenses, yearly expenses, subscriptions, or upcoming payments.";
}

// ---------------- CHAT DISPLAY ----------------

function addChatMessage(message, sender) {
    const chatMessages = document.getElementById("chatMessages");
    if (!chatMessages) return;

    const messageElement = document.createElement("div");

    messageElement.className =
        sender === "user" ? "user-message" : "bot-message";

    messageElement.textContent = message;

    chatMessages.appendChild(messageElement);
    chatMessages.scrollTop = chatMessages.scrollHeight;
}

// ---------------- CHAT FORM ----------------

const chatForm = document.getElementById("chatForm");

if (chatForm) {
    chatForm.addEventListener("submit", function(event) {
        event.preventDefault();

        const chatInput = document.getElementById("chatInput");
        const message = chatInput.value.trim();

        if (!message) return;

        addChatMessage(message, "user");

        const reply = getAssistantReply(message);

        addChatMessage(reply, "bot");

        chatInput.value = "";
    });
}

// ---------------- HTML SAFETY ----------------

function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[character]);
}

// ---------------- START APPLICATION ----------------

// IMPORTANT: Connect the Save Subscription form

const subscriptionForm = document.getElementById("subscriptionForm");

if (subscriptionForm) {
    subscriptionForm.addEventListener("submit", saveSubscription);
}

// Load existing subscriptions
loadSubscriptions();
