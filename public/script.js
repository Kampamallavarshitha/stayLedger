
const API_URL = "/api/tenants";

const $ = id => document.getElementById(id);

let tenants = [];

const today = new Date();

const todayISO = [
    today.getFullYear(),
    String(today.getMonth() + 1).padStart(2, "0"),
    String(today.getDate()).padStart(2, "0")
].join("-");

// INITIALIZE
$("todayDate").textContent = today.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric"
});

$("paymentMonth").value = todayISO.slice(0, 7);

// UTILITIES
const formatCurrency = amount =>
    "₹" + Number(amount || 0).toLocaleString("en-IN");

const escapeHTML = value =>
    String(value ?? "").replace(/[&<>"']/g, character =>
        `&#${character.charCodeAt(0)};`
    );

const sum = (list, key) =>
    list.reduce((total, item) =>
        total + Number(item[key] || 0), 0
    );

const emptyRow = (columns, message) =>
    `<tr><td colspan="${columns}">${message}</td></tr>`;

const cells = values =>
    `<tr>${values.map(value => `<td>${value}</td>`).join("")}</tr>`;

// PAYMENT STATUS
function getStatus(tenant) {

    if (tenant.paid >= tenant.rent && tenant.rent > 0) {
        return "Paid";
    }

    if (tenant.paid > 0) {
        return "Partial";
    }

    return "Pending";
}

function badge(tenant) {

    const status = getStatus(tenant);

    return `<span class="status ${status}">${status}</span>`;
}

// FORMAT TENANT
function formatTenant(data) {

    return {
        id: data._id,
        name: data.name || "",
        phone: data.phone || "",
        email: data.email || "",
        profession: data.profession || "",
        room: data.roomNumber || "",
        sharingType: Number(data.sharingType || 0),

        rent: Number(
            data.finalAmount ?? data.monthlyRent ?? 0
        ),

        joining: data.joiningDate
            ? String(data.joiningDate).substring(0, 10)
            : "",

        paid: Number(data.paidAmount ?? data.paid ?? 0),

        paymentStatus: data.paymentStatus || "pending",
        tenantStatus: data.tenantStatus || "active",

        registrationSource: data.registrationSource || "Owner"
    };
}

// LOAD TENANTS
async function loadTenants(showError = true) {

    try {

        const response = await fetch(API_URL);
        const result = await response.json();

        if (!response.ok || !result.success) {
            throw new Error(
                result.message || "Unable to load tenants."
            );
        }

        tenants = (result.tenants || []).map(formatTenant);

        refreshUI();

    } catch (error) {

        console.error("Tenant loading error:", error);

        if (showError) {
            alert("Unable to load tenants. Check backend and MongoDB.");
        }
    }
}

// DASHBOARD
function updateDashboard() {

    const totalRent = sum(tenants, "rent");
    const collected = sum(tenants, "paid");
    const pending = Math.max(0, totalRent - collected);

    const paidCount = tenants.filter(
        tenant => getStatus(tenant) === "Paid"
    ).length;

    const pendingCount = tenants.filter(
        tenant => tenant.paid < tenant.rent
    ).length;

    $("totalTenants").textContent = tenants.length;

    $("paidTenants").textContent = paidCount;

    $("collectedRent").textContent =
        formatCurrency(collected);

    $("pendingRent").textContent =
        formatCurrency(pending);

    $("totalRent").textContent =
        formatCurrency(totalRent);

    $("paymentCollected").textContent =
        formatCurrency(collected);

    $("paymentPending").textContent =
        formatCurrency(pending);

    const percentage = totalRent > 0
        ? Math.min(100, Math.round(
            (collected / totalRent) * 100
        ))
        : 0;

    $("paidPercentage").textContent =
        percentage + "%";

    $("summaryCircle").style.background =
        `conic-gradient(#639574 ${percentage}%, #e9edf1 ${percentage}%)`;

    $("summaryPaid").textContent = paidCount;
    $("summaryPending").textContent = pendingCount;

    // RECENT PAYMENTS
    const recentPayments = tenants
        .filter(tenant => tenant.paid > 0)
        .slice(0, 5);

    $("recentPayments").innerHTML =
        recentPayments.length
            ? recentPayments.map(tenant =>
                cells([
                    escapeHTML(tenant.name),
                    escapeHTML(tenant.room),
                    formatCurrency(tenant.paid),
                    badge(tenant)
                ])
            ).join("")
            : emptyRow(4, "No payment records available yet.");

    // PENDING PAYMENTS
    const pendingTenants = tenants.filter(
        tenant => tenant.paid < tenant.rent
    );

    $("pendingList").innerHTML =
        pendingTenants.length
            ? pendingTenants.map(tenant =>
                cells([
                    escapeHTML(tenant.name),
                    escapeHTML(tenant.room),
                    formatCurrency(tenant.rent),
                    formatCurrency(tenant.rent - tenant.paid),
                    badge(tenant)
                ])
            ).join("")
            : emptyRow(5, "No pending payments.");

    // PAYMENT TABLE
    $("paymentTable").innerHTML =
        tenants.length
            ? tenants.map(paymentRow).join("")
            : emptyRow(7, "No tenant records available.");
}

// TENANT TABLE ROW
function tenantRow(tenant) {

    return cells([
        escapeHTML(tenant.name),
        escapeHTML(tenant.phone),
        escapeHTML(tenant.room),
        formatCurrency(tenant.rent),

        tenant.joining
            ? new Date(
                tenant.joining + "T00:00:00"
            ).toLocaleDateString("en-IN")
            : "-",

        `<button
            class="action-button delete-button"
            onclick="deleteTenant('${escapeHTML(tenant.id)}')">
            Delete
        </button>`
    ]);
}

// RENDER TENANTS
function renderTenants() {

    const query = $("tenantSearch").value
        .trim()
        .toLowerCase();

    const filtered = tenants.filter(tenant =>
        (
            tenant.name + " " +
            tenant.room + " " +
            tenant.phone
        ).toLowerCase().includes(query)
    );

    $("tenantCount").textContent =
        `${filtered.length} tenants`;

    $("tenantTable").innerHTML =
        filtered.length
            ? filtered.map(tenantRow).join("")
            : emptyRow(6, "No tenants found.");
}

// PAYMENT TABLE ROW
function paymentRow(tenant) {

    const pending = Math.max(
        0,
        tenant.rent - tenant.paid
    );

    return cells([
        escapeHTML(tenant.name),
        escapeHTML(tenant.room),
        formatCurrency(tenant.rent),
        formatCurrency(tenant.paid),
        formatCurrency(pending),
        badge(tenant),

        `<button
            class="action-button"
            onclick="editPayment('${escapeHTML(tenant.id)}')">
            Update Payment
        </button>`
    ]);
}

// UPDATE PAYMENT
async function editPayment(id) {

    const tenant = tenants.find(
        item => item.id === id
    );

    if (!tenant) {
        alert("Tenant not found.");
        return;
    }

    const input = prompt(
        `Tenant: ${tenant.name}\n` +
        `Room: ${tenant.room}\n` +
        `Monthly Rent: ${formatCurrency(tenant.rent)}\n` +
        `Already Paid: ${formatCurrency(tenant.paid)}\n` +
        `Pending: ${formatCurrency(tenant.rent - tenant.paid)}\n\n` +
        `Enter TOTAL amount paid so far:`,
        String(tenant.paid)
    );

    if (input === null) return;

    if (input.trim() === "") {
        alert("Please enter an amount.");
        return;
    }

    const amount = Number(input);

    if (
        !Number.isFinite(amount) ||
        amount < 0 ||
        amount > tenant.rent
    ) {
        alert(
            "Enter an amount between ₹0 and " +
            formatCurrency(tenant.rent)
        );
        return;
    }

    try {

        const response = await fetch(
            `${API_URL}/${encodeURIComponent(id)}/payment`,
            {
                method: "PATCH",

                headers: {
                    "Content-Type": "application/json"
                },

                body: JSON.stringify({
                    paidAmount: amount
                })
            }
        );

        const result = await response.json();

        if (!response.ok || !result.success) {
            throw new Error(
                result.message || "Payment update failed."
            );
        }

        await loadTenants(false);

        alert("Payment updated successfully!");

    } catch (error) {

        console.error("Payment update error:", error);

        alert(error.message);
    }
}

window.editPayment = editPayment;

// REFRESH ALL SECTIONS
function refreshUI() {
    updateDashboard();
    renderTenants();
}

// CLOSE MODAL
function closeModal() {

    $("tenantModal").classList.add("hidden");
    $("tenantForm").reset();
}

// OPEN ADD TENANT MODAL
$("addTenantBtn").onclick = () => {

    $("tenantJoining").value = todayISO;
    $("tenantModal").classList.remove("hidden");
};

$("closeModal").onclick = closeModal;
$("cancelModal").onclick = closeModal;

// MANUAL TENANT REGISTRATION
$("tenantForm").onsubmit = async event => {

    event.preventDefault();

    const tenantData = {

        name: $("tenantName").value.trim(),

        phone: $("tenantPhone").value.trim(),

        roomNumber: $("tenantRoom").value
            .trim()
            .toUpperCase(),

        monthlyRent: Number($("tenantRent").value),

        joiningDate: $("tenantJoining").value
    };

    if (
        !tenantData.name ||
        !tenantData.phone ||
        !/^[0-9]{10}$/.test(tenantData.phone) ||
        !tenantData.roomNumber ||
        !tenantData.joiningDate ||
        !Number.isFinite(tenantData.monthlyRent) ||
        tenantData.monthlyRent <= 0
    ) {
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
            throw new Error(
                result.message || "Could not save tenant."
            );
        }

        closeModal();

        await loadTenants();

        alert("Tenant saved successfully!");

    } catch (error) {

        console.error("Save error:", error);
        alert(error.message);
    }
};

// DELETE TENANT
async function deleteTenant(id) {

    const confirmed = confirm(
        "Are you sure you want to delete this tenant?"
    );

    if (!confirmed) return;

    try {

        const response = await fetch(
            `${API_URL}/${encodeURIComponent(id)}`,
            {
                method: "DELETE"
            }
        );

        const result = await response.json();

        if (!response.ok || !result.success) {
            throw new Error(
                result.message || "Could not delete tenant."
            );
        }

        await loadTenants();

        alert("Tenant deleted successfully!");

    } catch (error) {

        console.error("Delete error:", error);
        alert(error.message);
    }
}

window.deleteTenant = deleteTenant;

// SEARCH TENANTS
$("tenantSearch").addEventListener(
    "input",
    renderTenants
);

// NAVIGATION
function showSection(id) {

    const titles = {
        dashboard: "Dashboard Overview",
        tenants: "Tenant Management",
        payments: "Rent Payments"
    };

    document.querySelectorAll(".page-section").forEach(section => {

        section.classList.toggle(
            "hidden",
            section.id !== id
        );
    });

    document.querySelectorAll(".nav-link").forEach(link => {

        link.classList.toggle(
            "active",
            link.dataset.section === id
        );
    });

    if (!titles[id]) return;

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

// VIEW ALL BUTTONS
window.showSection = showSection;

// INITIAL LOAD
showSection("dashboard");
loadTenants();

// AUTOMATIC REFRESH
setInterval(() => {

    if (!document.hidden) {
        loadTenants(false);
    }

}, 10000);

// REFRESH ON TAB FOCUS
window.addEventListener("focus", () => {
    loadTenants(false);
});
