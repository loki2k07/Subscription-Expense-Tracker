
let savedData = JSON.parse(localStorage.getItem("subscriptions"));

let subscriptions = Array.isArray(savedData) && savedData.length > 0
    ? savedData
    : [
        {
            id: 1,
            service: "Netflix",
            category: "Entertainment",
            amount: 199,
            frequency: "Monthly",
            date: "2026-12-15"
        },
        {
            id: 2,
            service: "Spotify",
            category: "Music",
            amount: 119,
            frequency: "Monthly",
            date: "2026-12-18"
        },
        {
            id: 3,
            service: "Amazon Prime",
            category: "Shopping",
            amount: 299,
            frequency: "Monthly",
            date: "2026-12-20"
        },
        {
            id: 4,
            service: "YouTube Premium",
            category: "Entertainment",
            amount: 483,
            frequency: "Monthly",
            date: "2026-12-25"
        }
    ];

let editId = null;

// Save subscriptions
function saveData() {
    localStorage.setItem("subscriptions", JSON.stringify(subscriptions));
}

// Format date
function formatDate(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
}

// Get today's date
function getToday() {
    return formatDate(new Date());
}

// Add one billing cycle
function addBillingCycle(dateString, frequency) {
    const date = new Date(dateString + "T00:00:00");

    let year = date.getFullYear();
    let month = date.getMonth();
    let day = date.getDate();

    if (frequency === "Monthly") {
        month++;
    } else {
        year++;
    }

    const lastDay = new Date(year, month + 1, 0).getDate();

    day = Math.min(day, lastDay);

    return formatDate(new Date(year, month, day));
}

// Automatically update billing dates
function updateNextBillingDates() {
    const today = getToday();

    subscriptions.forEach(sub => {
        if (!sub.date) return;

        while (sub.date < today) {
            sub.date = addBillingCycle(sub.date, sub.frequency);
        }
    });

    saveData();
}

// Show form
function showForm() {
    document.getElementById("subscriptionForm").classList.remove("hidden");
}

// Hide form
function hideForm() {
    document.getElementById("subscriptionForm").classList.add("hidden");
    clearForm();
}

// Clear form
function clearForm() {
    document.getElementById("subscriptionForm").reset();
    editId = null;
}

// Form submission
document.getElementById("subscriptionForm").addEventListener("submit", function(e) {
    e.preventDefault();
    saveSubscription();
});

// Add or edit subscription
function saveSubscription() {
    const service = document.getElementById("service").value.trim();
    const category = document.getElementById("category").value;
    const amount = Number(document.getElementById("amount").value);
    const frequency = document.getElementById("frequency").value;
    const date = document.getElementById("date").value;

    if (!service || !category || amount <= 0 || !date) {
        alert("Please enter valid subscription details.");
        return;
    }

    if (editId !== null) {
        const sub = subscriptions.find(item => item.id === editId);

        sub.service = service;
        sub.category = category;
        sub.amount = amount;
        sub.frequency = frequency;
        sub.date = date;
    } else {
        subscriptions.push({
            id: Date.now(),
            service,
            category,
            amount,
            frequency,
            date
        });
    }

    saveData();
    clearForm();
    hideForm();

    displaySubscriptions();
    updateDashboard();
    displayExpenseChart();
}

// Display subscriptions
function displaySubscriptions() {
    const list = document.getElementById("subscriptionList");
    list.innerHTML = "";

    const search = document.getElementById("searchInput").value.toLowerCase();
    const category = document.getElementById("categoryFilter").value;

    const filtered = subscriptions.filter(sub => {
        return sub.service.toLowerCase().includes(search) &&
            (category === "All" || sub.category === category);
    });

    filtered.forEach(sub => {
        const row = document.createElement("tr");

        const values = [
            sub.service,
            sub.category,
            "₹" + Number(sub.amount).toFixed(2),
            sub.frequency,
            sub.date
        ];

        values.forEach(value => {
            const cell = document.createElement("td");
            cell.textContent = value;
            row.appendChild(cell);
        });

        const actions = document.createElement("td");

        const editButton = document.createElement("button");
        editButton.textContent = "Edit";
        editButton.className = "edit-btn";
        editButton.onclick = () => editSubscription(sub.id);

        const deleteButton = document.createElement("button");
        deleteButton.textContent = "Delete";
        deleteButton.className = "delete-btn";
        deleteButton.onclick = () => deleteSubscription(sub.id);

        actions.appendChild(editButton);
        actions.appendChild(deleteButton);

        row.appendChild(actions);
        list.appendChild(row);
    });

    if (filtered.length === 0) {
        list.innerHTML = "<tr><td colspan='6'>No subscriptions found.</td></tr>";
    }

    displayPayments();
}

// Edit subscription
function editSubscription(id) {
    const sub = subscriptions.find(item => item.id === id);

    document.getElementById("service").value = sub.service;
    document.getElementById("category").value = sub.category;
    document.getElementById("amount").value = sub.amount;
    document.getElementById("frequency").value = sub.frequency;
    document.getElementById("date").value = sub.date;

    editId = id;
    showForm();
}

// Delete subscription
function deleteSubscription(id) {
    if (confirm("Are you sure you want to delete this subscription?")) {
        subscriptions = subscriptions.filter(sub => sub.id !== id);

        saveData();
        displaySubscriptions();
        updateDashboard();
        displayExpenseChart();
    }
}

// Update dashboard
function updateDashboard() {
    let monthlyTotal = 0;

    subscriptions.forEach(sub => {
        if (sub.frequency === "Monthly") {
            monthlyTotal += Number(sub.amount);
        } else {
            monthlyTotal += Number(sub.amount) / 12;
        }
    });

    const yearlyTotal = monthlyTotal * 12;

    document.getElementById("monthlyExpense").textContent =
        "₹" + monthlyTotal.toFixed(2);

    document.getElementById("activeCount").textContent =
        subscriptions.length;

    document.getElementById("yearlyExpense").textContent =
        "₹" + yearlyTotal.toFixed(2);
}

// Display upcoming payments
function displayPayments() {
    const list = document.getElementById("paymentList");
    list.innerHTML = "";

    subscriptions.forEach(sub => {
        const billingDate = new Date(sub.date + "T00:00:00");
        const today = new Date(getToday() + "T00:00:00");

        const difference = Math.round(
            (billingDate - today) / (1000 * 60 * 60 * 24)
        );

        let status = "";
        let statusClass = "";

        if (difference < 0) {
            status = "Overdue";
            statusClass = "overdue";
        } else if (difference === 0) {
            status = "Due Today";
            statusClass = "due";
        } else if (difference === 1) {
            status = "In 1 day";
            statusClass = "upcoming";
        } else {
            status = "In " + difference + " days";
            statusClass = "upcoming";
        }

        const row = document.createElement("tr");

        const serviceCell = document.createElement("td");
        serviceCell.textContent = sub.service;

        const amountCell = document.createElement("td");
        amountCell.textContent = "₹" + Number(sub.amount).toFixed(2);

        const dateCell = document.createElement("td");
        dateCell.textContent = sub.date;

        const statusCell = document.createElement("td");
        statusCell.textContent = status;
        statusCell.className = statusClass;

        row.appendChild(serviceCell);
        row.appendChild(amountCell);
        row.appendChild(dateCell);
        row.appendChild(statusCell);

        list.appendChild(row);
    });
}

// Search and filter
function filterSubscriptions() {
    displaySubscriptions();
}

// Expense breakdown chart
function displayExpenseChart() {
    const chart = document.getElementById("expenseChart");
    chart.innerHTML = "";

    const categories = {};

    subscriptions.forEach(sub => {
        let amount = Number(sub.amount);

        if (sub.frequency === "Yearly") {
            amount = amount / 12;
        }

        categories[sub.category] =
            (categories[sub.category] || 0) + amount;
    });

    const maxAmount = Math.max(...Object.values(categories), 1);

    for (const category in categories) {
        const amount = categories[category];
        const width = (amount / maxAmount) * 100;

        const row = document.createElement("div");
        row.className = "chart-row";

        const label = document.createElement("div");
        label.className = "chart-label";

        const categoryName = document.createElement("span");
        categoryName.textContent = category;

        const categoryAmount = document.createElement("strong");
        categoryAmount.textContent = "₹" + amount.toFixed(2);

        label.appendChild(categoryName);
        label.appendChild(categoryAmount);

        const background = document.createElement("div");
        background.className = "chart-bar-background";

        const bar = document.createElement("div");
        bar.className = "chart-bar";
        bar.style.width = width + "%";

        background.appendChild(bar);

        row.appendChild(label);
        row.appendChild(background);

        chart.appendChild(row);
    }

    if (Object.keys(categories).length === 0) {
        chart.textContent = "No subscription expenses available.";
    }
}

// Initial setup
saveData();
updateNextBillingDates();
displaySubscriptions();
updateDashboard();
displayExpenseChart();
