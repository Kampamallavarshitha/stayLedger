
const API_URL = "/api/tenants";

const $ = id => document.getElementById(id);

let tenants = [];

const today = new Date();

const todayISO = [
    today.getFullYear(),
    String(today.getMonth() + 1).padStart(2, "0"),
    String(today.getDate()).padStart(2, "0")
].join("-");

$("todayDate").textContent = today.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric"
});

$("paymentMonth").value = todayISO.slice(0, 7);

const formatCurrency = amount =>
    "₹" + Number(amount || 0).toLocaleString("en-IN");

const escapeHTML = value =>
    String(value ?? "").replace(/[&<>"']/g, c =>
        `&#${c.charCodeAt(0)};`
    );

const getStatus = tenant =>
    tenant.paid >= tenant.rent ? "Paid" :
    tenant.paid > 0 ? "Partial" : "Pending";

const badge = tenant =>
    `<span class="status ${getStatus(tenant)}">${getStatus(tenant)}</span>`;

const sum = (list, key) =>
    list.reduce((total, item) => total + Number(item[key] || 0), 0);

const emptyRow = (columns, message) =>
    `<tr><td colspan="${columns}">${message}</td></tr>`;

const cells = values =>
    `<tr>${values.map(value => `<td>${value}</td>`).join("")}</tr>`;

// Convert MongoDB records into frontend records
function formatTenant(data) {
    return {
        id: data._id,
        name: data.name,
        phone: data.phone,
        room: data.roomNumber,
        rent: Number(data.monthlyRent),
        joining: data.joiningDate
            ? data.joiningDate.substring(0, 10)
            : "",
        paid: 0
    };
}

// Fetch actual tenants from MongoDB
async function loadTenants() {
    try {
        const response = await fetch(API_URL);
        const result = await response.json();

        if (!response.ok || !result.success) {
            throw new Error(result.message || "Unable to load tenants");
        }

        tenants = result.tenants.map(formatTenant);

        refreshUI();

    } catch (error) {
        console.error("Tenant loading error:", error);
        alert("Unable to load tenants. Check your backend and MongoDB connection.");
    }
}

// Dashboard
function updateDashboard() {
    const totalRent = sum(tenants, "rent");
    const collected = sum(tenants, "paid");
    const pending = totalRent - collected;

    const paidCount = tenants.filter(
        tenant => getStatus(tenant) === "Paid"
    ).length;

    $("totalTenants").textContent = tenants.length;
    $("paidTenants").textContent = paidCount;

    $("collectedRent").textContent = formatCurrency(collected);
    $("pendingRent").textContent = formatCurrency(pending);

    $("totalRent").textContent = formatCurrency(totalRent);
    $("paymentCollected").textContent = formatCurrency(collected);
    $("paymentPending").textContent = formatCurrency(pending);

    const percentage = totalRent
        ? Math.round(collected / totalRent * 100)
        : 0;

    $("paidPercentage").textContent = percentage + "%";

    $("summaryCircle").style.background =
        `conic-gradient(#639574 ${percentage}%, #e9edf1 ${percentage}%)`;

    $("summaryPaid").textContent = paidCount;
    $("summaryPending").textContent = tenants.length - paidCount;

    $("recentPayments").innerHTML =
        emptyRow(4, "No payment records available yet.");

    $("pendingList").innerHTML =
        tenants.length
            ? tenants.filter(t => t.paid < t.rent).map(t =>
                cells([
                    escapeHTML(t.name),
                    escapeHTML(t.room),
                    formatCurrency(t.rent),
                    formatCurrency(t.rent - t.paid),
                    badge(t)
                ])
            ).join("")
            : emptyRow(5, "No tenants added yet.");

    $("paymentTable").innerHTML =
        tenants.length
            ? tenants.map(paymentRow).join("")
            : emptyRow(7, "No tenant records available.");
}

// Tenant table
function tenantRow(tenant) {
    return cells([
        escapeHTML(tenant.name),
        escapeHTML(tenant.phone),
        escapeHTML(tenant.room),
        formatCurrency(tenant.rent),
        tenant.joining
            ? new Date(tenant.joining + "T00:00:00").toLocaleDateString("en-IN")
            : "-",
        `<button class="action-button delete-button"
            onclick="deleteTenant('${tenant.id}')">Delete</button>`
    ]);
}

function renderTenants() {
    const query = $("tenantSearch").value.toLowerCase();

    const filtered = tenants.filter(tenant =>
        (tenant.name + " " + tenant.room)
            .toLowerCase()
            .includes(query)
    );

    $("tenantCount").textContent =
        `${filtered.length} tenants`;

    $("tenantTable").innerHTML =
        filtered.length
            ? filtered.map(tenantRow).join("")
            : emptyRow(6, "No tenants found.");
}

// Payment table
function paymentRow(tenant) {
    const pending = Math.max(0, tenant.rent - tenant.paid);

    return cells([
        escapeHTML(tenant.name),
        escapeHTML(tenant.room),
        formatCurrency(tenant.rent),
        formatCurrency(tenant.paid),
        formatCurrency(pending),
        badge(tenant),
        "Payment recording coming next"
    ]);
}

// Refresh all dashboard sections
function refreshUI() {
    updateDashboard();
    renderTenants();
}

// Add tenant modal
function closeModal() {
    $("tenantModal").classList.add("hidden");
    $("tenantForm").reset();
}

$("addTenantBtn").onclick = () => {
    $("tenantJoining").value = todayISO;
    $("tenantModal").classList.remove("hidden");
};

$("closeModal").onclick = closeModal;
$("cancelModal").onclick = closeModal;

// Save tenant to MongoDB
$("tenantForm").onsubmit = async event => {
    event.preventDefault();

    const tenantData = {
        name: $("tenantName").value.trim(),
        phone: $("tenantPhone").value.trim(),
        roomNumber: $("tenantRoom").value.trim().toUpperCase(),
        monthlyRent: Number($("tenantRent").value),
        joiningDate: $("tenantJoining").value
    };

    if (!tenantData.name ||
        !tenantData.phone ||
        !tenantData.roomNumber ||
        !tenantData.joiningDate ||
        !Number.isFinite(tenantData.monthlyRent) ||
        tenantData.monthlyRent < 0) {
        alert("Please enter valid tenant details.");
        return;
    }

    try {
        const response = await fetch(API_URL, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(tenantData)
        });

        const result = await response.json();

        if (!response.ok || !result.success) {
            throw new Error(result.message || "Could not save tenant");
        }

        closeModal();

        await loadTenants();

        alert("Tenant saved successfully!");

    } catch (error) {
        console.error("Save error:", error);
        alert(error.message);
    }
};

// Delete tenant from MongoDB
async function deleteTenant(id) {
    if (!confirm("Are you sure you want to delete this tenant?")) {
        return;
    }

    try {
        const response = await fetch(`${API_URL}/${id}`, {
            method: "DELETE"
        });

        const result = await response.json();

        if (!response.ok || !result.success) {
            throw new Error(result.message || "Could not delete tenant");
        }

        await loadTenants();

        alert("Tenant deleted successfully!");

    } catch (error) {
        console.error("Delete error:", error);
        alert(error.message);
    }
}

window.deleteTenant = deleteTenant;

// Search
$("tenantSearch").addEventListener("input", renderTenants);

// Navigation
function showSection(id) {
    const titles = {
        dashboard: "Dashboard Overview",
        tenants: "Tenant Management",
        payments: "Rent Payments"
    };

    document.querySelectorAll(".page-section").forEach(section => {
        section.classList.toggle("hidden", section.id !== id);
    });

    document.querySelectorAll(".nav-link").forEach(link => {
        link.classList.toggle(
            "active",
            link.dataset.section === id
        );
    });

    $("pageTitle").textContent = titles[id];
    $("pageName").textContent =
        id.charAt(0).toUpperCase() + id.slice(1);
}

document.querySelectorAll(".nav-link").forEach(link => {
    link.addEventListener("click", event => {
        event.preventDefault();
        showSection(link.dataset.section);
    });
});

// Initial load
showSection("dashboard");
loadTenants();
